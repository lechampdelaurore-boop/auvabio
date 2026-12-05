// File d'envoi du téléphone (E-30, CTRL-08 ; D-063) : chaque relevé part une seule fois, avec ses photos,
// puis est envoyé en contrôle. Un relevé ne quitte la file qu'après la réponse « reçu » du serveur.
import type { ReleveEnAttente } from './types';

export interface Reponse {
	statut: number;
	corps: { resultat?: unknown; erreur?: { code: string; message: string } };
}

/** Appel d'une action de l'API ; lève une erreur « réseau » si le serveur n'a pas répondu. */
export type Appeler = (
	nom: string,
	parametres: Record<string, unknown>,
	cle: string
) => Promise<Reponse>;

export interface File {
	lister(): Promise<ReleveEnAttente[]>;
	retirer(cle: string): Promise<void>;
	mettreAJour(releve: ReleveEnAttente): Promise<void>;
}

export class HorsLigne extends Error {}
export class NonConnecte extends Error {}
export class Refuse extends Error {}

type RequeteRecue = {
	id: string;
	version: number;
	etat: string;
	lignes: { id: string; numero: number }[];
};

function exiger<T>(r: Reponse): T {
	if (r.statut === 200) return r.corps.resultat as T;
	if (r.statut === 401) throw new NonConnecte('connexion expirée');
	// Trop d'appels ou serveur en panne : on réessaiera, rien n'est perdu.
	if (r.statut === 429 || r.statut >= 500)
		throw new HorsLigne(`serveur indisponible (${r.statut})`);
	throw new Refuse(r.corps.erreur?.message ?? `refus (${r.statut})`);
}

const unique = () => crypto.randomUUID();

/** Envoie un relevé : brouillon (rejouable par sa clé), photos, puis envoi en contrôle. */
export async function envoyerUn(releve: ReleveEnAttente, appeler: Appeler) {
	const q = exiger<RequeteRecue>(
		await appeler(
			'requetes.creer_brouillon',
			{
				type: 'releve_stock',
				zone_id: releve.zone_id,
				saisie_le: releve.saisie_le,
				cle_appareil: releve.cle,
				lignes: releve.lignes.map((l) =>
					l.non_trouve
						? { cible: l.cible, non_trouve: true }
						: { cible: l.cible, quantite: l.quantite }
				)
			},
			`${releve.cle}:creer:${unique()}`
		)
	);
	const parNumero = new Map(q.lignes.map((l) => [l.numero, l.id]));
	for (const [i, ligne] of releve.lignes.entries()) {
		const ligneId = parNumero.get(i + 1);
		if (!ligneId) throw new Refuse('le serveur n’a pas toutes les lignes du relevé');
		for (const photo of ligne.photos) {
			exiger(
				await appeler(
					'stock.photos.ajouter',
					{
						ligne_id: ligneId,
						contenu: photo.contenu,
						prise_le: photo.prise_le,
						cle_appareil: photo.cle
					},
					`${photo.cle}:${unique()}`
				)
			);
		}
	}
	if (q.etat === 'brouillon') {
		exiger(
			await appeler(
				'requetes.envoyer',
				{ id: q.id, version: q.version },
				`${releve.cle}:envoyer:${unique()}`
			)
		);
	}
	return q.id;
}

export interface Bilan {
	envoyes: number;
	restants: number;
	arret: 'hors_ligne' | 'non_connecte' | null;
}

/**
 * Vide la file dans l'ordre de saisie. Une coupure arrête tout (on réessaiera) ; un refus du serveur laisse le
 * relevé dans la file avec son message, et passe au suivant ; rien n'est jamais effacé sans « reçu ».
 */
export async function envoyerFile(
	file: File,
	appeler: Appeler,
	maintenant = () => new Date()
): Promise<Bilan> {
	const releves = (await file.lister()).sort((a, b) => a.saisie_le.localeCompare(b.saisie_le));
	let envoyes = 0;
	let arret: Bilan['arret'] = null;
	for (const releve of releves) {
		if (releve.erreur) continue;
		const essai = {
			...releve,
			essais: releve.essais + 1,
			dernier_essai: maintenant().toISOString()
		};
		await file.mettreAJour(essai);
		try {
			await envoyerUn(essai, appeler);
			await file.retirer(releve.cle);
			envoyes++;
		} catch (e) {
			if (e instanceof Refuse) {
				await file.mettreAJour({ ...essai, erreur: e.message });
				continue;
			}
			arret = e instanceof NonConnecte ? 'non_connecte' : 'hors_ligne';
			break;
		}
	}
	return { envoyes, restants: (await file.lister()).length, arret };
}

/** Le plus ancien relevé en attente a-t-il plus de 24 h ? (alerte E-30, S3-16) */
export function enAttenteDepuisTrop(
	releves: ReleveEnAttente[],
	maintenant = new Date(),
	heures = 24
) {
	return releves.some(
		(r) => maintenant.getTime() - new Date(r.saisie_le).getTime() > heures * 3_600_000
	);
}
