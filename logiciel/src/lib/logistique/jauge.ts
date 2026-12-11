// Jauge de remplissage des camions (F15-R14 à R22 ; D-086 à D-090, D-107 ; modèle des données § 10.2).
// Deux mesures : le volume, en équivalent caisse GH (fractions exactes), et le poids, en grammes.
// Rien n'est deviné (F15-R15, R16, R18) : une donnée inconnue rend la jauge « incomplète » et dit pourquoi.
import {
	ajouter,
	atteint,
	comparer,
	depasse,
	fois,
	type Fraction,
	pourcentage,
	soustraire,
	ZERO
} from './fraction';

/** Réglages d'un code de caisse en vigueur le jour de la tournée (F15-R15, R16, F01-R18). */
export interface CaisseJauge {
	code: string;
	/** Part d'une GH ; null = inconnu. */
	coefficient: Fraction | null;
	/** Poids à vide, en grammes ; null = inconnu. */
	poidsVideGrammes: number | null;
	/** Place d'une caisse vide empilée ; null = celle d'une caisse pleine. */
	placeVide: Fraction | null;
}

/** Ce que la jauge doit savoir d'un produit (lu par l'API dans les référentiels du Cageot). */
export interface ProduitJauge {
	ref: string;
	libelle: string;
	poidsColisGrammes: number | null;
	caisse:
		| { nature: 'caisse'; code: string }
		| { nature: 'sans_caisse'; encombrement: Fraction | null }
		| { nature: 'a_preciser' };
}

/**
 * Un point du trajet : 0 = départ de la plateforme, 1 à n = les arrêts dans l'ordre, n + 1 = retour.
 * Une charge est à bord du point où elle est chargée jusqu'à celui où elle est déposée (F15-R19).
 */
export type Point = number;

interface Trajet {
	charge: Point;
	depose: Point;
	/** Transit entre tournées : montré à part, « dont transit » (F15-R21). */
	transit?: boolean;
	/** Libellé pour dire d'où vient une donnée manquante. */
	libelle?: string;
}

export type Charge =
	| (Trajet & { nature: 'colis'; produitRef: string; colis: number })
	| (Trajet & { nature: 'caisses_vides'; code: string; nombre: number })
	| (Trajet & { nature: 'libre'; volume: Fraction | null; poidsGrammes: number | null });

export interface CapaciteJauge {
	/** Capacité en équivalent GH ; null = pas saisie (F15-R18). */
	volume: Fraction | null;
	/** Charge utile en grammes ; null = pas saisie. */
	poidsGrammes: number | null;
	reserveVolume: Fraction;
	reservePoidsGrammes: number;
}

export interface Seuils {
	/** Orange à partir de ce pourcentage (90 au départ). */
	orange: number;
	/** Rouge au-delà de ce pourcentage (100 au départ). */
	rouge: number;
}

export const SEUILS_DE_DEPART: Seuils = { orange: 90, rouge: 100 };

export interface EntreeJauge {
	/** Nombre d'arrêts de la tournée (sans le départ ni le retour). */
	arrets: number;
	charges: readonly Charge[];
	produits: ReadonlyMap<string, ProduitJauge>;
	caisses: ReadonlyMap<string, CaisseJauge>;
	capacite: CapaciteJauge;
	seuils: Seuils;
}

export type Couleur = 'vert' | 'orange' | 'rouge';

export interface Mesure<T> {
	/** Charge la plus haute le long du trajet. */
	auPlusHaut: T;
	/** Point où elle est atteinte (le premier, s'il y en a plusieurs). */
	point: Point;
	/** Dont transit, à ce point. */
	dontTransit: T;
	/** Capacité disponible (capacité − réserve) ; null si la capacité n'est pas saisie. */
	disponible: T | null;
	/** Pourcentage arrondi, pour l'affichage ; null sans capacité. */
	pourcentage: number | null;
	couleur: Couleur | null;
}

export interface Jauge {
	volume: Mesure<Fraction>;
	poids: Mesure<number>;
	/** La plus chargée des deux mesures (F15-R14) ; null si aucune capacité n'est saisie. */
	couleur: Couleur | null;
	reserve: { volume: Fraction; poidsGrammes: number };
	incomplete: boolean;
	/** Colis dont le volume ou le poids n'a pas pu être compté. */
	colisNonComptes: number;
	/** Ce qui manque, en clair, sans doublon (« P6 Laitue : caisse à préciser »). */
	manques: string[];
	/** Charge à bord en quittant chaque point (0 = départ … n = dernier arrêt). */
	profil: { point: Point; volume: Fraction; poidsGrammes: number }[];
}

