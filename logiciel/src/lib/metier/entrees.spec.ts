import { describe, expect, it } from 'vitest';
import {
	estUnLundi,
	etatDuProduit,
	facteurVersReference,
	lundiDe,
	partager,
	planifieDeLaSemaine,
	semainesPrecedentes,
	texteEtat,
	ventesIncompletes,
	ventesPrevues
} from './entrees.js';
import { instantDeParis } from './jours.js';

describe('semaines', () => {
	it('lundi de la semaine, lundis précédents', () => {
		expect(lundiDe('2026-12-17')).toBe('2026-12-14');
		expect(lundiDe('2026-12-20')).toBe('2026-12-14');
		expect(lundiDe('2026-12-14')).toBe('2026-12-14');
		expect(estUnLundi('2026-12-15')).toBe(false);
		expect(semainesPrecedentes('2026-12-14', 3)).toEqual([
			'2026-11-23',
			'2026-11-30',
			'2026-12-07'
		]);
	});
});

describe('ventes prévues (ENT-05)', () => {
	it('moyenne arrondie, semaine vide comptée 0, rien si aucune vente', () => {
		expect(ventesPrevues([62, 66, 50])).toBe(59);
		expect(ventesPrevues([10, null, 5])).toBe(5);
		expect(ventesPrevues([null, null, null])).toBeNull();
		expect(ventesPrevues([])).toBeNull();
	});
	it('incomplètes tant que la mise à jour précède le lundi suivant 0 h', () => {
		expect(ventesIncompletes(instantDeParis('2026-12-11', '09:20'), '2026-12-07')).toBe(true);
		expect(ventesIncompletes(instantDeParis('2026-12-14', '00:00'), '2026-12-07')).toBe(false);
	});
});

describe('planifié de la semaine (ENT-09)', () => {
	it('chaque jour vaut la quantité du mois ÷ jours du mois, campagne par campagne', () => {
		const q = Array<number>(12).fill(0);
		q[7] = 310; // décembre : mois 8 d'une campagne qui part en mai
		expect(planifieDeLaSemaine('2026-12-14', new Map([[2026, q]]))).toBeCloseTo(70);
		// Semaine à cheval sur deux mois : 4 jours de décembre, 3 de janvier.
		const r = Array<number>(12).fill(0);
		r[7] = 310;
		r[8] = 620;
		expect(planifieDeLaSemaine('2026-12-28', new Map([[2026, r]]))).toBeCloseTo(4 * 10 + 3 * 20);
		expect(planifieDeLaSemaine('2026-12-14', new Map())).toBe(0);
	});
});

describe('partage au prorata des restes (ENT-10)', () => {
	it('colis entiers, reliquat au plus grand reste fractionnaire, jamais au-delà du reste', () => {
		expect(partager(18, [10, 10, 16])).toEqual([5, 5, 8]);
		expect(partager(4, [3, 4])).toEqual([2, 2]);
		expect(partager(50, [3, 4])).toEqual([3, 4]);
		expect(partager(0, [3, 4])).toEqual([0, 0]);
		expect(partager(-2, [3, 4])).toEqual([0, 0]);
		expect(partager(1, [1, 1])).toEqual([1, 0]);
		expect(partager(5, [])).toEqual([]);
	});
});

describe('conversion et état', () => {
	it('facteur vers le colis de référence', () => {
		expect(facteurVersReference(5, 10)).toBe(0.5);
		expect(facteurVersReference(null, 10)).toBeNull();
		expect(facteurVersReference(5, null)).toBeNull();
	});
	it('état et texte', () => {
		expect(etatDuProduit({ prevues: null, besoin: 0, manque: 0 })).toBe('ventes_non_saisies');
		expect(etatDuProduit({ prevues: 36, besoin: 35, manque: 15 })).toBe('risque');
		expect(etatDuProduit({ prevues: 59, besoin: 18, manque: 0 })).toBe('a_faire_entrer');
		expect(etatDuProduit({ prevues: 59, besoin: 0, manque: 0 })).toBe('couvert');
		expect(texteEtat({ etat: 'risque', besoin: 35, manque: 15 })).toContain('manque 15');
	});
});
