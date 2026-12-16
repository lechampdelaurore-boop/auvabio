// Calculs des offres des fermes, sans base ni écran (lot 5 ; F05-R07, OFF-03, OFF-07 ; D-120).

/** Contrôle de vraisemblance (F05-R07) : réglage « offres.vraisemblance ». */
export interface Vraisemblance {
	/** Combien d'offres passées de la ferme on regarde. */
	offresRegardees: number;
	/** Combien de quantités passées il faut au moins pour juger. */
	minimum: number;
	/** En dessous de moyenne × bas : inhabituel. */
	bas: number;
	/** Au-dessus de moyenne × haut : inhabituel. */
	haut: number;
}

export const VRAISEMBLANCE_DEPART: Vraisemblance = {
	offresRegardees: 8,
	minimum: 3,
	bas: 1 / 3,
	haut: 3
};

/** Lit le réglage ; une valeur illisible garde la valeur de départ, champ par champ. */
export function lireVraisemblance(valeur: unknown): Vraisemblance {
	const v = (typeof valeur === 'object' && valeur !== null ? valeur : {}) as Record<
		string,
		unknown
	>;
	const entier = (x: unknown, min: number, max: number, defaut: number) =>
		typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max ? x : defaut;
	const nombre = (x: unknown, min: number, max: number, defaut: number) =>
		typeof x === 'number' && Number.isFinite(x) && x > min && x < max ? x : defaut;
	const r = VRAISEMBLANCE_DEPART;
	return {
		offresRegardees: entier(v.offres_regardees, 1, 52, r.offresRegardees),
		minimum: entier(v.minimum, 1, 52, r.minimum),
		bas: nombre(v.seuil_bas, 0, 1, r.bas),
		haut: nombre(v.seuil_haut, 1, 100, r.haut)
	};
}

/**
 * Juge une quantité d'après les quantités passées de la ferme pour ce produit.
 * Rend la moyenne arrondie quand la quantité est inhabituelle, null sinon (ou faute d'assez d'historique).
 */
export function quantiteInhabituelle(
	quantite: number,
	passees: readonly number[],
	r: Vraisemblance = VRAISEMBLANCE_DEPART
): number | null {
	if (passees.length < r.minimum) return null;
	const moyenne = passees.reduce((a, q) => a + q, 0) / passees.length;
	if (moyenne <= 0) return null;
	if (quantite < moyenne * r.bas || quantite > moyenne * r.haut) {
		return Math.max(1, Math.round(moyenne));
	}
	return null;
}

export interface LignePourTotaux {
	quantite: number;
	poidsColisGrammes: number | null;
	/** Code du type de caisse (PB, PH, GB, GH…), ou null sans caisse. */
	caisse: string | null;
	caisseAPreciser: boolean;
	/** Une ligne refusée par la coordination ne compte pas. */
	refusee?: boolean;
}

export interface Totaux {
	colis: number;
	/** Poids en kilos des lignes dont le poids par colis est connu. */
	kg: number;
	/** Vrai si une ligne n'a pas de poids par colis : le poids affiché est alors un minimum. */
	poidsIncomplet: boolean;
	/** Nombre de colis par type de caisse, dans l'ordre des codes. */
	caisses: Record<string, number>;
	/** Colis dont la caisse reste « à préciser ». */
	caissesAPreciser: number;
}

/** Totaux d'une offre en colis, en kg et par type de caisse (OFF-03, E-05). */
export function totauxOffre(lignes: readonly LignePourTotaux[]): Totaux {
	let colis = 0;
	let grammes = 0;
	let poidsIncomplet = false;
	let caissesAPreciser = 0;
	const caisses: Record<string, number> = {};
	for (const l of lignes) {
		if (l.refusee) continue;
		colis += l.quantite;
		if (l.poidsColisGrammes === null) poidsIncomplet = true;
		else grammes += l.quantite * l.poidsColisGrammes;
		if (l.caisse) caisses[l.caisse] = (caisses[l.caisse] ?? 0) + l.quantite;
		else if (l.caisseAPreciser) caissesAPreciser += l.quantite;
	}
	const ranges = Object.fromEntries(Object.entries(caisses).sort(([a], [b]) => a.localeCompare(b)));
	return {
		colis,
		kg: Math.round(grammes / 10) / 100,
		poidsIncomplet,
		caisses: ranges,
		caissesAPreciser
	};
}

/** Une ligne demandée : produit et quantité en colis entiers (0 = retirer la ligne). */
export interface LigneDemandee {
	produitId: string;
	quantite: number;
}

/** Vérifie la forme des lignes demandées (OFF-03) et retire les quantités à zéro. */
export function lignesValides(lignes: readonly LigneDemandee[]): {
	lignes: LigneDemandee[];
	erreur?: string;
} {
	const vues = new Set<string>();
	const gardees: LigneDemandee[] = [];
	for (const l of lignes) {
		if (!Number.isInteger(l.quantite) || l.quantite < 0 || l.quantite > 9999) {
			return { lignes: [], erreur: 'une quantité est un nombre entier de colis, de 0 à 9 999' };
		}
		if (vues.has(l.produitId)) return { lignes: [], erreur: 'un produit est donné deux fois' };
		vues.add(l.produitId);
		if (l.quantite > 0) gardees.push(l);
	}
	return { lignes: gardees };
}

/** Motifs d'un changement de disponibilité après l'heure limite (OFF-09, modèle des données § 11). */
export const MOTIFS_CHANGEMENT = [
	'récolte plus faible',
	'récolte plus forte',
	'casse',
	'erreur de saisie',
	'autre'
] as const;
