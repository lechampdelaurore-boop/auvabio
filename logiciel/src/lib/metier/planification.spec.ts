import { describe, expect, it } from 'vitest';
import {
	anneeDeCampagne,
	attribueDuLot,
	equivalentColis,
	etatDesParts,
	moisDeCampagne,
	moisEtAnnee,
	planifieDuLot,
	raisonPourcentageInvalide,
	texteAlea,
	textePart,
	texteQuantite,
	uniteParColis
} from './planification';

describe('planification par lots (PLA-01 à PLA-12)', () => {
	it('campagne de mai à avril', () => {
		expect(anneeDeCampagne('2026-09-07')).toBe(2026);
		expect(anneeDeCampagne('2027-04-30')).toBe(2026);
		expect(anneeDeCampagne('2027-05-01')).toBe(2027);
		expect(moisDeCampagne('2027-05-15')).toBe(1);
		expect(moisDeCampagne('2028-01-10')).toBe(9);
		expect(moisDeCampagne('2028-04-01')).toBe(12);
		expect(moisEtAnnee(2027, 1)).toBe('mai 2027');
		expect(moisEtAnnee(2027, 9)).toBe('janvier 2028');
	});

	it('planification calculée à partir de la part, arrondie', () => {
		const lot = { quantiteMois: 250, moisDebut: 6, moisFin: 10 };
		expect(planifieDuLot(lot, 50)).toEqual([0, 0, 0, 0, 0, 125, 125, 125, 125, 125, 0, 0]);
		expect(planifieDuLot(lot, 75)[5]).toBe(188);
		expect(attribueDuLot(lot, 175)[5]).toBe(250);
	});

	it('équivalent en colis seulement avec un conditionnement de référence (F04-T07)', () => {
		const kg = uniteParColis('kg', { poidsNetGrammes: 10_000, unitesParColis: null });
		expect(kg).toBe(10);
		expect(texteQuantite(500, 'kg', kg)).toBe('500 kg (environ 50 colis)');
		expect(texteQuantite(500, 'kg', null)).toBe('500 kg');
		const pieces = uniteParColis('piece', { poidsNetGrammes: 4800, unitesParColis: 12 });
		expect(equivalentColis(480, pieces)).toBe(40);
		expect(uniteParColis('piece', { poidsNetGrammes: 10_000, unitesParColis: null })).toBeNull();
		expect(texteQuantite(1200, 'piece', null)).toBe('1 200 pièces');
	});

	it('parts et somme au-dessus de 100 % signalée', () => {
		expect([25, 50, 75, 100, 40].map(textePart)).toEqual(['¼', '½', '¾', 'lot entier', '40 %']);
		expect(etatDesParts([{ part: 50 }, { part: 50 }, { part: 75 }])).toEqual({
			somme: 175,
			plusQueLeLot: true,
			reste: 0
		});
	});

	it('aléa : pourcentage et texte', () => {
		expect(raisonPourcentageInvalide('moins', 150)).toBe('en moins, 100 % au plus');
		expect(raisonPourcentageInvalide('plus', 150)).toBeNull();
		expect(
			texteAlea({ produit: 'Carotte', sens: 'plus', pourcentage: null, mois: null, motif: 'autre' })
		).toBe('Carotte, plus que planifié (autre)');
	});
});
