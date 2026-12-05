import { randomBytes, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import {
	chiffrerSauvegarde,
	dechiffrerSauvegarde,
	restaurer,
	sauvegarder,
	TABLES
} from '../../../../scripts/sauvegarde.js';
import { executerAction } from '../api/executer';
import { droitsDe } from '../comptes/droits';
import { adresseTest, codeErreur, ouvrirBaseDeTest, sansBase } from './essais/base-de-test';
import {
	direction,
	fermeFictive,
	personneFictive,
	seConnecter,
	type PersonneFictive
} from './essais/fabrique';
import { tracer } from './historique';
import { changerReglage } from './reglages';
import { journalAcces } from './schema';

describe.skipIf(sansBase)('sauvegarde, restauration et export (lot 0.5)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	const nomBase = `cageot_restauration_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let cible: postgres.Sql | undefined;
	let adam: PersonneFictive;
	let beatrice: PersonneFictive;
	let claire: PersonneFictive;

	beforeAll(async () => {
		({ adam, beatrice } = await direction(db));
		claire = await personneFictive(db, adam, 'Claire Coordination', { role: 'coordination' });
		await personneFictive(db, claire, 'Anne Alouettes', {
			role: 'ferme',
			fermeId: await fermeFictive(db)
		});
		await seConnecter(db, claire);
		await db.transaction((tx) =>
			changerReglage(tx, claire.contexte, `essai.sauvegarde_${randomUUID().slice(0, 6)}`, {
				pourcent: 7
			})
		);
		admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
		await admin.unsafe(`CREATE DATABASE ${nomBase}`);
		const adresse = new URL(adresseTest);
		adresse.pathname = `/${nomBase}`;
		cible = postgres(adresse.toString(), { max: 2, onnotice: () => {} });
		await appliquerMigrations(cible, new URL('../../../../migrations', import.meta.url).pathname);
	});

	afterAll(async () => {
		await cible?.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
		await sql.end();
	});

	it('chaque table de la base est sauvegardée (sauf les sessions et le suivi des migrations)', async () => {
		const lignes = await sql<{ nom: string }[]>`
			SELECT tablename AS nom FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
		const oubliees = lignes
			.map((l) => l.nom)
			.filter((t) => !TABLES.includes(t) && !['session', 'migration_appliquee'].includes(t));
		expect(oubliees).toEqual([]);
	});

	it('S0-12 : une sauvegarde restaurée dans une base vide redonne exactement les mêmes données', async () => {
		const avant = await sauvegarder(sql);
		const cle = randomBytes(32);
		const fichier = chiffrerSauvegarde(avant, cle);
		expect(fichier).not.toContain(adam.adresse);
		await restaurer(cible!, dechiffrerSauvegarde(fichier, cle));
		const apres = await sauvegarder(cible!);
		for (const table of TABLES) {
			expect(apres.tables[table], table).toEqual(avant.tables[table]);
		}
		expect(avant.tables.historique.length).toBeGreaterThan(0);
		expect(avant.tables.utilisateur.length).toBeGreaterThanOrEqual(4);
	});

	it('après restauration, l’historique reste protégé et sa numérotation continue', async () => {
		const erreur: unknown = await cible!`DELETE FROM historique`.then(
			() => null,
			(e: unknown) => e
		);
		expect(codeErreur(erreur)).toBe('CG001');
		const [{ max }] = await cible!<
			{ max: number }[]
		>`SELECT max(numero)::int AS max FROM historique`;
		const [{ numero }] = await cible!<{ numero: number }[]>`
			INSERT INTO historique (objet_type, objet_id, action, auteur_type, voie)
			VALUES ('essai', ${randomUUID()}, 'creation', 'systeme', 'systeme') RETURNING numero::int`;
		expect(numero).toBeGreaterThan(max);
	});

	it('refuse de restaurer dans une base qui n’est pas vide, un export, ou avec une mauvaise clé', async () => {
		const sauvegarde = await sauvegarder(sql);
		await expect(restaurer(cible!, sauvegarde)).rejects.toThrow(/n’est pas vide/);
		await expect(restaurer(cible!, await sauvegarder(sql, { sansSecrets: true }))).rejects.toThrow(
			/export/
		);
		expect(() =>
			dechiffrerSauvegarde(chiffrerSauvegarde(sauvegarde, randomBytes(32)), randomBytes(32))
		).toThrow();
	});

	it('S0-11 : le bureau obtient l’export complet, sans secret, et l’export est tracé ; la coordination, non', async () => {
		const bureau = {
			type: 'utilisateur' as const,
			id: beatrice.id,
			droits: await droitsDe(db, beatrice.id, new Date())
		};
		const reponse = await executerAction(db, bureau, 'export.complet', {});
		expect(reponse.statut).toBe(200);
		const contenu = reponse.corps.resultat as Awaited<ReturnType<typeof sauvegarder>>;
		expect(contenu.format).toBe('cageot-export');
		expect(contenu.tables.utilisateur.length).toBeGreaterThanOrEqual(4);
		const texte = JSON.stringify(contenu);
		for (const secret of [
			'mot_de_passe',
			'second_facteur_chiffre',
			'empreinte_secret',
			'scrypt$'
		]) {
			expect(texte).not.toContain(secret);
		}
		expect(contenu.tables).not.toHaveProperty('invitation');
		expect(contenu.tables).not.toHaveProperty('cle_demande');
		const traces = await db
			.select()
			.from(journalAcces)
			.where(eq(journalAcces.utilisateurId, beatrice.id));
		expect(traces.map((t) => t.action)).toContain('export');

		const coordination = {
			type: 'utilisateur' as const,
			id: claire.id,
			droits: await droitsDe(db, claire.id, new Date())
		};
		expect((await executerAction(db, coordination, 'export.complet', {})).statut).toBe(403);
	});

	it('l’historique d’une ligne garde la trace utilisée par la restauration', async () => {
		const id = randomUUID();
		await tracer(db, claire.contexte, {
			objetType: 'essai',
			objetId: id,
			action: 'creation',
			apres: { a: 1 }
		});
		const sauvegarde = await sauvegarder(sql);
		expect(JSON.stringify(sauvegarde.tables.historique)).toContain(id);
	});
});
