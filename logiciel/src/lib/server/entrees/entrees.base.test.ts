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
import {
	aleaPlanification,
	campagnePlanification,
	commandeStock,
	dateVente,
	historique,
	ligneCommandeStock,
	ligneOffre,
	offre,
	tourneeType,
	venteSemaine
} from '../base/schema';
import { droitsDe } from '../comptes/droits';
import { lireSemaine } from './entrees';

// Scénarios du lot 10 bis (docs/cahier-des-charges/scenarios/lot-10bis.md) : S10B-01 à S10B-20. Ils se suivent.
// Jeu de base chargé le jeudi 10/12/2026 à 8 h ; l'écran s'ouvre le lundi 14/12/2026 à 8 h 30.
describe.skipIf(sansBase)('aide aux entrées en stock (lot 10 bis.2)', () => {
	const nomBase = `cageot_essai_ent_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const LE = (jour: string, h = '08:00') => new Date(`2026-12-${jour}T${h}:00+01:00`);
	const CHARGEMENT = LE('10');
	const LUNDI = (h = '08:30') => LE('14', h);
	const SEMAINE = '2026-12-14';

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
		instant: Date
	): Promise<Libre> => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return JSON.parse(JSON.stringify(r.corps.resultat));
	};
	const refus = async (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown>,
		instant: Date
	) => {
		const r = await agir(qui, nom, parametres, instant);
		expect(r.statut, JSON.stringify(r.corps)).toBeGreaterThanOrEqual(400);
		return {
			statut: r.statut,
			...(r.corps as { erreur: { code: string; message: string } }).erreur
		};
	};
	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], CHARGEMENT)
	});
	let claire: Appelant, anne: Appelant, chloe: Appelant, beatrice: Appelant;

	const lire = (instant = LUNDI()): Promise<Libre> =>
		ok(claire, 'entrees.lire', { semaine: SEMAINE }, instant);
	const produitDe = (vue: Libre, nom: string) =>
		vue.produits.find((p: { produit: string }) => p.produit === nom);
	const fermeDe = (p: Libre, nom: string) =>
		p.fermes.find((f: { ferme: string }) => f.ferme === nom);
	const proposes = (p: Libre) =>
		Object.fromEntries(
			p.fermes
				.filter((f: { propose: number }) => f.propose > 0)
				.map((f: { ferme: string; propose: number }) => [f.ferme, f.propose])
		);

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
			await db.insert(ligneOffre).values({ offreId: o.id, produitId: jeu.ids[p], quantite: q });
	};
	let commandeId = '';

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
		anne = await appelant('Anne Alouettes');
		chloe = await appelant('Chloé Combe');
		beatrice = await appelant('Béatrice Bureau');

		// Conditionnements de référence (lot 6, § 1.1) ; butternut sans référence.
		const pps = await ok(claire, 'produits_planifiables.lister', {}, CHARGEMENT);
		for (const [nom, unite, ref] of [
			['Carotte', 'kg', 'colis 10 kg'],
			['Poireau', 'kg', 'colis 5 kg'],
			['Courge butternut', 'kg', null],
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
					...(ref ? { conditionnement_reference_id: jeu.ids[ref] } : {})
				},
				CHARGEMENT
			);
		}
		// § 1.1 : minimums de livraison.
		for (const [nom, minimum] of [
			['Alouettes', 4],
			['Bouleau', 3],
			['Combe', 15],
			['Écureuils', 8],
			['Genêt', 3]
		] as const) {
			const f = await ok(claire, 'fermes.lire', { id: jeu.ids[nom] }, CHARGEMENT);
			await ok(
				claire,
				'fermes.modifier',
				{ id: f.id, version: f.version, minimum_livraison_colis: minimum },
				CHARGEMENT
			);
		}
		// § 1.2 : planification 2026-2027.
		const c = await ok(claire, 'planification.creer_campagne', { annee: 2026 }, CHARGEMENT);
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

	describe('ventes', () => {
		const VENDREDI = LE('11', '09:20');
		it('S10B-01 : ventes saisies, date de mise à jour affichée', async () => {
			const lignes = [
				['2026-11-23', 62, 44, 36],
				['2026-11-30', 66, 48, 40],
				['2026-12-07', 50, 36, 30]
			].flatMap(([semaine, c, p, t]) => [
				{ produit: 'Carotte', semaine, colis: c },
				{ produit: 'poireau', semaine, colis: p },
				{ produit_planifiable_id: jeu.ids['Pomme de terre'], semaine, colis: t }
			]);
			const r = await ok(
				claire,
				'entrees.ventes',
				{ a_jour_au: VENDREDI.toISOString(), lignes },
				VENDREDI
			);
			expect(r.enregistrees).toBe(9);
			const vue = await lire();
			expect(new Date(vue.ventes_a_jour_au).getTime()).toBe(VENDREDI.getTime());
		});

		it('S10B-02 : butternut, colis négatifs, semaine un mardi : refus avec le motif', async () => {
			const essai = (ligne: Record<string, unknown>) =>
				refus(
					claire,
					'entrees.ventes',
					{ a_jour_au: VENDREDI.toISOString(), lignes: [ligne] },
					VENDREDI
				);
			expect(
				(await essai({ produit: 'Courge butternut', semaine: '2026-12-07', colis: 3 })).message
			).toContain('n’a pas de conditionnement de référence');
			expect(
				(await essai({ produit: 'Carotte', semaine: '2026-12-07', colis: -3 })).message
			).toContain('nombre de colis de 0 à');
			expect(
				(await essai({ produit: 'Carotte', semaine: '2026-12-08', colis: 3 })).message
			).toContain('une semaine commence un lundi');
		});

		it('S10B-03 : un fichier avec une ligne fautive est refusé en entier', async () => {
			const r = await refus(
				claire,
				'entrees.ventes',
				{
					a_jour_au: VENDREDI.toISOString(),
					lignes: [
						{ produit: 'Carotte', semaine: '2026-12-07', colis: 51 },
						{ produit: 'Navet', semaine: '2026-12-07', colis: 5 },
						{ produit: 'Poireau', semaine: '2026-12-07', colis: 37 }
					]
				},
				VENDREDI
			);
			expect(r.message).toContain('ligne 2');
			expect(r.message).toContain('Navet');
			const carotte = await db
				.select()
				.from(venteSemaine)
				.where(
					and(
						eq(venteSemaine.produitPlanifiableId, jeu.ids.Carotte),
						eq(venteSemaine.semaine, '2026-12-07')
					)
				);
			expect(carotte[0].colis).toBe(50);
		});
	});

	describe('la semaine du 14/12', () => {
		it('S10B-04 : carotte : ventes, prévues, offres, stock, à faire entrer', async () => {
			const p = produitDe(await lire(), 'Carotte');
			expect(p.ventes.map((v: { colis: number }) => v.colis)).toEqual([62, 66, 50]);
			expect(p.ventes.map((v: { incomplete: boolean }) => v.incomplete)).toEqual([
				false,
				false,
				true
			]);
			expect(p).toMatchObject({
				prevues: 59,
				offres: 25,
				stock: 16,
				besoin: 18,
				a_faire_entrer: 18,
				etat: 'a_faire_entrer',
				etat_texte: 'à faire entrer : 18'
			});
			expect(fermeDe(p, 'Genêt')).toBeUndefined();
		});

		it('S10B-05 : détail de la carotte par ferme, partage au prorata', async () => {
			const p = produitDe(await lire(), 'Carotte');
			expect(fermeDe(p, 'Alouettes')).toMatchObject({
				planifie: 28,
				offert: 20,
				ecart: -8,
				propose: 5
			});
			expect(fermeDe(p, 'Bouleau')).toMatchObject({
				planifie: 14,
				offert: 5,
				ecart: -9,
				propose: 5
			});
			const combe = fermeDe(p, 'Combe');
			expect(combe).toMatchObject({ planifie: 14, offert: 0, ecart: -14, propose: 8 });
			expect(combe.signaux).toContain('planifiee_sans_offre');
		});

		it('S10B-06 : poireau ; pomme de terre en risque de rupture', async () => {
			const vue = await lire();
			const poireau = produitDe(vue, 'Poireau');
			expect(poireau).toMatchObject({ prevues: 43, offres: 30, stock: 8, besoin: 5 });
			expect(proposes(poireau)).toEqual({ Combe: 5 });
			const pdt = produitDe(vue, 'Pomme de terre');
			expect(pdt).toMatchObject({
				prevues: 35,
				offres: 0,
				stock: 0,
				longue_conservation: 30,
				besoin: 35,
				manque: 15,
				etat: 'risque',
				etat_texte: 'risque de rupture : manque 15'
			});
			expect(proposes(pdt)).toEqual({ Écureuils: 20 });
		});

		it('S10B-07 : laitue sans ventes ; butternut sans conditionnement de référence', async () => {
			const vue = await lire();
			expect(produitDe(vue, 'Laitue')).toMatchObject({
				stock: 4,
				prevues: null,
				etat: 'ventes_non_saisies',
				a_faire_entrer: 0
			});
			expect(produitDe(vue, 'Courge butternut')).toBeUndefined();
			expect(vue.sans_reference.map((p: { produit: string }) => p.produit)).toEqual([
				'Courge butternut'
			]);
		});

		it('S10B-08 : les quatre compteurs', async () => {
			const vue = await lire();
			expect(vue.compteurs).toEqual({
				a_faire_entrer: 3,
				risques: 1,
				planifiees_sans_offre: 1,
				sous_minimum: 1
			});
			const ecureuils = vue.fermes.find((f: { ferme: string }) => f.ferme === 'Écureuils');
			expect(ecureuils.planifiee_sans_offre).toBe(true);
			const combe = vue.fermes.find((f: { ferme: string }) => f.ferme === 'Combe');
			expect(combe).toMatchObject({ total_propose: 13, minimum: 15, sous_minimum: true });
		});

		it('S10B-19 : « ma journée » de Claire', async () => {
			const j = await ok(claire, 'journee.resume', {}, LUNDI('08:00'));
			expect(j.entrees).toEqual({ semaine: SEMAINE, a_faire_entrer: 3, risques: 1 });
		});

		it('S10B-16 : Combe sans disponibilité sur la carotte (essai annulé ensuite)', async () => {
			class Annule extends Error {}
			const [c] = await db
				.select()
				.from(campagnePlanification)
				.where(eq(campagnePlanification.annee, 2026));
			let vue: Awaited<ReturnType<typeof lireSemaine>> | undefined;
			await db
				.transaction(async (tx) => {
					await tx.insert(aleaPlanification).values({
						campagneId: c.id,
						fermeId: jeu.ids.Combe,
						produitPlanifiableId: jeu.ids.Carotte,
						sens: 'moins',
						pourcentage: 100,
						motif: 'climat',
						mot: 'grêle',
						envoyeLe: LE('12'),
						envoyePar: jeu.ids['Chloé Combe']
					});
					vue = await lireSemaine(tx, SEMAINE, LUNDI());
					throw new Annule();
				})
				.catch((e: unknown) => {
					if (!(e instanceof Annule)) throw e;
				});
			const p = vue!.produits.find((x) => x.produit === 'Carotte')!;
			const combe = p.fermes.find((f) => f.ferme === 'Combe')!;
			expect(combe.sans_disponibilite_depuis).not.toBeNull();
			expect(combe.propose).toBe(0);
			expect(proposes(p)).toEqual({ Alouettes: 8, Bouleau: 9 });
			expect(p.manque).toBe(1);
			expect(proposes(produitDe(await lire(), 'Carotte'))).toEqual({
				Alouettes: 5,
				Bouleau: 5,
				Combe: 8
			});
		});
	});

	describe('préparer la commande de stock', () => {
		const lignesProposees = async () => {
			const vue = await lire();
			return vue.produits.flatMap((p: Libre) =>
				p.fermes
					.filter((f: { propose: number }) => f.propose > 0)
					.map((f: Libre) => ({
						ferme_id: f.ferme_id,
						produit_planifiable_id: p.produit_planifiable_id,
						colis: f.propose
					}))
			);
		};

		it('S10B-10 : Combe sous son minimum sans motif : refus', async () => {
			const r = await refus(
				claire,
				'entrees.preparer',
				{ jour_livraison: '2026-12-17', lignes: await lignesProposees() },
				LUNDI('08:40')
			);
			expect(r.message).toContain(
				'Combe : 13 colis, sous son minimum de 15 : donnez un motif pour la garder, ou passez-la à 0'
			);
		});

		it('S10B-11 : avec un motif, un brouillon de commande de stock', async () => {
			const c = await ok(
				claire,
				'entrees.preparer',
				{
					jour_livraison: '2026-12-17',
					lignes: await lignesProposees(),
					motifs: [{ ferme_id: jeu.ids.Combe, motif: 'elle livre aussi ses œufs ce jour-là' }]
				},
				LUNDI('08:45')
			);
			commandeId = c.id;
			expect(c.etat).toBe('brouillon');
			const lignes = await db
				.select()
				.from(ligneCommandeStock)
				.where(eq(ligneCommandeStock.commandeId, c.id));
			const vues = lignes
				.map((l) => {
					const ferme = Object.keys(jeu.ids).find((k) => jeu.ids[k] === l.fermeId);
					const produit = Object.keys(jeu.ids).find((k) => jeu.ids[k] === l.produitId);
					return `${ferme} ${produit} ${l.colis}`;
				})
				.sort();
			expect(vues).toEqual([
				'Alouettes P1 5',
				'Bouleau P1 5',
				'Combe P1 8',
				'Combe P3 5',
				'Écureuils P5 20'
			]);
			const [commande] = await db.select().from(commandeStock).where(eq(commandeStock.id, c.id));
			expect(commande.sousMinimum).toEqual([
				{
					ferme_id: jeu.ids.Combe,
					total: 13,
					minimum: 15,
					motif: 'elle livre aussi ses œufs ce jour-là'
				}
			]);
			// Aucune ferme ne voit un brouillon.
			const anneVoit = await ok(anne, 'commandes_stock.lister', {}, LUNDI('08:46'));
			expect(anneVoit).toHaveLength(0);
		});

		it('S10B-12 : mercredi, butternut : refus', async () => {
			const lignes = await lignesProposees();
			const motifs = [{ ferme_id: jeu.ids.Combe, motif: 'œufs' }];
			expect(
				(
					await refus(
						claire,
						'entrees.preparer',
						{ jour_livraison: '2026-12-16', lignes, motifs },
						LUNDI('08:50')
					)
				).message
			).toContain('le stock se livre le lundi ou le jeudi');
			expect(
				(
					await refus(
						claire,
						'entrees.preparer',
						{
							jour_livraison: '2026-12-17',
							lignes: [
								{
									ferme_id: jeu.ids.Dolmen,
									produit_planifiable_id: jeu.ids['Courge butternut'],
									colis: 3
								}
							]
						},
						LUNDI('08:50')
					)
				).message
			).toContain('« Courge butternut » n’a pas de conditionnement de référence');
		});

		it('S10B-13 : après l’envoi, la carotte est couverte', async () => {
			const c = (await ok(claire, 'commandes_stock.lister', {}, LUNDI('09:00'))).find(
				(x: { id: string }) => x.id === commandeId
			);
			await ok(
				claire,
				'commandes_stock.envoyer',
				{ commande_id: commandeId, version: c.version },
				LUNDI('09:00')
			);
			const vue = await lire(LUNDI('09:05'));
			const carotte = produitDe(vue, 'Carotte');
			expect(carotte).toMatchObject({ commande: 18, besoin: 0, etat: 'couvert' });
			expect(produitDe(vue, 'Poireau')).toMatchObject({ besoin: 0, etat: 'couvert' });
			expect(produitDe(vue, 'Pomme de terre')).toMatchObject({ manque: 15, etat: 'risque' });
		});

		it('S10B-14 : Combe livrera une partie : le manque se reporte sur d’autres fermes', async () => {
			await ok(
				chloe,
				'commandes_stock.repondre',
				{
					commande_id: commandeId,
					reponse: 'partie',
					promis: [{ produit_id: jeu.ids.P1, colis: 4 }],
					motif: 'recolte_faible'
				},
				LUNDI('10:00')
			);
			const carotte = produitDe(await lire(LUNDI('10:05')), 'Carotte');
			expect(carotte).toMatchObject({ commande: 14, besoin: 4 });
			expect(fermeDe(carotte, 'Combe')).toMatchObject({
				commande_demande: 8,
				commande_promis: 4,
				a_deja_reduit: true,
				propose: 0
			});
			expect(proposes(carotte)).toEqual({ Alouettes: 2, Bouleau: 2 });
		});

		it('S10B-15 : un lot entré dans la semaine', async () => {
			await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: jeu.ids.P1,
					ferme_id: jeu.ids.Alouettes,
					type_stock: 'courte_duree',
					quantite: 5,
					prend_effet_le: LUNDI('10:00').toISOString()
				},
				LUNDI('10:00')
			);
			const carotte = produitDe(await lire(LUNDI('10:10')), 'Carotte');
			expect(fermeDe(carotte, 'Alouettes').entre).toBe(5);
			expect(carotte.stock).toBe(21);
		});
	});

	describe('ventes corrigées, droits, traces', () => {
		it('S10B-17 : semaine du 7/12 corrigée, plus « incomplète »', async () => {
			await ok(
				claire,
				'entrees.ventes',
				{
					a_jour_au: LUNDI('07:00').toISOString(),
					lignes: [
						{ produit: 'Carotte', semaine: '2026-12-07', colis: 56 },
						{ produit: 'Poireau', semaine: '2026-12-07', colis: 40 },
						{ produit: 'Pomme de terre', semaine: '2026-12-07', colis: 33 }
					]
				},
				LUNDI('11:00')
			);
			const vue = await lire(LUNDI('11:05'));
			expect(produitDe(vue, 'Carotte').ventes[2]).toMatchObject({ colis: 56, incomplete: false });
			expect(produitDe(vue, 'Carotte').prevues).toBe(61);
			expect(produitDe(vue, 'Poireau').prevues).toBe(44);
			expect(produitDe(vue, 'Pomme de terre').prevues).toBe(36);
			const modifs = await db
				.select()
				.from(historique)
				.where(
					and(eq(historique.objetType, 'vente_semaine'), eq(historique.action, 'modification'))
				);
			expect(modifs).toHaveLength(3);
			expect(modifs.map((m) => (m.avant as { colis: number }).colis).sort()).toEqual([30, 36, 50]);
		});

		it('S10B-18 : droits', async () => {
			const vue = await ok(beatrice, 'entrees.lire', { semaine: SEMAINE }, LUNDI('11:10'));
			expect(vue.produits.length).toBeGreaterThan(0);
			expect(
				(
					await refus(
						beatrice,
						'entrees.ventes',
						{
							a_jour_au: LUNDI('07:00').toISOString(),
							lignes: [{ produit: 'Carotte', semaine: '2026-12-07', colis: 1 }]
						},
						LUNDI('11:10')
					)
				).statut
			).toBe(403);
			expect(
				(
					await refus(
						beatrice,
						'entrees.preparer',
						{ jour_livraison: '2026-12-17', lignes: [] },
						LUNDI('11:10')
					)
				).statut
			).toBe(403);
			expect((await refus(anne, 'entrees.lire', { semaine: SEMAINE }, LUNDI('11:10'))).statut).toBe(
				403
			);
			const bouleau = await ok(claire, 'fermes.lire', { id: jeu.ids.Bouleau }, LUNDI('11:10'));
			expect(
				(
					await refus(
						claire,
						'fermes.modifier',
						{ id: bouleau.id, version: bouleau.version, minimum_livraison_colis: -1 },
						LUNDI('11:10')
					)
				).statut
			).toBe(400);
		});

		it('S10B-20 : le journal', async () => {
			const ventes = await db
				.select()
				.from(historique)
				.where(eq(historique.objetType, 'vente_semaine'));
			expect(ventes.filter((h) => h.action === 'creation')).toHaveLength(9);
			const minimums = await db
				.select()
				.from(historique)
				.where(and(eq(historique.objetType, 'ferme'), eq(historique.action, 'modification')));
			expect(
				minimums.some(
					(h) => (h.apres as { minimum_livraison_colis: number }).minimum_livraison_colis === 15
				)
			).toBe(true);
			const [creation] = await db
				.select()
				.from(historique)
				.where(
					and(
						eq(historique.objetType, 'commande_stock'),
						eq(historique.objetId, commandeId),
						eq(historique.action, 'creation')
					)
				);
			expect((creation.apres as { sous_minimum: { motif: string }[] }).sous_minimum[0].motif).toBe(
				'elle livre aussi ses œufs ce jour-là'
			);
		});
	});
});
