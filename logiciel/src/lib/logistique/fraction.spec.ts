import { describe, expect, it } from 'vitest';
import {
	afficherFraction,
	ajouter,
	atteint,
	depasse,
	ecrireFraction,
	fois,
	fraction,
	FractionInvalide,
	lireFraction,
	pourcentage,
	somme
} from './fraction';

describe('fractions exactes de la jauge (LOG-04)', () => {
	it('réduit et garde le dénominateur positif', () => {
		expect(fraction(4, 6)).toEqual({ n: 2, d: 3 });
		expect(fraction(3, -6)).toEqual({ n: -1, d: 2 });
		expect(fraction(0, 5)).toEqual({ n: 0, d: 1 });
		expect(() => fraction(1, 0)).toThrow(FractionInvalide);
		expect(() => fraction(0.5, 1)).toThrow(FractionInvalide);
	});

	it('9 PB + 2 PH + 3 GB = 6 GH tout juste (F15-T14)', () => {
		const total = somme([
			fois(fraction(1, 3), 9),
			fois(fraction(1, 2), 2),
			fois(fraction(2, 3), 3)
		]);
		expect(total).toEqual({ n: 6, d: 1 });
		// Avec des nombres à virgule, colis après colis, le même compte ne tombe pas juste.
		let flottant = 0;
		for (const [part, n] of [
			[1 / 3, 9],
			[1 / 2, 2],
			[2 / 3, 3]
		] as const)
			for (let i = 0; i < n; i++) flottant += part;
		expect(flottant).not.toBe(6);
		let exact = fraction(0);
		for (const [part, n] of [
			[fraction(1, 3), 9],
			[fraction(1, 2), 2],
			[fraction(2, 3), 3]
		] as const)
			for (let i = 0; i < n; i++) exact = ajouter(exact, part);
		expect(exact).toEqual({ n: 6, d: 1 });
	});

	it('compare les seuils sans arrondi : 90 % pile est atteint, 100 % pile n’est pas dépassé', () => {
		expect(atteint(fraction(54), fraction(60), 90)).toBe(true);
		expect(atteint(fraction(539, 10), fraction(60), 90)).toBe(false);
		expect(depasse(fraction(60), fraction(60), 100)).toBe(false);
		expect(depasse(fraction(601, 10), fraction(60), 100)).toBe(true);
		expect(pourcentage(fraction(50), fraction(60))).toBe(83);
		expect(pourcentage(fraction(1), fraction(0))).toBeNull();
	});

	it('lit « 2/3 », « 1,5 », « 3 GB = 2 GH » et refuse le reste', () => {
		expect(lireFraction('2/3')).toEqual({ n: 2, d: 3 });
		expect(lireFraction(' 1,5 ')).toEqual({ n: 3, d: 2 });
		expect(lireFraction('3 GB = 2 GH')).toEqual({ n: 2, d: 3 });
		expect(lireFraction('2 PH = 1 GH')).toEqual({ n: 1, d: 2 });
		expect(lireFraction('6')).toEqual({ n: 6, d: 1 });
		for (const faux of ['', 'deux tiers', '0', '1/0', '-1', '2/3/4']) {
			expect(() => lireFraction(faux)).toThrow(FractionInvalide);
		}
	});

	it('écrit pour l’API et affiche au dixième, à la française', () => {
		expect(ecrireFraction(fraction(2, 3))).toBe('2/3');
		expect(ecrireFraction(fraction(6))).toBe('6');
		expect(afficherFraction(fraction(100, 3))).toBe('33,3');
		expect(afficherFraction(fraction(50))).toBe('50');
		expect(afficherFraction(ajouter(fraction(1, 2), fraction(1, 4)))).toBe('0,8');
	});
});
