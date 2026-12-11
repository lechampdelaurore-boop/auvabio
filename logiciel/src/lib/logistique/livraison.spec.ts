// Scénarios S14-34 à S14-40 (docs/cahier-des-charges/scenarios/lot-14.md § 2.5), partie calcul.
import { describe, expect, it } from 'vitest';
import {
	caissesDeposees,
	finDeTournee,
	stockApres,
	verifierCaisses,
	verifierReserve,
	type LigneLivree
} from './livraison';

const GAMMA: LigneLivree[] = [
	{ ref: 'L6', produitRef: 'P4', libelle: 'P4', colis: 3, caisse: 'GH' },
	{ ref: 'L7', produitRef: 'P3', libelle: 'P3', colis: 2, caisse: 'GB' },
	{ ref: 'L8', produitRef: 'P6', libelle: 'P6', colis: 3, caisse: null, aPreciser: true }
];

describe('Caisses d’une livraison (S14-34, S14-38, S14-40)', () => {
	it('S14-34 : 3 GH et 2 GB pré-remplies ; pour P6, le type de caisse est demandé', () => {
		const r = caissesDeposees(GAMMA, [], []);
		expect(r.deposees).toEqual({ GH: 3, GB: 2 });
		expect(r.aPreciser).toEqual([{ ligneRef: 'L8', libelle: 'P6', colis: 3 }]);
		const precise = caissesDeposees(GAMMA, [], [], { L8: 'PH' });
		expect(precise.deposees).toEqual({ GH: 3, GB: 2, PH: 3 });
		expect(caissesDeposees(GAMMA, [], [], { L8: null }).deposees).toEqual({ GH: 3, GB: 2 });
	});

	it('un manquant ou un colis repris ne dépose pas sa caisse ; un colis laissé, si', () => {
		const r = caissesDeposees(
			GAMMA,
			[
				{ ligneRef: 'L6', categorie: 'manquant', colis: 1, repris: null },
				{ ligneRef: 'L7', categorie: 'deteriore', colis: 1, repris: true },
				{ ligneRef: 'L6', categorie: 'agreage', colis: 1, repris: false }
			],
			[],
			{ L8: 'PH' }
		);
		expect(r.deposees).toEqual({ GH: 2, GB: 1, PH: 3 });
	});

	it('S14-40 : vente à la sauvette de 2 colis de P1 : 2 PH déposées en plus', () => {
		const r = caissesDeposees([], [], [{ colis: 2, caisse: 'PH' }]);
		expect(r.deposees).toEqual({ PH: 2 });
	});

	it('S14-38 : 3 PH en compte, aucune déposée, 5 reprises : le compte passerait à −2', () => {
		const r = stockApres({ PH: 3 }, {}, { PH: 5 });
		expect(r.negatifs).toEqual([{ code: 'PH', solde: -2 }]);
		expect(stockApres({ GH: 6 }, { GH: 3 }, { GH: 4 }).apres).toEqual({ GH: 5 });
	});

	it('les comptes de caisses reçus sont vérifiés', () => {
		expect(verifierCaisses({ GH: 2, PB: 0 }, 'reprises')).toEqual({ GH: 2 });
		expect(() => verifierCaisses({ gh: 2 }, 'reprises')).toThrow('code de caisse invalide');
		expect(() => verifierCaisses({ GH: -1 }, 'reprises')).toThrow('nombre entier');
	});
});

describe('Réserves (S14-35)', () => {
	const ligne: LigneLivree = { ref: 'L4', produitRef: 'P1', libelle: 'P1', colis: 2, caisse: 'PH' };
	it('S14-35 : 3 colis sur une ligne de 2 ; « autre » sans commentaire ; manquant sans « repris »', () => {
		expect(() =>
			verifierReserve(ligne, [], {
				categorie: 'deteriore',
				colis: 3,
				repris: true,
				commentaire: null
			})
		).toThrow('2 colis au plus');
		expect(() =>
			verifierReserve(ligne, [], { categorie: 'autre', colis: 1, repris: false, commentaire: '' })
		).toThrow('préciser dans le commentaire');
		verifierReserve(ligne, [], {
			categorie: 'manquant',
			colis: 1,
			repris: null,
			commentaire: null
		});
		expect(() =>
			verifierReserve(ligne, [], {
				categorie: 'agreage',
				colis: 1,
				repris: null,
				commentaire: null
			})
		).toThrow('repris dans le camion ou laissé');
		expect(() =>
			verifierReserve(ligne, [{ ligneRef: 'L4', categorie: 'manquant', colis: 2, repris: null }], {
				categorie: 'manquant',
				colis: 1,
				repris: null,
				commentaire: null
			})
		).toThrow('portent déjà une réserve');
	});
});

describe('Fin de tournée (S14-39)', () => {
	it('S14-39 : sans compteur, refus ; +96 km et 1 GH ramenée au lieu de 2 : écart d’une GH', () => {
		expect(() =>
			finDeTournee({ compteurDepart: 12000, compteurRetour: null, reprises: { GH: 2 } })
		).toThrow('noter le compteur du camion au retour');
		expect(() =>
			finDeTournee({ compteurDepart: 12000, compteurRetour: 11999, reprises: {} })
		).toThrow('inférieur au départ');
		const proposee = finDeTournee({
			compteurDepart: 12000,
			compteurRetour: 12096,
			reprises: { GH: 2 }
		});
		expect(proposee).toEqual({ km: 96, ramenees: { GH: 2 }, ecarts: [] });
		const corrigee = finDeTournee({
			compteurDepart: 12000,
			compteurRetour: 12096,
			reprises: { GH: 2 },
			ramenees: { GH: 1 }
		});
		expect(corrigee.ecarts).toEqual([{ code: 'GH', ecart: -1 }]);
	});
});
