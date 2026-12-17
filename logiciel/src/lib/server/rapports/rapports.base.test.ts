/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument -- réponses JSON de l'API lues telles quelles */
import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../bac-a-sable/jeu-de-base';
import { creerBase, type Base } from '../base/connexion';
import { adresseTest, sansBase } from '../base/essais/base-de-test';
import { dateVente, journalAcces, ligneOffre, offre, tourneeType } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 10 (docs/cahier-des-charges/scenarios/lot-10.md) : S10-02 à S10-14 (S10-01 est un écran).
// Jeu du lot 10 bis : jeu de base chargé le jeudi 10/12/2026 à 8 h, ventes « à jour au vendredi 11/12 à 9 h 20 »,
// rapport lu le lundi 14/12/2026 à 8 h 30.
describe.skipIf(sansBase)('rapports (lot 10.2)', () => {
	const nomBase = `cageot_essai_rap_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const LE = (jour: string, h = '08:00') => new Date(`2026-12-${jour}T${h}:00+01:00`);
	const CHARGEMENT = LE('10');
	const VENDREDI = LE('11', '09:20');
	const LUNDI = LE('14', '08:30');

	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown>, instant: Date) =>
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
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type Libre = any;
	const ok = async (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown>,
		instant = LUNDI
	): Promise<Libre> => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return JSON.parse(JSON.stringify(r.corps.resultat));
	};
	const refus = async (qui: Appelant, nom: string, parametres: Record<string, unknown>) => {
		const r = await agir(qui, nom, parametres, LUNDI);
		expect(r.statut, JSON.stringify(r.corps)).toBeGreaterThanOrEqual(400);
		return { statut: r.statut, ...(r.corps as { erreur: { message: string } }).erreur };
	};
	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], CHARGEMENT)
	});
	let claire: Appelant, beatrice: Appelant, anne: Appelant, bastien: Appelant, chloe: Appelant;
	let campagneId = '';

	const rapport = (du: string, au: string): Promise<Libre> =>
		ok(claire, 'rapports.planifie_offert_vendu', { du, au });
	const produitDe = (r: Libre, nom: string) =>
		r.produits.find((p: { produit_planifiable: string }) => p.produit_planifiable === nom);
	const fermeDe = (p: Libre, nom: string) =>
		p.fermes.find((f: { ferme: string }) => f.ferme === nom);
	const arrondi = (n: number) => Math.round(n);

	const dv = async (jour: string, tournee: string) => {
		const [d] = await db
			.select({ id: dateVente.id })
			.from(dateVente)
			.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
			.where(
				and(
					eq(dateVente.jour, jour),
					eq(tourneeType.nom, tournee),
					eq(dateVente.deboucheId, jeu.ids.magasin)
				)
			);
		if (!d) throw new Error(`pas de date de vente ${jour} ${tournee}`);
		return d.id;
	};
	const offreDe = async (
		ferme: string,
		jour: string,
		tournee: string,
		etat: 'brouillon' | 'envoyee' | 'validee',
		lignes: [string, number][]
	) => {
		const [o] = await db
			.insert(offre)
			.values({
				fermeId: jeu.ids[ferme],
				dateVenteId: await dv(jour, tournee),
				etat,
				envoyeeLe: etat === 'brouillon' ? null : CHARGEMENT,
				valideeLe: etat === 'validee' ? CHARGEMENT : null
			})
			.returning();
		for (const [p, q] of lignes)
			await db
				.insert(ligneOffre)
				.values({ offreId: o.id, produitId: jeu.ids[p] ?? p, quantite: q });
		return o.id;
	};

	beforeAll(async () => {
		admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
		await admin.unsafe(`CREATE DATABASE ${nomBase}`);
		const adresse = new URL(adresseTest);
		adresse.pathname = `/${nomBase}`;
		base = creerBase(adresse.toString(), { connexionsMax: 2 });
		db = base.db;
		await appliquerMigrations(
			base.sql,
			new URL('../../../../migrations', import.meta.url).pathname
		);
		jeu = await chargerJeuDeBase(db, CHARGEMENT);
		claire = await appelant('Claire Coordination');
		beatrice = await appelant('Béatrice Bureau');
		anne = await appelant('Anne Alouettes');
		bastien = await appelant('Bastien Bâtiment');
		chloe = await appelant('Chloé Combe');

		// Jeu du lot 10 bis, § 1.1 : conditionnements de référence.
		const pps = await ok(claire, 'produits_planifiables.lister', {}, CHARGEMENT);
		for (const [nom, unite, ref] of [
			['Carotte', 'kg', 'colis 10 kg'],
			['Poireau', 'kg', 'colis 5 kg'],
			['Pomme de terre', 'kg', 'sac 25 kg'],
			['Laitue', 'piece', 'colis de 12 pièces']
		] as const) {
			const f = pps.find((p: { nom: string }) => p.nom === nom);
			await ok(
				claire,
				'produits_planifiables.modifier',
				{
					id: f.id,
					version: f.version,
					unite_planification: unite,
					conditionnement_reference_id: jeu.ids[ref]
				},
				CHARGEMENT
			);
		}
		// § 1.2 : planification 2026-2027.
		const c = await ok(claire, 'planification.creer_campagne', { annee: 2026 }, CHARGEMENT);
		campagneId = c.id;
		for (const [pp, deb, q, m0, m1, parts] of [
			[
				'Carotte',
				null,
				2480,
				4,
				11,
				[
					['Alouettes', 50],
					['Bouleau', 25],
					['Combe', 25]
				]
			],
			['Poireau', null, 1550, 6, 10, [['Combe', 100]]],
			['Laitue', 'magasin', 1240, 1, 6, [['Alouettes', 100]]],
			['Pomme de terre', null, 2170, 5, 12, [['Écureuils', 100]]]
		] as const) {
			let l = await ok(
				claire,
				'planification.creer_lot',
				{
					campagne_id: c.id,
					produit_planifiable_id: jeu.ids[pp],
					...(deb ? { debouche_id: jeu.ids[deb] } : {}),
					quantite_mois: q,
					mois_debut: m0,
					mois_fin: m1
				},
				CHARGEMENT
			);
			for (const [ferme, part] of parts)
				l = await ok(
					claire,
					'planification.changer_part',
					{ lot_id: l.id, version: l.version, ferme_id: jeu.ids[ferme], part },
					CHARGEMENT
				);
		}
		// § 1.3 : ventes.
		const lignes = [
			['2026-11-23', 62, 44, 36],
			['2026-11-30', 66, 48, 40],
			['2026-12-07', 50, 36, 30]
		].flatMap(([semaine, c, p, t]) => [
			{ produit: 'Carotte', semaine, colis: c },
			{ produit: 'Poireau', semaine, colis: p },
			{ produit: 'Pomme de terre', semaine, colis: t }
		]);
		await ok(claire, 'entrees.ventes', { a_jour_au: VENDREDI.toISOString(), lignes }, VENDREDI);
		// § 1.4 : offres de la semaine du 14/12.
		await offreDe('Alouettes', '2026-12-14', 'T-LUN', 'envoyee', [['P1', 20]]);
		await offreDe('Bouleau', '2026-12-16', 'T-MER', 'validee', [['P2', 10]]);
		await offreDe('Combe', '2026-12-17', 'T-JEU', 'envoyee', [['P3', 30]]);
		await offreDe('Genêt', '2026-12-17', 'T-JEU', 'brouillon', [['P1', 15]]);
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	describe('planifié, offert, vendu', () => {
		it('S10-02 : décembre, période incomplète, trois produits par nom, pas la laitue', async () => {
			const r = await rapport('2026-12-01', '2026-12-31');
			expect(new Date(r.ventes_a_jour_au).getTime()).toBe(VENDREDI.getTime());
			expect(r.incomplete).toBe(true);
			expect(r.produits.map((p: { produit_planifiable: string }) => p.produit_planifiable)).toEqual(
				['Carotte', 'Poireau', 'Pomme de terre']
			);
		});

		it('S10-03 : carotte en décembre, total et par ferme', async () => {
			const p = produitDe(await rapport('2026-12-01', '2026-12-31'), 'Carotte');
			expect(p).toMatchObject({
				unite: 'kg',
				planifie_colis: 248,
				taux_realisation: 43,
				taux_offre: 10,
				lignes_non_comptees: 0
			});
			expect(arrondi(p.planifie)).toBe(2480);
			expect(arrondi(p.offert)).toBe(250);
			expect(p.vendu).toBeCloseTo((660 * 6) / 7 + 500, 6);
			expect(arrondi(p.vendu)).toBe(1066);
			expect(
				p.fermes.map((f: Libre) => [f.ferme, arrondi(f.planifie), arrondi(f.offert), f.taux_offre])
			).toEqual([
				['Alouettes', 1240, 200, 16],
				['Bouleau', 620, 50, 8],
				['Combe', 620, 0, 0]
			]);
		});

		it('S10-04 : poireau et pomme de terre en décembre', async () => {
			const r = await rapport('2026-12-01', '2026-12-31');
			const poireau = produitDe(r, 'Poireau');
			expect([arrondi(poireau.planifie), arrondi(poireau.offert), arrondi(poireau.vendu)]).toEqual([
				1550, 150, 386
			]);
			expect([poireau.taux_realisation, poireau.taux_offre]).toEqual([25, 10]);
			const pdt = produitDe(r, 'Pomme de terre');
			expect([arrondi(pdt.planifie), arrondi(pdt.offert), arrondi(pdt.vendu)]).toEqual([
				2170, 0, 1607
			]);
			expect([pdt.planifie_colis, pdt.taux_realisation, pdt.taux_offre]).toEqual([87, 74, 0]);
		});

		it('S10-05 : semaine du 7/12', async () => {
			const r = await rapport('2026-12-07', '2026-12-13');
			const p = produitDe(r, 'Carotte');
			expect([
				arrondi(p.planifie),
				arrondi(p.offert),
				arrondi(p.vendu),
				p.taux_realisation
			]).toEqual([560, 0, 500, 89]);
			expect(p.fermes.map((f: Libre) => [f.ferme, arrondi(f.planifie)])).toEqual([
				['Alouettes', 280],
				['Bouleau', 140],
				['Combe', 140]
			]);
			expect(r.incomplete).toBe(true);
		});

		it('S10-06 : novembre, période complète', async () => {
			const r = await rapport('2026-11-01', '2026-11-30');
			expect(r.incomplete).toBe(false);
			const carotte = produitDe(r, 'Carotte');
			expect([arrondi(carotte.planifie), arrondi(carotte.offert), arrondi(carotte.vendu)]).toEqual([
				2480, 0, 714
			]);
			expect(arrondi(produitDe(r, 'Poireau').vendu)).toBe(254);
		});

		it('S10-07 : campagne entière', async () => {
			const r = await rapport('2026-05-01', '2027-04-30');
			const p = produitDe(r, 'Carotte');
			expect([arrondi(p.planifie), arrondi(p.offert), arrondi(p.vendu)]).toEqual([
				19840, 250, 1780
			]);
			expect(r.incomplete).toBe(true);
			expect(produitDe(r, 'Laitue')).toBeDefined();
		});

		it('S10-08 : Combe sans disponibilité sur la carotte : grisée, planifié toujours compté', async () => {
			await ok(
				chloe,
				'planification.signaler_alea',
				{
					campagne_id: campagneId,
					produit_planifiable_id: jeu.ids.Carotte,
					sens: 'moins',
					pourcentage: 100,
					motif: 'climat'
				},
				LE('12')
			);
			const p = produitDe(await rapport('2026-12-01', '2026-12-31'), 'Carotte');
			expect(fermeDe(p, 'Combe')).toMatchObject({ sans_disponibilite: true });
			expect(fermeDe(p, 'Alouettes').sans_disponibilite).toBe(false);
			expect(arrondi(p.planifie)).toBe(2480);
		});

		it('S10-09 : une ligne d’offre dont le conditionnement ne se convertit pas', async () => {
			const cond = await ok(claire, 'conditionnements.creer', { nom: 'vrac' }, CHARGEMENT);
			const pr = await ok(
				claire,
				'produits.creer',
				{
					produit_planifiable_id: jeu.ids.Carotte,
					conditionnement_id: cond.id,
					libelle: 'Carotte, vrac',
					unite_stock: 'kg',
					poids_colis_grammes: 8000
				},
				CHARGEMENT
			);
			await offreDe('Alouettes', '2026-12-21', 'T-LUN', 'envoyee', [[pr.id, 4]]);
			const p = produitDe(await rapport('2026-12-01', '2026-12-31'), 'Carotte');
			expect(p.lignes_non_comptees).toBe(1);
			expect(arrondi(p.offert)).toBe(250);
		});

		it('S10-10 : période trop longue, ou à l’envers : refus avec le motif', async () => {
			expect(
				(
					await refus(claire, 'rapports.planifie_offert_vendu', {
						du: '2026-01-01',
						au: '2027-03-31'
					})
				).message
			).toContain('au plus 400 jours');
			expect(
				(
					await refus(claire, 'rapports.planifie_offert_vendu', {
						du: '2026-12-20',
						au: '2026-12-10'
					})
				).message
			).toContain('la fin de la période est avant son début');
		});
	});

	describe('exports CSV', () => {
		const exportsDe = async (qui: string) =>
			db
				.select()
				.from(journalAcces)
				.where(
					and(eq(journalAcces.utilisateurId, jeu.ids[qui]), eq(journalAcces.action, 'export'))
				);

		it('S10-11 : « planifié, offert, vendu » de décembre, au journal des accès', async () => {
			const e = await ok(claire, 'rapports.exporter', {
				tableau: 'planifie_offert_vendu',
				du: '2026-12-01',
				au: '2026-12-31'
			});
			expect(e.nom_fichier).toBe('planifie-offert-vendu-2026-12-01-2026-12-31.csv');
			const lignes = (e.csv as string)
				.replace(/^\ufeff/, '')
				.trimEnd()
				.split('\r\n');
			expect(lignes[0]).toBe(
				"Produit planifiable;Ferme;Unité;Planifié;Offert;Vendu;Taux d'offre (%);Taux de réalisation (%);Sans disponibilité"
			);
			expect(lignes[1]).toBe('Carotte;Alouettes;kg;1240;200;;16;;non');
			expect(lignes).toContain('Carotte;Total;kg;2480;250;1065,7;10;43;');
			expect(e.lignes).toBe(8);
			expect(lignes).toHaveLength(9);
			const traces = await exportsDe('Claire Coordination');
			expect(traces.map((t) => t.resultat)).toContain('export planifie_offert_vendu : 8 lignes');
		});

		it('S10-12 : le bureau exporte le stock', async () => {
			const e = await ok(beatrice, 'rapports.exporter', { tableau: 'stock' });
			expect(e.nom_fichier).toBe('stock-2026-12-14.csv');
			const lignes = (e.csv as string)
				.replace(/^\ufeff/, '')
				.trimEnd()
				.split('\r\n');
			expect(lignes[0]).toBe('Lot;Produit;Ferme;Type;Zone;Colis;Entré le;Âge (jours);DLC');
			expect(e.lignes).toBe(6);
			expect(lignes.some((l) => l.startsWith('L-26-00007;'))).toBe(false);
			expect((await exportsDe('Béatrice Bureau')).map((t) => t.resultat)).toContain(
				'export stock : 6 lignes'
			);
		});

		it('S10-13 : offres reçues d’une livraison et planification en cours', async () => {
			const offres = await ok(claire, 'rapports.exporter', {
				tableau: 'offres',
				date_vente_id: await dv('2026-12-14', 'T-LUN')
			});
			const lo = (offres.csv as string)
				.replace(/^\ufeff/, '')
				.trimEnd()
				.split('\r\n');
			expect(lo[0]).toBe('Ferme;Produit;Colis;État');
			expect(lo).toContain('Alouettes;Carotte, colis 10 kg;20;envoyee');
			const plan = await ok(claire, 'rapports.exporter', {
				tableau: 'planification',
				campagne_id: campagneId
			});
			expect(plan.nom_fichier).toBe('planification-2026-2027.csv');
			const lp = (plan.csv as string)
				.replace(/^\ufeff/, '')
				.trimEnd()
				.split('\r\n');
			expect(lp[0]).toBe(
				'Ferme;Produit planifiable;Débouché;Unité;mai;juin;juillet;août;septembre;octobre;novembre;décembre;janvier;février;mars;avril;Total'
			);
			expect(lp).toContain(
				'Alouettes;Carotte;tous;kg;0;0;0;1240;1240;1240;1240;1240;1240;1240;1240;0;9920'
			);
			const traces = (await exportsDe('Claire Coordination')).map((t) => t.resultat);
			expect(traces).toContain('export offres : 1 lignes');
			expect(traces.some((t) => t.startsWith('export planification : '))).toBe(true);
		});

		it('S10-14 : une ferme et le bâtiment n’y ont pas accès', async () => {
			for (const qui of [anne, bastien]) {
				expect(
					(
						await refus(qui, 'rapports.planifie_offert_vendu', {
							du: '2026-12-01',
							au: '2026-12-31'
						})
					).statut
				).toBe(403);
				expect((await refus(qui, 'rapports.exporter', { tableau: 'stock' })).statut).toBe(403);
			}
			expect(await exportsDe('Anne Alouettes')).toHaveLength(0);
		});
	});
});
