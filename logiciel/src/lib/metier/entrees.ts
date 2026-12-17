// Aide aux entrées en stock (lot 10 bis, modèle des données § 15, D-124) : calculs sans base de données.
import { ajouterJours, instantDeParis, jourDeSemaine } from './jours';
import { anneeDeCampagne, moisDeCampagne } from './planification';

export const COLIS_VENTE_MAX = 100_000;
export const MINIMUM_MAX = 10_000;
export const SEMAINES_MOYENNE_DEFAUT = 3;

/** Lundi de la semaine qui contient le jour (ENT-01). */
export const lundiDe = (jour: string) => ajouterJours(jour, 1 - jourDeSemaine(jour));

export const estUnLundi = (jour: string) => jourDeSemaine(jour) === 1;

/** Les sept jours de la semaine d'un lundi. */
export const joursDeLaSemaine = (lundi: string) =>
	Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));

/** Les n lundis qui précèdent, du plus ancien au plus récent (ENT-05). */
export const semainesPrecedentes = (lundi: string, n: number) =>
	Array.from({ length: n }, (_, i) => ajouterJours(lundi, -7 * (n - i)));

const joursDuMois = (jour: string) => {
	const [a, m] = jour.split('-').map(Number);
	return new Date(Date.UTC(a, m, 0)).getUTCDate();
};

/**
 * Planifié d'une semaine (ENT-09), dans l'unité du produit planifiable : pour chaque jour, quantité du mois de la
 * campagne de ce jour ÷ nombre de jours du mois. `parCampagne` donne les douze quantités par année de départ.
 */
export function planifieDeLaSemaine(lundi: string, parCampagne: Map<number, number[]>) {
	let somme = 0;
	for (const jour of joursDeLaSemaine(lundi)) {
		const q = parCampagne.get(anneeDeCampagne(jour))?.[moisDeCampagne(jour) - 1] ?? 0;
		somme += q / joursDuMois(jour);
	}
	return somme;
}

/** Ventes prévues (ENT-05) : moyenne arrondie ; null si aucune des semaines n'a de ventes saisies. */
export function ventesPrevues(ventes: (number | null)[]) {
	if (ventes.length === 0 || ventes.every((v) => v === null)) return null;
	return Math.round(ventes.reduce<number>((s, v) => s + (v ?? 0), 0) / ventes.length);
}

/**
 * Partage au prorata des restes (ENT-10) : à faire entrer = min(besoin, somme des restes), en colis entiers ;
 * le reliquat va au plus grand reste fractionnaire (à égalité, dans l'ordre donné), jamais au-delà du reste.
 */
export function partager(besoin: number, restes: number[]) {
	const capacite = restes.reduce((s, r) => s + r, 0);
	const aFaire = Math.min(Math.max(0, besoin), capacite);
	if (aFaire === 0) return restes.map(() => 0);
	const exacts = restes.map((r) => (aFaire * r) / capacite);
	const parts = exacts.map(Math.floor);
	let reliquat = aFaire - parts.reduce((s, v) => s + v, 0);
	const ordre = exacts
		.map((e, i) => ({ i, f: e - parts[i] }))
		.sort((a, b) => b.f - a.f || a.i - b.i);
	for (const { i } of ordre) {
		if (reliquat === 0) break;
		if (parts[i] < restes[i]) {
			parts[i]++;
			reliquat--;
		}
	}
	return parts;
}

/** Facteur qui convertit un colis d'un conditionnement en colis du conditionnement de référence (ENT-02). */
export function facteurVersReference(parColis: number | null, parColisReference: number | null) {
	if (!parColis || !parColisReference) return null;
	return parColis / parColisReference;
}

/** Arrondi au dixième, pour garder lisibles les conversions (½ colis de 10 kg). */
export const arrondi = (n: number) => Math.round(n * 10) / 10;

/** Ventes incomplètes (ENT-04) : connues jusqu'à un instant antérieur à la fin de la semaine (dimanche soir). */
export function ventesIncompletes(aJourAu: Date, lundi: string) {
	return aJourAu.getTime() < instantDeParis(ajouterJours(lundi, 7), '00:00').getTime();
}

export const ETATS_PRODUIT = ['a_faire_entrer', 'risque', 'couvert', 'ventes_non_saisies'] as const;
export type EtatProduit = (typeof ETATS_PRODUIT)[number];

export function etatDuProduit(p: {
	prevues: number | null;
	besoin: number;
	manque: number;
}): EtatProduit {
	if (p.prevues === null) return 'ventes_non_saisies';
	if (p.manque > 0) return 'risque';
	if (p.besoin > 0) return 'a_faire_entrer';
	return 'couvert';
}

export function texteEtat(p: { etat: EtatProduit; besoin: number; manque: number }) {
	if (p.etat === 'ventes_non_saisies') return 'ventes non saisies';
	if (p.etat === 'risque') return `risque de rupture : manque ${p.manque}`;
	if (p.etat === 'a_faire_entrer') return `à faire entrer : ${p.besoin}`;
	return 'couvert';
}
