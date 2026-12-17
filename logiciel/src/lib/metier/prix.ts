/**
 * Prix communs du Cageot (lot 7 ; modèle des données § 12, PRX-01 à PRX-05 ; D-121).
 *
 * Le prix est le « prix de vente client HT, commission incluse », décidé par le groupe prix (E-04).
 * Montants en centimes entiers (M-06), jamais de nombre à virgule dans les calculs.
 * Ce dossier « metier » ne dépend ni des écrans ni de l'hébergeur.
 */

export const UNITES_PRIX = ['kg', 'piece', 'colis'] as const;
export type UnitePrix = (typeof UNITES_PRIX)[number];

/** Montant le plus haut accepté pour une unité : 10 000 € (PRX-05). */
export const CENTIMES_MAX = 1_000_000;

/** Libellé de la phrase « 1,20 € le kg ». */
export const LIBELLES_UNITE: Record<UnitePrix, string> = {
	kg: 'le kg',
	piece: 'la pièce',
	colis: 'le colis'
};

/** Libellé complet, une fois par écran (E-35). */
export const LIBELLE_PRIX = 'Prix de vente client HT, commission incluse';

export interface Colisage {
	uniteStock: 'kg' | 'piece';
	poidsColisGrammes: number | null;
	unitesParColis: number | null;
}

/** Unités possibles pour un produit : le kilo s'il a un poids par colis, la pièce si l'on sait combien (PRX-02). */
export function unitesPermises(c: Colisage): UnitePrix[] {
	const u: UnitePrix[] = [];
	if (c.poidsColisGrammes) u.push('kg');
	if (c.unitesParColis) u.push('piece');
	u.push('colis');
	return u;
}

/** Unité proposée d'office : le kilo pour un produit au kilo, la pièce pour un produit à la pièce, sinon le colis. */
export function uniteProposee(c: Colisage): UnitePrix {
	if (c.uniteStock === 'kg' && c.poidsColisGrammes) return 'kg';
	if (c.uniteStock === 'piece' && c.unitesParColis) return 'piece';
	if (c.poidsColisGrammes) return 'kg';
	return 'colis';
}

/**
 * Prix du colis en centimes : prix × poids du colis en kg, ou × nombre de pièces, arrondi au centime le plus
 * proche (un demi centime monte). Null si le colisage ne permet pas le calcul.
 */
export function prixDuColis(centimes: number, unite: UnitePrix, c: Colisage): number | null {
	if (unite === 'colis') return centimes;
	if (unite === 'piece') return c.unitesParColis ? centimes * c.unitesParColis : null;
	if (!c.poidsColisGrammes) return null;
	return Math.floor((centimes * c.poidsColisGrammes + 500) / 1000);
}

/** « 12,00 € », « 1 234,50 € » (espaces insécables). */
export function formaterEuros(centimes: number): string {
	const signe = centimes < 0 ? '−' : '';
	const abs = Math.abs(centimes);
	const euros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
	return `${signe}${euros},${String(abs % 100).padStart(2, '0')}\u00a0€`;
}

/** « 1,20 € le kg ». */
export const phrasePrix = (centimes: number, unite: UnitePrix) =>
	`${formaterEuros(centimes)} ${LIBELLES_UNITE[unite]}`;

/** Montant au format des champs de saisie : « 1,20 » (sans symbole). */
export const montantSaisi = (centimes: number) =>
	`${Math.floor(centimes / 100)},${String(centimes % 100).padStart(2, '0')}`;

/**
 * Lit un montant tapé à la française ou à l'anglaise : « 1,20 », « 1.2 », « 12 », « 1,20 € ».
 * Rend les centimes, ou null si le texte n'est pas un montant (trois décimales et plus refusées).
 */
export function lireEuros(texte: string): number | null {
	const t = texte.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
	const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(t);
	if (!m) return null;
	return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Écart de plus du triple, dans un sens ou dans l'autre (PRX-05, MER-08). */
export const ecartFort = (avant: number, apres: number) =>
	avant > 0 && apres > 0 && (apres > avant * 3 || apres * 3 < avant);

export interface SaisiePrix {
	deboucheId: string | null;
	unite: UnitePrix;
	/** Vide = prix retiré à partir de ce jour. */
	centimes: number | null;
	valableDu: string;
	saisiLe: Date;
}

/** La dernière saisie valable au plus tard ce jour, parmi celles données (même produit, même débouché). */
function derniere<T extends SaisiePrix>(saisies: T[], jour: string): T | null {
	let choisie: T | null = null;
	for (const s of saisies) {
		if (s.valableDu > jour) continue;
		if (
			!choisie ||
			s.valableDu > choisie.valableDu ||
			(s.valableDu === choisie.valableDu && s.saisiLe > choisie.saisiLe)
		) {
			choisie = s;
		}
	}
	return choisie;
}

/**
 * Prix en vigueur d'un produit pour un débouché, au jour de livraison (PRX-03, PRX-04) : le prix particulier du
 * débouché d'abord ; s'il n'y en a pas, ou s'il a été retiré, le prix commun ; null s'il n'y a aucun prix.
 */
export function prixEnVigueur<T extends SaisiePrix>(
	saisies: T[],
	deboucheId: string | null,
	jour: string
): (T & { centimes: number; source: 'debouche' | 'commun' }) | null {
	if (deboucheId) {
		const p = derniere(
			saisies.filter((s) => s.deboucheId === deboucheId),
			jour
		);
		if (p && p.centimes !== null) return { ...p, centimes: p.centimes, source: 'debouche' };
	}
	const c = derniere(
		saisies.filter((s) => s.deboucheId === null),
		jour
	);
	return c && c.centimes !== null ? { ...c, centimes: c.centimes, source: 'commun' } : null;
}

/** Saisie la plus récente d'un débouché (ou du prix commun) au plus tard ce jour, retrait compris. */
export const saisieEnVigueur = <T extends SaisiePrix>(
	saisies: T[],
	deboucheId: string | null,
	jour: string
) =>
	derniere(
		saisies.filter((s) => s.deboucheId === deboucheId),
		jour
	);

/** Prochaine saisie après ce jour pour un débouché (ou le prix commun) : « 1,30 € à partir du 16/12 ». */
export function saisieAVenir<T extends SaisiePrix>(
	saisies: T[],
	deboucheId: string | null,
	jour: string
): T | null {
	let choisie: T | null = null;
	for (const s of saisies) {
		if (s.deboucheId !== deboucheId || s.valableDu <= jour) continue;
		if (
			!choisie ||
			s.valableDu < choisie.valableDu ||
			(s.valableDu === choisie.valableDu && s.saisiLe > choisie.saisiLe)
		) {
			choisie = s;
		}
	}
	return choisie;
}

/**
 * Montant d'une offre en centimes (MER-11) : colis × prix du colis, lignes refusées exclues ; « incomplet » quand
 * une ligne n'a pas de prix. Pour information : le prix est le prix de vente client, commission incluse (E-35).
 */
export function montantOffre(
	lignes: { quantite: number; prixColis: number | null; refusee?: boolean }[]
): { centimes: number; incomplet: boolean } {
	let centimes = 0;
	let incomplet = false;
	for (const l of lignes) {
		if (l.refusee || l.quantite <= 0) continue;
		if (l.prixColis === null) incomplet = true;
		else centimes += l.quantite * l.prixColis;
	}
	return { centimes, incomplet };
}
