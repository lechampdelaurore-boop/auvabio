import { describe, expect, it } from 'vitest';
import {
	ageDuLot,
	joursEcoules,
	proposerCharge,
	regleApplicable,
	seuilAtteint,
	texteAlerteAge,
	texteDeLaCharge,
	texteOutilDeVente
} from './regle-15-jours';

describe('règle des 15 jours (D-081)', () => {
	it('moins de 15 jours : la ferme porte la perte et a 7 jours pour récupérer ses colis', () => {
		expect(proposerCharge('2026-12-01', '2026-12-01')).toEqual({
			ageJours: 0,
			proposee: 'ferme',
			recuperableJusquAu: '2026-12-08'
		});
		expect(proposerCharge('2026-12-01', '2026-12-15')).toEqual({
			ageJours: 14,
			proposee: 'ferme',
			recuperableJusquAu: '2026-12-22'
		});
	});

	it('15 jours ou plus : l’association porte la perte, la ferme est payée ; le jour 15 compte pour l’association', () => {
		expect(proposerCharge('2026-12-01', '2026-12-16')).toEqual({
			ageJours: 15,
			proposee: 'association',
			recuperableJusquAu: null
		});
		expect(proposerCharge('2026-12-01', '2027-01-20').proposee).toBe('association');
	});

	it('compte en jours civils, à travers les mois, les années et les changements d’heure', () => {
		expect(joursEcoules('2026-12-25', '2027-01-08')).toBe(14);
		expect(joursEcoules('2026-03-20', '2026-04-04')).toBe(15);
		expect(joursEcoules('2026-10-20', '2026-11-04')).toBe(15);
		expect(joursEcoules('2028-02-20', '2028-03-06')).toBe(15);
		expect(proposerCharge('2026-12-25', '2027-01-08').recuperableJusquAu).toBe('2027-01-15');
	});

	it('refuse une sortie avant l’entrée et un jour mal écrit', () => {
		expect(() => proposerCharge('2026-12-10', '2026-12-09')).toThrow(RangeError);
		expect(() => joursEcoules('2026-02-30', '2026-03-01')).toThrow(RangeError);
	});

	it('ne s’applique qu’aux lots de courte durée', () => {
		expect(regleApplicable('courte_duree')).toBe(true);
		for (const t of ['longue_conservation', 'achat_revente', 'depot_vente', 'transit']) {
			expect(regleApplicable(t)).toBe(false);
		}
	});

	it('dit en clair qui porte la perte et quoi reporter dans l’outil de vente', () => {
		expect(texteDeLaCharge('ferme', '2026-12-22')).toBe(
			'à la charge de la ferme : colis non payés ; la ferme peut les récupérer jusqu’au 22/12/2026'
		);
		expect(texteDeLaCharge('association', null)).toBe(
			'à la charge de l’association : colis payés à la ferme'
		);
		expect(texteOutilDeVente('ferme')).toContain('prix à 0 €');
		expect(texteOutilDeVente('association')).toContain('+ 15 jours');
	});
});

describe('âge des lots et alertes J+12, J+15 (D-108)', () => {
	it('l’âge ne se compte que pour la courte durée', () => {
		expect(ageDuLot('courte_duree', '2026-12-01', '2026-12-13')).toBe(12);
		expect(ageDuLot('longue_conservation', '2026-12-01', '2026-12-13')).toBeNull();
	});
	it('seuils : rien avant J+12, J+12 de 12 à 14 jours, J+15 dès 15 jours', () => {
		expect(seuilAtteint(null)).toBeNull();
		expect(seuilAtteint(11)).toBeNull();
		expect(seuilAtteint(12)).toBe('j12');
		expect(seuilAtteint(14)).toBe('j12');
		expect(seuilAtteint(15)).toBe('j15');
		expect(seuilAtteint(40)).toBe('j15');
	});
	it('le message dit le jour du passage à l’association', () => {
		const lot = {
			numero: 'L-26-00001',
			produit: 'Carotte',
			ferme: 'Ferme fictive',
			entreLe: '2026-12-01',
			ageJours: 12,
			colis: 4
		};
		expect(texteAlerteAge('j12', lot)).toContain('Le 16/12/2026');
		expect(texteAlerteAge('j12', lot)).toContain('12 jours en stock');
		expect(texteAlerteAge('j15', { ...lot, ageJours: 15 })).toContain(
			'à la charge de l’association'
		);
	});
});
