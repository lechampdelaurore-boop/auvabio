import { describe, expect, it } from 'vitest';
import { dansLaPeriode, enVigueur, estJour, estJourDuMois } from './dates';

describe('réglages datés (LOG-06)', () => {
	const lignes = [
		{ valableDu: '2026-01-01', ordre: 1, valeur: 'a' },
		{ valableDu: '2026-12-10', ordre: 2, valeur: 'b' },
		{ valableDu: '2026-12-10', ordre: 3, valeur: 'c' }
	];

	it('prend la ligne la plus récente qui vaut déjà ; la dernière écrite départage un même jour', () => {
		expect(enVigueur(lignes, '2026-12-09')?.valeur).toBe('a');
		expect(enVigueur(lignes, '2026-12-10')?.valeur).toBe('c');
		expect(enVigueur(lignes, '2025-12-31')).toBeUndefined();
	});

	it('période qui revient chaque année, y compris à cheval sur le 31 décembre (F15-T17)', () => {
		const hiver = [
			{ mois: 11, jour: 1 },
			{ mois: 3, jour: 31 }
		] as const;
		expect(dansLaPeriode('2027-01-15', ...hiver)).toBe(true);
		expect(dansLaPeriode('2026-11-01', ...hiver)).toBe(true);
		expect(dansLaPeriode('2027-03-31', ...hiver)).toBe(true);
		expect(dansLaPeriode('2027-04-01', ...hiver)).toBe(false);
		expect(dansLaPeriode('2027-07-12', { mois: 4, jour: 1 }, { mois: 10, jour: 31 })).toBe(true);
	});

	it('vérifie les jours', () => {
		expect(estJour('2026-12-17')).toBe(true);
		expect(estJour('2026-02-30')).toBe(false);
		expect(estJourDuMois({ mois: 2, jour: 29 })).toBe(true);
		expect(estJourDuMois({ mois: 4, jour: 31 })).toBe(false);
	});
});
