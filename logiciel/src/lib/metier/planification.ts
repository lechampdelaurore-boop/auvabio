// Règles de calcul de la planification par lots (lot 6 ; modèle des données § 14, PLA-01 à PLA-12 ; D-123).
// Code pur, sans base : campagne de mai à avril, planification calculée à partir des parts, équivalent en colis,
// textes montrés aux fermes et à la coordination.

/** Mois de la campagne, de mai (1) à avril (12) (PLA-01). */
export const MOIS_CAMPAGNE = [
	'mai',
	'juin',
	'juillet',
	'août',
	'septembre',
	'octobre',
	'novembre',
	'décembre',
	'janvier',
	'février',
	'mars',
	'avril'
] as const;

/** En-têtes courts des tableaux. */
export const MOIS_COURTS = [
	'mai',
	'juin',
	'juil.',
	'août',
	'sept.',
	'oct.',
	'nov.',
	'déc.',
	'janv.',
	'févr.',
	'mars',
	'avr.'
] as const;

export const QUANTITE_LOT_MAX = 1_000_000;
export const QUANTITE_ESTIMEE_MAX = 100_000_000;
/** Parts proposées à l'écran (PLA-07) ; l'API accepte de 1 à 100 %. */
export const PARTS_ECRAN = [0, 25, 50, 75, 100] as const;
/** Parts qu'une ferme peut demander (PLA-06). */
export const PARTS_DEMANDEES = [100, 50] as const;

export const MOTIFS_ALEA = {
	climat: 'Mauvaises conditions climatiques',
	maladie: 'Maladie ou ravageur',
	erreur: 'Erreur humaine',
	autre: 'Autre'
} as const;
export type MotifAlea = keyof typeof MOTIFS_ALEA;
export const CODES_MOTIF_ALEA = Object.keys(MOTIFS_ALEA) as MotifAlea[];

export type UnitePlanification = 'kg' | 'piece' | 'colis';

/** « 2027-2028 ». */
export const libelleCampagne = (annee: number) => `${annee}-${annee + 1}`;

/** Année de départ de la campagne qui contient le jour AAAA-MM-JJ (mai à avril). */
export function anneeDeCampagne(jour: string) {
	const [a, m] = jour.split('-').map(Number);
	return m >= 5 ? a : a - 1;
}

/** Mois de la campagne (1 = mai … 12 = avril) d'un jour AAAA-MM-JJ. */
export function moisDeCampagne(jour: string) {
	const m = Number(jour.split('-')[1]);
	return m >= 5 ? m - 4 : m + 8;
}

/** « mai 2027 » pour le mois 1 de la campagne 2027-2028. */
export function moisEtAnnee(annee: number, mois: number) {
	return `${MOIS_CAMPAGNE[mois - 1]} ${mois <= 8 ? annee : annee + 1}`;
}

export const nombreDeMois = (l: { moisDebut: number; moisFin: number }) =>
	l.moisFin - l.moisDebut + 1;

/** Quantités du lot sur les douze mois. */
export function moisDuLot(l: { quantiteMois: number; moisDebut: number; moisFin: number }) {
	return Array.from({ length: 12 }, (_, i) =>
		i + 1 >= l.moisDebut && i + 1 <= l.moisFin ? l.quantiteMois : 0
	);
}

/** Part d'une ferme dans un lot, arrondie à l'unité (PLA-09). */
export const quantiteDeLaPart = (quantiteMois: number, part: number) =>
	Math.round((quantiteMois * part) / 100);

/** Planification d'une ferme pour un lot : douze mois (PLA-09). */
export function planifieDuLot(
	l: { quantiteMois: number; moisDebut: number; moisFin: number },
	part: number
) {
	const q = quantiteDeLaPart(l.quantiteMois, part);
	return moisDuLot(l).map((v) => (v ? q : 0));
}

export const additionner = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] ?? 0));
export const total = (a: number[]) => a.reduce((s, v) => s + v, 0);

