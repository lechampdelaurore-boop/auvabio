// Fractions exactes pour la jauge des camions (modèle des données § 10, LOG-04 ; D-089, D-107).
// Un volume se compte en équivalent caisse GH : GB = 2/3, PH = 1/2, PB = 1/3. Avec des nombres à virgule,
// 9 PB + 2 PH + 3 GB ne feraient pas tout à fait 6 GH ; avec des fractions d'entiers, si (F15-T14).
// Ce dossier « logistique » est le cœur de calcul du lot 14 : ni base de données, ni écran (D-091).

export interface Fraction {
	/** Numérateur, entier (signé). */
	readonly n: number;
	/** Dénominateur, entier strictement positif. */
	readonly d: number;
}

export class FractionInvalide extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FractionInvalide';
	}
}

const pgcd = (a: number, b: number): number => {
	a = Math.abs(a);
	b = Math.abs(b);
	while (b) [a, b] = [b, a % b];
	return a || 1;
};

function verifier(valeur: number, nom: string) {
	if (!Number.isSafeInteger(valeur))
		throw new FractionInvalide(`${nom} doit être un nombre entier.`);
}

/** Fraction réduite, dénominateur positif. */
export function fraction(n: number, d = 1): Fraction {
	verifier(n, 'Le numérateur');
	verifier(d, 'Le dénominateur');
	if (d === 0) throw new FractionInvalide('Le dénominateur ne peut pas être nul.');
	const signe = d < 0 ? -1 : 1;
	const g = pgcd(n, d);
	return { n: (signe * n) / g, d: (signe * d) / g };
}

export const ZERO = fraction(0);
export const UN = fraction(1);

export const ajouter = (a: Fraction, b: Fraction) => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
export const soustraire = (a: Fraction, b: Fraction) => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
export const multiplier = (a: Fraction, b: Fraction) => fraction(a.n * b.n, a.d * b.d);
export const fois = (a: Fraction, entier: number) => multiplier(a, fraction(entier));
export const somme = (valeurs: Iterable<Fraction>) => {
	let total = ZERO;
	for (const v of valeurs) total = ajouter(total, v);
	return total;
};

/** Négatif si a < b, nul si égales, positif si a > b. */
export const comparer = (a: Fraction, b: Fraction) => Math.sign(a.n * b.d - b.n * a.d);
export const egales = (a: Fraction, b: Fraction) => comparer(a, b) === 0;
export const plusGrande = (a: Fraction, b: Fraction) => (comparer(a, b) >= 0 ? a : b);
export const estPositive = (a: Fraction) => a.n > 0;

/**
 * Pourcentage a / b arrondi à l'entier le plus proche, pour l'affichage seulement ; null si b n'est pas positif.
 * Les seuils de couleur se comparent, eux, sans arrondi (voir `atteint`).
 */
export function pourcentage(a: Fraction, b: Fraction): number | null {
	if (b.n <= 0) return null;
	const q = multiplier(fraction(a.n * 100, a.d), fraction(b.d, b.n));
	return Math.round(q.n / q.d);
}

/** Vrai si a / b vaut au moins seuil % (comparaison exacte). */
export const atteint = (a: Fraction, b: Fraction, seuil: number) =>
	b.n > 0 && comparer(fraction(a.n * 100, a.d), fois(b, seuil)) >= 0;

/** Vrai si a / b dépasse strictement seuil % (comparaison exacte). */
export const depasse = (a: Fraction, b: Fraction, seuil: number) =>
	b.n > 0 && comparer(fraction(a.n * 100, a.d), fois(b, seuil)) > 0;

/** « 2/3 », « 6 », « 3 GB = 2 GH » lu comme 2/3 ; refuse tout le reste. Le nombre doit être positif. */
export function lireFraction(texte: string): Fraction {
	const propre = texte.trim().replace(/\s+/g, ' ');
	const egalite = /^(\d{1,4}) ?[A-Z0-9]{1,6} ?= ?(\d{1,4}) ?GH$/i.exec(propre);
	if (egalite) return verifierPositive(fraction(Number(egalite[2]), Number(egalite[1])), texte);
	const simple = /^(\d{1,6})(?: ?\/ ?(\d{1,6}))?$/.exec(propre);
	if (simple) return verifierPositive(fraction(Number(simple[1]), Number(simple[2] ?? 1)), texte);
	const decimal = /^(\d{1,6})[.,](\d{1,3})$/.exec(propre);
	if (decimal) {
		const d = 10 ** decimal[2].length;
		return verifierPositive(fraction(Number(decimal[1]) * d + Number(decimal[2]), d), texte);
	}
	throw new FractionInvalide(
		`« ${texte} » n’est pas une quantité en équivalent GH (ex. : 2/3, 1,5, 3 GB = 2 GH).`
	);
}

function verifierPositive(f: Fraction, texte: string) {
	if (f.n <= 0) throw new FractionInvalide(`« ${texte} » doit être plus grand que zéro.`);
	return f;
}

/** Écrit une fraction pour l'API : « 2/3 », « 6 ». */
export const ecrireFraction = (f: Fraction) => (f.d === 1 ? `${f.n}` : `${f.n}/${f.d}`);

/** Affichage à l'écran, arrondi au dixième, à la française : « 50 », « 33,3 ». */
export function afficherFraction(f: Fraction): string {
	const dixiemes = Math.round((f.n * 10) / f.d);
	const entier = Math.trunc(dixiemes / 10);
	const reste = Math.abs(dixiemes % 10);
	const signe = dixiemes < 0 && entier === 0 ? '-' : '';
	return reste === 0 ? `${signe}${entier}` : `${signe}${entier},${reste}`;
}
