import { describe, expect, it } from 'vitest';
import { barresCode128, code128, MARGE_CODE128, symbolesCode128, TexteNonCodable } from './code128';

describe('Code 128, jeu B (ETQ-03)', () => {
	it('S11-04 : départ B, dix caractères, contrôle 1 (somme 1 031 modulo 103), arrêt', () => {
		expect(symbolesCode128('L-26-00001')).toEqual([
			104, 44, 13, 18, 22, 13, 16, 16, 16, 16, 17, 1, 106
		]);
	});

	it('S11-04 : 145 modules, commence par le départ B et finit par l’arrêt', () => {
		const m = code128('L-26-00001');
		expect(m).toHaveLength(145);
		expect(m.startsWith('11010010000')).toBe(true);
		expect(m.endsWith('1100011101011')).toBe(true);
	});

	it('donne les mêmes barres qu’une bibliothèque de référence (python-barcode, jeu B)', () => {
		expect(code128('AB-cd 1x')).toBe(
			'110100100001010001100010001011000100110111001000010110010000100110110110011001001110011011110010010111011001001100011101011'
		);
		expect(code128('Hello ~ 9')).toBe(
			'11010010000110001010001011001000011001010000110010100001000111101011011001100100010111101101100110011100101100110001101101100011101011'
		);
	});

	it('refuse un texte vide, trop long ou avec un caractère hors du jeu B', () => {
		expect(() => code128('')).toThrow(TexteNonCodable);
		expect(() => code128('L'.repeat(41))).toThrow(TexteNonCodable);
		expect(() => code128('Lé-1')).toThrow(/« é »/);
	});

	it('dessine une barre par suite de « 1 », décalée de la marge blanche', () => {
		expect(barresCode128('1101001')).toEqual([
			{ x: MARGE_CODE128, largeur: 2 },
			{ x: MARGE_CODE128 + 3, largeur: 1 },
			{ x: MARGE_CODE128 + 6, largeur: 1 }
		]);
		const m = code128('L-26-00001');
		const noirs = barresCode128(m).reduce((n, b) => n + b.largeur, 0);
		expect(noirs).toBe([...m].filter((c) => c === '1').length);
	});
});
