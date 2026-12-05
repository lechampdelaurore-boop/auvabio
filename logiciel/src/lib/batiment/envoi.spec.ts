import { describe, expect, it } from 'vitest';
import { enAttenteDepuisTrop, envoyerFile, HorsLigne, type Appeler, type File } from './envoi';
import type { ReleveEnAttente } from './types';

/** Serveur fictif qui se comporte comme l'API : brouillon et photos rejouables par leur clé d'appareil. */
function serveurFictif() {
	const requetes = new Map<string, { id: string; version: number; etat: string; lignes: number }>();
	const photos = new Set<string>();
	let coupure: 'avant' | 'apres' | null = null;
	let appels = 0;
	const appeler: Appeler = (nom, p) => {
		appels++;
		if (coupure === 'avant') return Promise.reject(new HorsLigne('pas de réseau'));
		let resultat: unknown;
		if (nom === 'requetes.creer_brouillon') {
			const cle = p.cle_appareil as string;
			const q = requetes.get(cle) ?? {
				id: `q-${requetes.size + 1}`,
				version: 1,
				etat: 'brouillon',
				lignes: (p.lignes as unknown[]).length
			};
			requetes.set(cle, q);
			resultat = {
				...q,
				lignes: Array.from({ length: q.lignes }, (_, i) => ({
					id: `${q.id}-l${i + 1}`,
					numero: i + 1
				}))
			};
		} else if (nom === 'stock.photos.ajouter') {
			photos.add(p.cle_appareil as string);
			resultat = {};
		} else if (nom === 'requetes.envoyer') {
			const q = [...requetes.values()].find((x) => x.id === p.id);
			if (!q || q.version !== p.version) return Promise.resolve({ statut: 409, corps: {} });
			q.etat = 'envoyee';
			q.version++;
			resultat = q;
		}
		// Coupure « après » : le serveur a bien reçu, mais la réponse se perd en route.
		if (coupure === 'apres') return Promise.reject(new HorsLigne('réponse perdue'));
		return Promise.resolve({ statut: 200, corps: { resultat } });
	};
	return {
		appeler,
		requetes,
		photos,
		couper: (quand: typeof coupure) => (coupure = quand),
		appels: () => appels
	};
}

function fileEnMemoire(
	releves: ReleveEnAttente[]
): File & { contenu: Map<string, ReleveEnAttente> } {
	const contenu = new Map(releves.map((r) => [r.cle, r]));
	return {
		contenu,
		lister: () => Promise.resolve([...contenu.values()]),
		retirer: (cle) => Promise.resolve(void contenu.delete(cle)),
		mettreAJour: (r) => Promise.resolve(void contenu.set(r.cle, r))
	};
}

const releve = (
	n: number,
	saisie = new Date(Date.UTC(2026, 11, 8, 6, 30, n))
): ReleveEnAttente => ({
	cle: `tel-essai-${String(n).padStart(4, '0')}`,
	zone_id: 'zone-froide',
	zone: 'Chambre froide',
	saisie_le: saisie.toISOString(),
	lignes: [
		{
			cible: 'L-26-00001',
			libelle: 'L-26-00001',
			quantite: n,
			photos: [{ cle: `photo-essai-${n}`, contenu: 'AAAA', prise_le: saisie.toISOString() }]
		},
		{ cible: 'L-26-00002', libelle: 'L-26-00002', non_trouve: true, photos: [] }
	],
	essais: 0,
	dernier_essai: null,
	erreur: null
});

describe('file d’envoi du téléphone (E-30, CTRL-08)', () => {
	it('S3-05 : un relevé renvoyé après une réponse perdue n’arrive qu’une fois', async () => {
		const serveur = serveurFictif();
		const file = fileEnMemoire([releve(1)]);
		serveur.couper('apres');
		expect((await envoyerFile(file, serveur.appeler)).arret).toBe('hors_ligne');
		expect(file.contenu.size).toBe(1);
		serveur.couper(null);
		const bilan = await envoyerFile(file, serveur.appeler);
		expect(bilan).toEqual({ envoyes: 1, restants: 0, arret: null });
		expect(serveur.requetes.size).toBe(1);
		expect([...serveur.requetes.values()][0].etat).toBe('envoyee');
		expect(serveur.photos.size).toBe(1);
	});

	it('S3-17 : 20 saisies pendant une coupure de 2 h arrivent toutes, une seule fois chacune', async () => {
		const serveur = serveurFictif();
		const file = fileEnMemoire(Array.from({ length: 20 }, (_, i) => releve(i + 1)));
		serveur.couper('avant');
		for (let essai = 0; essai < 24; essai++) await envoyerFile(file, serveur.appeler); // 2 h, toutes les 5 min
		expect(file.contenu.size).toBe(20);
		expect(serveur.requetes.size).toBe(0);
		// Retour du réseau en dents de scie : des réponses se perdent, puis tout passe.
		let tour = 0;
		while (file.contenu.size > 0 && tour < 100) {
			serveur.couper(tour % 3 === 0 ? 'apres' : null);
			await envoyerFile(file, serveur.appeler);
			tour++;
		}
		expect(file.contenu.size).toBe(0);
		expect(serveur.requetes.size).toBe(20);
		expect([...serveur.requetes.values()].every((q) => q.etat === 'envoyee')).toBe(true);
		expect(serveur.photos.size).toBe(20);
	});

	it('un refus du serveur garde le relevé avec son message ; la connexion expirée arrête tout', async () => {
		const file = fileEnMemoire([releve(1), releve(2)]);
		const refus: Appeler = (nom, p) =>
			Promise.resolve(
				p.cle_appareil === 'tel-essai-0001'
					? {
							statut: 422,
							corps: { erreur: { code: 'regle', message: 'le lot L-26-00001 n’existe pas' } }
						}
					: { statut: 401, corps: {} }
			);
		const bilan = await envoyerFile(file, refus);
		expect(bilan.arret).toBe('non_connecte');
		expect(file.contenu.get('tel-essai-0001')?.erreur).toBe('le lot L-26-00001 n’existe pas');
		expect(file.contenu.get('tel-essai-0002')?.erreur).toBeNull();
		expect(file.contenu.size).toBe(2);
	});

	it('S3-16 : alerte quand un relevé attend depuis plus de 24 h', () => {
		const r = releve(1, new Date('2026-12-08T07:30:00+01:00'));
		expect(enAttenteDepuisTrop([r], new Date('2026-12-09T07:00:00+01:00'))).toBe(false);
		expect(enAttenteDepuisTrop([r], new Date('2026-12-09T07:31:00+01:00'))).toBe(true);
	});
});
