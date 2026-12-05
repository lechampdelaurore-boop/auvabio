import { describe, expect, it } from 'vitest';
import {
	ajouterJours,
	estUnJour,
	instantDeParis,
	jourDeSemaine,
	joursEntre,
	joursFeriesDeFrance,
	paques
} from './jours';

describe('jours du calendrier', () => {
	it('compte les jours et reconnaît le jour de la semaine', () => {
		expect(ajouterJours('2026-12-28', 7)).toBe('2027-01-04');
		expect(ajouterJours('2026-03-01', -1)).toBe('2026-02-28');
		expect(jourDeSemaine('2026-12-07')).toBe(1);
		expect(jourDeSemaine('2026-12-13')).toBe(7);
		expect(joursEntre('2026-12-30', '2027-01-02')).toEqual([
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02'
		]);
		expect(estUnJour('2026-02-30')).toBe(false);
		expect(estUnJour('2026-12-07')).toBe(true);
	});

	it('calcule l’instant à Paris, heure d’hiver et heure d’été', () => {
		expect(instantDeParis('2026-12-11', '10:00').toISOString()).toBe('2026-12-11T09:00:00.000Z');
		expect(instantDeParis('2026-07-14', '18:00:00').toISOString()).toBe('2026-07-14T16:00:00.000Z');
		// Le dimanche du passage à l'heure d'été (29/3/2026), 10 h est déjà à l'heure d'été.
		expect(instantDeParis('2026-03-29', '10:00').toISOString()).toBe('2026-03-29T08:00:00.000Z');
	});

	it('trouve Pâques et les onze jours fériés de France', () => {
		expect(paques(2026)).toBe('2026-04-05');
		expect(paques(2027)).toBe('2027-03-28');
		expect(paques(2038)).toBe('2038-04-25');
		const feries = joursFeriesDeFrance(2027);
		expect(feries).toHaveLength(11);
		expect(feries.map((f) => f.jour)).toEqual([
			'2027-01-01',
			'2027-03-29',
			'2027-05-01',
			'2027-05-06',
			'2027-05-08',
			'2027-05-17',
			'2027-07-14',
			'2027-08-15',
			'2027-11-01',
			'2027-11-11',
			'2027-12-25'
		]);
	});
});
