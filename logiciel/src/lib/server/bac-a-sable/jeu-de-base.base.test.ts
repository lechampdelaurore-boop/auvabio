import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import { baseAutorisee } from '../../../../scripts/bac-a-sable';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { creerBase, type Base } from '../base/connexion';
import { adresseTest, sansBase } from '../base/essais/base-de-test';
import { droitsDe } from '../comptes/droits';
import { chargerJeuDeBase, FERMES, type JeuDeBase } from './jeu-de-base';

// Le jeu de base se charge dans une base neuve, à part : c'est exactement ce que fait le bac à sable.
describe.skipIf(sansBase)('bac à sable : jeu de base fictif (F25-R22)', () => {
	const nomBase = `cageot_essai_bac_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const agir = async (qui: Appelant, action: string, parametres: Record<string, unknown> = {}) =>
		executerAction(db, qui, action, { parametres, cleDemande: `cle-${randomUUID()}` });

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
		jeu = await chargerJeuDeBase(db);
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], new Date())
	});

	it('contient les 8 fermes, les 12 personnes, les 6 produits et les 3 zones du jeu de base', async () => {
		const claire = await appelant('Claire Coordination');
		const fermes = (await agir(claire, 'fermes.lister')).corps.resultat as {
			nom_court: string;
			etat: string;
		}[];
		expect(fermes.map((f) => `${f.nom_court}:${f.etat}`).sort()).toEqual(
			FERMES.map((f) => `${f.court}:${f.etat}`).sort()
		);
		expect(jeu.invitations).toHaveLength(12);
		const produits = (await agir(claire, 'produits.lister')).corps.resultat as {
			libelle: string;
			caisse: string;
			zone_defaut: string;
		}[];
		expect(produits.map((p) => [p.libelle, p.caisse, p.zone_defaut])).toEqual(
			expect.arrayContaining([
				['Carotte, colis 10 kg', 'PH', 'Chambre froide'],
				['Butternut, colis 10 kg', 'GH', 'Chambre chaude'],
				['Pomme de terre, sac 25 kg', 'sans caisse', 'Entrepôt'],
				['Laitue, colis de 12 pièces', 'caisse à préciser', 'Chambre froide']
			])
		);
		expect(produits).toHaveLength(6);
		expect(((await agir(claire, 'zones.lister')).corps.resultat as unknown[]).length).toBe(3);
	});

	it('contient le stock de départ (§ 1.5) : P1 16 colis, P4 40, P5 30, le lot vidé reste visible', async () => {
		const claire = await appelant('Claire Coordination');
		const niveaux = (await agir(claire, 'stock.niveaux')).corps.resultat as {
			produit_id: string;
			colis: number;
			grammes: number | null;
		}[];
		const de = (p: string) => niveaux.find((n) => n.produit_id === jeu.ids[p]);
		expect(de('P1')).toMatchObject({ colis: 16, grammes: 160_000 });
		expect(de('P4')?.colis).toBe(40);
		expect(de('P5')?.colis).toBe(30);
		const lots = (await agir(claire, 'stock.lots.lister')).corps.resultat as {
			id: string;
			niveau: number;
		}[];
		expect(lots).toHaveLength(7);
		expect(lots.find((l) => l.id === jeu.ids['L-7'])?.niveau).toBe(0);
		const anne = await appelant('Anne Alouettes');
		const siens = (await agir(anne, 'stock.lots.lister')).corps.resultat as { id: string }[];
		expect(siens.map((l) => l.id).sort()).toEqual([jeu.ids['L-1'], jeu.ids['L-7']].sort());
	});

	it('S0-01 : Anne (Alouettes) ne lit que sa ferme ; F02-R05 : Paul aussi, avec son propre compte', async () => {
		const anne = await appelant('Anne Alouettes');
		const paul = await appelant('Paul Alouettes');
		expect(anne.id).not.toBe(paul.id);
		for (const qui of [anne, paul]) {
			const fermes = (await agir(qui, 'fermes.lister')).corps.resultat as { nom_court: string }[];
			expect(fermes.map((f) => f.nom_court)).toEqual(['Alouettes']);
		}
		expect((await agir(anne, 'fermes.lire', { id: jeu.ids.Bouleau })).statut).toBe(403);
	});

	it('S0-08 : une création simulée décrit la ferme et n’écrit rien (toujours 8 fermes)', async () => {
		const claire = await appelant('Claire Coordination');
		const r = await executerAction(db, claire, 'fermes.creer', {
			parametres: { nom: 'Ferme du Saule', nom_court: 'Saule' },
			simulation: true,
			cleDemande: `cle-${randomUUID()}`
		});
		expect(r.corps).toMatchObject({ simulation: true, resultat: { nom_court: 'Saule' } });
		expect(((await agir(claire, 'fermes.lister')).corps.resultat as unknown[]).length).toBe(8);
	});

	it('les comptes attendent leur activation, par un lien d’invitation chacun', () => {
		expect(new Set(jeu.invitations.map((i) => i.lien)).size).toBe(12);
		expect(jeu.invitations.every((i) => i.lien.startsWith('/invitation/'))).toBe(true);
		expect(jeu.cleAssistant).toMatch(/^cageot_/);
	});

	it('la commande refuse une base dont le nom ne dit pas « bac_a_sable » ou « essai »', () => {
		expect(baseAutorisee('postgres://u@h:5432/cageot')).toBe(false);
		expect(baseAutorisee('postgres://u@h:5432/cageot_bac_a_sable')).toBe(true);
		expect(baseAutorisee('postgres://u@h:5432/cageot_essai')).toBe(true);
	});
});
