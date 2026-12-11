import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { lireHistorique } from '../base/historique';

// Lot 14.2 : véhicules et réglages de la jauge, par l'API, sur une base neuve avec le jeu de base fictif
// (scénarios du lot 14, § 1.1 et 1.2 ; S14-06, S14-09, S14-10). Toutes les valeurs sont inventées.
describe.skipIf(sansBase)('véhicules et jauge des camions (lot 14.2)', () => {
	const INSTANT = new Date('2026-12-09T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;
	let anne: Appelant;
	const v: Record<string, string> = {};

	const ok = async <T = Record<string, unknown>>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {}
	) => {
		const r = await b.agir(qui, nom, parametres);
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	type JaugeApi = {
		volume_gh: { au_plus_haut: string; disponible: string | null; pourcentage: number | null };
		poids: { au_plus_haut_grammes: number; pourcentage: number | null };
		couleur: string | null;
		reserve: { volume_gh: string; poids_grammes: number };
		incomplete: boolean;
		texte_incomplete: string | null;
		origine_reserve: string;
	};
	const jauge = (vehicule: string, jour: string, charges: unknown[], extra = {}) =>
		ok<JaugeApi>(claire, 'logistique.jauge.calculer', {
			vehicule_id: v[vehicule],
			jour,
			charges,
			...extra
		});

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('logi_jauge', INSTANT);
		claire = await b.personne('Claire Coordination');
		bastien = await b.personne('Bastien Bâtiment');
		beatrice = await b.personne('Béatrice Bureau');
		anne = await b.personne('Anne Alouettes');
		for (const nom of ['V1', 'V2', 'V3', 'V4'])
			v[nom] = (await ok<{ id: string }>(claire, 'logistique.vehicules.creer', { nom })).id;
		const capacite = (vehicule: string, p: Record<string, unknown>) =>
			ok(claire, 'logistique.vehicules.capacite.fixer', {
				vehicule_id: v[vehicule],
				valable_du: '2026-01-01',
				...p
			});
		await capacite('V1', { volume_gh: '60', charge_utile_grammes: 900_000 });
		await capacite('V2', { volume_gh: '40', charge_utile_grammes: 600_000 });
		await capacite('V3', {
			volume_gh: '80',
			charge_utile_grammes: 1_200_000,
			reserve_gh: '20',
			reserve_grammes: 200_000
		});
		for (const [code, coefficient_gh, poids_vide_grammes] of [
			['GH', '1', 2000],
			['GB', '3 GB = 2 GH', 1000],
			['PH', '2 PH = 1 GH', 1000],
			['PB', '1/3', 500]
		] as const) {
			await ok(claire, 'logistique.caisses.fixer', {
				code,
				valable_du: '2026-01-01',
				coefficient_gh,
				poids_vide_grammes
			});
		}
	});
	afterAll(() => b?.fermer());

	it('30 GH et 30 GB avec V1 : 50 GH (83 %), vert ; les mêmes avec V2 : 125 %, rouge (S14-08)', async () => {
		const charges = [
			{ produit_id: b.jeu.ids.P4, colis: 30 },
			{ produit_id: b.jeu.ids.P3, colis: 30 }
		];
		const j1 = await jauge('V1', '2026-12-17', charges);
		expect(j1.volume_gh).toMatchObject({ au_plus_haut: '50', disponible: '60', pourcentage: 83 });
		// 30 × 10 kg + 30 × 5 kg, plus les caisses vides : 30 × 2 kg + 30 × 1 kg.
		expect(j1.poids.au_plus_haut_grammes).toBe(540_000);
		expect(j1.couleur).toBe('vert');
		const j2 = await jauge('V2', '2026-12-17', charges);
		expect(j2.volume_gh.pourcentage).toBe(125);
		expect(j2.couleur).toBe('rouge');
	});

	it('produit sans caisse : encombrement inconnu, puis fixé à 1/2 GH ; caisse à préciser jamais devinée', async () => {
		const charges = [{ produit_id: b.jeu.ids.P5, colis: 4 }];
		const avant = await jauge('V1', '2026-12-17', charges);
		expect(avant.incomplete).toBe(true);
		expect(avant.texte_incomplete).toContain('encombrement inconnu');
		const refus = await b.agir(claire, 'logistique.encombrements.fixer', {
			produit_id: b.jeu.ids.P4,
			valable_du: '2026-01-01',
			volume_gh: '1'
		});
		expect(refus.statut).toBe(422);
		await ok(claire, 'logistique.encombrements.fixer', {
			produit_id: b.jeu.ids.P5,
			valable_du: '2026-01-01',
			volume_gh: '1/2'
		});
		const apres = await jauge('V1', '2026-12-17', charges);
		expect(apres.incomplete).toBe(false);
		expect(apres.volume_gh.au_plus_haut).toBe('2');
		const p6 = await jauge('V1', '2026-12-17', [{ produit_id: b.jeu.ids.P6, colis: 3 }]);
		expect(p6.texte_incomplete).toMatch(/^incomplète : 3 colis non comptés .*caisse à préciser/);
	});

	it('S14-06 : le coefficient de GB passe à 3/4 le 10/12 : une tournée du 9/12 garde 2/3', async () => {
		await ok(claire, 'logistique.caisses.fixer', {
			code: 'GB',
			valable_du: '2026-12-10',
			coefficient_gh: '3/4',
			poids_vide_grammes: 1000
		});
		const charges = [{ produit_id: b.jeu.ids.P3, colis: 12 }];
		expect((await jauge('V1', '2026-12-09', charges)).volume_gh.au_plus_haut).toBe('8');
		expect((await jauge('V1', '2026-12-10', charges)).volume_gh.au_plus_haut).toBe('9');
	});

	it('S14-09 : V3, réserve par défaut : 60 GH disponibles ; 57 GH = 95 %, orange ; réserve à part', async () => {
		const j = await jauge('V3', '2026-08-14', [{ produit_id: b.jeu.ids.P4, colis: 57 }]);
		expect(j.volume_gh).toMatchObject({ disponible: '60', pourcentage: 95 });
		expect(j.couleur).toBe('orange');
		expect(j.reserve).toEqual({ volume_gh: '20', poids_grammes: 200_000 });
		expect(j.origine_reserve).toBe('defaut');
	});

	it('S14-10 : réserves par période (hiver 10, été 30) et réserve du jour 20 le 12/07', async () => {
		for (const [du, au, reserve_gh] of [
			[[11, 1], [3, 31], '10'],
			[[4, 1], [10, 31], '30']
		] as const) {
			await ok(claire, 'logistique.vehicules.reserve_periode.fixer', {
				vehicule_id: v.V3,
				du_mois: du[0],
				du_jour: du[1],
				au_mois: au[0],
				au_jour: au[1],
				reserve_gh,
				reserve_grammes: 200_000,
				valable_du: '2026-12-01'
			});
		}
		const charges = [{ produit_id: b.jeu.ids.P4, colis: 1 }];
		const janvier = await jauge('V3', '2027-01-15', charges);
		expect([janvier.volume_gh.disponible, janvier.origine_reserve]).toEqual(['70', 'periode']);
		expect((await jauge('V3', '2027-07-12', charges)).volume_gh.disponible).toBe('50');
		const duJour = await jauge('V3', '2027-07-12', charges, { reserve_du_jour_gh: '20' });
		expect([duJour.volume_gh.disponible, duJour.origine_reserve]).toEqual(['60', 'jour']);
		// Avant le 1/12/2026, les périodes ne valaient pas encore : la réserve par défaut reste.
		expect((await jauge('V3', '2026-08-14', charges)).volume_gh.disponible).toBe('60');
	});

	it('S14-04 : véhicule sans capacité : totaux sans pourcentage ni couleur', async () => {
		const j = await jauge('V4', '2026-12-17', [{ produit_id: b.jeu.ids.P4, colis: 10 }]);
		expect(j.volume_gh).toMatchObject({ au_plus_haut: '10', disponible: null, pourcentage: null });
		expect(j.couleur).toBeNull();
	});

	it('garde-fous : réserve trop grande, quantité illisible, trajet impossible', async () => {
		const trop = await b.agir(claire, 'logistique.vehicules.capacite.fixer', {
			vehicule_id: v.V2,
			valable_du: '2026-12-20',
			volume_gh: '40',
			reserve_gh: '40'
		});
		expect(trop.statut).toBe(422);
		const illisible = await b.agir(claire, 'logistique.caisses.fixer', {
			code: 'GB',
			valable_du: '2026-12-20',
			coefficient_gh: 'deux tiers'
		});
		expect(illisible.statut).toBe(422);
		const trajet = await b.agir(claire, 'logistique.jauge.calculer', {
			vehicule_id: v.V1,
			jour: '2026-12-17',
			charges: [{ produit_id: b.jeu.ids.P4, colis: 1, charge: 2, depose: 1 }],
			arrets: 2
		});
		expect(trajet.statut).toBe(422);
	});

	it('droits : le bâtiment et le bureau lisent ; seule la coordination règle ; une ferme ne voit rien', async () => {
		expect((await b.agir(bastien, 'logistique.vehicules.lister')).statut).toBe(200);
		expect((await b.agir(beatrice, 'logistique.caisses.lister')).statut).toBe(200);
		expect(
			(await b.agir(bastien, 'logistique.vehicules.creer', { nom: 'Camion du livreur' })).statut
		).toBe(403);
		expect((await b.agir(anne, 'logistique.vehicules.lister')).statut).toBe(403);
	});

	it('une capacité changée est tracée et la précédente reste ; la simulation n’écrit rien', async () => {
		const simulation = await b.agir(
			claire,
			'logistique.vehicules.capacite.fixer',
			{ vehicule_id: v.V1, valable_du: '2026-12-21', volume_gh: '65' },
			INSTANT,
			{ simulation: true }
		);
		expect(simulation.statut).toBe(200);
		await ok(claire, 'logistique.vehicules.capacite.fixer', {
			vehicule_id: v.V1,
			valable_du: '2026-12-22',
			volume_gh: '62',
			charge_utile_grammes: 900_000
		});
		const [v1] = (
			await ok<{ id: string; capacites: { valable_du: string; volume_gh: string }[] }[]>(
				claire,
				'logistique.vehicules.lister'
			)
		).filter((x) => x.id === v.V1);
		expect(v1.capacites.map((c) => [c.valable_du, c.volume_gh])).toEqual([
			['2026-01-01', '60'],
			['2026-12-22', '62']
		]);
		const traces = await lireHistorique(b.db, 'logistique_vehicule', v.V1);
		expect(traces.some((t) => (t.apres as { volume?: string })?.volume === '62/1')).toBe(true);
		const avant = await jauge('V1', '2026-12-21', [{ produit_id: b.jeu.ids.P4, colis: 6 }]);
		expect(avant.volume_gh.disponible).toBe('60');
	});
});
