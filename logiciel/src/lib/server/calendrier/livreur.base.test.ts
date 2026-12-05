import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { ouvrirAccesLivreur } from './livreur';

// Accès du livreur extérieur (F02-R07, F02-T03 ; D-069), sur le jeu de base fictif chargé le lundi 7/12/2026 à 8 h.
describe.skipIf(sansBase)('accès du livreur extérieur (F02-R07)', () => {
	const LUNDI = new Date('2026-12-07T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let mer: string;
	let jeu: string;

	type Cree = { id: string; lien: string | null; expire_le: string; tournee: string };
	const jetonDe = (lien: string) => lien.replace('/livreur/', '');

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('livreur', LUNDI);
		claire = await b.personne('Claire Coordination');
		const tournees = (await b.agir(claire, 'calendrier.tournees.lister', {})).corps.resultat as {
			id: string;
			nom: string;
		}[];
		mer = tournees.find((t) => t.nom === 'T-MER')!.id;
		jeu = tournees.find((t) => t.nom === 'T-JEU')!.id;
	});
	afterAll(() => b?.fermer());

	it('le livreur voit sa tournée du jour, puis plus rien le lendemain (F02-T03)', async () => {
		const r = await b.agir(claire, 'livreurs.acces.creer', {
			nom: 'Transporteur du mercredi',
			jour: '2026-12-09',
			tournee_id: mer
		});
		expect(r.statut).toBe(200);
		const cree = r.corps.resultat as Cree;
		expect(cree.lien).toMatch(/^\/livreur\/[A-Za-z0-9_-]{20,}$/);
		expect(cree.expire_le).toBe('2026-12-09T23:00:00.000Z');

		const vue = await ouvrirAccesLivreur(
			b.db,
			jetonDe(cree.lien!),
			new Date('2026-12-09T06:30:00+01:00')
		);
		expect(vue).toMatchObject({ tournee: 'T-MER', jour: '2026-12-09' });
		expect(vue!.dates.length).toBe(2);
		expect(vue!.dates[0].livraisons.map((l) => l.secteur).sort()).toEqual(['Est', 'Nord', 'Sud']);
		expect(vue!.dates[0].fermes).toContain('Alouettes');
		// Ni adresse, ni prix, ni stock : la tournée seulement.
		expect(JSON.stringify(vue)).not.toMatch(/@|prix|lot/i);

		expect(
			await ouvrirAccesLivreur(b.db, jetonDe(cree.lien!), new Date('2026-12-10T00:00:01+01:00'))
		).toBeNull();
		expect(await ouvrirAccesLivreur(b.db, 'jeton-invente-0000000000', LUNDI)).toBeNull();

		const liste = (await b.agir(claire, 'livreurs.acces.lister', {})).corps.resultat as {
			id: string;
			ouvertures: number;
			lien?: string;
		}[];
		const ligne = liste.find((l) => l.id === cree.id)!;
		expect(ligne.ouvertures).toBe(1);
		expect(JSON.stringify(liste)).not.toContain(cree.lien);
	});

	it('révoqué, le lien ne s’ouvre plus ; rejouer la demande ne remontre pas le lien', async () => {
		const cle = 'livreur-rejeu-0001';
		const r = await b.agir(
			claire,
			'livreurs.acces.creer',
			{ nom: 'Remplaçant', jour: '2026-12-10', tournee_id: jeu },
			LUNDI,
			{ cle }
		);
		const cree = r.corps.resultat as Cree;
		const rejeu = await b.agir(
			claire,
			'livreurs.acces.creer',
			{ nom: 'Remplaçant', jour: '2026-12-10', tournee_id: jeu },
			LUNDI,
			{ cle }
		);
		expect((rejeu.corps.resultat as Cree).lien).toBeNull();

		expect((await b.agir(claire, 'livreurs.acces.revoquer', { id: cree.id })).statut).toBe(200);
		expect(
			await ouvrirAccesLivreur(b.db, jetonDe(cree.lien!), new Date('2026-12-10T07:00:00+01:00'))
		).toBeNull();
	});

	it('refus : jour passé, tournée absente ce jour-là, rôle ferme, assistant', async () => {
		const passe = await b.agir(claire, 'livreurs.acces.creer', {
			nom: 'Trop tard',
			jour: '2026-12-06',
			tournee_id: mer
		});
		expect(passe.statut).toBe(422);
		const absente = await b.agir(claire, 'livreurs.acces.creer', {
			nom: 'Mauvais jour',
			jour: '2026-12-08',
			tournee_id: mer
		});
		expect(absente.statut).toBe(422);
		const anne = await b.personne('Anne Alouettes');
		expect(
			(
				await b.agir(anne, 'livreurs.acces.creer', {
					nom: 'Moi',
					jour: '2026-12-09',
					tournee_id: mer
				})
			).statut
		).toBe(403);
	});
});
