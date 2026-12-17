// Rapports (lot 10, modèle des données § 17, D-128) : calculs sans base de données.
import { lundiDe } from './entrees';
import { ajouterJours, estUnJour, joursEntre } from './jours';

const enJours = (jour: string) => Date.parse(`${jour}T00:00:00Z`) / 86_400_000;
import { anneeDeCampagne, moisDeCampagne } from './planification';

/** Période la plus longue d'un rapport, en jours (RAP-02). */
export const PERIODE_MAX_JOURS = 400;

/** Motif de refus d'une période (RAP-02), ou null si elle convient. */
export function raisonPeriodeInvalide(du: string, au: string) {
	if (!estUnJour(du) || !estUnJour(au))
		return 'une période va d’un jour à un autre (« AAAA-MM-JJ »)';
	if (au < du) return 'la fin de la période est avant son début';
	if (enJours(au) - enJours(du) + 1 > PERIODE_MAX_JOURS)
		return `au plus ${PERIODE_MAX_JOURS} jours`;
	return null;
}

/** Les jours de la période, du premier au dernier. */
export const joursDeLaPeriode = (du: string, au: string) => joursEntre(du, au);

const joursDuMois = (jour: string) => {
	const [a, m] = jour.split('-').map(Number);
	return new Date(Date.UTC(a, m, 0)).getUTCDate();
};

/**
 * Planifié d'une période (RAP-04) : pour chaque jour, quantité du mois de la campagne de ce jour ÷ nombre de jours
 * du mois. `parCampagne` donne les douze quantités par année de départ de la campagne.
 */
export function planifieSurJours(jours: string[], parCampagne: Map<number, number[]>) {
	let somme = 0;
	for (const jour of jours) {
		const q = parCampagne.get(anneeDeCampagne(jour))?.[moisDeCampagne(jour) - 1] ?? 0;
		somme += q / joursDuMois(jour);
	}
	return somme;
}

/** Vendu d'une période (RAP-06) : pour chaque jour, ventes de sa semaine ÷ 7 ; `parLundi` : ventes par lundi. */
export function venduSurJours(jours: string[], parLundi: Map<string, number>) {
	let somme = 0;
	for (const jour of jours) somme += (parLundi.get(lundiDe(jour)) ?? 0) / 7;
	return somme;
}

/** Taux en pour cent arrondi (RAP-07) ; null si la base est nulle. */
export const taux = (part: number, base: number) =>
	base > 0 ? Math.round((part / base) * 100) : null;

/** Mois de la campagne d'une année de départ (1 = mai … 12 = avril) : premier et dernier jour. */
export function moisDeLaCampagne(annee: number, mois: number) {
	const m = ((mois + 3) % 12) + 1;
	const a = mois <= 8 ? annee : annee + 1;
	const du = `${a}-${String(m).padStart(2, '0')}-01`;
	return { du, au: ajouterJours(du, joursDuMois(du) - 1) };
}

/** Campagne entière d'une année de départ : du 1er mai au 30 avril. */
export const campagneEntiere = (annee: number) => ({
	du: `${annee}-05-01`,
	au: `${annee + 1}-04-30`
});

// ——— CSV (RAP-09) ———

/** Nombre au dixième, virgule décimale, sans séparateur de milliers ; vide si null. */
export function nombreCsv(n: number | null | undefined) {
	if (n === null || n === undefined || !Number.isFinite(n)) return '';
	return String(Math.round(n * 10) / 10).replace('.', ',');
}

const champCsv = (v: string | number | null | undefined) => {
	const s = typeof v === 'number' ? nombreCsv(v) : (v ?? '');
	return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Fichier CSV : marque d'ordre des octets, séparateur point-virgule, fin de ligne CRLF. */
export function versCsv(entetes: string[], lignes: (string | number | null | undefined)[][]) {
	return (
		'\ufeff' + [entetes, ...lignes].map((l) => l.map(champCsv).join(';')).join('\r\n') + '\r\n'
	);
}

/** Nom de fichier sûr : minuscules, sans accents, tirets. */
export const nomDeFichier = (morceaux: string[]) =>
	morceaux
		.join('-')
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '') + '.csv';
