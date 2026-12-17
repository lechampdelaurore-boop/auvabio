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
import { droitsDe } from '../comptes/droits';
import { code128 } from '../../metier/code128';

// Scénarios du lot 11 (docs/cahier-des-charges/scenarios/lot-11.md) : jeu de base chargé le lundi 7/12/2026
// à 8 h, lu à 9 h. S11-04 (barres) est aussi dans code128.spec.ts ; S11-09 et S11-10 sont des écrans.
describe.skipIf(sansBase)('étiquettes de lot (lot 11.2)', () => {
	const nomBase = `cageot_essai_etq_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const CHARGEMENT = new Date('2026-12-07T08:00:00+01:00');
	const LUNDI = new Date('2026-12-07T09:00:00+01:00');

	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown>, instant = LUNDI) =>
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
		const r = await agir(qui, nom, parametres);
		expect(r.statut, JSON.stringify(r.corps)).toBeGreaterThanOrEqual(400);
		return { statut: r.statut, ...(r.corps as { erreur: { message: string } }).erreur };
	};
	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], CHARGEMENT)
	});
	let claire: Appelant, beatrice: Appelant, anne: Appelant, bastien: Appelant;
	const etiquettes = (parametres: Record<string, unknown>, qui?: Appelant): Promise<Libre> =>
		ok(qui ?? claire, 'stock.lots.etiquettes', parametres);
	const numeros = (r: Libre) => r.etiquettes.map((e: { numero: string }) => e.numero);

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
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	it('S11-01 : contenu de l’étiquette de L-26-00001, format A4 au départ', async () => {
		const r = await etiquettes({ lots: ['L-26-00001'] });
		expect(r.format).toBe('a4');
		expect(r.etiquettes).toEqual([
			{
				numero: 'L-26-00001',
				produit: 'Carotte, colis 10 kg',
				conditionnement: 'colis 10 kg',
				caisse: 'PH',
				ferme: 'Ferme des Alouettes',
				entre_le: '2026-12-01',
				dlc: null,
				zone: 'Chambre froide',
				type_stock: 'courte_duree',
				niveau: 6,
				code_barres: code128('L-26-00001')
			}
		]);
	});

	it('S11-02, S11-03 : caisse à préciser et DLC ; sans caisse, longue conservation', async () => {
		const r = await etiquettes({ lots: ['l-26-00006', 'L-26-00005'] });
		expect(numeros(r)).toEqual(['L-26-00005', 'L-26-00006']);
		const [pdt, laitue] = r.etiquettes;
		expect(laitue).toMatchObject({
			conditionnement: 'colis de 12 pièces',
			caisse: 'à préciser',
			dlc: '2026-12-10',
			ferme: 'Ferme du Genêt'
		});
		expect(pdt).toMatchObject({
			conditionnement: 'sac 25 kg',
			caisse: null,
			dlc: null,
			zone: 'Entrepôt',
			type_stock: 'longue_conservation'
		});
	});

	it('S11-05 : un lot vide demandé par son numéro garde son étiquette', async () => {
		const r = await etiquettes({ lots: ['L-26-00007'] });
		expect(r.etiquettes).toHaveLength(1);
		expect(r.etiquettes[0]).toMatchObject({ numero: 'L-26-00007', niveau: 0, caisse: 'PB' });
	});

	it('S11-06, S11-07 : sans numéro, les lots non vides par numéro, d’un type au besoin', async () => {
		expect(numeros(await etiquettes({}))).toEqual([
			'L-26-00001',
			'L-26-00002',
			'L-26-00003',
			'L-26-00004',
			'L-26-00005',
			'L-26-00006'
		]);
		expect(numeros(await etiquettes({ type_stock: 'longue_conservation' }))).toEqual([
			'L-26-00004',
			'L-26-00005'
		]);
	});

	it('S11-08 : au plus 200 numéros ; un numéro inconnu est nommé', async () => {
		const trop = Array.from({ length: 201 }, (_, i) => `L-26-${String(i + 1).padStart(5, '0')}`);
		expect((await refus(claire, 'stock.lots.etiquettes', { lots: trop })).message).toMatch(
			/au plus 200 étiquettes à la fois/
		);
		expect(
			(await refus(claire, 'stock.lots.etiquettes', { lots: ['L-26-00001', 'L-26-09999'] })).message
		).toMatch(/lot introuvable : L-26-09999/);
		expect((await refus(claire, 'stock.lots.etiquettes', { lots: 'L-26-00001' })).message).toMatch(
			/liste de numéros/
		);
	});

	it('S11-11 : « rouleau » gardé en réglage, la valeur suivante en tient compte', async () => {
		await ok(claire, 'reglages.modifier', { cle: 'stock.etiquettes.format', valeur: 'rouleau' });
		expect((await etiquettes({ lots: ['L-26-00001'] })).format).toBe('rouleau');
		await ok(claire, 'reglages.modifier', { cle: 'stock.etiquettes.format', valeur: 'n’importe' });
		expect((await etiquettes({ lots: ['L-26-00001'] })).format).toBe('a4');
	});

	it('S11-12 : le bureau lit ; une ferme et le bâtiment sont refusés', async () => {
		expect(numeros(await etiquettes({ lots: ['L-26-00002'] }, beatrice))).toEqual(['L-26-00002']);
		expect((await refus(anne, 'stock.lots.etiquettes', {})).statut).toBe(403);
		expect((await refus(bastien, 'stock.lots.etiquettes', {})).statut).toBe(403);
	});
});
