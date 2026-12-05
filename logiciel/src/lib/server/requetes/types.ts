// Types de requête (CTRL-09 à CTRL-11 ; D-059). Chaque type dit ce qu'une ligne compte, la valeur officielle
// à un instant donné, et ce que la validation d'une ligne change. Le circuit lui-même est commun à tous.
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import type { Role } from '../base/schema';

export interface LigneATraiter {
	id: string;
	cible: string;
	quantite: number | null;
	poidsGrammes: number | null;
	nonTrouve: boolean;
	theorique: number | null;
	/** Précision de la personne qui contrôle (ferme d'un lot non prévu, écart en perte…). */
	complement: Record<string, unknown> | null;
}

/** La requête d'une ligne, pour ce qui vaut pour toutes ses lignes. */
export interface RequeteDeLaLigne {
	id: string;
	fermeId: string | null;
	zoneId: string | null;
}

export interface TypeRequete {
	code: string;
	libelle: string;
	/** Réglage de départ (CTRL-09) ; le bureau le change par le réglage « controle.<code> ». */
	reglageParDefaut: ReglageControle;
	/** Refuse une cible inconnue au moment de la saisie (message clair) ; rien à faire si toute cible est permise. */
	verifierCible?: (ex: Executant, cible: string) => Promise<void>;
	/** Valeur officielle de la cible à l'instant donné (CTRL-03, CTRL-07) ; null si elle n'en a pas. */
	theorique: (ex: Executant, cible: string, a: Date) => Promise<number | null>;
	/** Effet de la validation d'une ligne, daté du moment de la saisie (CTRL-05). */
	appliquer: (
		ex: Executant,
		contexte: ContexteEcriture,
		ligne: LigneATraiter,
		saisieLe: Date,
		requete: RequeteDeLaLigne
	) => Promise<void>;
	/** Ce que la cible désigne, en clair pour la personne qui contrôle (« L-26-00001 · Carotte · Alouettes »). */
	decrireCibles?: (ex: Executant, cibles: string[]) => Promise<Map<string, string>>;
	/** Vérifie une précision de la personne qui contrôle avant de l'enregistrer ; refusée si absent. */
	verifierComplement?: (
		ex: Executant,
		ligne: LigneATraiter,
		complement: Record<string, unknown>
	) => Promise<Record<string, unknown>>;
}

export interface ReglageControle {
	/** Rôles qui saisissent ; le droit S (F02-R13) permet aussi de saisir. */
	saisissent: Role[];
	/** Rôles qui contrôlent ; jamais la personne qui a saisi (CTRL-06). */
	controlent: Role[];
	/** Écart (en colis, en valeur absolue) jusqu'auquel une ligne se valide « en un geste » (CTRL-04). */
	seuilEcart: number;
	/** Délai sans contrôle avant alerte, en heures (CTRL-02). */
	delaiAlerteHeures: number;
}

const types = new Map<string, TypeRequete>();

export function enregistrerTypeRequete(type: TypeRequete) {
	types.set(type.code, type);
}

export const typeRequete = (code: string) => types.get(code);
export const typesRequete = () => [...types.values()];