/** Combien d'unités de planification fait un colis du conditionnement de référence (PLA-02). */
export function uniteParColis(
	unite: UnitePlanification,
	reference: { poidsNetGrammes: number | null; unitesParColis: number | null } | null
) {
	if (!reference) return null;
	if (unite === 'kg') return reference.poidsNetGrammes ? reference.poidsNetGrammes / 1000 : null;
	if (unite === 'piece') return reference.unitesParColis ?? null;
	return null;
}

/** Équivalent approximatif en colis, arrondi ; null sans conditionnement de référence (PLA-02). */
export function equivalentColis(quantite: number, parColis: number | null) {
	if (!parColis) return null;
	return Math.round(quantite / parColis);
}

export const libelleUnite = (unite: UnitePlanification, quantite = 2) =>
	unite === 'kg' ? 'kg' : unite === 'piece' ? (quantite > 1 ? 'pièces' : 'pièce') : 'colis';

/** « 1 000 » avec une espace ordinaire (certaines polices n'ont pas l'espace fine). */
export const nombre = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');

/** « 600 kg (environ 60 colis) ». */
export function texteQuantite(
	quantite: number,
	unite: UnitePlanification,
	parColis: number | null
) {
	const base = `${nombre(quantite)} ${libelleUnite(unite, quantite)}`;
	const colis = unite === 'colis' ? null : equivalentColis(quantite, parColis);
	return colis === null ? base : `${base} (environ ${nombre(colis)} colis)`;
}

/** « ½ », « ¼ », « 1 », ou « 40 % » pour une autre part. */
export function textePart(part: number) {
	return part === 100
		? 'lot entier'
		: part === 75
			? '¾'
			: part === 50
				? '½'
				: part === 25
					? '¼'
					: `${part} %`;
}

/** Somme des parts d'un lot et signal « plus que le lot » (PLA-07). */
export function etatDesParts(parts: { part: number }[]) {
	const somme = parts.reduce((s, p) => s + p.part, 0);
	return { somme, plusQueLeLot: somme > 100, reste: Math.max(0, 100 - somme) };
}

/** Attribué d'un lot par mois : quantité × somme des parts, jusqu'à 100 % (PLA-12). */
export function attribueDuLot(
	l: { quantiteMois: number; moisDebut: number; moisFin: number },
	somme: number
) {
	return moisDuLot(l).map((v) => Math.round((v * Math.min(100, somme)) / 100));
}

/** Refus d'un pourcentage d'aléa hors limites (PLA-10), ou null. */
export function raisonPourcentageInvalide(sens: 'moins' | 'plus', pourcentage: number) {
	if (!Number.isInteger(pourcentage) || pourcentage < 1)
		return 'le pourcentage est un nombre entier, 1 au moins';
	if (sens === 'moins' && pourcentage > 100) return 'en moins, 100 % au plus';
	if (sens === 'plus' && pourcentage > 1000) return 'en plus, 1 000 % au plus';
	return null;
}

/** « Carotte, moins que planifié, environ 25 % à partir de novembre (maladie ou ravageur) ». */
export function texteAlea(a: {
	produit: string;
	sens: 'moins' | 'plus';
	pourcentage: number | null;
	mois: number | null;
	motif: MotifAlea;
}) {
	const morceaux = [`${a.produit}, ${a.sens} que planifié`];
	if (a.pourcentage) morceaux.push(`environ ${a.pourcentage} %`);
	let texte = morceaux.join(', ');
	if (a.mois) texte += ` à partir de ${MOIS_CAMPAGNE[a.mois - 1]}`;
	return `${texte} (${MOTIFS_ALEA[a.motif].toLowerCase()})`;
}

/** Une ferme est sans disponibilité sur un produit quand elle a signalé « moins, 100 % » (PLA-11). */
export const sansDisponibilite = (a: { sens: string; pourcentage: number | null }) =>
	a.sens === 'moins' && a.pourcentage === 100;
