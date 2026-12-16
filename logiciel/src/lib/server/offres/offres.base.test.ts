/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument -- réponses JSON de l'API lues telles quelles */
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
import { lireHistorique } from '../base/historique';
import { alerte, dateVente, ligneOffre, offre, tourneeType } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 5 (docs/cahier-des-charges/scenarios/lot-05.md) : S05-01 à S05-27.
// Le jeu de base est chargé le lundi 2/11/2026 : les tournées valent dès ce jour, ce qui permet les offres passées
// de novembre (vraisemblance, reprise). Base à part : le calendrier est commun à toute l'installation.
describe.skipIf(sansBase)('offres des fermes (lot 5.2)', () => {
	const nomBase = `cageot_essai_off_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const CHARGEMENT = new Date('2026-11-02T08:00:00+01:00');
	const JEUDI_15H = new Date('2026-12-10T15:00:00+01:00');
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
		return (r.corps as { erreur: { message: string } }).erreur;
	};

	const appelant = async (nom: string, instant = JEUDI_15H): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], instant)
	});
	let anne: Appelant, paul: Appelant, claire: Appelant, chloe: Appelant, denis: Appelant;

	/** Identifiant de la date de vente d'un jour, d'une tournée et d'un débouché. */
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
	/** Offre passée, écrite directement (validée), pour la vraisemblance et la reprise. */
	const offrePassee = async (ferme: string, jour: string, lignes: [string, number][]) => {
		const [o] = await db
			.insert(offre)
			.values({
				fermeId: jeu.ids[ferme],
				dateVenteId: await dv(jour, 'T-LUN', 'magasin'),
				etat: 'validee',
				envoyeeLe: new Date(`${jour}T06:00:00Z`),
				valideeLe: new Date(`${jour}T06:00:00Z`)
			})
			.returning();
		for (const [p, q] of lignes)
			await db.insert(ligneOffre).values({ offreId: o.id, produitId: jeu.ids[p], quantite: q });
	};
	let D1: string, D2: string, D3: string;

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
		anne = await appelant('Anne Alouettes');
		paul = await appelant('Paul Alouettes');
		chloe = await appelant('Chloé Combe');
		denis = await appelant('Denis Dolmen');
		for (const [jour, q] of [
			['2026-11-09', 28],
			['2026-11-16', 30],
			['2026-11-23', 26],
			['2026-11-30', 28]
		] as const)
			await offrePassee('Alouettes', jour, [['P1', q]]);
		await offrePassee('Alouettes', '2026-12-07', [
			['P1', 28],
			['P3', 6],
			['P6', 4]
		]);
		await offrePassee('Dolmen', '2026-11-30', [['P4', 20]]);
		// Bouleau : indisponible du 12 au 20/12 (congés).
		const bruno = await appelant('Bruno Bouleau', CHARGEMENT);
		await ok(
			bruno,
			'calendrier.indisponibilites.declarer',
			{ ferme_id: jeu.ids.Bouleau, du: '2026-12-12', au: '2026-12-20', motif: 'congés' },
			CHARGEMENT
		);
		D1 = await dv('2026-12-14', 'T-LUN', 'magasin');
		D2 = await dv('2026-12-16', 'T-MER', 'magasin');
		D3 = await dv('2026-12-16', 'T-MER', 'restauration_collective');
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	const lire = (qui: Appelant, dateVenteId: string, instant = JEUDI_15H, fermeId?: string) =>
		ok(qui, 'offres.lire', { date_vente_id: dateVenteId, ferme_id: fermeId }, instant);
	const lignes = (l: [string, number][]) =>
		l.map(([p, q]) => ({ produit_id: jeu.ids[p], quantite: q }));

	it('S05-01 : rappel du calendrier et produits habituels de la ferme', async () => {
		const vue = await lire(anne, D1);
		expect(vue.rappel.jour_plateforme).toBe('2026-12-14');
		expect(vue.rappel.livraison_ferme).toEqual({
			jour: '2026-12-14',
			debut: '07:00',
			fin: '09:00',
			site: 'Plateforme principale'
		});
		expect(vue.rappel.limite_offres).toBe('2026-12-11T09:00:00.000Z'); // vendredi 10 h à Paris
		expect(vue.rappel.bon_commande).toBe('2026-12-11T15:00:00.000Z'); // vendredi 16 h
		expect(vue.offre).toBeNull();
		expect(vue.modifiable).toBe(true);
		expect(vue.produits_habituels.map((p: { produit_id: string }) => p.produit_id).sort()).toEqual(
			[jeu.ids.P1, jeu.ids.P3, jeu.ids.P6].sort()
		);
		// La liste des livraisons ouvertes d'Anne commence par ce lundi-là… après celles qui précèdent.
		const ouvertes = await ok(anne, 'offres.livraisons_ouvertes', {}, JEUDI_15H);
		expect(ouvertes.map((o: { jour_plateforme: string }) => o.jour_plateforme)).toEqual(
			[...ouvertes.map((o: { jour_plateforme: string }) => o.jour_plateforme)].sort()
		);
		expect(ouvertes.some((o: { date_vente_id: string }) => o.date_vente_id === D1)).toBe(true);
	});

	it('S05-10 : sur D1 vide, Anne reprend sa dernière offre ; P6, désactivé, est signalé', async () => {
		const p6 = await ok(claire, 'produits.lire', { id: jeu.ids.P6 }, JEUDI_15H);
		await ok(claire, 'produits.desactiver', { id: jeu.ids.P6, version: p6.version }, JEUDI_15H);
		const r = await ok(anne, 'offres.reprendre_derniere', { date_vente_id: D1 }, JEUDI_15H);
		expect(r.reprise_du).toBe('2026-12-07');
		expect(r.offre.etat).toBe('brouillon');
		expect(
			r.offre.lignes.map((l: { produit_id: string; quantite: number }) => [
				l.produit_id,
				l.quantite
			])
		).toEqual(
			expect.arrayContaining([
				[jeu.ids.P1, 28],
				[jeu.ids.P3, 6]
			])
		);
		expect(r.offre.lignes).toHaveLength(2);
		expect(r.omis).toEqual([
			expect.objectContaining({ produit_id: jeu.ids.P6, raison: 'n’est plus proposé' })
		]);
		// Une seconde reprise est refusée : l'offre a déjà des produits.
		const corps = await refus(anne, 'offres.reprendre_derniere', { date_vente_id: D1 }, JEUDI_15H);
		expect(corps.message).toMatch(/déjà des produits/);
	});

	it('S05-07 : 8 colis au lieu de 28 d’habitude : confirmation demandée, puis alerte gardée', async () => {
		const brouillon = await lire(anne, D1);
		const demande = {
			date_vente_id: D1,
			version: brouillon.offre.version,
			lignes: lignes([['P1', 8]])
		};
		const sans = await ok(anne, 'offres.envoyer', demande, JEUDI_15H);
		expect(sans.enregistree).toBe(false);
		expect(sans.a_confirmer).toHaveLength(1);
		expect(sans.a_confirmer[0].message).toMatch(/8 colis, d’habitude 28/);
		expect((await lire(anne, D1)).offre.etat).toBe('brouillon');
		const avec = await ok(
			anne,
			'offres.envoyer',
			{ ...demande, confirmer_inhabituel: true },
			JEUDI_15H
		);
		expect(avec.offre.etat).toBe('envoyee');
		expect(avec.offre.lignes[0]).toMatchObject({ inhabituelle: true, moyenne_reference: 28 });
		// Dolmen n'a qu'une offre passée : pas de contrôle.
		const dolmen = await ok(
			denis,
			'offres.envoyer',
			{ date_vente_id: D1, lignes: lignes([['P4', 1]]) },
			JEUDI_15H
		);
		expect(dolmen.enregistree).toBe(true);
		expect(dolmen.offre.lignes[0].inhabituelle).toBe(false);
	});

	it('S05-02 : Anne envoie 12 P1 et 6 P3 avec un mot ; totaux en colis, kg et caisses', async () => {
		const avant = await lire(anne, D1);
		const r = await ok(
			anne,
			'offres.envoyer',
			{
				date_vente_id: D1,
				version: avant.offre.version,
				lignes: lignes([
					['P1', 12],
					['P3', 6]
				]),
				mot: 'livraison vers 8 h 30'
			},
			JEUDI_15H
		);
		expect(r.enregistree).toBe(true);
		expect(r.offre.etat).toBe('envoyee');
		expect(r.offre.mot).toBe('livraison vers 8 h 30');
		// 12 colis n'est pas inhabituel : l'alerte de S05-07 disparaît.
		expect(r.offre.lignes.every((l: { inhabituelle: boolean }) => !l.inhabituelle)).toBe(true);
		expect(r.offre.totaux).toEqual({
			colis: 18,
			kg: 150,
			poidsIncomplet: false,
			caisses: { GB: 6, PH: 12 },
			caissesAPreciser: 0
		});
		const historique = await lireHistorique(db, 'offre', r.offre.id);
		expect(historique.map((h) => h.action)).toEqual(['creation', 'modification', 'modification']);
	});

	it('S05-03 : Chloé (Sud) livre le mardi pour les deux débouchés du mercredi ; une offre par débouché', async () => {
		const ouvertes = await ok(chloe, 'offres.livraisons_ouvertes', {}, JEUDI_15H);
		const mardi = ouvertes.filter(
			(o: { jour_plateforme: string }) => o.jour_plateforme === '2026-12-15'
		);
		expect(mardi.map((o: { debouche: string }) => o.debouche).sort()).toEqual([
			'Magasin',
			'Restauration collective'
		]);
		const r = await ok(
			chloe,
			'offres.envoyer',
			{ date_vente_id: D3, lignes: lignes([['P3', 8]]) },
			JEUDI_15H
		);
		expect(r.rappel.livraison_ferme.jour).toBe('2026-12-15');
		expect((await lire(chloe, D2)).offre).toBeNull();
	});

	it('S05-04 et S05-05 : avant l’heure limite, Anne modifie ; après, refus', async () => {
		const avant = await lire(anne, D1);
		const r = await ok(
			anne,
			'offres.ecrire',
			{
				date_vente_id: D1,
				version: avant.offre.version,
				lignes: lignes([
					['P1', 14],
					['P3', 6]
				]),
				mot: avant.offre.mot
			},
			VENDREDI('09:40')
		);
		expect(r.offre.etat).toBe('envoyee');
		expect(
			r.offre.lignes.find((l: { produit_id: string }) => l.produit_id === jeu.ids.P1).quantite
		).toBe(14);
		const corps = await refus(
			anne,
			'offres.ecrire',
			{
				date_vente_id: D1,
				version: r.offre.version,
				lignes: lignes([
					['P1', 15],
					['P3', 6]
				])
			},
			VENDREDI('10:01')
		);
		expect(corps.message).toMatch(/heure limite est passée.*Changer ma disponibilité/);
		// Après le bon de commande (vendredi 16 h), puis après la livraison, la raison change (lot 5.3).
		const apresBon = await ok(anne, 'offres.lire', { date_vente_id: D1 }, VENDREDI('16:00'));
		expect(apresBon.raison).toBe('le bon de commande est parti : appelez la coordination');
		const apres = await ok(
			anne,
			'offres.lire',
			{ date_vente_id: D1 },
			new Date('2026-12-15T08:00:00+01:00')
		);
		expect(apres).toMatchObject({ modifiable: false, raison: 'cette livraison est passée' });
	});

	it('S05-06 : deux personnes de la même ferme ne s’écrasent pas', async () => {
		const D = await dv('2026-12-21', 'T-LUN', 'magasin');
		const v1 = await ok(
			anne,
			'offres.ecrire',
			{ date_vente_id: D, lignes: lignes([['P1', 10]]) },
			JEUDI_15H
		);
		const v2 = await ok(
			anne,
			'offres.ecrire',
			{ date_vente_id: D, version: v1.offre.version, lignes: lignes([['P1', 11]]) },
			JEUDI_15H
		);
		const r = await agir(
			paul,
			'offres.ecrire',
			{ date_vente_id: D, version: v1.offre.version, lignes: lignes([['P1', 9]]) },
			JEUDI_15H
		);
		expect(r.statut).toBe(409);
		expect((await lire(paul, D)).offre.version).toBe(v2.offre.version);
	});

	it('S05-08 : un produit réservé à la restauration collective est refusé dans une offre magasin', async () => {
		const p7 = await ok(
			claire,
			'produits.creer',
			{
				produit_planifiable_id: jeu.ids.Carotte,
				conditionnement_id: jeu.ids['colis 10 kg'],
				debouche_id: jeu.ids.restauration_collective,
				libelle: 'P7 Carotte colis 10 kg restauration',
				unite_stock: 'kg',
				poids_colis_grammes: 10_000,
				emballage_id: jeu.ids.PH
			},
			JEUDI_15H
		);
		jeu.ids.P7 = p7.id;
		const D = await dv('2026-12-21', 'T-LUN', 'magasin');
		const avant = await lire(anne, D);
		const corps = await refus(
			anne,
			'offres.ecrire',
			{ date_vente_id: D, version: avant.offre.version, lignes: lignes([['P7', 5]]) },
			JEUDI_15H
		);
		expect(corps.message).toMatch(/n’est pas proposé pour le débouché magasin/);
		// Le même produit passe pour la restauration collective.
		const rc = await ok(
			anne,
			'offres.ecrire',
			{ date_vente_id: D3, lignes: lignes([['P7', 5]]) },
			JEUDI_15H
		);
		expect(rc.enregistree).toBe(true);
	});

	it('S05-09 : Gaëlle n’a aucune offre précédente à reprendre', async () => {
		const gaelle = await appelant('Gaëlle Genêt');
		const corps = await refus(
			gaelle,
			'offres.reprendre_derniere',
			{ date_vente_id: D1 },
			JEUDI_15H
		);
		expect(corps.message).toMatch(/aucune offre précédente/);
		expect((await lire(gaelle, D1)).offre).toBeNull();
	});

	it('S05-11 : ferme suspendue, sortie ou indisponible : pas d’offre', async () => {
		const houx = await db.select().from(offre).where(eq(offre.fermeId, jeu.ids.Houx));
		expect(houx).toHaveLength(0);
		for (const [nom, motif] of [['Bruno Bouleau', /indisponible.*congés/]] as const) {
			const qui = await appelant(nom);
			const corps = await refus(
				qui,
				'offres.ecrire',
				{ date_vente_id: D1, lignes: lignes([['P1', 1]]) },
				JEUDI_15H
			);
			expect(corps.message).toMatch(motif);
		}
		// Houx (suspendue) et Iris (sortie) : aucune personne dans le jeu de base ; la règle se lit sur la vue
		// d'une personne de coordination qui consulte leur offre.
		const houxVue = await lire(claire, D1, JEUDI_15H, jeu.ids.Houx);
		expect(houxVue.modifiable).toBe(false);
		expect(houxVue.raison).toMatch(/suspendue/);
		const irisVue = await lire(claire, D1, JEUDI_15H, jeu.ids.Iris);
		expect(irisVue.raison).toMatch(/sortie/);
	});

	it('S05-12 : une offre envoyée a au moins un produit', async () => {
		const gaelle = await appelant('Gaëlle Genêt');
		const corps = await refus(
			gaelle,
			'offres.envoyer',
			{ date_vente_id: D1, lignes: [] },
			JEUDI_15H
		);
		expect(corps.message).toMatch(/au moins un produit/);
	});

	it('S05-14 et S05-15 : offres reçues, fermes sans offre, validation des offres sans alerte', async () => {
		const D = await dv('2026-12-28', 'T-LUN', 'magasin');
		// Écureuils garde un brouillon jamais envoyé.
		await ok(
			anne,
			'offres.envoyer',
			{ date_vente_id: D, lignes: lignes([['P1', 8]]), confirmer_inhabituel: true },
			JEUDI_15H
		);
		await ok(
			denis,
			'offres.envoyer',
			{ date_vente_id: D, lignes: lignes([['P4', 20]]) },
			JEUDI_15H
		);
		const emile = await appelant('Émile Écureuils');
		await ok(emile, 'offres.ecrire', { date_vente_id: D, lignes: lignes([['P5', 2]]) }, JEUDI_15H);
		const recues = await ok(claire, 'offres.recues', { date_vente_id: D }, VENDREDI('10:05'));
		const nom = (x: { ferme: { nom_court: string } }) => x.ferme.nom_court;
		expect(recues.recues.map(nom)).toEqual(['Alouettes', 'Dolmen']);
		const alouettes = recues.recues[0];
		expect(alouettes.alertes).toEqual([expect.stringMatching(/8 colis, d’habitude \d+/)]);
		// Le 28/12, Bouleau n'est plus indisponible (congés du 12 au 20/12).
		expect(recues.sans_offre.map(nom)).toEqual(['Bouleau', 'Combe', 'Écureuils', 'Genêt']);
		expect(
			recues.sans_offre.find((s: { ferme: { nom_court: string } }) => nom(s) === 'Écureuils')
				.brouillon_non_envoye
		).toBe(true);
		expect(recues.indisponibles).toEqual([]);
		const lundi14 = await ok(claire, 'offres.recues', { date_vente_id: D1 }, VENDREDI('10:05'));
		expect(lundi14.indisponibles.map(nom)).toEqual(['Bouleau']);
		expect(recues.a_valider).toBe(2);
		const v = await ok(
			claire,
			'offres.valider_sans_alerte',
			{ date_vente_id: D },
			VENDREDI('10:06')
		);
		expect(v.validees).toEqual(['Dolmen']);
		expect(v.laissees).toEqual([expect.objectContaining({ ferme: 'Alouettes' })]);
		const ensuite = await ok(claire, 'offres.recues', { date_vente_id: D }, VENDREDI('10:07'));
		const a = ensuite.recues.find((x: { ferme: { nom_court: string } }) => nom(x) === 'Alouettes');
		const valide = await ok(
			claire,
			'offres.valider',
			{ id: a.offre_id, version: a.version },
			VENDREDI('10:08')
		);
		expect(valide.etat).toBe('validee');
	});

	it('S05-16 : refus d’une ligne avec motif, alerte à la ferme, puis rétablissement', async () => {
		const D = await dv('2026-12-28', 'T-LUN', 'magasin');
		const vue = await lire(claire, D, VENDREDI('10:10'), jeu.ids.Dolmen);
		const ligne = vue.offre.lignes[0];
		await refus(
			claire,
			'offres.lignes.refuser',
			{ id: ligne.id, version: ligne.version, motif: ' ' },
			VENDREDI('10:10')
		);
		const r = await ok(
			claire,
			'offres.lignes.refuser',
			{ id: ligne.id, version: ligne.version, motif: 'calibre hors cahier des charges' },
			VENDREDI('10:10')
		);
		expect(r.refusee).toBe(true);
		const pourDenis = await lire(denis, D, VENDREDI('10:11'));
		expect(pourDenis.offre.lignes[0]).toMatchObject({
			refusee: true,
			refus_motif: 'calibre hors cahier des charges'
		});
		expect(pourDenis.offre.totaux.colis).toBe(0);
		const alertes = await ok(denis, 'alertes.lister', { etat: 'ouverte' }, VENDREDI('10:11'));
		expect(alertes.some((x: { type: string }) => x.type === 'offre_ligne_refusee')).toBe(true);
		// Anne, d'une autre ferme, ne voit pas cette alerte.
		const pourAnne = await ok(anne, 'alertes.lister', { etat: 'ouverte' }, VENDREDI('10:11'));
		expect(pourAnne.some((x: { type: string }) => x.type === 'offre_ligne_refusee')).toBe(false);
		await ok(
			claire,
			'offres.lignes.retablir',
			{ id: ligne.id, version: r.version },
			VENDREDI('10:12')
		);
		expect((await lire(denis, D, VENDREDI('10:13'))).offre.totaux.colis).toBe(20);
		const ouvertes = await db
			.select()
			.from(alerte)
			.where(and(eq(alerte.objetId, ligne.id), eq(alerte.etat, 'ouverte')));
		expect(ouvertes).toHaveLength(0);
	});

	it('S05-17 : une offre validée puis modifiée par la ferme avant la limite redevient à valider', async () => {
		const D = await dv('2027-01-04', 'T-LUN', 'magasin');
		const envoi = await ok(
			denis,
			'offres.envoyer',
			{ date_vente_id: D, lignes: lignes([['P4', 20]]) },
			JEUDI_15H
		);
		await ok(
			claire,
			'offres.valider',
			{ id: envoi.offre.id, version: envoi.offre.version },
			new Date('2026-12-10T18:00:00+01:00')
		);
		const valide = await lire(denis, D, VENDREDI('08:00'));
		expect(valide.offre.etat).toBe('validee');
		const r = await ok(
			denis,
			'offres.ecrire',
			{ date_vente_id: D, version: valide.offre.version, lignes: lignes([['P4', 18]]) },
			VENDREDI('08:00')
		);
		expect(r.offre.etat).toBe('envoyee');
		const recues = await ok(claire, 'offres.recues', { date_vente_id: D }, VENDREDI('08:05'));
		expect(
			recues.recues.find((x: { offre_id: string }) => x.offre_id === envoi.offre.id).etat
		).toBe('envoyee');
		// Valider une version qui n'est plus celle de l'écran : conflit, rien n'est validé.
		const vieux = await agir(
			claire,
			'offres.valider',
			{ id: envoi.offre.id, version: valide.offre.version },
			VENDREDI('08:06')
		);
		expect(vieux.statut).toBe(409);
	});

	it('S05-18 : après la limite, la coordination corrige avec un motif ; sans motif, refus', async () => {
		const D = await dv('2026-12-28', 'T-LUN', 'magasin');
		const vue = await lire(claire, D, VENDREDI('11:00'), jeu.ids.Alouettes);
		await refus(
			claire,
			'offres.corriger',
			{ id: vue.offre.id, version: vue.offre.version, lignes: lignes([['P1', 10]]) },
			VENDREDI('11:00')
		);
		const r = await ok(
			claire,
			'offres.corriger',
			{
				id: vue.offre.id,
				version: vue.offre.version,
				lignes: lignes([['P1', 10]]),
				motif: 'appel de la ferme'
			},
			VENDREDI('11:00')
		);
		expect(r.modifiees).toBe(1);
		expect(r.etat).toBe('validee');
		const h = await lireHistorique(db, 'offre', vue.offre.id);
		expect(h.at(-1)?.apres).toMatchObject({ motif: 'appel de la ferme', par: 'coordination' });
		const alertes = await ok(anne, 'alertes.lister', { etat: 'ouverte' }, VENDREDI('11:01'));
		expect(alertes.some((x: { type: string }) => x.type === 'offre_corrigee')).toBe(true);
		// La ferme elle-même ne passe pas par cette action.
		const parAnne = await agir(
			anne,
			'offres.corriger',
			{ id: vue.offre.id, version: r.version, lignes: lignes([['P1', 12]]), motif: 'x' },
			VENDREDI('11:02')
		);
		expect(parAnne.statut).toBe(403);
	});

	it('S05-19 : « ma journée » de Claire montre le mot d’Alouettes, pas l’offre de Dolmen sans mot', async () => {
		const journee = await ok(claire, 'journee.resume', {}, VENDREDI('12:00'));
		const surD1 = journee.mots_des_fermes.filter(
			(m: { livraison: string }) => m.livraison === '2026-12-14'
		);
		expect(surD1).toEqual([
			{
				ferme: 'Alouettes',
				livraison: '2026-12-14',
				debouche: 'Magasin',
				mot: 'livraison vers 8 h 30'
			}
		]);
		// La ferme n'a pas ce bloc : il est réservé à la coordination et au bureau.
		const sienne = await ok(anne, 'journee.resume', {}, VENDREDI('12:00'));
		expect(sienne.mots_des_fermes).toBeNull();
	});

	describe('changement de disponibilité (lot 5.5)', () => {
		const quantiteDe = async (produit: string, instant: Date) => {
			const v = await lire(anne, D1, instant);
			return v.offre.lignes.find((l: { produit_id: string }) => l.produit_id === jeu.ids[produit])
				?.quantite as number;
		};
		const demander = (qui: Appelant, produit: string, quantite: number, motif: string, h: string) =>
			agir(
				qui,
				'offres.changer_disponibilite',
				{ date_vente_id: D1, produit_id: jeu.ids[produit], quantite, motif },
				VENDREDI(h)
			);
		const requeteLue = (id: string, h: string) => ok(claire, 'requetes.lire', { id }, VENDREDI(h));
		let premiere: string;

		it('S05-27 : avant l’heure limite, renvoi vers « Mon offre »', async () => {
			const r = await demander(anne, 'P1', 10, 'récolte plus faible', '09:00');
			expect(r.statut).toBe(422);
			expect((r.corps as { erreur: { message: string } }).erreur.message).toMatch(
				/avant l’heure limite.*Mon offre/
			);
			const v = await lire(anne, D1, VENDREDI('09:00'));
			expect(v.changement_possible).toBe(false);
		});

		it('S05-21 : après la limite, Anne demande une baisse ; l’offre ne change pas avant le contrôle', async () => {
			const avant = await quantiteDe('P1', VENDREDI('11:30'));
			const r = await demander(anne, 'P1', avant - 4, 'récolte plus faible', '11:30');
			expect(r.statut, JSON.stringify(r.corps)).toBe(200);
			const res = r.corps.resultat as Record<string, unknown>;
			expect(res).toMatchObject({
				avant,
				demandee: avant - 4,
				impact: 'baisse de 4 colis ; commandes prises : pas encore lues dans l’outil de vente'
			});
			premiere = res.requete_id as string;
			expect(await quantiteDe('P1', VENDREDI('11:31'))).toBe(avant);
			const v = await lire(anne, D1, VENDREDI('11:31'));
			expect(v.changement_possible).toBe(true);
			expect(v.changements[0]).toMatchObject({ etat: 'en_attente', demandee: avant - 4 });
			const journee = await ok(claire, 'journee.resume', {}, VENDREDI('11:32'));
			expect(journee.requetes_a_controler.ids).toContain(premiere);
			// Un motif hors liste est refusé.
			expect((await demander(anne, 'P1', 3, 'météo', '11:33')).statut).toBe(400);
		});

		it('S05-26 : ni Paul (même ferme) ni Anne elle-même ne valident la demande', async () => {
			const q = await requeteLue(premiere, '11:40');
			for (const qui of [paul, anne]) {
				const r = await agir(
					qui,
					'requetes.valider_lignes',
					{ id: premiere, version: q.version, lignes: [q.lignes[0].id] },
					VENDREDI('11:40')
				);
				expect(r.statut).toBe(403);
			}
		});

		it('S05-22 : Claire valide ; la ligne prend la nouvelle quantité, « À reporter dans l’outil de vente »', async () => {
			const q = await requeteLue(premiere, '11:45');
			expect(q.lignes[0].libelle).toMatch(/Alouettes · Carotte.*À reporter dans l’outil de vente/);
			const demandee = q.lignes[0].quantite as number;
			await ok(
				claire,
				'requetes.valider_lignes',
				{ id: premiere, version: q.version, lignes: [q.lignes[0].id] },
				VENDREDI('11:45')
			);
			expect(await quantiteDe('P1', VENDREDI('11:46'))).toBe(demandee);
			const v = await lire(anne, D1, VENDREDI('11:46'));
			expect(v.changements[0]).toMatchObject({
				etat: 'validee',
				a_reporter: 'À reporter dans l’outil de vente'
			});
			const h = await lireHistorique(db, 'offre', v.offre.id);
			expect(h.at(-1)?.apres).toMatchObject({
				par: 'changement de disponibilité',
				quantite: demandee,
				a_reporter: 'À reporter dans l’outil de vente'
			});
		});

		it('S05-23 : une hausse n’est jamais validée seule ; Claire la valide en un geste', async () => {
			const avant = await quantiteDe('P1', VENDREDI('12:00'));
			const r = await demander(anne, 'P1', avant + 3, 'récolte plus forte', '12:00');
			const id = (r.corps.resultat as { requete_id: string }).requete_id;
			let q = await requeteLue(id, '12:01');
			const sansEcart = await ok(
				claire,
				'requetes.valider_lignes',
				{ id, version: q.version, sans_ecart: true },
				VENDREDI('12:01')
			);
			expect(sansEcart.validees).toEqual([]);
			expect(await quantiteDe('P1', VENDREDI('12:02'))).toBe(avant);
			q = await requeteLue(id, '12:02');
			await ok(
				claire,
				'requetes.valider_lignes',
				{ id, version: q.version, lignes: [q.lignes[0].id] },
				VENDREDI('12:02')
			);
			expect(await quantiteDe('P1', VENDREDI('12:03'))).toBe(avant + 3);
		});

		it('S05-24 : Claire refuse avec un motif ; rien ne change et Anne voit le motif', async () => {
			const avant = await quantiteDe('P3', VENDREDI('12:10'));
			const r = await demander(anne, 'P3', 2, 'casse', '12:10');
			const id = (r.corps.resultat as { requete_id: string }).requete_id;
			const q = await requeteLue(id, '12:11');
			await ok(
				claire,
				'requetes.renvoyer_ligne',
				{ ligne_id: q.lignes[0].id, commentaire: 'commandes déjà préparées' },
				VENDREDI('12:11')
			);
			expect(await quantiteDe('P3', VENDREDI('12:12'))).toBe(avant);
			const v = await lire(anne, D1, VENDREDI('12:12'));
			expect(v.changements.find((c: { requete_id: string }) => c.requete_id === id)).toMatchObject({
				etat: 'renvoyee',
				commentaire_controle: 'commandes déjà préparées'
			});
		});

		it('S05-25 : après le bon de commande, refus : appeler la coordination', async () => {
			const r = await demander(anne, 'P1', 1, 'casse', '16:30');
			expect(r.statut).toBe(422);
			expect((r.corps as { erreur: { message: string } }).erreur.message).toBe(
				'le bon de commande est parti : appelez la coordination'
			);
		});
	});

	it('S05-13 : une livraison annulée se lit encore mais ne se modifie plus', async () => {
		const D = await dv('2026-12-21', 'T-LUN', 'magasin');
		const [d] = await db.select().from(dateVente).where(eq(dateVente.id, D));
		await ok(
			claire,
			'calendrier.dates.fermer',
			{ id: D, version: d.version, etat: 'annulee', motif: 'route coupée' },
			JEUDI_15H
		);
		const vue = await lire(anne, D);
		expect(vue.offre).not.toBeNull();
		expect(vue.modifiable).toBe(false);
		expect(vue.raison).toMatch(/annulée : route coupée/);
		const corps = await refus(
			anne,
			'offres.ecrire',
			{ date_vente_id: D, version: vue.offre.version, lignes: lignes([['P1', 3]]) },
			JEUDI_15H
		);
		expect(corps.message).toMatch(/annulée/);
	});

	it('S05-20 : une ferme ne lit pas l’offre d’une autre ; l’assistant A lit mais ne valide pas', async () => {
		const D = await dv('2026-12-28', 'T-LUN', 'magasin');
		const r = await agir(
			anne,
			'offres.lire',
			{ date_vente_id: D, ferme_id: jeu.ids.Dolmen },
			VENDREDI('12:00')
		);
		expect(r.statut).toBe(403);
		const assistant: Appelant = {
			type: 'acces',
			id: jeu.ids['Assistant A'],
			niveau: 1,
			responsableId: jeu.ids['Adam Admin'],
			droits: {
				utilisateurId: jeu.ids['Adam Admin'],
				roles: ['coordination'],
				fermes: [],
				saisieControle: false
			}
		};
		const recues = await ok(assistant, 'offres.recues', { date_vente_id: D }, VENDREDI('12:00'));
		expect(recues.recues.length).toBeGreaterThan(0);
		const valider = await agir(
			assistant,
			'offres.valider',
			{ id: recues.recues[0].offre_id, version: recues.recues[0].version },
			VENDREDI('12:00')
		);
		expect(valider.statut).toBe(403);
	});
});
