import { describe, expect, it } from 'vitest';
import {
	heureLimite,
	horaires,
	HORAIRES_DEPART,
	joursLivraison,
	limiteParDefaut,
	phraseJours,
	raisonJourInvalide,
	raisonLimiteInvalide,
	verifierPartie
} from './commandes-stock';
import { instantDeParis } from './jours';

describe('commandes de stock : règles sans base (CST)', () => {
	it('jours de livraison : réglage ou départ (CST-02)', () => {
		expect(joursLivraison(undefined)).toEqual([1, 4]);
		expect(joursLivraison([4, 1, 4])).toEqual([1, 4]);
		expect(joursLivraison([0, 9])).toEqual([1, 4]);
		expect(phraseJours([1, 4])).toBe('le lundi ou le jeudi');
		expect(phraseJours([1, 3, 5])).toBe('le lundi, le mercredi ou le vendredi');
	});

	it('S08-02 : un mercredi est refusé, un lundi à venir passe', () => {
		expect(raisonJourInvalide('2026-12-16', '2026-12-10', [1, 4])).toBe(
			'le stock se livre le lundi ou le jeudi (réglage) : choisissez un de ces jours'
		);
		expect(raisonJourInvalide('2026-12-14', '2026-12-10', [1, 4])).toBeNull();
		expect(raisonJourInvalide('2026-12-10', '2026-12-10', [1, 4])).toBe(
			'le jour de livraison doit être à venir'
		);
	});

	it('S08-04 et S08-05 : heure limite le jour de l’envoi, ou le lendemain après l’heure', () => {
		expect(limiteParDefaut(instantDeParis('2026-12-10', '09:00'), '18:00')).toEqual(
			instantDeParis('2026-12-10', '18:00')
		);
		expect(limiteParDefaut(instantDeParis('2026-12-10', '19:00'), '18:00')).toEqual(
			instantDeParis('2026-12-11', '18:00')
		);
	});

	it('S08-06 : une heure limite le jour de la livraison est refusée', () => {
		const envoi = instantDeParis('2026-12-13', '19:00');
		expect(raisonLimiteInvalide(limiteParDefaut(envoi, '18:00'), envoi, '2026-12-14')).toMatch(
			/le jour de la livraison/
		);
		expect(
			raisonLimiteInvalide(instantDeParis('2026-12-13', '21:00'), envoi, '2026-12-14')
		).toBeNull();
		expect(raisonLimiteInvalide(instantDeParis('2026-12-13', '18:00'), envoi, '2026-12-14')).toBe(
			'l’heure limite de réponse doit être à venir'
		);
	});

	it('réglages faux : valeurs de départ', () => {
		expect(heureLimite('25:00')).toBe('18:00');
		expect(heureLimite('17:30')).toBe('17:30');
		expect(horaires('')).toBe(HORAIRES_DEPART);
	});

	it('S08-11 et S08-12 : « Je livrerai une partie » à la baisse seulement', () => {
		const demandees = [{ produitId: 'p3', colis: 2 }];
		expect(verifierPartie(demandees, [{ produitId: 'p3', colis: 1 }])).toEqual([
			{ produit_id: 'p3', demande: 2, promis: 1 }
		]);
		expect(() => verifierPartie(demandees, [{ produitId: 'p3', colis: 3 }])).toThrow(
			/que baisser une quantité/
		);
		expect(() => verifierPartie(demandees, [{ produitId: 'p1', colis: 1 }])).toThrow(
			/que baisser les produits commandés/
		);
		expect(() => verifierPartie(demandees, [{ produitId: 'p3', colis: 2 }])).toThrow(
			/répondez « Je livrerai »/
		);
		expect(() => verifierPartie(demandees, [{ produitId: 'p3', colis: 0 }])).toThrow(
			/répondez « Je ne peux pas »/
		);
		const deux = [
			{ produitId: 'p1', colis: 4 },
			{ produitId: 'p3', colis: 2 }
		];
		expect(verifierPartie(deux, [{ produitId: 'p1', colis: 0 }])).toEqual([
			{ produit_id: 'p1', demande: 4, promis: 0 },
			{ produit_id: 'p3', demande: 2, promis: 2 }
		]);
	});
});