export class ChargeInvalide extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ChargeInvalide';
	}
}

interface Comptee {
	volume: Fraction | null;
	poids: number | null;
	/** Colis comptés pour « non comptés » (0 pour ce qui n'est pas un colis). */
	colis: number;
	trajet: Trajet;
}

function compter(charge: Charge, e: EntreeJauge, manques: Set<string>): Comptee {
	const nom = charge.libelle ? `${charge.libelle} : ` : '';
	if (charge.nature === 'libre') {
		if (charge.volume === null) manques.add(`${nom}volume inconnu`);
		if (charge.poidsGrammes === null) manques.add(`${nom}poids inconnu`);
		return { volume: charge.volume, poids: charge.poidsGrammes, colis: 0, trajet: charge };
	}
	if (charge.nature === 'caisses_vides') {
		const caisse = e.caisses.get(charge.code);
		const place = caisse ? (caisse.placeVide ?? caisse.coefficient) : null;
		if (!caisse) manques.add(`caisse ${charge.code} : inconnue des réglages de la jauge`);
		else {
			if (!place) manques.add(`caisse ${charge.code} : coefficient inconnu`);
			if (caisse.poidsVideGrammes === null)
				manques.add(`caisse ${charge.code} : poids à vide inconnu`);
		}
		return {
			volume: place ? fois(place, charge.nombre) : null,
			poids: caisse?.poidsVideGrammes != null ? caisse.poidsVideGrammes * charge.nombre : null,
			colis: 0,
			trajet: charge
		};
	}
	const produit = e.produits.get(charge.produitRef);
	if (!produit) {
		manques.add(`${charge.libelle ?? `produit ${charge.produitRef}`} : produit inconnu du Cageot`);
		return { volume: null, poids: null, colis: charge.colis, trajet: charge };
	}
	let volume: Fraction | null = null;
	let poidsCaisse: number | null = 0;
	const c = produit.caisse;
	if (c.nature === 'a_preciser') {
		manques.add(`${produit.libelle} : caisse à préciser`);
		poidsCaisse = null;
	} else if (c.nature === 'sans_caisse') {
		volume = c.encombrement;
		if (!volume) manques.add(`${produit.libelle} : encombrement inconnu (produit sans caisse)`);
	} else {
		const caisse = e.caisses.get(c.code);
		volume = caisse?.coefficient ?? null;
		poidsCaisse = caisse ? caisse.poidsVideGrammes : null;
		if (!caisse) manques.add(`caisse ${c.code} : inconnue des réglages de la jauge`);
		else {
			if (!caisse.coefficient) manques.add(`caisse ${c.code} : coefficient inconnu`);
			if (caisse.poidsVideGrammes === null) manques.add(`caisse ${c.code} : poids à vide inconnu`);
		}
	}
	if (produit.poidsColisGrammes === null)
		manques.add(`${produit.libelle} : poids par colis inconnu`);
	const poids =
		produit.poidsColisGrammes !== null && poidsCaisse !== null
			? (produit.poidsColisGrammes + poidsCaisse) * charge.colis
			: null;
	return {
		volume: volume ? fois(volume, charge.colis) : null,
		poids,
		colis: charge.colis,
		trajet: charge
	};
}

function verifierTrajet(charge: Charge, arrets: number) {
	const { charge: debut, depose } = charge;
	if (!Number.isInteger(debut) || !Number.isInteger(depose) || debut < 0 || depose > arrets + 1) {
		throw new ChargeInvalide('point de chargement ou de dépose hors du trajet');
	}
	if (depose <= debut) throw new ChargeInvalide('une charge est déposée après avoir été chargée');
	const quantite =
		charge.nature === 'colis'
			? charge.colis
			: charge.nature === 'caisses_vides'
				? charge.nombre
				: 1;
	if (!Number.isSafeInteger(quantite) || quantite < 0) {
		throw new ChargeInvalide('une quantité doit être un nombre entier positif ou nul');
	}
}

function couleurDe(charge: Fraction, disponible: Fraction | null, seuils: Seuils): Couleur | null {
	if (!disponible || disponible.n <= 0) return null;
	if (depasse(charge, disponible, seuils.rouge)) return 'rouge';
	if (atteint(charge, disponible, seuils.orange)) return 'orange';
	return 'vert';
}

const ORDRE: Record<Couleur, number> = { vert: 0, orange: 1, rouge: 2 };

