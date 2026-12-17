import { describe, expect, it } from 'vitest';
import {
	ecartFort,
	formaterEuros,
	lireEuros,
	montantOffre,
	montantSaisi,
	phrasePrix,
	prixDuColis,
	prixEnVigueur,
	saisieAVenir,
	uniteProposee,
	unitesPermises,
	type SaisiePrix
} from './prix';

const P1 = { uniteStock: 'kg' as const, poidsColisGrammes: 10_000, unitesParColis: null };
const P5 = { uniteStock: 'kg' as const, poidsColisGrammes: 25_000, unitesParColis: null };
const P6 = { uniteStock: 'piece' as const, poidsColisGrammes: 4_800, unitesParColis: 12 };
const SANS_POIDS = { uniteStock: 'piece' as const, poidsColisGrammes: null, unitesParColis: null };

describe('prix : calculs sans base (lot 7 ; PRX-02 à PRX-05)', () => {
	it('S07-01, S07-02 : unité proposée et prix du colis', () => {
		expect(uniteProposee(P1)).toBe('kg');
		expect(prixDuColis(120, 'kg', P1)).toBe(1200);
		expect(uniteProposee(P6)).toBe('piece');
		expect(prixDuColis(95, 'piece', P6)).toBe(1140);
		expect(prixDuColis(90, 'kg', P5)).toBe(2250);
		expect(unitesPermises(P5)).toEqual(['kg', 'colis']);
		expect(unitesPermises(P6)).toEqual(['kg', 'piece', 'colis']);
		expect(uniteProposee(SANS_POIDS)).toBe('colis');
		expect(prixDuColis(95, 'piece', P5)).toBeNull();
	});

	it('arrondi au centime le plus proche, le demi monte', () => {
		// 1,23 € le kg × 2,5 kg = 3,075 € → 3,08 €
		expect(prixDuColis(123, 'kg', { ...P1, poidsColisGrammes: 2_500 })).toBe(308);
		// 1,21 € le kg × 2,5 kg = 3,025 € → 3,03 €
		expect(prixDuColis(121, 'kg', { ...P1, poidsColisGrammes: 2_500 })).toBe(303);
		expect(prixDuColis(100, 'kg', { ...P1, poidsColisGrammes: 333 })).toBe(33);
	});

	it('écriture et lecture des montants à la française', () => {
		expect(formaterEuros(1200)).toBe('12,00\u00a0€');
		expect(formaterEuros(123450)).toBe('1\u202f234,50\u00a0€');
		expect(formaterEuros(5)).toBe('0,05\u00a0€');
		expect(phrasePrix(120, 'kg')).toBe('1,20\u00a0€ le kg');
		expect(montantSaisi(1050)).toBe('10,50');
		expect(lireEuros('1,20')).toBe(120);
		expect(lireEuros('1.2')).toBe(120);
		expect(lireEuros(' 12 € ')).toBe(1200);
		expect(lireEuros('0,5')).toBe(50);
		expect(lireEuros('1,234')).toBeNull();
		expect(lireEuros('-1')).toBeNull();
		expect(lireEuros('douze')).toBeNull();
		expect(lireEuros('')).toBeNull();
	});

	it('S07-07 : écart fort au-delà du triple', () => {
		expect(ecartFort(210, 2100)).toBe(true);
		expect(ecartFort(210, 630)).toBe(false);
		expect(ecartFort(210, 69)).toBe(true);
		expect(ecartFort(210, 70)).toBe(false);
		expect(ecartFort(0, 500)).toBe(false);
	});

	describe('prix en vigueur (PRX-03, PRX-04)', () => {
		const le = (j: string) => new Date(`${j}T10:00:00Z`);
		const RESTAURATION = 'restauration';
		const saisies: SaisiePrix[] = [
			{
				deboucheId: null,
				unite: 'kg',
				centimes: 120,
				valableDu: '2026-12-01',
				saisiLe: le('2026-12-01')
			},
			{
				deboucheId: null,
				unite: 'kg',
				centimes: 130,
				valableDu: '2026-12-16',
				saisiLe: le('2026-12-10')
			},
			{
				deboucheId: RESTAURATION,
				unite: 'kg',
				centimes: 105,
				valableDu: '2026-12-10',
				saisiLe: le('2026-12-10')
			}
		];

		it('S07-05 : un prix daté ne touche pas les livraisons d’avant', () => {
			expect(prixEnVigueur(saisies, null, '2026-12-14')?.centimes).toBe(120);
			expect(prixEnVigueur(saisies, null, '2026-12-16')?.centimes).toBe(130);
			expect(prixEnVigueur(saisies, null, '2026-11-30')).toBeNull();
			expect(saisieAVenir(saisies, null, '2026-12-14')?.centimes).toBe(130);
			expect(saisieAVenir(saisies, null, '2026-12-16')).toBeNull();
		});

		it('S07-04 : le prix particulier d’un débouché l’emporte', () => {
			const r = prixEnVigueur(saisies, RESTAURATION, '2026-12-16');
			expect(r?.centimes).toBe(105);
			expect(r?.source).toBe('debouche');
			expect(prixEnVigueur(saisies, 'magasin', '2026-12-16')?.source).toBe('commun');
		});

		it('retirer un prix particulier rend le prix commun ; retirer le prix commun ne laisse aucun prix', () => {
			const avecRetraits: SaisiePrix[] = [
				...saisies,
				{
					deboucheId: RESTAURATION,
					unite: 'kg',
					centimes: null,
					valableDu: '2026-12-12',
					saisiLe: le('2026-12-11')
				},
				{
					deboucheId: null,
					unite: 'kg',
					centimes: null,
					valableDu: '2026-12-20',
					saisiLe: le('2026-12-11')
				}
			];
			expect(prixEnVigueur(avecRetraits, RESTAURATION, '2026-12-16')?.centimes).toBe(130);
			expect(prixEnVigueur(avecRetraits, RESTAURATION, '2026-12-20')).toBeNull();
		});

		it('le même jour, la saisie la plus récente gagne', () => {
			const deux: SaisiePrix[] = [
				{
					deboucheId: null,
					unite: 'kg',
					centimes: 120,
					valableDu: '2026-12-10',
					saisiLe: le('2026-12-10')
				},
				{
					deboucheId: null,
					unite: 'kg',
					centimes: 125,
					valableDu: '2026-12-10',
					saisiLe: le('2026-12-11')
				}
			];
			expect(prixEnVigueur(deux, null, '2026-12-14')?.centimes).toBe(125);
		});
	});

	it('S07-09 : montant de l’offre d’Anne, lignes refusées et sans prix à part', () => {
		expect(
			montantOffre([
				{ quantite: 12, prixColis: 1200 },
				{ quantite: 6, prixColis: 1050 }
			])
		).toEqual({ centimes: 20_700, incomplet: false });
		expect(
			montantOffre([
				{ quantite: 12, prixColis: 1200 },
				{ quantite: 6, prixColis: 1050, refusee: true },
				{ quantite: 3, prixColis: null }
			])
		).toEqual({ centimes: 14_400, incomplet: true });
	});
});
