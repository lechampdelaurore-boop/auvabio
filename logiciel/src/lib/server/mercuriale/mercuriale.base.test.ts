/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return -- réponses JSON de l'API lues telles quelles */
import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../bac-a-sable/jeu-de-base';
import { creerBase, type Base } from '../base/connexion';
import { adresseTest, codeErreur, sansBase } from '../base/essais/base-de-test';
import { lireHistorique } from '../base/historique';
import { dateVente, ligneOffre, mercuriale, offre, prix, tourneeType } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 7 (docs/cahier-des-charges/scenarios/lot-07.md) : S07-01 à S07-25, et la mercuriale à publier
// dans « ma journée ». Jeu de base chargé le lundi 2/11/2026, comme pour le lot 5. L'ordre des essais suit la
// vie d'une semaine : prix du 1/12, mercuriale de D1 le vendredi 11/12, puis retrait d'un prix et cas à part.
describe.skipIf(sansBase)('prix communs et mercuriale (lot 7.2)', () => {
	const nomBase = `cageot_essai_mer_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const CHARGEMENT = new Date('2026-11-02T08:00:00+01:00');
	const PREMIER_DECEMBRE = new Date('2026-12-01T09:00:00+01:00');
	const JEUDI = new Date('2026-12-10T15:00:00+01:00');
	const VENDREDI = (h: string) => new Date(`2026-12-11T${h}:00+01:00`);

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
	const appelant = async (nom: string, instant = JEUDI): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], instant)
	});
	let claire: Appelant, ugo: Appelant, anne: Appelant, beatrice: Appelant;

	const dv = async (jour: string, tournee: string, debouche: string) => {
		const [d] = await db
			.select({ id: dateVente.id })
			.from(dateVente)
			.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
			.where(
				and(
					eq(dateVente.jour, jour),
					eq(tourneeType.nom, tournee),
					eq(dateVente.deboucheId, jeu.ids[debouche])
				)
			);
		if (!d) throw new Error(`pas de date de vente ${jour} ${tournee} ${debouche}`);
		return d.id;
	};
	/** Offre écrite directement, dans l'état voulu (le lot 5 a ses propres essais). */
	const offreDe = async (
		ferme: string,
		dateVenteId: string,
		etat: 'brouillon' | 'envoyee' | 'validee',
		lignes: [string, number][]
	) => {
		const quand = new Date('2026-12-10T08:00:00Z');
		const [o] = await db
			.insert(offre)
			.values({
				fermeId: jeu.ids[ferme],
				dateVenteId,
				etat,
				envoyeeLe: etat === 'brouillon' ? null : quand,
				valideeLe: etat === 'validee' ? quand : null
			})
			.returning();
		const ids: Record<string, string> = {};
		for (const [p, q] of lignes) {
			const [l] = await db
				.insert(ligneOffre)
				.values({ offreId: o.id, produitId: jeu.ids[p], quantite: q })
				.returning();
			ids[p] = l.id;
		}
		return ids;
	};
	const saisie = (p: string, centimes: number | null, plus: Record<string, unknown> = {}) => ({
		produit_id: jeu.ids[p],
		unite: p === 'P6' ? 'piece' : 'kg',
		centimes,
		...plus
	});
	const ligne = (calcul: Libre, p: string) =>
		calcul.lignes.find((l: { produit_id: string }) => l.produit_id === jeu.ids[p]);
	let D0: string, D1: string, D2: string, D3: string;
	let lignesCombe: Record<string, string>, lignesAlouettes: Record<string, string>;
	let lignesDolmen: Record<string, string>;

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
		claire = await appelant('Claire Coordination', CHARGEMENT);
		for (const instant of ['2026-11-23T08:00:00+01:00', '2026-12-07T08:00:00+01:00'])
			await ok(claire, 'calendrier.dates.generer', {}, new Date(instant));
		claire = await appelant('Claire Coordination');
		ugo = await appelant('Ugo Coordination');
		anne = await appelant('Anne Alouettes');
		beatrice = await appelant('Béatrice Bureau');
		D0 = await dv('2026-12-07', 'T-LUN', 'magasin');
		D1 = await dv('2026-12-14', 'T-LUN', 'magasin');
		D2 = await dv('2026-12-16', 'T-MER', 'magasin');
		D3 = await dv('2026-12-16', 'T-MER', 'restauration_collective');
		lignesAlouettes = await offreDe('Alouettes', D1, 'validee', [
			['P1', 12],
			['P3', 6]
		]);
		lignesCombe = await offreDe('Combe', D1, 'envoyee', [['P1', 5]]);
		lignesDolmen = await offreDe('Dolmen', D1, 'validee', [['P4', 20]]);
		await offreDe('Genêt', D1, 'brouillon', [['P6', 3]]);
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	describe('prix', () => {
		it('S07-01 : Claire saisit les prix du 1/12 ; prix du colis calculé, saisie tracée', async () => {
			const r = await ok(
				claire,
				'prix.fixer',
				{
					prix: [
						saisie('P1', 120),
						saisie('P2', 120),
						saisie('P3', 210),
						saisie('P4', 160),
						saisie('P5', 90),
						saisie('P6', 95)
					]
				},
				PREMIER_DECEMBRE
			);
			expect(r.enregistre).toBe(true);
			const p1 = r.saisies.find((s: { produit_id: string }) => s.produit_id === jeu.ids.P1);
			expect(p1.prix_colis_centimes).toBe(1200);
			expect(p1.valable_du).toBe('2026-12-01');
			const histo = await ok(claire, 'prix.historique', { produit_id: jeu.ids.P1 }, JEUDI);
			expect(histo.saisies).toHaveLength(1);
			expect(histo.saisies[0].saisi_par).toBe('Claire Coordination');
			expect(histo.saisies[0].debouche).toBe('tous les débouchés');
			const trace = await lireHistorique(db, 'prix', p1.id);
			expect(trace).toHaveLength(1);
		});

		it('S07-02 : unité proposée et unités permises ; la pièce est refusée pour P5', async () => {
			const lu = await ok(claire, 'prix.lire', { jour: '2026-12-14' }, JEUDI);
			const p = (code: string) =>
				lu.produits.find((x: { produit_id: string }) => x.produit_id === jeu.ids[code]);
			expect(p('P6').unite_proposee).toBe('piece');
			expect(p('P6').en_vigueur.prix_colis_centimes).toBe(1140);
			expect(p('P5').unite_proposee).toBe('kg');
			expect(p('P5').unites_permises).toEqual(['kg', 'colis']);
			expect(p('P5').en_vigueur.prix_colis_centimes).toBe(2250);
			expect(lu.derniere_mise_a_jour).toBe(PREMIER_DECEMBRE.toISOString());
			const e = await refus(
				claire,
				'prix.fixer',
				{ prix: [{ ...saisie('P5', 3), unite: 'piece' }] },
				JEUDI
			);
			expect(e.message).toContain('prix à la pièce est impossible');
			const recherche = await ok(claire, 'prix.lire', { recherche: 'CAROTTE 10' }, JEUDI);
			expect(recherche.produits.map((x: { produit_id: string }) => x.produit_id)).toEqual([
				jeu.ids.P1
			]);
		});

		it('S07-03 : une ferme et le bureau lisent les prix, ne les fixent pas', async () => {
			for (const qui of [anne, beatrice]) {
				const e = await refus(qui, 'prix.fixer', { prix: [saisie('P1', 999)] }, JEUDI);
				expect(e.statut).toBe(403);
				const lu = await ok(qui, 'prix.lire', {}, JEUDI);
				expect(lu.produits.length).toBeGreaterThan(0);
			}
			const e = await refus(anne, 'prix.historique', { produit_id: jeu.ids.P1 }, JEUDI);
			expect(e.statut).toBe(403);
		});

		it('S07-04 : prix particulier de P2 pour la restauration collective', async () => {
			await ok(
				claire,
				'prix.fixer',
				{ prix: [saisie('P2', 105, { debouche_id: jeu.ids.restauration_collective })] },
				JEUDI
			);
			const resto = await ok(
				claire,
				'prix.lire',
				{
					jour: '2026-12-16',
					debouche_id: jeu.ids.restauration_collective,
					recherche: 'carotte 5'
				},
				JEUDI
			);
			expect(resto.produits[0].en_vigueur).toMatchObject({
				centimes: 105,
				prix_colis_centimes: 525,
				source: 'debouche'
			});
			expect(resto.produits[0].commun.prix_colis_centimes).toBe(600);
			const magasin = await ok(
				claire,
				'prix.lire',
				{ jour: '2026-12-16', debouche_id: jeu.ids.magasin, recherche: 'carotte 5' },
				JEUDI
			);
			expect(magasin.produits[0].en_vigueur).toMatchObject({
				prix_colis_centimes: 600,
				source: 'commun'
			});
			expect(magasin.produits[0].particulier).toBeNull();
		});

		it('S07-05 : un nouveau prix de P1 à partir du 16/12 ne touche pas D1', async () => {
			await ok(
				claire,
				'prix.fixer',
				{ prix: [saisie('P1', 130, { valable_du: '2026-12-16' })] },
				JEUDI
			);
			const d1 = await ok(
				claire,
				'prix.lire',
				{ jour: '2026-12-14', recherche: 'carotte 10' },
				JEUDI
			);
			expect(d1.produits[0].en_vigueur.prix_colis_centimes).toBe(1200);
			expect(d1.produits[0].commun_a_venir).toMatchObject({
				centimes: 130,
				valable_du: '2026-12-16'
			});
			const d2 = await ok(
				claire,
				'prix.lire',
				{ jour: '2026-12-16', recherche: 'carotte 10' },
				JEUDI
			);
			expect(d2.produits[0].en_vigueur.prix_colis_centimes).toBe(1300);
			const histo = await ok(claire, 'prix.historique', { produit_id: jeu.ids.P1 }, JEUDI);
			expect(histo.saisies.map((s: { centimes: number }) => s.centimes)).toEqual([130, 120]);
		});

		it('S07-06 : un prix pour un jour passé est refusé', async () => {
			const e = await refus(
				claire,
				'prix.fixer',
				{ prix: [saisie('P3', 220, { valable_du: '2026-12-01' })] },
				JEUDI
			);
			expect(e.message).toBe('un prix ne peut pas valoir pour un jour passé');
		});

		it('S07-07 : 21,00 € le kg pour P3 (avant 2,10 €) demande une confirmation', async () => {
			const p = { prix: [saisie('P3', 2100, { valable_du: '2026-12-21' })] };
			const sans = await ok(claire, 'prix.fixer', p, JEUDI);
			expect(sans.enregistre).toBe(false);
			expect(sans.a_confirmer[0].message).toBe(
				'Poireau, colis 5 kg : 21,00\u00a0€ le kg, avant 2,10\u00a0€ le kg. Est-ce bien le prix décidé ?'
			);
			expect(await db.select().from(prix).where(eq(prix.centimes, 2100))).toHaveLength(0);
			const avec = await ok(claire, 'prix.fixer', { ...p, confirmer_ecarts: true }, JEUDI);
			expect(avec.enregistre).toBe(true);
		});

		it('S07-09 : Anne voit le prix de chaque ligne et le montant de son offre, commission incluse', async () => {
			const vue = await ok(anne, 'offres.lire', { date_vente_id: D1 }, JEUDI);
			expect(vue.offre.montant).toEqual({ centimes: 20_700, incomplet: false });
			expect(vue.prix[jeu.ids.P1]).toEqual({
				unite: 'kg',
				centimes: 120,
				prix_colis_centimes: 1200
			});
			expect(vue.prix[jeu.ids.P3].prix_colis_centimes).toBe(1050);
			// Pour un magasin, P2 garde le prix commun (le prix particulier vaut pour la restauration).
			expect(vue.prix[jeu.ids.P2].prix_colis_centimes).toBe(600);
		});

		it('une saisie de prix ne se modifie ni ne s’efface', async () => {
			let erreur: unknown;
			try {
				await db.update(prix).set({ centimes: 1 }).where(eq(prix.produitId, jeu.ids.P1));
			} catch (e) {
				erreur = e;
			}
			expect(codeErreur(erreur)).toBe('CG001');
		});
	});

	describe('mercuriale de D1, vendredi 11/12', () => {
		it('S07-10, S07-12, S07-15 : calcul de D1 ; le brouillon ne compte pas ; P6 périmé absent', async () => {
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('11:00'));
			const vue = (p: string) => {
				const l = ligne(c, p);
				return l && [l.offert, l.a_valider, l.stock, l.disponible, l.prix_colis_centimes];
			};
			expect(vue('P1')).toEqual([17, 5, 16, 33, 1200]);
			expect(vue('P3')).toEqual([6, 0, 8, 14, 1050]);
			expect(vue('P4')).toEqual([20, 0, 40, 60, 1600]);
			expect(vue('P5')).toEqual([0, 0, 30, 30, 2250]);
			expect(ligne(c, 'P6')).toBeUndefined();
			expect(ligne(c, 'P2')).toBeUndefined();
			expect(c.alertes.colis_a_valider).toBe(5);
			expect(c.derniere_version).toBeNull();
			expect(c.publiable).toBe(true);
			expect(c.commandes).toBe('commandes prises : pas encore lues dans l’outil de vente');
			expect(c.lignes.map((l: { produit: string }) => l.produit)).toEqual([
				'Butternut, colis 10 kg',
				'Carotte, colis 10 kg',
				'Poireau, colis 5 kg',
				'Pomme de terre, sac 25 kg'
			]);
		});

		it('S07-13 : un lot en transit ne compte pas', async () => {
			await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: jeu.ids.P1,
					ferme_id: jeu.ids.Alouettes,
					quantite: 5,
					type_stock: 'transit',
					prend_effet_le: '2026-12-10T08:00:00+01:00'
				},
				JEUDI
			);
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('11:00'));
			expect(ligne(c, 'P1').stock).toBe(16);
		});

		it('S07-14 : la ligne refusée de Combe ne compte plus', async () => {
			await db
				.update(ligneOffre)
				.set({ refusMotif: 'calibre non conforme', refuseeLe: VENDREDI('10:30') })
				.where(eq(ligneOffre.id, lignesCombe.P1));
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('11:00'));
			expect([ligne(c, 'P1').offert, ligne(c, 'P1').disponible]).toEqual([12, 28]);
			expect(c.alertes.colis_a_valider).toBe(0);
			// Pour la suite : la ligne est rétablie (S07-16 publie 33 colis de P1).
			await db
				.update(ligneOffre)
				.set({ refusMotif: null, refuseeLe: null })
				.where(eq(ligneOffre.id, lignesCombe.P1));
		});

		it('« ma journée » : la mercuriale de D1 est à publier une fois la limite des offres passée', async () => {
			const avant = await ok(claire, 'journee.resume', {}, new Date('2026-12-11T09:30:00+01:00'));
			expect(
				avant.mercuriales_a_publier.map((m: { date_vente_id: string }) => m.date_vente_id)
			).not.toContain(D1);
			const apres = await ok(claire, 'journee.resume', {}, VENDREDI('11:00'));
			expect(apres.mercuriales_a_publier).toContainEqual(
				expect.objectContaining({ date_vente_id: D1, livraison: '2026-12-14', debouche: 'Magasin' })
			);
			const ferme = await ok(anne, 'journee.resume', {}, VENDREDI('11:00'));
			expect(ferme.mercuriales_a_publier).toBeNull();
		});

		it('S07-16 : publication de la version 1 et tableau prêt à recopier, sans nom de ferme', async () => {
			const r = await ok(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D1, version_vue: 0 },
				VENDREDI('11:05')
			);
			expect(r.publiee).toBe(true);
			expect(r.version).toMatchObject({
				numero: 1,
				publiee_par: 'Claire Coordination',
				nombre_lignes: 4,
				publiee_le: VENDREDI('11:05').toISOString()
			});
			expect(r.tableau.split('\n')).toEqual([
				'Produit\tConditionnement\tDisponible (colis)\tPrix HT de l’unité\tUnité\tPrix HT du colis',
				'Butternut, colis 10 kg\tcolis 10 kg\t60\t1,60\tle kg\t16,00',
				'Carotte, colis 10 kg\tcolis 10 kg\t33\t1,20\tle kg\t12,00',
				'Poireau, colis 5 kg\tcolis 5 kg\t14\t2,10\tle kg\t10,50',
				'Pomme de terre, sac 25 kg\tsac 25 kg\t30\t0,90\tle kg\t22,50'
			]);
			const tout = JSON.stringify(r);
			for (const ferme of ['Alouettes', 'Combe', 'Dolmen', 'Genêt', 'Bouleau', 'Écureuils'])
				expect(tout).not.toContain(ferme);
			expect(r.csv.startsWith('\uFEFFProduit;Conditionnement;')).toBe(true);
			const dates = await ok(claire, 'mercuriale.dates', {}, VENDREDI('11:06'));
			const d1 = dates.find((d: { date_vente_id: string }) => d.date_vente_id === D1);
			expect(d1.derniere_version.numero).toBe(1);
			const sansChangement = await ok(
				claire,
				'mercuriale.calculer',
				{ date_vente_id: D1 },
				VENDREDI('11:06')
			);
			expect(sansChangement.nombre_changements).toBe(0);
			const journee = await ok(claire, 'journee.resume', {}, VENDREDI('11:06'));
			expect(
				journee.mercuriales_a_publier.map((m: { date_vente_id: string }) => m.date_vente_id)
			).not.toContain(D1);
		});

		it('S07-19 : Ugo publie sans avoir vu la version 1 : conflit, rien n’est publié', async () => {
			const e = await refus(
				ugo,
				'mercuriale.publier',
				{ date_vente_id: D1, version_vue: 0 },
				VENDREDI('11:10')
			);
			expect(e.statut).toBe(409);
			expect(e.message).toBe(
				'la version 1 a été publiée entre-temps par Claire Coordination : rechargez la mercuriale'
			);
			expect(await db.select().from(mercuriale).where(eq(mercuriale.dateVenteId, D1))).toHaveLength(
				1
			);
		});

		it('S07-17 : P1 passe de 12 à 14 chez Alouettes : changement montré, version 1 intacte', async () => {
			await db
				.update(ligneOffre)
				.set({ quantite: 14 })
				.where(eq(ligneOffre.id, lignesAlouettes.P1));
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('11:30'));
			expect(ligne(c, 'P1').changements).toEqual(['33 → 35']);
			expect(c.nombre_changements).toBe(1);
			expect(ligne(c, 'P1').ecart_fort).toBe(false);
			const v1 = await ok(
				claire,
				'mercuriale.lire_publiee',
				{ date_vente_id: D1, numero: 1 },
				VENDREDI('11:30')
			);
			expect(
				v1.lignes.find((l: { produit_id: string }) => l.produit_id === jeu.ids.P1).disponible
			).toBe(33);
		});

		it('S07-23 : un prix de P1 valable dès le 11/12 se voit comme un changement', async () => {
			await ok(claire, 'prix.fixer', { prix: [saisie('P1', 125)] }, VENDREDI('11:35'));
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('11:36'));
			expect(ligne(c, 'P1').changements).toEqual(['33 → 35', '12,00\u00a0€ → 12,50\u00a0€']);
			const v1 = await ok(
				claire,
				'mercuriale.lire_publiee',
				{ date_vente_id: D1 },
				VENDREDI('11:36')
			);
			expect(
				v1.lignes.find((l: { produit_id: string }) => l.produit_id === jeu.ids.P1)
					.prix_colis_centimes
			).toBe(1200);
		});

		it('S07-18 : P4 corrigé de 20 à 200 colis : la publication demande une confirmation', async () => {
			await db.update(ligneOffre).set({ quantite: 200 }).where(eq(ligneOffre.id, lignesDolmen.P4));
			const sans = await ok(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D1, version_vue: 1 },
				VENDREDI('11:40')
			);
			expect(sans.publiee).toBe(false);
			expect(sans.a_confirmer).toEqual([
				expect.objectContaining({
					disponible_avant: 60,
					disponible: 240,
					message: 'Butternut, colis 10 kg : 60 → 240 colis. Est-ce bien juste ?'
				})
			]);
			const avec = await ok(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D1, version_vue: 1, confirmer_ecarts: true },
				VENDREDI('11:41')
			);
			expect(avec.version.numero).toBe(2);
		});

		it('S07-08, S07-20 : P5 retiré à partir du 12/12 : alerte, absent de la version publiée', async () => {
			await ok(
				claire,
				'prix.fixer',
				{ prix: [saisie('P5', null, { valable_du: '2026-12-12' })] },
				VENDREDI('12:00')
			);
			const histo = await ok(
				claire,
				'prix.historique',
				{ produit_id: jeu.ids.P5 },
				VENDREDI('12:00')
			);
			expect(histo.saisies[0]).toMatchObject({ centimes: null, valable_du: '2026-12-12' });
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('12:01'));
			expect(ligne(c, 'P5').prix_manquant).toBe(true);
			expect(c.alertes.prix_manquants).toEqual(['Pomme de terre, sac 25 kg']);
			const r = await ok(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D1, version_vue: 2 },
				VENDREDI('12:02')
			);
			expect(r.version.numero).toBe(3);
			expect(r.lignes.map((l: { produit_id: string }) => l.produit_id)).not.toContain(jeu.ids.P5);
			// Absent de la version 3, P5 paraît « nouveau » au calcul suivant, toujours sans prix.
			const apres = await ok(
				claire,
				'mercuriale.calculer',
				{ date_vente_id: D1 },
				VENDREDI('12:03')
			);
			expect(ligne(apres, 'P5').changements).toEqual(['nouveau']);
		});
	});

	describe('autres cas', () => {
		it('S07-11 : le stock de P4 paraît dans D2 et dans D3, avec la mention', async () => {
			for (const D of [D2, D3]) {
				const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D }, JEUDI);
				expect(ligne(c, 'P4').stock).toBe(40);
				expect(c.stock_commun).toBe('stock commun à tous les débouchés du jour');
			}
		});

		it('S07-04 (suite) : la mercuriale de D3 prend le prix particulier de P2', async () => {
			await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: jeu.ids.P2,
					ferme_id: jeu.ids.Alouettes,
					quantite: 3,
					type_stock: 'courte_duree',
					prend_effet_le: '2026-12-10T08:00:00+01:00'
				},
				JEUDI
			);
			const d3 = await ok(claire, 'mercuriale.calculer', { date_vente_id: D3 }, JEUDI);
			expect(ligne(d3, 'P2')).toMatchObject({ prix_colis_centimes: 525, prix_source: 'debouche' });
			const d2 = await ok(claire, 'mercuriale.calculer', { date_vente_id: D2 }, JEUDI);
			expect(ligne(d2, 'P2')).toMatchObject({ prix_colis_centimes: 600, prix_source: 'commun' });
		});

		it('S07-24 : P7, réservé à la restauration, n’est que dans D3', async () => {
			const p7 = await ok(
				claire,
				'produits.creer',
				{
					produit_planifiable_id: jeu.ids.Carotte,
					conditionnement_id: jeu.ids['colis 10 kg'],
					debouche_id: jeu.ids.restauration_collective,
					libelle: 'Carotte, colis 10 kg restauration',
					unite_stock: 'kg',
					poids_colis_grammes: 10_000,
					emballage_id: jeu.ids.PH
				},
				JEUDI
			);
			jeu.ids.P7 = p7.id;
			await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: p7.id,
					ferme_id: jeu.ids.Alouettes,
					quantite: 5,
					type_stock: 'courte_duree',
					prend_effet_le: '2026-12-10T08:00:00+01:00'
				},
				JEUDI
			);
			expect(
				ligne(await ok(claire, 'mercuriale.calculer', { date_vente_id: D3 }, JEUDI), 'P7')
			).toBeDefined();
			for (const D of [D1, D2])
				expect(
					ligne(await ok(claire, 'mercuriale.calculer', { date_vente_id: D }, JEUDI), 'P7')
				).toBeUndefined();
			// Un prix particulier pour un autre débouché est refusé.
			const e = await refus(
				claire,
				'prix.fixer',
				{ prix: [saisie('P7', 100, { debouche_id: jeu.ids.magasin })] },
				JEUDI
			);
			expect(e.message).toContain('réservé à un autre débouché');
		});

		it('S07-25 : un lot de P3 dont la DLC tombe deux jours après la livraison : « DLC proche »', async () => {
			await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: jeu.ids.P3,
					ferme_id: jeu.ids.Combe,
					quantite: 2,
					type_stock: 'courte_duree',
					limite_le: '2026-12-16',
					prend_effet_le: '2026-12-10T08:00:00+01:00'
				},
				JEUDI
			);
			const c = await ok(claire, 'mercuriale.calculer', { date_vente_id: D1 }, JEUDI);
			expect(ligne(c, 'P3').dlc_proche).toBe(true);
			expect(ligne(c, 'P1').dlc_proche).toBe(false);
		});

		it('S07-21 : publication refusée pour une livraison passée ou annulée', async () => {
			const passee = await refus(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D0, version_vue: 0 },
				JEUDI
			);
			expect(passee.message).toBe('cette livraison est passée');
			const [d] = await db.select().from(dateVente).where(eq(dateVente.id, D2));
			await ok(
				claire,
				'calendrier.dates.fermer',
				{ id: D2, version: d.version, etat: 'annulee', motif: 'route coupée' },
				JEUDI
			);
			const annulee = await refus(
				claire,
				'mercuriale.publier',
				{ date_vente_id: D2, version_vue: 0 },
				JEUDI
			);
			expect(annulee.message).toBe('livraison annulée : route coupée');
			const lisible = await ok(claire, 'mercuriale.calculer', { date_vente_id: D2 }, JEUDI);
			expect(lisible.publiable).toBe(false);
		});

		it('S07-22 : le bureau lit la mercuriale sans la publier ; la ferme ne la lit pas', async () => {
			const c = await ok(beatrice, 'mercuriale.calculer', { date_vente_id: D1 }, VENDREDI('13:00'));
			expect(c.lignes.length).toBeGreaterThan(0);
			expect(
				(
					await refus(
						beatrice,
						'mercuriale.publier',
						{ date_vente_id: D1, version_vue: 3 },
						VENDREDI('13:00')
					)
				).statut
			).toBe(403);
			for (const nom of ['mercuriale.calculer', 'mercuriale.lire_publiee'])
				expect((await refus(anne, nom, { date_vente_id: D1 }, VENDREDI('13:00'))).statut).toBe(403);
		});

		it('une version publiée ne se modifie ni ne s’efface', async () => {
			let erreur: unknown;
			try {
				await db.delete(mercuriale).where(eq(mercuriale.dateVenteId, D1));
			} catch (e) {
				erreur = e;
			}
			expect(codeErreur(erreur)).toBe('CG001');
		});
	});
});
