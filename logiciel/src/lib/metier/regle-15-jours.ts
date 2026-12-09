// Règle des 15 jours / 7 jours (pense-bête des fermes ; D-081, E-20, Q-011).
// Une sortie hors commande (perte, déclassement, non-conformité) d'un lot de courte durée :
// - lot de MOINS de 15 jours : à la charge de la ferme, ses colis ne sont pas payés ; elle a 7 jours pour les récupérer ;
// - lot de 15 jours OU PLUS : à la charge de l'association, la ferme est payée.
// L'âge se compte en jours depuis la date d'entrée du lot ; le jour 15 est à la charge de l'association (D-081).
// Le Cageot propose ; une personne de la coordination confirme ou change, avec un motif. Rien de plus ici : ce module
// ne fait que le calcul, partagé par le serveur et les écrans.
import { ajouterJours, estUnJour } from './jours';

export const SEUIL_JOURS = 15;
export const DELAI_RECUPERATION_JOURS = 7;
export const CHARGES = ['ferme', 'association'] as const;
export type Charge = (typeof CHARGES)[number];

/** Seuls les lots de courte durée suivent la règle (D-081). */
export const regleApplicable = (typeStock: string) => typeStock === 'courte_duree';

/** Nombre de jours entre deux jours « AAAA-MM-JJ » (positif si « au » est après « du »). */
export function joursEcoules(du: string, au: string) {
	if (!estUnJour(du) || !estUnJour(au)) throw new RangeError('jour AAAA-MM-JJ attendu');
	return Math.round((Date.parse(`${au}T12:00:00Z`) - Date.parse(`${du}T12:00:00Z`)) / 86_400_000);
}

export interface PropositionCharge {
	ageJours: number;
	proposee: Charge;
	/** Dernier jour où la ferme peut récupérer ses colis, si la perte est à sa charge. */
	recuperableJusquAu: string | null;
}

/** Réponse de l'action « stock.pertes.proposer_charge », telle que les écrans la lisent. */
export interface PropositionVue {
	applicable: boolean;
	texte: string;
	entre_le: string;
	age_jours?: number;
	proposee?: Charge;
	recuperable_jusqu_au?: string | null;
}

/** Ce que Le Cageot propose pour une sortie le jour « sortieLe » d'un lot entré le jour « entreLe ». */
export function proposerCharge(entreLe: string, sortieLe: string): PropositionCharge {
	const ageJours = joursEcoules(entreLe, sortieLe);
	if (ageJours < 0) throw new RangeError('la sortie ne peut pas précéder l’entrée du lot');
	const proposee: Charge = ageJours >= SEUIL_JOURS ? 'association' : 'ferme';
	return { ageJours, proposee, recuperableJusquAu: delaiDeRecuperation(proposee, sortieLe) };
}

/** Délai de 7 jours pour récupérer les colis, seulement quand la ferme porte la perte. */
export const delaiDeRecuperation = (charge: Charge, sortieLe: string) =>
	charge === 'ferme' ? ajouterJours(sortieLe, DELAI_RECUPERATION_JOURS) : null;

const jourLisible = (jour: string) =>
	new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

/** Phrase courte, pour les écrans et le justificatif : qui porte la perte et ce que cela veut dire. */
export function texteDeLaCharge(charge: Charge, recuperableJusquAu: string | null) {
	return charge === 'ferme'
		? `à la charge de la ferme : colis non payés${
				recuperableJusquAu
					? ` ; la ferme peut les récupérer jusqu’au ${jourLisible(recuperableJusquAu)}`
					: ''
			}`
		: 'à la charge de l’association : colis payés à la ferme';
}

/** Ce que la coordination reporte à la main dans l'outil de vente, tant qu'il n'y a pas de lien (D-077, D-081). */
export const texteOutilDeVente = (charge: Charge) =>
	charge === 'ferme'
		? 'prix à 0 €, commentaire « − 15 jours »'
		: 'prix normal, commentaire « + 15 jours »';