/** Calcule la jauge d'une tournée : charge la plus haute le long du trajet, couleur, ce qui manque. */
export function calculerJauge(e: EntreeJauge): Jauge {
	if (!Number.isInteger(e.arrets) || e.arrets < 0)
		throw new ChargeInvalide('nombre d’arrêts invalide');
	if (!(e.seuils.orange > 0 && e.seuils.orange <= e.seuils.rouge)) {
		throw new ChargeInvalide('seuils invalides : 0 < orange ≤ rouge');
	}
	const manques = new Set<string>();
	const comptees = e.charges.map((c) => {
		verifierTrajet(c, e.arrets);
		return compter(c, e, manques);
	});

	const profil: Jauge['profil'] = [];
	let hautV = { valeur: ZERO, point: 0, transit: ZERO };
	let hautP = { valeur: 0, point: 0, transit: 0 };
	for (let point = 0; point <= e.arrets; point++) {
		let v = ZERO;
		let p = 0;
		let vt = ZERO;
		let pt = 0;
		for (const c of comptees) {
			if (c.trajet.charge > point || c.trajet.depose <= point) continue;
			if (c.volume) {
				v = ajouter(v, c.volume);
				if (c.trajet.transit) vt = ajouter(vt, c.volume);
			}
			if (c.poids !== null) {
				p += c.poids;
				if (c.trajet.transit) pt += c.poids;
			}
		}
		profil.push({ point, volume: v, poidsGrammes: p });
		if (comparer(v, hautV.valeur) > 0) hautV = { valeur: v, point, transit: vt };
		if (p > hautP.valeur) hautP = { valeur: p, point, transit: pt };
	}

	const cap = e.capacite;
	if (comparer(cap.reserveVolume, ZERO) < 0 || cap.reservePoidsGrammes < 0) {
		throw new ChargeInvalide('une réserve ne peut pas être négative');
	}
	const dispoV = cap.volume ? soustraire(cap.volume, cap.reserveVolume) : null;
	const dispoP = cap.poidsGrammes !== null ? cap.poidsGrammes - cap.reservePoidsGrammes : null;
	if (dispoV && dispoV.n <= 0)
		manques.add('réserve du véhicule égale ou supérieure à sa capacité en volume');
	if (dispoP !== null && dispoP <= 0)
		manques.add('réserve du véhicule égale ou supérieure à sa charge utile');

	const volume: Mesure<Fraction> = {
		auPlusHaut: hautV.valeur,
		point: hautV.point,
		dontTransit: hautV.transit,
		disponible: dispoV,
		pourcentage: dispoV ? pourcentage(hautV.valeur, dispoV) : null,
		couleur: couleurDe(hautV.valeur, dispoV, e.seuils)
	};
	const dispoPF = dispoP !== null ? { n: dispoP, d: 1 } : null;
	const poids: Mesure<number> = {
		auPlusHaut: hautP.valeur,
		point: hautP.point,
		dontTransit: hautP.transit,
		disponible: dispoP,
		pourcentage: dispoPF ? pourcentage({ n: hautP.valeur, d: 1 }, dispoPF) : null,
		couleur: couleurDe({ n: hautP.valeur, d: 1 }, dispoPF, e.seuils)
	};
	const couleurs = [volume.couleur, poids.couleur].filter((c): c is Couleur => c !== null);
	const couleur = couleurs.length ? couleurs.reduce((a, b) => (ORDRE[b] > ORDRE[a] ? b : a)) : null;

	const colisNonComptes = comptees
		.filter((c) => c.volume === null || c.poids === null)
		.reduce((total, c) => total + c.colis, 0);
	return {
		volume,
		poids,
		couleur,
		reserve: { volume: cap.reserveVolume, poidsGrammes: cap.reservePoidsGrammes },
		incomplete: manques.size > 0,
		colisNonComptes,
		manques: [...manques].sort((a, b) => a.localeCompare(b, 'fr')),
		profil
	};
}

/** Phrase courte pour l'écran et l'API : « incomplète : 3 colis non comptés (P6 Laitue : caisse à préciser) ». */
export function texteIncomplete(j: Jauge): string | null {
	if (!j.incomplete) return null;
	const colis = j.colisNonComptes
		? `${j.colisNonComptes} colis non compté${j.colisNonComptes > 1 ? 's' : ''}`
		: 'des données manquent';
	return `incomplète : ${colis} (${j.manques.join(' ; ')})`;
}
