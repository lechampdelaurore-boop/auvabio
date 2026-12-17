import { describe, expect, it } from 'vitest';
import {
	campagneEntiere,
	moisDeLaCampagne,
	nomDeFichier,
	nombreCsv,
	planifieSurJours,
	raisonPeriodeInvalide,
	taux,
	venduSurJours,
	versCsv
} from './rapports';

describe('rapports : calculs (lot 10, RAP-02 à RAP-09)', () => {
	it('période : refus à l’envers, au-delà de 400 jours ; la campagne entière passe', () => {
		expect(raisonPeriodeInvalide('2026-12-20', '2026-12-10')).toBe(
			'la fin de la période est avant son début'
		);
		expect(raisonPeriodeInvalide('2026-01-01', '2027-03-31')).toBe('au plus 400 jours');
		expect(raisonPeriodeInvalide('2026-13-01', '2026-12-31')).toContain('AAAA-MM-JJ');
		const c = campagneEntiere(2026);
		expect(c).toEqual({ du: '2026-05-01', au: '2027-04-30' });
		expect(raisonPeriodeInvalide(c.du, c.au)).toBeNull();
	});

	it('mois de la campagne : mai = 1, décembre = 8, avril = 12 de l’année suivante', () => {
		expect(moisDeLaCampagne(2026, 1)).toEqual({ du: '2026-05-01', au: '2026-05-31' });
		expect(moisDeLaCampagne(2026, 8)).toEqual({ du: '2026-12-01', au: '2026-12-31' });
		expect(moisDeLaCampagne(2026, 10)).toEqual({ du: '2027-02-01', au: '2027-02-28' });
		expect(moisDeLaCampagne(2026, 12)).toEqual({ du: '2027-04-01', au: '2027-04-30' });
	});

	it('planifié et vendu répartis jour par jour', () => {
		const dec = Array(12).fill(0) as number[];
		dec[7] = 3100;
		const jours = ['2026-11-30', '2026-12-01', '2026-12-02'];
		expect(planifieSurJours(jours, new Map([[2026, dec]]))).toBeCloseTo(200, 6);
		expect(venduSurJours(jours, new Map([['2026-11-30', 70]]))).toBeCloseTo(30, 6);
	});

	it('taux arrondi, rien sur une base nulle', () => {
		expect(taux(1065.7, 2480)).toBe(43);
		expect(taux(5, 0)).toBeNull();
	});

	it('CSV : virgule décimale, point-virgule protégé, marque d’ordre des octets', () => {
		expect(nombreCsv(1065.714)).toBe('1065,7');
		expect(nombreCsv(2480)).toBe('2480');
		expect(nombreCsv(null)).toBe('');
		expect(
			versCsv(
				['A', 'B'],
				[
					['x;y', 1.25],
					['« z »', null]
				]
			)
		).toBe('\ufeffA;B\r\n"x;y";1,3\r\n« z »;\r\n');
		expect(nomDeFichier(['offres', '2026-12-14', 'Restauration collective'])).toBe(
			'offres-2026-12-14-restauration-collective.csv'
		);
	});
});
