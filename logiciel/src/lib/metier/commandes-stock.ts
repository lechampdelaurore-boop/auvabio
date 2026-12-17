// Commandes de stock aux fermes : règles sans base (modèle des données § 13, CST-01 à CST-13 ; D-122).
import { ajouterJours, instantDeParis, jourDeParis, jourDeSemaine, NOMS_JOURS } from './jours';

/** Valeurs de départ des réglages (CST-02, CST-04, CST-05), à confirmer (Q-059). */
export const JOURS_LIVRAISON_DEPART = [1, 4];
export const HORAIRES_DEPART =
	'Livraison du stock à la plateforme principale : le lundi ou le jeudi, entre 14 h et 17 h.';
export const HEURE_LIMITE_DEPART = '18:00';

/** Motifs d'une baisse (« Je livrerai une partie », CST-08 ; liste à confirmer, Q-059). */
export const MOTIFS_PARTIE = {
	recolte_faible: 'Récolte plus faible',
	qualite: 'Qualité insuffisante',
	erreur: 'Erreur de ma part',
	autre: 'Autre'
} as const;
export type MotifPartie = keyof typeof MOTIFS_PARTIE;
export const CODES_MOTIF_PARTIE = Object.keys(MOTIFS_PARTIE) as MotifPartie[];

export const LIBELLES_REPONSE = {
	livrerai: 'Je livrerai',
	partie: 'Je livrerai une partie',
	non: 'Je ne peux pas'
} as const;

export const COLIS_MAX = 10000;

/** « le lundi ou le jeudi » à partir des numéros de jour (1 = lundi). */
export function phraseJours(jours: number[]) {
	const noms = [...jours].sort((a, b) => a - b).map((j) => `le ${NOMS_JOURS[j - 1]}`);
	if (noms.length <= 1) return noms.join('');
	return `${noms.slice(0, -1).join(', ')} ou ${noms[noms.length - 1]}`;
}

/** Les jours de livraison du stock lus dans un réglage, ou ceux de départ si le réglage est absent ou faux. */
export function joursLivraison(valeur: unknown): number[] {
	if (
		Array.isArray(valeur) &&
		valeur.length > 0 &&
		valeur.every((j) => Number.isInteger(j) && j >= 1 && j <= 7)
	)
		return [...new Set(valeur as number[])].sort((a, b) => a - b);
	return JOURS_LIVRAISON_DEPART;
}

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function heureLimite(valeur: unknown) {
	return typeof valeur === 'string' && HEURE.test(valeur) ? valeur : HEURE_LIMITE_DEPART;
}

export function horaires(valeur: unknown) {
	return typeof valeur === 'string' && valeur.trim().length > 0 && valeur.length <= 500
		? valeur.trim()
		: HORAIRES_DEPART;
}

/**
 * Heure limite de réponse par défaut (CST-04) : le jour de l'envoi à l'heure du réglage, ou le lendemain à la même
 * heure si l'envoi a lieu après.
 */
export function limiteParDefaut(envoi: Date, heure: string) {
	const jour = jourDeParis(envoi);
	const memeJour = instantDeParis(jour, heure);
	return memeJour.getTime() > envoi.getTime()
		? memeJour
		: instantDeParis(ajouterJours(jour, 1), heure);
}

/** Pourquoi cette heure limite ne convient pas, ou null (CST-04). */
export function raisonLimiteInvalide(limite: Date, envoi: Date, jourLivraison: string) {
	if (limite.getTime() <= envoi.getTime()) return 'l’heure limite de réponse doit être à venir';
	if (limite.getTime() > instantDeParis(jourLivraison, '00:00').getTime())
		return 'l’heure limite tomberait le jour de la livraison : choisissez une heure limite plus tôt';
	return null;
}

/** Pourquoi ce jour ne convient pas comme jour de livraison du stock, ou null (CST-02). */
export function raisonJourInvalide(jour: string, aujourdhui: string, jours: number[]) {
	if (jour <= aujourdhui) return 'le jour de livraison doit être à venir';
	if (!jours.includes(jourDeSemaine(jour)))
		return `le stock se livre ${phraseJours(jours)} (réglage) : choisissez un de ces jours`;
	return null;
}

export interface LigneDemandeeFerme {
	produitId: string;
	colis: number;
}

/**
 * « Je livrerai une partie » (CST-08) : les quantités promises de chaque ligne de la ferme, à la baisse seulement.
 * Rend les promesses dans l'ordre des lignes demandées, ou lève un message clair.
 */
export function verifierPartie(
	demandees: LigneDemandeeFerme[],
	promises: { produitId: string; colis: number }[]
) {
	const parProduit = new Map<string, number>();
	for (const p of promises) {
		if (parProduit.has(p.produitId)) throw new Error('un produit est donné deux fois');
		if (!Number.isInteger(p.colis) || p.colis < 0)
			throw new Error('les quantités promises sont des nombres entiers de colis, 0 ou plus');
		parProduit.set(p.produitId, p.colis);
	}
	const demandeesIds = new Set(demandees.map((d) => d.produitId));
	for (const id of parProduit.keys()) {
		if (!demandeesIds.has(id))
			throw new Error(
				'on ne peut que baisser les produits commandés : pour autre chose, appelez la coordination'
			);
	}
	const resultat = demandees.map((d) => {
		const promis = parProduit.get(d.produitId) ?? d.colis;
		if (promis > d.colis)
			throw new Error(
				'on ne peut que baisser une quantité : pour livrer plus, appelez la coordination'
			);
		return { produit_id: d.produitId, demande: d.colis, promis };
	});
	if (!resultat.some((r) => r.promis < r.demande))
		throw new Error('aucune quantité n’est baissée : répondez « Je livrerai »');
	if (resultat.every((r) => r.promis === 0))
		throw new Error('rien à livrer : répondez « Je ne peux pas »');
	return resultat;
}
