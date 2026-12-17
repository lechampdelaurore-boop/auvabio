// Relevé d'inventaire du bâtiment (lot 9, D-125 ; modèle des données § 16) : réglages lus avec leur valeur de
// départ, jours de relevé, retard d'une zone, et lot désigné par un code-barres ou un numéro tapé.
import { ajouterJours, jourDeSemaine } from './jours';

export const JOURS_RELEVE_DEPART = [2, 5];
export const ALERTE_JOURS_DEPART = 21;
export const JOURS_RELEVES_MONTRES = 14;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** INV-01 : jours de la semaine (1 = lundi … 7 = dimanche) ; un réglage illisible donne mardi et vendredi. */
export function joursDeReleve(valeur: unknown): number[] {
	if (
		Array.isArray(valeur) &&
		valeur.length > 0 &&
		valeur.every((j) => Number.isInteger(j) && j >= 1 && j <= 7)
	)
		return [...new Set(valeur as number[])].sort((a, b) => a - b);
	return JOURS_RELEVE_DEPART;
}

/** INV-02 : pour chaque jour, les zones à relever ; un jour absent ou illisible : toutes les zones. */
export function zonesParJour(valeur: unknown): Map<number, string[]> {
	const m = new Map<number, string[]>();
	if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) return m;
	for (const [cle, ids] of Object.entries(valeur)) {
		const jour = Number(cle);
		if (!Number.isInteger(jour) || jour < 1 || jour > 7) continue;
		if (!Array.isArray(ids)) continue;
		const valides = ids.filter((i): i is string => typeof i === 'string' && UUID.test(i));
		if (valides.length)
			m.set(
				jour,
				valides.map((i) => i.toLowerCase())
			);
	}
	return m;
}

/** INV-05 : délai d'alerte en jours, de 1 à 365 ; illisible : 21. */
export function alerteJours(valeur: unknown) {
	return Number.isInteger(valeur) && (valeur as number) >= 1 && (valeur as number) <= 365
		? (valeur as number)
		: ALERTE_JOURS_DEPART;
}

/** Le premier jour de relevé après `jour` (jamais `jour` lui-même). */
export function prochainJourDeReleve(jour: string, jours: number[]) {
	for (let i = 1; i <= 7; i++) {
		const j = ajouterJours(jour, i);
		if (jours.includes(jourDeSemaine(j))) return j;
	}
	return null;
}

/** Nombre de jours civils de `du` à `au` (AAAA-MM-JJ). */
export function joursDepuis(du: string, au: string) {
	return Math.round((Date.parse(`${au}T12:00:00Z`) - Date.parse(`${du}T12:00:00Z`)) / 86_400_000);
}

export type LotTrouve<L> =
	| { cas: 'zone'; lot: L }
	| { cas: 'autre_zone'; lot: L }
	| { cas: 'vide'; numero: string }
	| { cas: 'plusieurs'; saisie: string }
	| { cas: 'inconnu'; saisie: string };

/**
 * INV-07 : le lot désigné par un code-barres lu ou un numéro tapé (entier, ou ses derniers chiffres s'ils
 * désignent un seul lot). `lots` : les lots non vides, toutes zones ; `vides` : les numéros des lots vides.
 */
export function trouverLot<L extends { numero: string; zone_id: string | null }>(
	saisie: string,
	zoneId: string,
	lots: L[],
	vides: string[] = []
): LotTrouve<L> {
	const texte = saisie.trim().toUpperCase();
	if (!texte) return { cas: 'inconnu', saisie };
	const exact = lots.find((l) => l.numero.toUpperCase() === texte);
	const candidats = exact
		? [exact]
		: /^\d+$/.test(texte)
			? lots.filter((l) => l.numero.endsWith(texte))
			: [];
	if (candidats.length > 1) return { cas: 'plusieurs', saisie: texte };
	if (candidats.length === 1)
		return candidats[0].zone_id === zoneId
			? { cas: 'zone', lot: candidats[0] }
			: { cas: 'autre_zone', lot: candidats[0] };
	const vide = vides.find(
		(n) => n.toUpperCase() === texte || (/^\d+$/.test(texte) && n.endsWith(texte))
	);
	return vide ? { cas: 'vide', numero: vide } : { cas: 'inconnu', saisie: texte };
}
