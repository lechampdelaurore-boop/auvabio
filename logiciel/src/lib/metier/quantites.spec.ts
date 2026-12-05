import { describe, expect, it } from 'vitest';
import { formaterKilos, formaterQuantite, QuantiteInvalide } from './quantites';

describe('formaterQuantite (M-05, F01-T04)', () => {
	it('S1-03 : 23 kg d’un produit à 10 kg par colis donnent « 2 colis + 3 kg »', () => {
		expect(formaterQuantite(23_000, 10_000)).toBe('2 colis + 3 kg');
	});

	it('un poids rond donne seulement des colis', () => {
		expect(formaterQuantite(40_000, 10_000)).toBe('4 colis');
	});

	it('moins d’un colis donne seulement des kilos', () => {
		expect(formaterQuantite(2_500, 5_000)).toBe('2,5 kg');
	});

	it('zéro donne « 0 colis »', () => {
		expect(formaterQuantite(0, 10_000)).toBe('0 colis');
	});

	it('refuse un poids à virgule, négatif, ou un poids par colis nul', () => {
		expect(() => formaterQuantite(1.5, 10_000)).toThrow(QuantiteInvalide);
		expect(() => formaterQuantite(-1, 10_000)).toThrow(QuantiteInvalide);
		expect(() => formaterQuantite(1_000, 0)).toThrow(QuantiteInvalide);
	});
});

describe('formaterKilos', () => {
	it('écrit les grammes en kilos à la française', () => {
		expect(formaterKilos(9_600)).toBe('9,6 kg');
		expect(formaterKilos(4_800)).toBe('4,8 kg');
		expect(formaterKilos(1_050)).toBe('1,05 kg');
		expect(formaterKilos(3_000)).toBe('3 kg');
	});
});
