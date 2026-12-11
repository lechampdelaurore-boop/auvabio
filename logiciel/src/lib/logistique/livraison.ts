// Livraison d'un arrêt, caisses par client, fin de tournée (lot 14.6 ; F17-R08, R14 à R21 ; F18-R04, R10,
// R14 ; D-098 à D-103, D-107 ; modèle des données § 10.6). Cœur de calcul : ni base, ni écran.

export const CATEGORIES_RESERVE = [
	'manquant',
	'deteriore',
	'dlc_ddm',
	'agreage',
	'etiquetage',
	'autre'
] as const;
export type CategorieReserve = (typeof CATEGORIES_RESERVE)[number];

/** Code de caisse (GH, GB, PH, PB, palox…) : 1 à 6 majuscules ou chiffres, comme les réglages des caisses. */
export const estCodeCaisse = (c: string) => /^[A-Z0-9]{1,6}$/.test(c);

/** Nombres de caisses par code ; un code absent vaut 0. */
export type Caisses = Record<string, number>;

export class RefusLivraison extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RefusLivraison';
	}
}

export interface LigneLivree {
	ref: string;
	produitRef: string | null;
	libelle: string;
	colis: number;
	/** Code de la caisse du produit ; null = sans caisse. */
	caisse: string | null;
	/** Caisse à préciser : le livreur dit le code (ou « sans caisse »). */
	aPreciser?: boolean;
}

export interface ReserveNotee {
	ligneRef: string;
	categorie: CategorieReserve;
	colis: number;
	/** Repris dans le camion, laissé chez le client ; null pour un manquant (sans objet). */
	repris: boolean | null;
}

export interface VenteNotee {
	colis: number;
	/** Code de caisse ; null = sans caisse. */
	caisse: string | null;
}

/** Colis qu'une nouvelle réserve peut encore porter sur une ligne (F17-R19). */
export const colisReservables = (ligne: LigneLivree, reserves: ReserveNotee[]) =>
	ligne.colis - reserves.filter((r) => r.ligneRef === ligne.ref).reduce((s, r) => s + r.colis, 0);

export function verifierReserve(
	ligne: LigneLivree,
	deja: ReserveNotee[],
	r: {
		categorie: CategorieReserve;
		colis: number;
		repris: boolean | null;
		commentaire: string | null;
	}
) {
	const reste = colisReservables(ligne, deja);
	if (!Number.isInteger(r.colis) || r.colis < 1) {
		throw new RefusLivraison('une réserve porte au moins 1 colis');
	}
	if (r.colis > reste) {
		throw new RefusLivraison(
			reste <= 0
				? 'tous les colis de cette ligne portent déjà une réserve'
				: `${reste} colis au plus`
		);
	}
	if (r.categorie === 'autre' && !r.commentaire?.trim()) {
		throw new RefusLivraison('préciser dans le commentaire');
	}
	if (r.categorie !== 'manquant' && r.repris === null) {
		throw new RefusLivraison('dire si le colis est repris dans le camion ou laissé chez le client');
	}
}

const ajouter = (c: Caisses, code: string, n: number) => {
	if (n) c[code] = (c[code] ?? 0) + n;
};

/**
 * Caisses déposées chez un client, pré-remplies (F18-R10) : une caisse par colis livré, d'après le type de
 * caisse du produit ; les colis manquants ou repris ne déposent rien ; une vente à la sauvette dépose ses
 * caisses. Un produit « caisse à préciser » attend le code que donne le livreur (ou « sans caisse »).
 */
export function caissesDeposees(
	lignes: LigneLivree[],
	reserves: ReserveNotee[],
	ventes: VenteNotee[],
	precises: Record<string, string | null> = {}
) {
	const deposees: Caisses = {};
	const aPreciser: { ligneRef: string; libelle: string; colis: number }[] = [];
	for (const l of lignes) {
		const enMoins = reserves
			.filter((r) => r.ligneRef === l.ref && (r.categorie === 'manquant' || r.repris === true))
			.reduce((s, r) => s + r.colis, 0);
		const colis = Math.max(0, l.colis - enMoins);
		if (!colis) continue;
		let code = l.caisse;
		if (l.aPreciser) {
			if (!(l.ref in precises)) {
				aPreciser.push({ ligneRef: l.ref, libelle: l.libelle, colis });
				continue;
			}
			code = precises[l.ref];
		}
		if (code) ajouter(deposees, code, colis);
	}
	for (const v of ventes) if (v.caisse) ajouter(deposees, v.caisse, v.colis);
	return { deposees, aPreciser };
}

/** Stock de caisses d'un client après une livraison ; les codes qui passeraient sous zéro (F18-R14). */
export function stockApres(stock: Caisses, deposees: Caisses, reprises: Caisses) {
	const apres: Caisses = { ...stock };
	for (const [code, n] of Object.entries(deposees)) ajouter(apres, code, n);
	for (const [code, n] of Object.entries(reprises)) ajouter(apres, code, -n);
	const negatifs = Object.entries(apres)
		.filter(([, n]) => n < 0)
		.map(([code, n]) => ({ code, solde: n }))
		.sort((a, b) => a.code.localeCompare(b.code));
	return { apres, negatifs };
}

export function verifierCaisses(c: unknown, nom: string): Caisses {
	if (!c || typeof c !== 'object' || Array.isArray(c)) {
		throw new RefusLivraison(`${nom} : objet { code: nombre } attendu`);
	}
	const sortie: Caisses = {};
	for (const [code, n] of Object.entries(c)) {
		if (!estCodeCaisse(code))
			throw new RefusLivraison(`${nom} : code de caisse invalide « ${code} »`);
		if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 10_000) {
			throw new RefusLivraison(`${nom} : nombre entier de 0 à 10 000 attendu pour ${code}`);
		}
		if (n) sortie[code] = n;
	}
	return sortie;
}

/** Somme de plusieurs comptes de caisses. */
export function sommeCaisses(liste: Caisses[]) {
	const total: Caisses = {};
	for (const c of liste) for (const [code, n] of Object.entries(c)) ajouter(total, code, n);
	return total;
}

/**
 * Fin de tournée (F17-R08) : compteur au retour obligatoire et pas inférieur au départ ; caisses ramenées
 * pré-remplies d'après les reprises ; écart par code (ramenées moins reprises).
 */
export function finDeTournee(e: {
	compteurDepart: number | null;
	compteurRetour: number | null;
	reprises: Caisses;
	ramenees?: Caisses;
}) {
	if (e.compteurRetour === null) throw new RefusLivraison('noter le compteur du camion au retour');
	if (e.compteurDepart === null) {
		throw new RefusLivraison(
			'compteur au départ inconnu : le noter (premier retour de ce véhicule)'
		);
	}
	if (e.compteurRetour < e.compteurDepart) {
		throw new RefusLivraison(
			`le compteur au retour ne peut pas être inférieur au départ (${e.compteurDepart} km)`
		);
	}
	const ramenees = e.ramenees ?? { ...e.reprises };
	const codes = [...new Set([...Object.keys(ramenees), ...Object.keys(e.reprises)])].sort();
	const ecarts = codes
		.map((code) => ({ code, ecart: (ramenees[code] ?? 0) - (e.reprises[code] ?? 0) }))
		.filter((x) => x.ecart !== 0);
	return { km: e.compteurRetour - e.compteurDepart, ramenees, ecarts };
}
