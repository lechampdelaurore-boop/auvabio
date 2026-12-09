import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 3 (scénarios, lots 0 à 4) : S3-01, S3-02, S3-03, S3-12 (en partie), S3-13, S3-14 ;
// F12-T01, T04, T06 ; isolation des fermes (F02-R02). Stock de départ du jeu de base, § 1.5.
describe.skipIf(sansBase)('stock par lot (lot 3.1)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 6);
	const deux = (n: number) => String(n).padStart(2, '0');
	const heure = (jour: number, h = 8, mois = 12) =>
		new Date(`2026-${deux(mois)}-${deux(jour)}T${deux(h)}:00:00+01:00`);
	// Lundi 7/12/2026, 8 h : l'instant du stock de départ.
	const LUNDI = heure(7);

	let claire: Appelant;
	let anne: Appelant;
	let bastien: Appelant;
	const ids: Record<string, string> = {};
	const lots: Record<string, { id: string; numero: string; version: number }> = {};

	const agir = (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant = LUNDI
	) =>
		// Comme un appel réel : les instants voyagent en texte ISO 8601.
		executerAction(
			db,
			qui,
			nom,
			{
				parametres: JSON.parse(JSON.stringify(parametres)) as Record<string, unknown>,
				cleDemande: `cle-${randomUUID()}`
			},
			instant
		);
	const ok = async <T = Record<string, unknown> & { id: string; version: number }>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant = LUNDI
	) => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	type LotListe = {
		id: string;
		numero: string;
		niveau: number;
		ferme_id: string;
		zone_id: string | null;
		version: number;
	};
	const lister = (qui: Appelant, parametres: Record<string, unknown> = {}, instant = LUNDI) =>
		ok<LotListe[]>(qui, 'stock.lots.lister', parametres, instant);
	const niveauDe = async (cle: string, a?: Date) =>
		(await lister(claire, { a, masquer_vides: false })).find((l) => l.id === lots[cle].id)?.niveau;

	beforeAll(async () => {
		const d = await direction(db);
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		claire = await appelant(
			(await personneFictive(db, d.adam, 'Claire Coordination', { role: 'coordination' })).id
		);
		bastien = await appelant(
			(await personneFictive(db, d.adam, 'Bastien Bâtiment', { role: 'batiment' })).id
		);

		const secteur = await ok(claire, 'secteurs.creer', { nom: `Nord ${s}` });
		for (const court of ['Alouettes', 'Bouleau', 'Combe', 'Dolmen', 'Écureuils', 'Genêt', 'Iris']) {
			ids[court] = (
				await ok(claire, 'fermes.creer', {
					nom: `Ferme ${court} ${s}`,
					nom_court: `${court} ${s}`,
					secteur_id: secteur.id
				})
			).id;
		}
		const iris = await ok(claire, 'fermes.lire', { id: ids.Iris });
		await ok(claire, 'fermes.changer_etat', {
			id: ids.Iris,
			version: iris.version,
			etat: 'sortie'
		});
		anne = await appelant(
			(
				await personneFictive(db, d.adam, 'Anne Alouettes', {
					role: 'ferme',
					fermeId: ids.Alouettes
				})
			).id
		);

		const site = await ok(claire, 'sites.creer', { nom: `Plateforme ${s}`, role: 'principale' });
		for (const [i, nom] of ['Chambre froide', 'Chambre chaude', 'Entrepôt'].entries()) {
			ids[nom] = (
				await ok(claire, 'zones.creer', { site_id: site.id, nom, ordre_releve: i + 1 })
			).id;
		}
		const famille = await ok(claire, 'familles.creer', { nom: `Légumes ${s}` });
		for (const [nom, poids] of [
			[`colis 10 kg ${s}`, 10_000],
			[`colis 5 kg ${s}`, 5_000],
			[`sac 25 kg ${s}`, 25_000]
		] as const) {
			ids[nom] = (await ok(claire, 'conditionnements.creer', { nom, poids_net_grammes: poids })).id;
		}
		for (const [code, planifiable, conditionnement, poids, zone] of [
			['P1', 'Carotte', `colis 10 kg ${s}`, 10_000, 'Chambre froide'],
			['P2', 'Carotte', `colis 5 kg ${s}`, 5_000, 'Chambre froide'],
			['P3', 'Poireau', `colis 5 kg ${s}`, 5_000, 'Chambre froide'],
			['P4', 'Butternut', `colis 10 kg ${s}`, 10_000, 'Chambre chaude'],
			['P5', 'Pomme de terre', `sac 25 kg ${s}`, 25_000, 'Entrepôt'],
			['P6', 'Laitue', `colis 5 kg ${s}`, 4_800, 'Chambre froide']
		] as const) {
			ids[planifiable] ??= (
				await ok(claire, 'produits_planifiables.creer', {
					nom: `${planifiable} ${s}`,
					famille_id: famille.id
				})
			).id;
			ids[code] = (
				await ok(claire, 'produits.creer', {
					produit_planifiable_id: ids[planifiable],
					conditionnement_id: ids[conditionnement],
					libelle: `${code} ${planifiable} ${s}`,
					unite_stock: 'kg',
					poids_colis_grammes: poids,
					zone_defaut_id: ids[zone],
					caisse_a_preciser: true
				})
			).id;
		}

		// Stock de départ (§ 1.5), saisi à la date d'entrée de chaque lot.
		const entrer = async (
			cle: string,
			produit: string,
			ferme: string,
			jour: Date,
			quantite: number,
			autres: Record<string, unknown> = {}
		) => {
			const cree = await ok<{ id: string; numero: string; version: number }>(
				claire,
				'stock.lots.creer',
				{
					produit_id: ids[produit],
					ferme_id: ids[ferme],
					quantite,
					prend_effet_le: jour,
					...autres
				},
				jour
			);
			lots[cle] = cree;
		};
		await entrer('L1', 'P1', 'Alouettes', heure(1, 9), 6);
		await entrer('L2', 'P1', 'Bouleau', heure(3, 9), 10);
		await entrer('L3', 'P3', 'Combe', heure(4, 9), 8);
		await entrer('L4', 'P4', 'Dolmen', heure(15, 9, 10), 40, { type_stock: 'longue_conservation' });
		await entrer('L5', 'P5', 'Écureuils', heure(20, 9, 10), 30, {
			type_stock: 'longue_conservation'
		});
		await entrer('L6', 'P6', 'Genêt', heure(6, 9), 4, { limite_le: '2026-12-10' });
		await entrer('L7', 'P2', 'Alouettes', heure(25, 9, 11), 3);
		await ok(
			claire,
			'stock.mouvements.enregistrer',
			{
				lot_id: lots.L7.id,
				type: 'sortie',
				quantite: 3,
				motif: 'expédition',
				prend_effet_le: heure(5, 10)
			},
			heure(5, 10)
		);
	});

	it('donne un numéro de lot lisible et la zone par défaut du produit', async () => {
		expect(lots.L1.numero).toMatch(/^L-26-\d{5}$/);
		const [l1] = (await lister(claire)).filter((l) => l.id === lots.L1.id);
		expect(l1.zone_id).toBe(ids['Chambre froide']);
		const [l4] = (await lister(claire)).filter((l) => l.id === lots.L4.id);
		expect(l4.zone_id).toBe(ids['Chambre chaude']);
	});

	it('S3-01 et F12-T06 : niveaux du lundi 8 h, par lot et par produit, à la date du jour', async () => {
		expect(await niveauDe('L1')).toBe(6);
		expect(await niveauDe('L2')).toBe(10);
		const niveaux = await ok<{ produit_id: string; colis: number; grammes: number | null }[]>(
			claire,
			'stock.niveaux',
			{ a: LUNDI }
		);
		const de = (p: string) => niveaux.find((n) => n.produit_id === ids[p]);
		expect(de('P1')).toMatchObject({ colis: 16, grammes: 160_000 });
		expect(de('P4')?.colis).toBe(40);
		expect(de('P5')?.colis).toBe(30);
		// Sans instant donné : maintenant, aujourd'hui compris (F12-R15).
		const maintenant = await ok<{ produit_id: string; colis: number }[]>(
			claire,
			'stock.niveaux',
			{},
			LUNDI
		);
		expect(maintenant.find((n) => n.produit_id === ids.P1)?.colis).toBe(16);
	});

	it('un lot n’existe pas avant son entrée', async () => {
		const avant = await lister(claire, { a: heure(2, 8) });
		expect(avant.some((l) => l.id === lots.L2.id)).toBe(false);
		expect(avant.find((l) => l.id === lots.L1.id)?.niveau).toBe(6);
	});

	it('S3-02 et F12-T01 : une sortie de 4 colis ; le niveau passé ne change pas ; l’historique la montre', async () => {
		const neufHeures = heure(7, 9);
		await ok(
			claire,
			'stock.mouvements.enregistrer',
			{ lot_id: lots.L2.id, type: 'sortie', quantite: 4, motif: 'expédition' },
			neufHeures
		);
		expect(await niveauDe('L2', neufHeures)).toBe(6);
		expect(await niveauDe('L2', LUNDI)).toBe(10);
		const trace = await ok<{
			mouvements: { type: string; quantite: number; motif: string | null }[];
			historique: { action: string }[];
		}>(claire, 'stock.lots.tracer', { lot: lots.L2.numero }, neufHeures);
		expect(trace.mouvements.map((m) => [m.type, m.quantite])).toEqual([
			['entree', 10],
			['sortie', -4]
		]);
		expect(trace.mouvements[1].motif).toBe('expédition');
		expect(trace.historique.map((h) => h.action)).toEqual(['creation', 'modification']);
	});

	it('S3-03 et F12-T04 : un lot vide reste dans la liste, sauf filtre « masquer les vides »', async () => {
		const tous = await lister(claire, { ferme_id: ids.Alouettes });
		expect(tous.find((l) => l.id === lots.L7.id)?.niveau).toBe(0);
		const pleins = await lister(claire, { ferme_id: ids.Alouettes, masquer_vides: true });
		expect(pleins.map((l) => l.id)).toEqual([lots.L1.id]);
		// Toujours là un mois plus tard (aucune disparition automatique).
		const plusTard = await lister(
			claire,
			{ ferme_id: ids.Alouettes },
			new Date('2027-01-07T08:00:00+01:00')
		);
		expect(plusTard.some((l) => l.id === lots.L7.id)).toBe(true);
	});

	it('le niveau ne devient jamais négatif, ni à la date du mouvement, ni après', async () => {
		const trop = await agir(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L1.id,
			type: 'sortie',
			quantite: 7
		});
		expect(trop.statut).toBe(422);
		// Une sortie antidatée au 1/12 laisserait L7 à −1 après sa vidange du 5/12.
		const antidatee = await agir(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L7.id,
			type: 'sortie',
			quantite: 1,
			prend_effet_le: heure(1, 12)
		});
		expect(antidatee.statut).toBe(422);
		expect(JSON.stringify(antidatee.corps)).toContain('il en manquerait 1');
		const futur = await agir(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L1.id,
			type: 'sortie',
			quantite: 1,
			prend_effet_le: heure(8, 8)
		});
		expect(futur.statut).toBe(422);
		expect(await niveauDe('L1')).toBe(6);
	});

	it('perte et correction exigent un motif ; une correction se fait en sens inverse', async () => {
		const sansMotif = await agir(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L3.id,
			type: 'perte',
			quantite: 1
		});
		expect(sansMotif.statut).toBe(422);
		const negatif = await agir(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L3.id,
			type: 'sortie',
			quantite: -1
		});
		expect(negatif.statut).toBe(422);
		await ok(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L3.id,
			type: 'perte',
			quantite: 2,
			motif: 'feuilles abîmées',
			charge: 'ferme'
		});
		await ok(claire, 'stock.mouvements.enregistrer', {
			lot_id: lots.L3.id,
			type: 'correction',
			quantite: 2,
			motif: 'perte saisie sur le mauvais lot'
		});
		expect(await niveauDe('L3')).toBe(8);
	});

	it('S3-13 : un transfert de zone garde le niveau, met la zone à jour et est tracé', async () => {
		await ok(claire, 'stock.transferer', {
			lot_id: lots.L4.id,
			version: lots.L4.version,
			zone_id: ids.Entrepôt
		});
		const [l4] = (await lister(claire)).filter((l) => l.id === lots.L4.id);
		expect(l4).toMatchObject({ niveau: 40, zone_id: ids.Entrepôt, version: lots.L4.version + 1 });
		const perime = await agir(claire, 'stock.transferer', {
			lot_id: lots.L4.id,
			version: lots.L4.version,
			zone_id: ids['Chambre chaude']
		});
		expect(perime.statut).toBe(409);
		const trace = await ok<{
			mouvements: { type: string; zone_depart_id: string; zone_arrivee_id: string }[];
		}>(claire, 'stock.lots.tracer', { lot: lots.L4.id });
		expect(trace.mouvements.at(-1)).toMatchObject({
			type: 'transfert',
			zone_depart_id: ids['Chambre chaude'],
			zone_arrivee_id: ids.Entrepôt
		});
	});

	it('S3-14 (E-20) : à 16 jours, aucune alerte « 15 jours » ni mention « à la charge de l’association »', async () => {
		const le17 = heure(17, 8);
		const liste = await lister(claire, {}, le17);
		const l1 = liste.find((l) => l.id === lots.L1.id);
		expect(l1?.niveau).toBe(6);
		expect(JSON.stringify(l1)).not.toMatch(/alerte|charge/i);
	});

	it('une ferme ne voit que ses lots (F02-R02) et n’écrit pas dans le stock', async () => {
		const siens = await lister(anne);
		expect(siens.length).toBeGreaterThan(0);
		expect(siens.every((l) => l.ferme_id === ids.Alouettes)).toBe(true);
		expect((await agir(anne, 'stock.lots.tracer', { lot: lots.L2.numero })).statut).toBe(404);
		expect((await agir(anne, 'stock.lots.tracer', { lot: lots.L1.numero })).statut).toBe(200);
		const creation = await agir(anne, 'stock.lots.creer', {
			produit_id: ids.P1,
			ferme_id: ids.Alouettes,
			quantite: 1
		});
		expect(creation.statut).toBe(403);
		// Le bâtiment voit tout mais passe par une requête pour changer le stock (lot 3.2).
		expect((await lister(bastien)).some((l) => l.id === lots.L2.id)).toBe(true);
		const sortie = await agir(bastien, 'stock.mouvements.enregistrer', {
			lot_id: lots.L1.id,
			type: 'sortie',
			quantite: 1
		});
		expect(sortie.statut).toBe(403);
	});

	it('refuse un lot d’une ferme sortie ou d’un produit désactivé', async () => {
		const sortie = await agir(claire, 'stock.lots.creer', {
			produit_id: ids.P1,
			ferme_id: ids.Iris,
			quantite: 1
		});
		expect(sortie.statut).toBe(422);
		const p6 = await ok(claire, 'produits.lire', { id: ids.P6 });
		await ok(claire, 'produits.desactiver', { id: ids.P6, version: p6.version });
		const inactif = await agir(claire, 'stock.lots.creer', {
			produit_id: ids.P6,
			ferme_id: ids.Genêt,
			quantite: 1
		});
		expect(inactif.statut).toBe(422);
		// Le lot déjà entré reste lisible et compté.
		expect(await niveauDe('L6')).toBe(4);
	});

	it('S3-12 (en partie) : la recherche d’un lot donne sa ferme, son entrée et l’auteur de chaque mouvement', async () => {
		const trace = await ok<{
			lot: { numero: string; ferme_id: string; origine: string; niveau: number };
			mouvements: { type: string; auteur_type: string; auteur_id: string }[];
		}>(claire, 'stock.lots.tracer', { lot: lots.L1.numero.toLowerCase() });
		expect(trace.lot).toMatchObject({
			numero: lots.L1.numero,
			ferme_id: ids.Alouettes,
			origine: 'saisie_directe'
		});
		expect(trace.mouvements[0]).toMatchObject({
			type: 'entree',
			auteur_type: 'utilisateur',
			auteur_id: claire.id
		});
		expect((await agir(claire, 'stock.lots.tracer', { lot: 'pas-un-lot' })).statut).toBe(404);
	});

	it('les mouvements ne se modifient jamais', async () => {
		await expect(
			sql`update mouvement_stock set quantite = 99 where lot_id = ${lots.L1.id}`
		).rejects.toThrow();
		await expect(sql`delete from mouvement_stock where lot_id = ${lots.L1.id}`).rejects.toThrow();
	});

	it('D-080 (Q-036) : un lot de produits transformés entre en dépôt-vente', async () => {
		const cree = await ok<{ id: string; type_stock: string }>(
			claire,
			'stock.lots.creer',
			{
				produit_id: ids.P3,
				ferme_id: ids.Combe,
				quantite: 2,
				type_stock: 'depot_vente',
				prend_effet_le: heure(6, 9)
			},
			heure(6, 9)
		);
		expect(cree.type_stock).toBe('depot_vente');
		const liste = await ok<{ id: string; type_stock: string }[]>(claire, 'stock.lots.lister', {});
		expect(liste.find((l) => l.id === cree.id)?.type_stock).toBe('depot_vente');
		expect(
			(
				await agir(claire, 'stock.lots.creer', {
					produit_id: ids.P3,
					ferme_id: ids.Combe,
					quantite: 1,
					type_stock: 'consigne'
				})
			).statut
		).toBe(400);
	});
});
