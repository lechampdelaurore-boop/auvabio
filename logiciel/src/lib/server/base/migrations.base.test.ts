import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, appendFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import { appliquerMigrations, lireMigrations } from '../../../../scripts/migrations.js';
import { adresseTest, sansBase } from './essais/base-de-test';

const DOSSIER = new URL('../../../../migrations', import.meta.url).pathname;

describe.skipIf(sansBase)('migrations', () => {
	// Base jetable, pour ne pas toucher à la base partagée des autres tests.
	const nomBase = `cageot_migr_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let sql: postgres.Sql | undefined;

	afterAll(async () => {
		await sql?.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	it("s'appliquent une fois, puis plus rien à faire", async () => {
		admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
		await admin.unsafe(`CREATE DATABASE ${nomBase}`);
		const adresse = new URL(adresseTest);
		adresse.pathname = `/${nomBase}`;
		sql = postgres(adresse.toString(), { max: 1, onnotice: () => {} });
		const toutes = (await lireMigrations(DOSSIER)).map((m) => m.nom);
		expect(await appliquerMigrations(sql, DOSSIER)).toEqual(toutes);
		expect(await appliquerMigrations(sql, DOSSIER)).toEqual([]);
	});

	it('refusent une migration déjà appliquée puis modifiée', async () => {
		const copie = await mkdtemp(path.join(tmpdir(), 'migrations-'));
		try {
			await cp(DOSSIER, copie, { recursive: true });
			const [premiere] = await lireMigrations(copie);
			await appendFile(path.join(copie, premiere.nom), '\n-- retouche\n');
			await expect(appliquerMigrations(sql!, copie)).rejects.toThrow(/modifiée après application/);
		} finally {
			await rm(copie, { recursive: true });
		}
	});
});
