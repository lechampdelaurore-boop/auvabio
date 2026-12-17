import { describe, expect, it } from 'vitest';
import {
	alerteJours,
	joursDeReleve,
	joursDepuis,
	prochainJourDeReleve,
	trouverLot,
	zonesParJour
} from './releve.js';

const Z1 = '11111111-1111-4111-8111-111111111111';
const Z2 = '22222222-2222-4222-8222-222222222222';

describe('réglages du relevé (INV-01, INV-02, INV-05)', () => {
	it('valeurs lues, ou valeurs de départ', () => {
		expect(joursDeReleve([5, 2, 2])).toEqual([2, 5]);
		expect(joursDeReleve([0, 8])).toEqual([2, 5]);
		expect(joursDeReleve(undefined)).toEqual([2, 5]);
		expect(alerteJours(30)).toBe(30);
		expect(alerteJours(0)).toBe(21);
		expect(alerteJours('30')).toBe(21);
		expect(zonesParJour({ 2: [Z1], 5: [Z2, 'pas-une-zone'], 9: [Z1] })).toEqual(
			new Map([
				[2, [Z1]],
				[5, [Z2]]
			])
		);
		expect(zonesParJour('tous').size).toBe(0);
	});
	it('prochain jour de relevé, jours depuis', () => {
		expect(prochainJourDeReleve('2026-12-16', [2, 5])).toBe('2026-12-18');
		expect(prochainJourDeReleve('2026-12-15', [2, 5])).toBe('2026-12-18');
		expect(prochainJourDeReleve('2026-12-18', [2, 5])).toBe('2026-12-22');
		expect(joursDepuis('2026-11-20', '2026-12-17')).toBe(27);
		expect(joursDepuis('2026-10-20', '2026-11-03')).toBe(14);
	});
});

describe('lot désigné par le code-barres ou le numéro (INV-07)', () => {
	const lots = [
		{ numero: 'L-26-00001', zone_id: Z1 },
		{ numero: 'L-26-00002', zone_id: Z1 },
		{ numero: 'L-26-00004', zone_id: Z2 }
	];
	it('numéro entier, derniers chiffres, autre zone, vide, inconnu, plusieurs', () => {
		expect(trouverLot('L-26-00002', Z1, lots)).toEqual({ cas: 'zone', lot: lots[1] });
		expect(trouverLot(' l-26-00002 ', Z1, lots)).toEqual({ cas: 'zone', lot: lots[1] });
		expect(trouverLot('2', Z1, lots)).toEqual({ cas: 'zone', lot: lots[1] });
		expect(trouverLot('4', Z1, lots)).toEqual({ cas: 'autre_zone', lot: lots[2] });
		expect(trouverLot('7', Z1, lots, ['L-26-00007'])).toEqual({
			cas: 'vide',
			numero: 'L-26-00007'
		});
		expect(trouverLot('99', Z1, lots)).toEqual({ cas: 'inconnu', saisie: '99' });
		expect(trouverLot('', Z1, lots).cas).toBe('inconnu');
		const plus = [...lots, { numero: 'L-26-00011', zone_id: Z1 }];
		expect(trouverLot('1', Z1, plus)).toEqual({ cas: 'plusieurs', saisie: '1' });
		expect(trouverLot('11', Z1, plus).cas).toBe('zone');
	});
});
