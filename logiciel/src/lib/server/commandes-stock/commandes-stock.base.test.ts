/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return -- réponses JSON de l'API lues telles quelles */
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import { HORAIRES_DEPART } from '../../metier/commandes-stock';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../bac-a-sable/jeu-de-base';
import { creerBase, type Base } from '../base/connexion';
import { SYSTEME } from '../base/contexte';
import { adresseTest, codeErreur, sansBase } from '../base/essais/base-de-test';
import { lireHistorique } from '../base/historique';
import { changerReglage } from '../base/reglages';
import { ligneCommandeStock, produit, reponseCommandeStock } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 8 (docs/cahier-des-charges/scenarios/lot-08.md) : S08-01 à S08-19. Jeu de base chargé le
// lundi 2/11/2026. Commande CS-1 préparée le jeudi 10/12 à 8 h 30, envoyée à 9 h, à livrer le lundi 14/12.
describe.skipIf(sansBase)('commandes de stock aux fermes (lot 8.2)', () => {
	const nomBase = `cageot_essai_cst_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const CHARGEMENT = new Date('2026-11-02T08:00:00+01:00');
	const JEUDI = (h: string) => new Date(`2026-12-10T${h}:00+01:00`);
	const LUNDI = '2026-12-14';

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
		droits: await droitsDe(db, jeu.ids[nom], JEUDI('08:00'))
	});
	let claire: Appelant, ugo: Appelant, anne: Appelant, chloe: Appelant;
	let denis: Appelant, gaelle: Appelant, beatrice: Appelant;

	const ligne = (ferme: string, p: string, colis: number) => ({
		ferme_id: jeu.ids[ferme],
		produit_id: jeu.ids[p],
		colis
	});
	const LIGNES_CS1 = () => [
		ligne('Alouettes', 'P1', 4),
		ligne('Alouettes', 'P3', 2),
		ligne('Combe', 'P3', 2),
		ligne('Dolmen', 'P4', 4),
		ligne('Genêt', 'P5', 2)
	];
	const partDe = (commande: Libre, ferme: string) =>
		commande.fermes.find((f: { ferme_id: string }) => f.ferme_id === jeu.ids[ferme]);
	let cs1: Libre;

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
		ugo = await appelant('Ugo Coordination');
		anne = await appelant('Anne Alouettes');
		chloe = await appelant('Chloé Combe');
		denis = await appelant('Denis Dolmen');
		gaelle = await appelant('Gaëlle Genêt');
		beatrice = await appelant('Béatrice Bureau');
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	describe('préparer et envoyer', () => {
		it('S08-01 : Claire prépare CS-1 en brouillon ; aucune ferme ne la voit', async () => {
			cs1 = await ok(
				claire,
				'commandes_stock.preparer',
				{ jour_livraison: LUNDI, lignes: LIGNES_CS1() },
				JEUDI('08:30')
			);
			expect(cs1).toMatchObject({ numero: 1, etat: 'brouillon', jour_livraison: LUNDI });
			expect(cs1.fermes.map((f: { ferme: string }) => f.ferme)).toEqual([
				'Alouettes',
				'Combe',
				'Dolmen',
				'Genêt'
			]);
			expect(partDe(cs1, 'Alouettes').lignes).toHaveLength(2);
			expect(await ok(anne, 'commandes_stock.lister', {}, JEUDI('08:31'))).toEqual([]);
			// Elle change encore une quantité, puis remet la commande comme au § 1.2.
			const changee = await ok(
				claire,
				'commandes_stock.preparer',
				{
					commande_id: cs1.id,
					version: 1,
					jour_livraison: LUNDI,
					lignes: [...LIGNES_CS1().slice(0, 4), ligne('Genêt', 'P5', 3)]
				},
				JEUDI('08:35')
			);
			expect(partDe(changee, 'Genêt').demande).toBe(3);
			cs1 = await ok(
				claire,
				'commandes_stock.preparer',
				{ commande_id: cs1.id, version: 2, jour_livraison: LUNDI, lignes: LIGNES_CS1() },
				JEUDI('08:40')
			);
			expect(cs1).toMatchObject({ numero: 1, version: 3 });
		});

		it('S08-02 : un mercredi n’est pas un jour de livraison du stock', async () => {
			const r = await refus(
				claire,
				'commandes_stock.preparer',
				{ jour_livraison: '2026-12-16', lignes: LIGNES_CS1() },
				JEUDI('08:45')
			);
			expect(r.message).toBe(
				'le stock se livre le lundi ou le jeudi (réglage) : choisissez un de ces jours'
			);
		});

		it('S08-03 : doublon, 0 colis, produit retiré, ferme qui n’est plus active : refus ligne par ligne', async () => {
			await db.update(produit).set({ actif: false }).where(eq(produit.id, jeu.ids.P2));
			try {
				const r = await refus(
					claire,
					'commandes_stock.preparer',
					{
						jour_livraison: LUNDI,
						lignes: [
							ligne('Alouettes', 'P1', 4),
							ligne('Alouettes', 'P1', 2),
							ligne('Combe', 'P3', 0),
							ligne('Dolmen', 'P2', 1),
							ligne('Houx', 'P4', 1)
						]
					},
					JEUDI('08:46')
				);
				expect(r.message).toContain('ligne 2 : Carotte, colis 10 kg');
				expect(r.message).toContain('est déjà demandé à Alouettes');
				expect(r.message).toContain('ligne 3 : de 1 à 10000 colis');
				expect(r.message).toContain('ligne 4 : le produit Carotte, colis 5 kg est retiré');
				expect(r.message).toContain('ligne 5 : la ferme Houx n’est plus active');
			} finally {
				await db.update(produit).set({ actif: true }).where(eq(produit.id, jeu.ids.P2));
			}
		});

		it('S08-04 : envoi à 9 h : limite 18 h, horaires copiés, lignes figées', async () => {
			cs1 = await ok(
				claire,
				'commandes_stock.envoyer',
				{ commande_id: cs1.id, version: 3 },
				JEUDI('09:00')
			);
			expect(cs1.etat).toBe('envoyee');
			expect(new Date(cs1.limite_reponse)).toEqual(JEUDI('18:00'));
			expect(cs1.horaires).toBe(HORAIRES_DEPART);
			const r = await refus(
				claire,
				'commandes_stock.preparer',
				{ commande_id: cs1.id, version: 4, jour_livraison: LUNDI, lignes: LIGNES_CS1() },
				JEUDI('09:05')
			);
			expect(r.message).toBe('cette commande est déjà envoyée : elle ne se change plus');
			// La base refuse aussi de changer une ligne d'une commande envoyée.
			let code: string | undefined;
			try {
				await db
					.update(ligneCommandeStock)
					.set({ colis: 9 })
					.where(eq(ligneCommandeStock.commandeId, cs1.id));
			} catch (e) {
				code = codeErreur(e);
			}
			expect(code).toBe('CG001');
		});

		it('S08-05 : envoyée à 19 h, la commande attend la réponse jusqu’au lendemain 18 h', async () => {
			const brouillon = await ok(
				claire,
				'commandes_stock.preparer',
				{ jour_livraison: LUNDI, lignes: [ligne('Combe', 'P1', 1)] },
				JEUDI('18:50')
			);
			const envoyee = await ok(
				claire,
				'commandes_stock.envoyer',
				{ commande_id: brouillon.id, version: 1 },
				JEUDI('19:00')
			);
			expect(new Date(envoyee.limite_reponse)).toEqual(new Date('2026-12-11T18:00:00+01:00'));
			// Anne n'a aucune ligne dans cette commande : elle ne la voit pas (S08-18).
			const r = await refus(
				anne,
				'commandes_stock.lister',
				{ commande_id: brouillon.id },
				JEUDI('19:05')
			);
			expect(r.statut).toBe(404);
		});

		it('S08-06 et S08-07 : limite le jour de la livraison refusée ; nouveaux horaires pour les envois suivants', async () => {
			await changerReglage(
				db,
				SYSTEME,
				'stock.commande.horaires',
				'Livraison du stock le lundi ou le jeudi, entre 13 h et 16 h.',
				JEUDI('09:30')
			);
			const dimanche = (h: string) => new Date(`2026-12-13T${h}:00+01:00`);
			const brouillon = await ok(
				claire,
				'commandes_stock.preparer',
				{ jour_livraison: LUNDI, lignes: [ligne('Écureuils', 'P4', 2)] },
				dimanche('18:55')
			);
			const r = await refus(
				claire,
				'commandes_stock.envoyer',
				{ commande_id: brouillon.id, version: 1 },
				dimanche('19:00')
			);
			expect(r.message).toBe(
				'l’heure limite tomberait le jour de la livraison : choisissez une heure limite plus tôt'
			);
			const envoyee = await ok(
				claire,
				'commandes_stock.envoyer',
				{
					commande_id: brouillon.id,
					version: 1,
					limite_reponse: dimanche('21:00').toISOString()
				},
				dimanche('19:00')
			);
			expect(new Date(envoyee.limite_reponse)).toEqual(dimanche('21:00'));
			expect(envoyee.horaires).toBe('Livraison du stock le lundi ou le jeudi, entre 13 h et 16 h.');
			const relue = await ok(
				claire,
				'commandes_stock.lister',
				{ commande_id: cs1.id },
				JEUDI('10:00')
			);
			expect(relue[0].horaires).toBe(HORAIRES_DEPART);
		});

		it('S08-08 : Claire et Ugo envoient la même version : la seconde est en conflit', async () => {
			const b = await ok(
				claire,
				'commandes_stock.preparer',
				{ jour_livraison: '2026-12-17', lignes: [ligne('Bouleau', 'P3', 1)] },
				JEUDI('09:10')
			);
			await ok(
				claire,
				'commandes_stock.envoyer',
				{ commande_id: b.id, version: 1 },
				JEUDI('09:11')
			);
			const r = await refus(
				ugo,
				'commandes_stock.envoyer',
				{ commande_id: b.id, version: 1 },
				JEUDI('09:11')
			);
			expect(r.statut).toBe(409);
		});
	});

	describe('réponses des fermes', () => {
		it('S08-09 : Anne voit ses lignes de CS-1 seulement, l’heure limite et les horaires', async () => {
			const liste = await ok(anne, 'commandes_stock.lister', {}, JEUDI('09:30'));
			const vue = liste.find((c: { id: string }) => c.id === cs1.id);
			expect(vue.fermes).toHaveLength(1);
			expect(vue.fermes[0]).toMatchObject({
				ferme: 'Alouettes',
				statut: 'attente',
				peut_repondre: true,
				demande: 6
			});
			expect(vue.manques).toEqual([]);
			expect(vue.horaires).toBe(HORAIRES_DEPART);
			const journee = await ok(anne, 'journee.resume', {}, JEUDI('09:30'));
			expect(journee.commandes_stock_a_repondre).toContainEqual(
				expect.objectContaining({ numero: 1, ferme: 'Alouettes' })
			);
			expect(journee.commandes_stock_a_voir).toBeNull();
		});

		it('S08-10 : Anne répond « Je livrerai » ; une seconde réponse est refusée', async () => {
			const r = await ok(
				anne,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'livrerai' },
				JEUDI('10:00')
			);
			expect(r.fermes[0]).toMatchObject({ statut: 'livrerai', promis: 6, manque: 0 });
			expect(r.fermes[0].reponse.repondu_par).toBe('Anne Alouettes');
			const deux = await refus(
				anne,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'non', motif: 'finalement non' },
				JEUDI('10:05')
			);
			expect(deux.message).toBe('vous avez déjà répondu : appelez la coordination');
		});

		it('S08-12 : hausse, autre produit, aucune baisse, sans motif, tout à 0 : refus', async () => {
			const essai = (promis: unknown, motif: string | null = 'recolte_faible') =>
				refus(
					chloe,
					'commandes_stock.repondre',
					{ commande_id: cs1.id, reponse: 'partie', promis, motif: motif ?? undefined },
					JEUDI('10:30')
				);
			expect((await essai([{ produit_id: jeu.ids.P3, colis: 3 }])).message).toMatch(
				/que baisser une quantité/
			);
			expect((await essai([{ produit_id: jeu.ids.P1, colis: 1 }])).message).toMatch(
				/que baisser les produits commandés/
			);
			expect((await essai([{ produit_id: jeu.ids.P3, colis: 2 }])).message).toBe(
				'aucune quantité n’est baissée : répondez « Je livrerai »'
			);
			expect((await essai([{ produit_id: jeu.ids.P3, colis: 1 }], null)).message).toMatch(
				/choisissez le motif/
			);
			expect((await essai([{ produit_id: jeu.ids.P3, colis: 0 }])).message).toBe(
				'rien à livrer : répondez « Je ne peux pas »'
			);
		});

		it('S08-11 : Combe livrera une partie ; Claire le voit aussitôt dans « ma journée »', async () => {
			const r = await ok(
				chloe,
				'commandes_stock.repondre',
				{
					commande_id: cs1.id,
					reponse: 'partie',
					promis: [{ produit_id: jeu.ids.P3, colis: 1 }],
					motif: 'recolte_faible',
					mot: 'grêle mardi'
				},
				JEUDI('11:00')
			);
			expect(r.fermes[0]).toMatchObject({ statut: 'partie', demande: 2, promis: 1, manque: 1 });
			expect(r.fermes[0].reponse).toMatchObject({
				motif: 'recolte_faible',
				motif_libelle: 'Récolte plus faible',
				mot: 'grêle mardi'
			});
			const journee = await ok(claire, 'journee.resume', {}, JEUDI('11:01'));
			expect(journee.commandes_stock_a_voir).toContainEqual(
				expect.objectContaining({
					numero: 1,
					statut: 'partie',
					message: 'Combe livrera une partie : Poireau, colis 5 kg 2 → 1 (récolte plus faible)',
					manque: 1
				})
			);
		});

		it('S08-13 : « Je ne peux pas » demande un motif', async () => {
			const r = await refus(
				denis,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'non' },
				JEUDI('12:00')
			);
			expect(r.message).toBe('dites en quelques mots pourquoi (motif obligatoire)');
			const vue = await ok(
				denis,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'non', motif: 'camion en panne' },
				JEUDI('12:01')
			);
			expect(vue.fermes[0]).toMatchObject({ statut: 'non', promis: 0, manque: 4 });
			const journee = await ok(claire, 'journee.resume', {}, JEUDI('12:02'));
			expect(journee.commandes_stock_a_voir).toContainEqual(
				expect.objectContaining({ message: 'Dolmen ne peut pas livrer : camion en panne' })
			);
		});

		it('S08-14 : après l’heure limite, Genêt doit appeler ; Claire voit « pas de réponse »', async () => {
			const r = await refus(
				gaelle,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'livrerai' },
				JEUDI('18:01')
			);
			expect(r.message).toBe('l’heure limite est passée : appelez la coordination');
			const journee = await ok(claire, 'journee.resume', {}, JEUDI('18:02'));
			expect(journee.commandes_stock_a_voir).toContainEqual(
				expect.objectContaining({ numero: 1, message: 'Genêt : pas de réponse' })
			);
		});

		it('S08-15 : suivi de CS-1 : demandé, promis, manque par ferme et par produit', async () => {
			const [vue] = await ok(
				claire,
				'commandes_stock.lister',
				{ commande_id: cs1.id },
				JEUDI('18:05')
			);
			const statuts = Object.fromEntries(
				vue.fermes.map((f: { ferme: string; statut: string }) => [f.ferme, f.statut])
			);
			expect(statuts).toEqual({
				Alouettes: 'livrerai',
				Combe: 'partie',
				Dolmen: 'non',
				Genêt: 'sans_reponse'
			});
			expect(partDe(vue, 'Genêt')).toMatchObject({ demande: 2, promis: null, manque: null });
			const manques = Object.fromEntries(
				vue.manques.map((m: { produit_id: string; manque: number; non_confirme: number }) => [
					m.produit_id,
					[m.manque, m.non_confirme]
				])
			);
			expect(manques).toEqual({
				[jeu.ids.P3]: [1, 0],
				[jeu.ids.P4]: [4, 0],
				[jeu.ids.P5]: [0, 2]
			});
		});
	});

	describe('annuler, droits, traces', () => {
		it('S08-18 : droits de la ferme et du bureau', async () => {
			expect(
				(
					await refus(
						anne,
						'commandes_stock.preparer',
						{ jour_livraison: LUNDI, lignes: LIGNES_CS1() },
						JEUDI('18:10')
					)
				).statut
			).toBe(403);
			expect(
				(
					await refus(
						anne,
						'commandes_stock.repondre',
						{ commande_id: cs1.id, ferme_id: jeu.ids.Combe, reponse: 'livrerai' },
						JEUDI('10:10')
					)
				).statut
			).toBe(403);
			expect(
				(
					await refus(
						beatrice,
						'commandes_stock.envoyer',
						{ commande_id: cs1.id, version: 4 },
						JEUDI('18:10')
					)
				).statut
			).toBe(403);
			const [vue] = await ok(
				beatrice,
				'commandes_stock.lister',
				{ commande_id: cs1.id },
				JEUDI('18:10')
			);
			expect(vue.fermes).toHaveLength(4);
		});

		it('S08-17 et S08-16 : annuler demande un motif ; Anne voit « annulée » ; plus de réponse', async () => {
			expect(
				(
					await refus(
						claire,
						'commandes_stock.annuler',
						{ commande_id: cs1.id, version: 4, motif: '   ' },
						JEUDI('18:20')
					)
				).statut
			).toBe(400);
			const annulee = await ok(
				claire,
				'commandes_stock.annuler',
				{ commande_id: cs1.id, version: 4, motif: 'stock suffisant finalement' },
				JEUDI('18:21')
			);
			expect(annulee).toMatchObject({
				etat: 'annulee',
				motif_annulation: 'stock suffisant finalement'
			});
			const [vue] = await ok(
				anne,
				'commandes_stock.lister',
				{ commande_id: cs1.id },
				JEUDI('18:22')
			);
			expect(vue).toMatchObject({
				etat: 'annulee',
				motif_annulation: 'stock suffisant finalement'
			});
			expect(vue.fermes[0]).toMatchObject({ statut: 'annulee', peut_repondre: false });
			const r = await refus(
				gaelle,
				'commandes_stock.repondre',
				{ commande_id: cs1.id, reponse: 'livrerai' },
				JEUDI('18:23')
			);
			expect(r.message).toBe('cette commande est annulée : stock suffisant finalement');
			const journee = await ok(claire, 'journee.resume', {}, JEUDI('18:24'));
			expect(
				journee.commandes_stock_a_voir.filter((v: { numero: number }) => v.numero === 1)
			).toEqual([]);
		});

		it('S08-19 : tout est au journal ; une réponse ne se change ni ne s’efface', async () => {
			const traces = await lireHistorique(db, 'commande_stock', cs1.id);
			expect(traces.map((t) => t.action)).toEqual([
				'creation',
				'modification',
				'modification',
				'modification',
				'archivage'
			]);
			let code: string | undefined;
			try {
				await db
					.update(reponseCommandeStock)
					.set({ mot: 'autre chose' })
					.where(eq(reponseCommandeStock.commandeId, cs1.id));
			} catch (e) {
				code = codeErreur(e);
			}
			expect(code).toBe('CG001');
		});
	});
});
