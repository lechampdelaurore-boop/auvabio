/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return -- réponses JSON de l'API lues telles quelles */
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../bac-a-sable/jeu-de-base';
import { creerBase, type Base } from '../base/connexion';
import { adresseTest, sansBase } from '../base/essais/base-de-test';
import { eq } from 'drizzle-orm';
import { historique } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 6 (docs/cahier-des-charges/scenarios/lot-06.md) : S06-01 à S06-26. Ils se suivent. Jeu de
// base chargé le 1/9/2026 ; campagne 2027-2028 créée le lundi 7/9/2026 ; réunion plénière le lundi 21/9/2026.
describe.skipIf(sansBase)('planification par lots (lot 6.2)', () => {
	const nomBase = `cageot_essai_pla_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const CHARGEMENT = new Date('2026-09-01T08:00:00+02:00');
	const LE = (jour: string, h = '08:00') => new Date(`2026-${jour}T${h}:00+02:00`);
	const SEPT7 = (h: string) => LE('09-07', h);
	const REUNION = (h: string) => LE('09-21', h);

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
		droits: await droitsDe(db, jeu.ids[nom], SEPT7('08:00'))
	});
	let claire: Appelant, ugo: Appelant, anne: Appelant, bruno: Appelant, chloe: Appelant;
	let denis: Appelant, emile: Appelant, gaelle: Appelant, beatrice: Appelant;

	let c2026: Libre, c2027: Libre;
	const lots: Record<number, Libre> = {};
	const demandes: Record<string, Libre> = {};
	const lire = (qui: Appelant, instant = REUNION('20:00')) =>
		ok(qui, 'planification.lire', { campagne_id: c2027.id }, instant);
	const lotDe = (vue: Libre, numero: number) =>
		vue.lots.find((l: { numero: number }) => l.numero === numero);
	const versionDe = async (numero: number) => lotDe(await lire(claire), numero).version;
	const part = async (numero: number, fermeNom: string, valeur: number, instant: Date) =>
		ok(
			claire,
			'planification.changer_part',
			{
				lot_id: lots[numero].id,
				version: await versionDe(numero),
				ferme_id: jeu.ids[fermeNom],
				part: valeur
			},
			instant
		);
	const traces = (objetType: string) =>
		db.select().from(historique).where(eq(historique.objetType, objetType));
	const mois = (debut: number, fin: number, q: number) =>
		Array.from({ length: 12 }, (_, i) => (i + 1 >= debut && i + 1 <= fin ? q : 0));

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
		bruno = await appelant('Bruno Bouleau');
		chloe = await appelant('Chloé Combe');
		denis = await appelant('Denis Dolmen');
		emile = await appelant('Émile Écureuils');
		gaelle = await appelant('Gaëlle Genêt');
		beatrice = await appelant('Béatrice Bureau');
		// § 1.2 : la campagne 2026-2027 existe déjà, sans lot.
		c2026 = await ok(claire, 'planification.creer_campagne', { annee: 2026 }, CHARGEMENT);
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	describe('campagne, unités, ventes estimées', () => {
		it('S06-01 : Claire crée la campagne 2027-2028 ; une seconde fois, refus', async () => {
			c2027 = await ok(claire, 'planification.creer_campagne', { annee: 2027 }, SEPT7('08:00'));
			expect(c2027).toMatchObject({
				libelle: '2027-2028',
				du: '2027-05-01',
				au: '2028-04-30',
				positionnement_ouvert: false
			});
			const r = await refus(
				claire,
				'planification.creer_campagne',
				{ annee: 2027 },
				SEPT7('08:01')
			);
			expect(r.message).toContain('la campagne 2027-2028 existe déjà');
		});

		it('S06-02 : le 7/9/2026, campagne en cours 2026-2027, à venir 2027-2028 ; rien pour Anne', async () => {
			const liste = await ok(anne, 'planification.campagnes', {}, SEPT7('08:05'));
			expect(liste.campagne_en_cours).toMatchObject({ id: c2026.id, libelle: '2026-2027' });
			expect(liste.campagne_a_venir).toMatchObject({ id: c2027.id, libelle: '2027-2028' });
			for (const c of [c2026, c2027]) {
				const p = await ok(
					anne,
					'planification.ma_planification',
					{ campagne_id: c.id },
					SEPT7('08:05')
				);
				expect(p.lignes).toEqual([]);
			}
		});

		it('S06-03 : ventes estimées ; −5 refusé ; version périmée refusée, puis la bonne', async () => {
			const estimer = (pp: string, quantites: number[], version?: number) =>
				agir(
					claire,
					'planification.estimer',
					{ campagne_id: c2027.id, produit_planifiable_id: jeu.ids[pp], quantites, version },
					SEPT7('08:10')
				);
			expect((await estimer('Carotte', mois(4, 11, 1000))).statut).toBe(200);
			expect((await estimer('Poireau', mois(6, 10, 400))).statut).toBe(200);
			expect((await estimer('Laitue', mois(1, 6, 600))).statut).toBe(200);
			const negatif = mois(4, 11, 1000);
			negatif[0] = -5;
			await refus(
				claire,
				'planification.estimer',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: jeu.ids.Carotte,
					quantites: negatif,
					version: 1
				},
				SEPT7('08:11')
			);
			const octobre = mois(4, 11, 1000);
			octobre[5] = 1100;
			const perime = await agir(
				claire,
				'planification.estimer',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: jeu.ids.Carotte,
					quantites: octobre,
					version: 9
				},
				SEPT7('08:12')
			);
			expect(perime.statut).toBe(409);
			const bon = await ok(
				claire,
				'planification.estimer',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: jeu.ids.Carotte,
					quantites: octobre,
					version: 1
				},
				SEPT7('08:12')
			);
			expect(bon).toMatchObject({ version: 2, total: 8100 });
			const h = await traces('ventes_estimees');
			const modif = h.find((x) => x.action === 'modification');
			expect(modif?.avant).toMatchObject({ quantites: mois(4, 11, 1000) });
		});

		it('S06-04 : conditionnements de référence ; « colis 10 kg » refusé pour la laitue', async () => {
			const pps = await ok(claire, 'produits_planifiables.lister', {}, SEPT7('08:15'));
			const fiche = (nom: string) => pps.find((p: { nom: string }) => p.nom === nom);
			for (const [nom, unite, ref] of [
				['Carotte', 'kg', 'colis 10 kg'],
				['Poireau', 'kg', 'colis 5 kg'],
				['Courge butternut', 'kg', null],
				['Pomme de terre', 'kg', 'sac 25 kg'],
				['Laitue', 'piece', 'colis de 12 pièces']
			] as const) {
				const f = fiche(nom);
				await ok(
					claire,
					'produits_planifiables.modifier',
					{
						id: f.id,
						version: f.version,
						unite_planification: unite,
						...(ref ? { conditionnement_reference_id: jeu.ids[ref] } : {})
					},
					SEPT7('08:16')
				);
			}
			const laitue = (await ok(claire, 'produits_planifiables.lister', {}, SEPT7('08:17'))).find(
				(p: { nom: string }) => p.nom === 'Laitue'
			);
			expect(laitue).toMatchObject({
				unite_planification: 'piece',
				conditionnement_reference_id: jeu.ids['colis de 12 pièces']
			});
			const r = await refus(
				claire,
				'produits_planifiables.modifier',
				{
					id: laitue.id,
					version: laitue.version,
					conditionnement_reference_id: jeu.ids['colis 10 kg']
				},
				SEPT7('08:18')
			);
			expect(r.message).toContain('ne dit pas combien de pièces il contient');
		});
	});

	describe('lots', () => {
		it('S06-05 : lots 1 à 4 ; mois surlignés quand les lots dépassent les ventes estimées', async () => {
			for (const [pp, deb, q, m0, m1] of [
				['Carotte', 'magasin', 600, 4, 11],
				['Carotte', 'magasin', 600, 4, 11],
				['Poireau', null, 300, 6, 10],
				['Laitue', 'restauration_collective', 480, 1, 6]
			] as const) {
				const l = await ok(
					claire,
					'planification.creer_lot',
					{
						campagne_id: c2027.id,
						produit_planifiable_id: jeu.ids[pp],
						...(deb ? { debouche_id: jeu.ids[deb] } : {}),
						quantite_mois: q,
						mois_debut: m0,
						mois_fin: m1
					},
					SEPT7('08:30')
				);
				lots[l.numero] = l;
			}
			expect(Object.keys(lots)).toEqual(['1', '2', '3', '4']);
			expect(lots[1]).toMatchObject({ unite: 'kg', colis_mois: 60, total: 4800 });
			expect(lots[3]).toMatchObject({ debouche: null, colis_mois: 60 });
			expect(lots[4]).toMatchObject({ unite: 'piece', colis_mois: 40 });
			const vue = await lire(claire, SEPT7('08:35'));
			const carotte = vue.produits.find((p: { produit: string }) => p.produit === 'Carotte');
			expect(carotte.lots_par_mois).toEqual(mois(4, 11, 1200));
			expect(carotte.depasse).toEqual(mois(4, 11, 1).map((v) => v === 1));
		});

		it('S06-06 : lot de 0 kg, fin avant début, produit désactivé : refus', async () => {
			const base = {
				campagne_id: c2027.id,
				produit_planifiable_id: jeu.ids.Carotte,
				quantite_mois: 100,
				mois_debut: 4,
				mois_fin: 11
			};
			await refus(claire, 'planification.creer_lot', { ...base, quantite_mois: 0 }, SEPT7('08:40'));
			const r = await refus(
				claire,
				'planification.creer_lot',
				{ ...base, mois_debut: 11, mois_fin: 4 },
				SEPT7('08:40')
			);
			expect(r.message).toContain('le mois de fin vient après le mois de début');
			const pdt = (await ok(claire, 'produits_planifiables.lister', {}, SEPT7('08:41'))).find(
				(p: { nom: string }) => p.nom === 'Pomme de terre'
			);
			await ok(
				claire,
				'produits_planifiables.modifier',
				{ id: pdt.id, version: pdt.version, actif: false },
				SEPT7('08:41')
			);
			const inactif = await refus(
				claire,
				'planification.creer_lot',
				{ ...base, produit_planifiable_id: pdt.id },
				SEPT7('08:42')
			);
			expect(inactif.message).toContain('n’est plus actif');
		});

		it('S06-07 : dupliquer le lot 2, supprimer la copie, « Annuler »', async () => {
			lots[5] = await ok(
				claire,
				'planification.creer_lot',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: lots[2].produit_planifiable_id,
					debouche_id: lots[2].debouche_id,
					quantite_mois: lots[2].quantite_mois,
					mois_debut: lots[2].mois_debut,
					mois_fin: lots[2].mois_fin
				},
				SEPT7('08:45')
			);
			expect(lots[5]).toMatchObject({ numero: 5, quantite_mois: 600, mois_debut: 4, mois_fin: 11 });
			const supprime = await ok(
				claire,
				'planification.modifier_lot',
				{ lot_id: lots[5].id, version: lots[5].version, etat: 'supprime' },
				SEPT7('08:46')
			);
			expect(supprime.etat).toBe('supprime');
			const remis = await ok(
				claire,
				'planification.modifier_lot',
				{ lot_id: lots[5].id, version: supprime.version, etat: 'actif' },
				SEPT7('08:46')
			);
			expect(remis.etat).toBe('actif');
			const h = (await traces('lot_planification')).filter((x) => x.objetId === lots[5].id);
			expect(h.map((x) => x.action).sort()).toEqual(['archivage', 'creation', 'desarchivage']);
		});

		it('S06-08 : lot 3 passé à 400 kg/mois ; version périmée refusée', async () => {
			const perime = await agir(
				claire,
				'planification.modifier_lot',
				{ lot_id: lots[3].id, version: 99, quantite_mois: 400 },
				SEPT7('08:50')
			);
			expect(perime.statut).toBe(409);
			lots[3] = await ok(
				claire,
				'planification.modifier_lot',
				{ lot_id: lots[3].id, version: lots[3].version, quantite_mois: 400 },
				SEPT7('08:50')
			);
			expect(lots[3].quantite_mois).toBe(400);
		});
	});

	describe('positionnement des fermes', () => {
		it('S06-09 : positionnement fermé : aucun lot montré, demande refusée', async () => {
			const vue = await lire(anne, SEPT7('08:55'));
			expect(vue.lots).toEqual([]);
			const r = await refus(
				anne,
				'planification.demander',
				{ lot_id: lots[1].id, part: 100 },
				SEPT7('08:55')
			);
			expect(r.message).toContain('le positionnement n’est pas ouvert');
		});

		it('S06-10 : Claire ouvre le positionnement ; Anne voit les lots 1 à 5 et les ventes estimées', async () => {
			await ok(
				claire,
				'planification.positionnement',
				{ campagne_id: c2027.id, version: c2027.version, ouvert: true },
				SEPT7('09:00')
			);
			const vue = await lire(anne, SEPT7('09:05'));
			expect(vue.lots.map((l: { numero: number }) => l.numero)).toEqual([1, 2, 3, 4, 5]);
			expect(lotDe(vue, 1)).toMatchObject({
				quantite_mois: 600,
				colis_mois: 60,
				total: 4800,
				nombre_de_mois: 8,
				debouche: 'Magasin'
			});
			expect(lotDe(vue, 1).ventes_estimees[5]).toBe(1100);
			expect(lotDe(vue, 1).parts).toBeUndefined();
			const journee = await ok(anne, 'journee.resume', {}, SEPT7('09:05'));
			expect(journee.planification.positionnement_ouvert).toEqual([
				{ campagne_id: c2027.id, libelle: '2027-2028' }
			]);
		});

		it('S06-11 : Anne demande le lot 1 entier ; la redemande est refusée', async () => {
			demandes.anne = await ok(
				anne,
				'planification.demander',
				{ lot_id: lots[1].id, part: 100 },
				LE('09-08', '07:30')
			);
			expect(demandes.anne).toMatchObject({ etat: 'attente', part_demandee: 100, lot: 1 });
			const vue = await lire(claire, LE('09-08', '07:31'));
			expect(lotDe(vue, 1).demandes).toMatchObject([{ ferme: 'Alouettes', etat: 'attente' }]);
			const r = await refus(
				anne,
				'planification.demander',
				{ lot_id: lots[1].id, part: 100 },
				LE('09-08', '07:32')
			);
			expect(r.message).toContain('vous avez déjà demandé ce lot');
		});

		it('S06-12 : quatre autres demandes ; Anne voit « 1 autre demande » sans le nom de Combe', async () => {
			for (const [qui, numero, valeur] of [
				[chloe, 1, 100],
				[emile, 3, 50],
				[bruno, 4, 100],
				[gaelle, 5, 100]
			] as const) {
				await ok(
					qui,
					'planification.demander',
					{ lot_id: lots[numero].id, part: valeur },
					LE('09-08')
				);
			}
			const vue = await lire(anne, LE('09-08', '09:00'));
			expect(lotDe(vue, 1).autres_demandes).toBe(1);
			expect(JSON.stringify(vue)).not.toContain('Combe');
			const coord = await lire(claire, LE('09-08', '09:00'));
			expect(coord.demandes_en_attente).toBe(5);
		});

		it('S06-13 : Écureuils demande puis retire le lot 4 ; second retrait refusé', async () => {
			const d = await ok(
				emile,
				'planification.demander',
				{ lot_id: lots[4].id, part: 50 },
				LE('09-09')
			);
			const retiree = await ok(emile, 'planification.retirer', { demande_id: d.id }, LE('09-09'));
			expect(retiree.etat).toBe('retiree');
			const r = await refus(emile, 'planification.retirer', { demande_id: d.id }, LE('09-09'));
			expect(r.message).toContain('cette demande n’est plus en attente');
		});

		it('S06-14 : un quart du lot 2 : refus', async () => {
			const r = await refus(
				denis,
				'planification.demander',
				{ lot_id: lots[2].id, part: 25 },
				LE('09-09')
			);
			expect(r.message).toContain('demandez un lot entier ou un demi-lot');
		});
	});

	describe('réunion plénière', () => {
		it('S06-15 : parts du § 1.5 ; lot 5 supprimé ; carotte attribuée 1 200 kg', async () => {
			const v0 = await versionDe(1);
			await part(1, 'Alouettes', 50, REUNION('14:00'));
			const apres = await part(1, 'Combe', 50, REUNION('14:01'));
			expect(apres.version).toBe(v0 + 2);
			expect(apres).toMatchObject({ somme_parts: 100, plus_que_le_lot: false });
			await part(2, 'Dolmen', 100, REUNION('14:02'));
			await part(3, 'Écureuils', 50, REUNION('14:03'));
			await part(3, 'Genêt', 50, REUNION('14:04'));
			await ok(
				claire,
				'planification.modifier_lot',
				{ lot_id: lots[5].id, version: await versionDe(5), etat: 'supprime' },
				REUNION('14:05')
			);
			const vue = await lire(claire, REUNION('14:06'));
			const carotte = vue.produits.find((p: { produit: string }) => p.produit === 'Carotte');
			expect(carotte.attribue_par_mois).toEqual(mois(4, 11, 1200));
		});

		it('S06-16 : ¾ à Bouleau : « plus que le lot », sans blocage ; « Annuler »', async () => {
			const trop = await part(1, 'Bouleau', 75, REUNION('14:10'));
			expect(trop).toMatchObject({ somme_parts: 175, plus_que_le_lot: true });
			const annule = await part(1, 'Bouleau', 0, REUNION('14:11'));
			expect(annule).toMatchObject({ somme_parts: 100, plus_que_le_lot: false });
			expect(annule.parts.map((p: { ferme: string }) => p.ferme).sort()).toEqual([
				'Alouettes',
				'Combe'
			]);
		});

		it('S06-17 : Claire et Ugo changent le lot 3 en même temps : le second est refusé', async () => {
			const v = await versionDe(3);
			await ok(
				claire,
				'planification.changer_part',
				{ lot_id: lots[3].id, version: v, ferme_id: jeu.ids.Genêt, part: 75 },
				REUNION('14:20')
			);
			const r = await agir(
				ugo,
				'planification.changer_part',
				{ lot_id: lots[3].id, version: v, ferme_id: jeu.ids.Genêt, part: 25 },
				REUNION('14:20')
			);
			expect(r.statut).toBe(409);
			await part(3, 'Genêt', 50, REUNION('14:21'));
		});

		it('S06-18 : part pour Houx (suspendue), part de 120 % : refus', async () => {
			const v = await versionDe(2);
			const houx = await refus(
				claire,
				'planification.changer_part',
				{ lot_id: lots[2].id, version: v, ferme_id: jeu.ids.Houx, part: 50 },
				REUNION('14:30')
			);
			expect(houx.message).toContain('n’est pas active');
			await refus(
				claire,
				'planification.changer_part',
				{ lot_id: lots[2].id, version: v, ferme_id: jeu.ids.Bouleau, part: 120 },
				REUNION('14:30')
			);
		});

		it('S06-19 : « Répondre aux 5 demandes » ; recommencer : aucune demande en attente', async () => {
			const r = await ok(
				claire,
				'planification.repondre',
				{ campagne_id: c2027.id },
				REUNION('18:00')
			);
			expect(r).toMatchObject({ acceptees: 3, refusees: 2 });
			const par = (ferme: string) =>
				r.reponses.find((x: { ferme_id: string }) => x.ferme_id === jeu.ids[ferme]);
			expect(par('Alouettes')).toMatchObject({ etat: 'acceptee', part_attribuee: 50, lot: 1 });
			expect(par('Combe')).toMatchObject({ etat: 'acceptee', part_attribuee: 50, lot: 1 });
			expect(par('Écureuils')).toMatchObject({ etat: 'acceptee', part_attribuee: 50, lot: 3 });
			expect(par('Bouleau')).toMatchObject({
				etat: 'refusee',
				motif_refus: 'Non retenu en réunion plénière.'
			});
			expect(par('Genêt')).toMatchObject({
				etat: 'refusee',
				motif_refus: 'Lot supprimé en réunion plénière.'
			});
			const encore = await refus(
				claire,
				'planification.repondre',
				{ campagne_id: c2027.id },
				REUNION('18:01')
			);
			expect(encore.message).toContain('aucune demande en attente');
		});

		it('S06-20 : Anne voit sa part, Bruno le refus ; Anne ne peut pas redemander le lot 1', async () => {
			const vueAnne = await lire(anne, REUNION('19:00'));
			expect(lotDe(vueAnne, 1).mes_parts).toMatchObject([{ part: 50, part_texte: '½' }]);
			const vueBruno = await lire(bruno, REUNION('19:00'));
			expect(lotDe(vueBruno, 4).mes_demandes).toMatchObject([
				{ etat: 'refusee', motif_refus: 'Non retenu en réunion plénière.' }
			]);
			const journee = await ok(bruno, 'journee.resume', {}, REUNION('19:00'));
			expect(journee.planification.reponses).toMatchObject([{ lot: 4, etat: 'refusee' }]);
			const r = await refus(
				anne,
				'planification.demander',
				{ lot_id: lots[1].id, part: 100 },
				REUNION('19:01')
			);
			expect(r.message).toContain('vous avez déjà une part de ce lot');
		});
	});

	describe('planification calculée', () => {
		it('S06-21 : Anne : carotte, magasin, 300 kg par mois d’août à mars, 2 400 kg', async () => {
			const p = await ok(
				anne,
				'planification.ma_planification',
				{ campagne_id: c2027.id },
				REUNION('19:10')
			);
			expect(p.lignes).toHaveLength(1);
			expect(p.lignes[0]).toMatchObject({
				produit: 'Carotte',
				debouche: 'Magasin',
				unite: 'kg',
				quantites: mois(4, 11, 300),
				colis: mois(4, 11, 30),
				total: 2400,
				lots: [{ lot: 1, part: 50 }]
			});
		});

		it('S06-22 : Écureuils 200 kg de poireau ; la part de Genêt passe à ¼', async () => {
			const p = await ok(
				emile,
				'planification.ma_planification',
				{ campagne_id: c2027.id },
				REUNION('19:20')
			);
			expect(p.lignes[0]).toMatchObject({
				produit: 'Poireau',
				debouche: null,
				quantites: mois(6, 10, 200),
				colis: mois(6, 10, 40),
				total: 1000
			});
			await part(3, 'Genêt', 25, REUNION('19:21'));
			const genet = await ok(
				claire,
				'planification.ma_planification',
				{ campagne_id: c2027.id, ferme_id: jeu.ids.Genêt },
				REUNION('19:22')
			);
			expect(genet.lignes[0].quantites).toEqual(mois(6, 10, 100));
			const encore = await ok(
				emile,
				'planification.ma_planification',
				{ campagne_id: c2027.id },
				REUNION('19:22')
			);
			expect(encore.lignes[0].quantites).toEqual(mois(6, 10, 200));
		});
	});

	describe('aléas de planification', () => {
		let alea: Libre;
		it('S06-23 : Anne signale un aléa ; Claire le voit dans « ma journée »', async () => {
			alea = await ok(
				anne,
				'planification.signaler_alea',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: jeu.ids.Carotte,
					debouche_id: jeu.ids.magasin,
					sens: 'moins',
					pourcentage: 25,
					mois: 7,
					motif: 'maladie',
					mot: 'mouche de la carotte'
				},
				LE('11-02', '09:00')
			);
			expect(alea).toMatchObject({ pris_en_compte: false, sans_disponibilite: false });
			const journee = await ok(claire, 'journee.resume', {}, LE('11-02', '09:05'));
			expect(journee.planification.aleas_non_lus[0].texte).toBe(
				'Alouettes : Carotte, moins que planifié, environ 25 % à partir de novembre (maladie ou ravageur)'
			);
			const p = await ok(
				anne,
				'planification.ma_planification',
				{ campagne_id: c2027.id },
				LE('11-02', '09:05')
			);
			expect(p.lignes[0].quantites).toEqual(mois(4, 11, 300));
		});

		it('S06-24 : sans motif, moins 150 %, produit désactivé : refus', async () => {
			const base = {
				campagne_id: c2027.id,
				produit_planifiable_id: jeu.ids.Carotte,
				sens: 'moins',
				motif: 'climat'
			};
			const sansMotif = await refus(
				anne,
				'planification.signaler_alea',
				{ ...base, motif: undefined },
				LE('11-02', '09:10')
			);
			expect(sansMotif.message).toContain('choisissez le motif');
			const trop = await refus(
				anne,
				'planification.signaler_alea',
				{ ...base, pourcentage: 150 },
				LE('11-02', '09:10')
			);
			expect(trop.message).toContain('100 % au plus');
			await refus(
				anne,
				'planification.signaler_alea',
				{ ...base, produit_planifiable_id: jeu.ids['Pomme de terre'] },
				LE('11-02', '09:10')
			);
		});

		it('S06-25 : « pris en compte » ; Combe à −100 % : sans disponibilité, planification inchangée', async () => {
			await ok(
				claire,
				'planification.alea_pris_en_compte',
				{ alea_id: alea.id },
				LE('11-02', '10:00')
			);
			const vueAnne = await lire(anne, LE('11-02', '10:01'));
			expect(vueAnne.aleas).toMatchObject([{ id: alea.id, pris_en_compte: true }]);
			const r = await refus(
				claire,
				'planification.alea_pris_en_compte',
				{ alea_id: alea.id },
				LE('11-02', '10:02')
			);
			expect(r.message).toContain('déjà pris en compte');
			await ok(
				chloe,
				'planification.signaler_alea',
				{
					campagne_id: c2027.id,
					produit_planifiable_id: jeu.ids.Carotte,
					sens: 'moins',
					pourcentage: 100,
					motif: 'climat',
					mot: 'grêle'
				},
				LE('11-02', '11:00')
			);
			const vue = await lire(claire, LE('11-02', '11:01'));
			const carotte = vue.produits.find((p: { produit: string }) => p.produit === 'Carotte');
			expect(carotte.fermes_sans_disponibilite).toEqual([jeu.ids.Combe]);
			const combe = vue.planification.find((f: { ferme: string }) => f.ferme === 'Combe');
			expect(combe.lignes[0].quantites).toEqual(mois(4, 11, 300));
		});
	});

	describe('droits et traces', () => {
		it('S06-26 : Anne et Béatrice refusées ; Béatrice lit ; le journal garde chaque geste', async () => {
			const quand = LE('11-03');
			for (const [nom, parametres] of [
				[
					'planification.creer_lot',
					{
						campagne_id: c2027.id,
						produit_planifiable_id: jeu.ids.Carotte,
						quantite_mois: 10,
						mois_debut: 1,
						mois_fin: 2
					}
				],
				[
					'planification.changer_part',
					{ lot_id: lots[1].id, version: 1, ferme_id: jeu.ids.Alouettes, part: 100 }
				],
				['planification.repondre', { campagne_id: c2027.id }],
				['planification.alea_pris_en_compte', { alea_id: lots[1].id }]
			] as const) {
				expect((await refus(anne, nom, parametres, quand)).statut).toBe(403);
			}
			const autre = await refus(
				anne,
				'planification.ma_planification',
				{ campagne_id: c2027.id, ferme_id: jeu.ids.Combe },
				quand
			);
			expect(autre.statut).toBe(403);
			expect(
				(
					await refus(
						beatrice,
						'planification.changer_part',
						{ lot_id: lots[1].id, version: 1, ferme_id: jeu.ids.Alouettes, part: 100 },
						quand
					)
				).statut
			).toBe(403);
			const vue = await lire(beatrice, quand);
			expect(vue.lots).toHaveLength(5);
			expect(vue.aleas).toHaveLength(2);
			expect(lotDe(vue, 1).parts).toHaveLength(2);
			for (const type of [
				'campagne_planification',
				'ventes_estimees',
				'lot_planification',
				'demande_lot',
				'alea_planification'
			]) {
				expect((await traces(type)).length).toBeGreaterThan(0);
			}
		});
	});
});
