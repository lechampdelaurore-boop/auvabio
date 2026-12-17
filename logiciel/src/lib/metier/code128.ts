/**
 * Code-barres Code 128, jeu B (ETQ-03, D-130) : tout caractère imprimable ASCII (espace à « ~ »).
 * Sert à l'étiquette de lot : le code porte le numéro du lot tel qu'il est écrit (« L-26-00123 »).
 */

/** Largeurs barre, espace, barre… de chaque symbole (valeurs 0 à 106), d'après la norme ISO/IEC 15417. */
const MOTIFS = `
212222 222122 222221 121223 121322 131222 122213 122312 132212 221213
221312 231212 112232 122132 122231 113222 123122 123221 223211 221132
221231 213212 223112 312131 311222 321122 321221 312212 322112 322211
212123 212321 232121 111323 131123 131321 112313 132113 132311 211313
231113 231311 112133 112331 132131 113123 113321 133121 313121 211331
231131 213113 213311 213131 311123 311321 331121 312113 312311 332111
314111 221411 431111 111224 111422 121124 121421 141122 141221 112214
112412 122114 122411 142112 142211 241211 221114 413111 241112 134111
111242 121142 121241 114212 124112 124211 411212 421112 421211 212141
214121 412121 111143 111341 131141 114113 114311 411113 411311 113141
114131 311141 411131 211412 211214 211232 2331112
`
	.trim()
	.split(/\s+/);

const DEPART_B = 104;
const ARRET = 106;
/** Longueur au plus d'un texte codé : un numéro de lot est court. */
export const LONGUEUR_MAX_CODE128 = 40;
/** Marge blanche de chaque côté, en modules (ETQ-03 ; la norme en demande au moins 10). */
export const MARGE_CODE128 = 10;

export class TexteNonCodable extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'TexteNonCodable';
	}
}

/** Valeurs des symboles : départ B, un par caractère, contrôle (somme pondérée modulo 103), arrêt. */
export function symbolesCode128(texte: string): number[] {
	if (texte.length === 0) throw new TexteNonCodable('rien à coder');
	if (texte.length > LONGUEUR_MAX_CODE128) {
		throw new TexteNonCodable(`au plus ${LONGUEUR_MAX_CODE128} caractères`);
	}
	const valeurs: number[] = [];
	for (const c of texte) {
		const code = c.codePointAt(0) ?? 0;
		if (code < 32 || code > 126) {
			throw new TexteNonCodable(
				`caractère « ${c} » impossible à coder (lettres sans accent, chiffres, signes)`
			);
		}
		valeurs.push(code - 32);
	}
	const controle = valeurs.reduce((somme, v, i) => somme + v * (i + 1), DEPART_B) % 103;
	return [DEPART_B, ...valeurs, controle, ARRET];
}

/** Modules du code, sans marge : « 1 » pour une barre, « 0 » pour un espace, de gauche à droite. */
export function code128(texte: string): string {
	let modules = '';
	for (const s of symbolesCode128(texte)) {
		const motif = MOTIFS[s];
		for (let i = 0; i < motif.length; i++) {
			modules += (i % 2 === 0 ? '1' : '0').repeat(Number(motif[i]));
		}
	}
	return modules;
}

/** Barres à dessiner : position (en modules, marge comprise) et largeur de chaque barre noire. */
export function barresCode128(modules: string): { x: number; largeur: number }[] {
	const barres: { x: number; largeur: number }[] = [];
	for (let i = 0; i < modules.length;) {
		if (modules[i] !== '1') {
			i++;
			continue;
		}
		let j = i;
		while (modules[j] === '1') j++;
		barres.push({ x: MARGE_CODE128 + i, largeur: j - i });
		i = j;
	}
	return barres;
}
