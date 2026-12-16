import { describe, expect, it } from 'vitest';
import {
	lignesValides,
	lireVraisemblance,
	quantiteInhabituelle,
	totauxOffre,
	VRAISEMBLANCE_DEPART
} from './offres';

describe('offres : calculs sans base (lot 5 ; F05-R07, OFF-03, OFF-07)', () => {
	it('S05-07 : 8 colis quand la ferme en offre 28 d’habitude est inhabituel', () => {
		expect(quantiteInhabituelle(8, [28, 30, 26, 28, 28])).toBe(28);
		expect(quantiteInhabituelle(12, [28, 30, 26, 28, 28])).toBeNull();
		// Au-dessus du triple aussi.
		expect(quantiteInhabituelle(90, [28, 30, 26, 28, 28])).toBe(28);
		expect(quantiteInhabituelle(84, [28, 30, 26, 28, 28])).toBeNull();
	});

	it('pas de jugement sans assez d’historique (3 quantités au départ)', () => {
		expect(quantiteInhabituelle(1, [20])).toBeNull();
		expect(quantiteInhabituelle(1, [20, 20])).toBeNull();
		expect(quantiteInhabituelle(1, [20, 20, 20])).toBe(20);
	});

	it('le réglage se lit champ par champ ; une valeur illisible garde la valeur de départ', () => {
		expect(lireVraisemblance(undefined)).toEqual(VRAISEMBLANCE_DEPART);
		expect(
			lireVraisemblance({ offres_regardees: 4, minimum: 'deux', seuil_bas: 0.5, seuil_haut: 0.5 })
		).toEqual({ offresRegardees: 4, minimum: 3, bas: 0.5, haut: 3 });
		const r = lireVraisemblance({ minimum: 1, seuil_bas: 0.5 });
		expect(quantiteInhabituelle(9, [20], r)).toBe(20);
	});

	it('S05-02 : totaux en colis, kg et caisses ; une ligne refusée ne compte pas', () => {
		const p1 = { poidsColisGrammes: 10_000, caisse: 'PH', caisseAPreciser: false };
		const p3 = { poidsColisGrammes: 5_000, caisse: 'GB', caisseAPreciser: false };
		expect(
			totauxOffre([
				{ ...p1, quantite: 12 },
				{ ...p3, quantite: 6 }
			])
		).toEqual({
			colis: 18,
			kg: 150,
			poidsIncomplet: false,
			caisses: { GB: 6, PH: 12 },
			caissesAPreciser: 0
		});
		expect(
			totauxOffre([
				{ ...p1, quantite: 12, refusee: true },
				{ poidsColisGrammes: null, caisse: null, caisseAPreciser: true, quantite: 4 }
			])
		).toEqual({ colis: 4, kg: 0, poidsIncomplet: true, caisses: {}, caissesAPreciser: 4 });
	});

	it('lignes : colis entiers de 0 à 9 999, pas de doublon ; 0 retire la ligne', () => {
		expect(
			lignesValides([
				{ produitId: 'a', quantite: 3 },
				{ produitId: 'b', quantite: 0 }
			])
		).toEqual({ lignes: [{ produitId: 'a', quantite: 3 }] });
		expect(lignesValides([{ produitId: 'a', quantite: 1.5 }]).erreur).toMatch(/entier/);
		expect(lignesValides([{ produitId: 'a', quantite: 10_000 }]).erreur).toMatch(/entier/);
		expect(
			lignesValides([
				{ produitId: 'a', quantite: 1 },
				{ produitId: 'a', quantite: 2 }
			]).erreur
		).toMatch(/deux fois/);
	});
});
