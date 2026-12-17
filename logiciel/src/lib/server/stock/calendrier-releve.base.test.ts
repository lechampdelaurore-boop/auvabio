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
import { requete } from '../base/schema';
import { droitsDe } from '../comptes/droits';

// Scénarios du lot 9 (docs/cahier-des-charges/scenarios/lot-09.md) : S09-01 à S09-10. Ils se suivent.
// Jeu de base chargé le jeudi 10/12/2026 à 8 h.
describe.skipIf(sansBase)('calendrier des relevés du bâtiment (lot 9.2)', () => {
	const nomBase = `cageot_essai_inv_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const LE = (jour: string, h = '08:00', mois = '12') =>
		new Date(`2026-${mois}-${jour}T${h}:00+01:00`);
	const CHARGEMENT = LE('10');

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
	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], CHARGEMENT)
	});
	let claire: Appelant, bastien: Appelant, beatrice: Appelant, anne: Appelant;

	const calendrier = (instant: Date, qui = bastien): Promise<Libre> =>
		ok(qui, 'stock.releves.calendrier', {}, instant);
	const zoneDe = (c: Libre, nom: string) => c.zones.find((z: { zone: string }) => z.zone === nom);
	const aRelever = (c: Libre) =>
		c.zones.filter((z: Libre) => z.a_relever_aujourdhui).map((z: Libre) => z.zone);
	const releveDirect = async (
		zone: string,
		saisieLe: Date,
		etat: 'validee' | 'brouillon' | 'annulee'
	) =>
		db.insert(requete).values({
			type: 'releve_stock',
			etat,
			auteurType: 'utilisateur',
			auteurId: jeu.ids['Bastien Bâtiment'],
			zoneId: jeu.ids[zone],
			saisieLe,
			recueLe: saisieLe
		});
	const regler = (cle: string, valeur: unknown, instant: Date) =>
		ok(claire, 'reglages.modifier', { cle, valeur, valable_a_partir_de: instant }, instant);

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
		bastien = await appelant('Bastien Bâtiment');
		beatrice = await appelant('Béatrice Bureau');
		anne = await appelant('Anne Alouettes');
		// § 1.2 : R0 (chambre chaude, 20/11) et R1 (chambre froide, 11/12), validés.
		await releveDirect('Chambre chaude', LE('20', '07:10', '11'), 'validee');
		await releveDirect('Chambre froide', LE('11', '07:20'), 'validee');
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	it('S09-01 : mardi 15/12 à 7 h, les trois zones à relever, dans l’ordre', async () => {
		const c = await calendrier(LE('15', '07:00'));
		expect(c.jour).toBe('2026-12-15');
		expect(c.jour_de_releve).toBe(true);
		expect(c.jours).toEqual([2, 5]);
		expect(c.zones.map((z: Libre) => z.zone)).toEqual([
			'Chambre froide',
			'Chambre chaude',
			'Entrepôt'
		]);
		expect(aRelever(c)).toEqual(['Chambre froide', 'Chambre chaude', 'Entrepôt']);
		expect(zoneDe(c, 'Chambre froide')).toMatchObject({
			dernier_releve: { etat: 'validee', par: 'Bastien Bâtiment' },
			jours_depuis: 4,
			en_retard: false
		});
		expect(new Date(zoneDe(c, 'Chambre froide').dernier_releve.saisie_le)).toEqual(
			LE('11', '07:20')
		);
		expect(zoneDe(c, 'Chambre chaude')).toMatchObject({ jours_depuis: 25, en_retard: true });
		expect(zoneDe(c, 'Entrepôt')).toMatchObject({
			dernier_releve: null,
			jours_depuis: null,
			en_retard: true
		});
	});

	it('S09-02 : relevé de la chambre froide envoyé à 7 h 30', async () => {
		const b = await ok(
			bastien,
			'requetes.creer_brouillon',
			{
				type: 'releve_stock',
				zone_id: jeu.ids['Chambre froide'],
				saisie_le: LE('15', '07:30'),
				cle_appareil: `tel-${randomUUID()}`,
				lignes: [{ cible: 'L-26-00001', quantite: 6 }]
			},
			LE('15', '07:35')
		);
		await ok(bastien, 'requetes.envoyer', { id: b.id, version: b.version }, LE('15', '07:35'));
		const c = await calendrier(LE('15', '08:00'));
		expect(zoneDe(c, 'Chambre froide')).toMatchObject({
			relevee_aujourdhui: true,
			a_relever_aujourdhui: false,
			jours_depuis: 0,
			dernier_releve: { etat: 'envoyee' }
		});
		expect(aRelever(c)).toEqual(['Chambre chaude', 'Entrepôt']);
	});

	it('S09-03 : un brouillon ou un relevé annulé ne compte pas', async () => {
		await releveDirect('Entrepôt', LE('15', '07:40'), 'brouillon');
		await releveDirect('Entrepôt', LE('15', '07:45'), 'annulee');
		const c = await calendrier(LE('15', '08:00'));
		expect(zoneDe(c, 'Entrepôt')).toMatchObject({
			dernier_releve: null,
			a_relever_aujourdhui: true
		});
	});

	it('S09-04 : mercredi, pas un jour de relevé ; un relevé du mercredi compte', async () => {
		let c = await calendrier(LE('16', '09:00'));
		expect(c.jour_de_releve).toBe(false);
		expect(c.prochain_jour).toBe('2026-12-18');
		expect(aRelever(c)).toEqual([]);
		await releveDirect('Chambre chaude', LE('16', '09:10'), 'validee');
		c = await calendrier(LE('16', '09:20'));
		expect(zoneDe(c, 'Chambre chaude')).toMatchObject({ jours_depuis: 0, en_retard: false });
		const j = await ok(bastien, 'journee.resume', {}, LE('16', '09:20'));
		expect(j.releves).toEqual({
			jour_de_releve: false,
			a_relever: [],
			prochain_jour: '2026-12-18'
		});
	});

	it('S09-05 : zones par jour', async () => {
		await regler(
			'stock.releve.zones_par_jour',
			{
				2: [jeu.ids['Chambre froide']],
				5: [jeu.ids['Chambre chaude'], jeu.ids['Entrepôt']]
			},
			LE('14', '00:00')
		);
		expect(aRelever(await calendrier(LE('15', '08:00')))).toEqual([]);
		expect(aRelever(await calendrier(LE('18', '07:00')))).toEqual(['Chambre chaude', 'Entrepôt']);
		const j = await ok(bastien, 'journee.resume', {}, LE('18', '07:00'));
		expect(j.releves.a_relever).toEqual(['Chambre chaude', 'Entrepôt']);
	});

	it('S09-06 : zones en retard pour la coordination et le bureau', async () => {
		// Le relevé du mercredi (S09-04) est retiré de ce scénario : on revient au jeu du § 1.2.
		await db
			.delete(requete)
			.where(and(eq(requete.saisieLe, LE('16', '09:10')), eq(requete.type, 'releve_stock')));
		for (const qui of [claire, beatrice]) {
			const j = await ok(qui, 'journee.resume', {}, LE('17', '09:00'));
			expect(j.releves).toEqual({
				alerte_jours: 21,
				zones_en_retard: [
					{ zone: 'Chambre chaude', jours_depuis: 27 },
					{ zone: 'Entrepôt', jours_depuis: null }
				]
			});
		}
	});

	it('S09-07 : délai d’alerte passé à 30 jours', async () => {
		await regler('stock.releve.alerte_jours', 30, LE('17', '00:00'));
		const j = await ok(claire, 'journee.resume', {}, LE('17', '09:00'));
		expect(j.releves.zones_en_retard).toEqual([{ zone: 'Entrepôt', jours_depuis: null }]);
	});

	it('S09-08 : une zone sans lot, une zone désactivée', async () => {
		await ok(
			claire,
			'zones.creer',
			{ site_id: jeu.ids.site, nom: 'Quai', ordre_releve: 4 },
			LE('17', '09:00')
		);
		let c = await calendrier(LE('17', '09:10'));
		expect(zoneDe(c, 'Quai')).toBeUndefined();
		const z = (await ok(claire, 'zones.lister', {}, LE('17', '09:10'))).find(
			(x: { nom: string }) => x.nom === 'Entrepôt'
		);
		await ok(
			claire,
			'zones.modifier',
			{ id: z.id, version: z.version, actif: false },
			LE('17', '09:15')
		);
		c = await calendrier(LE('17', '09:20'));
		expect(c.zones.map((x: Libre) => x.zone)).toEqual(['Chambre froide', 'Chambre chaude']);
		await ok(
			claire,
			'zones.modifier',
			{ id: z.id, version: z.version + 1, actif: true },
			LE('17', '09:25')
		);
	});

	it('S09-09 : réglages illisibles : valeurs de départ', async () => {
		await regler('stock.releve.jours', [0, 8], LE('17', '10:00'));
		await regler('stock.releve.alerte_jours', 0, LE('17', '10:00'));
		await regler('stock.releve.zones_par_jour', 'tous', LE('17', '10:00'));
		const c = await calendrier(LE('17', '10:05'));
		expect(c.jours).toEqual([2, 5]);
		expect(c.alerte_jours).toBe(21);
		expect(aRelever(await calendrier(LE('18', '07:00')))).toEqual([
			'Chambre froide',
			'Chambre chaude',
			'Entrepôt'
		]);
	});

	it('S09-10 : droits', async () => {
		const r = await agir(anne, 'stock.releves.calendrier', {}, LE('17', '10:10'));
		expect(r.statut).toBe(403);
		for (const qui of [bastien, claire, beatrice])
			expect((await agir(qui, 'stock.releves.calendrier', {}, LE('17', '10:10'))).statut).toBe(200);
		const j = await ok(anne, 'journee.resume', {}, LE('17', '10:10'));
		expect(j.releves).toBeNull();
	});
});
