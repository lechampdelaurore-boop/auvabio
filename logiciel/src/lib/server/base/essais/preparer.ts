// Préparation unique avant les tests de base : schéma vidé, puis toutes les migrations appliquées.
import postgres from 'postgres';
import { appliquerMigrations } from '../../../../../scripts/migrations.js';

export default async function preparer() {
	const adresse = process.env.DATABASE_URL_TEST;
	if (!adresse) {
		if (process.env.EXIGER_BASE === '1') {
			throw new Error('DATABASE_URL_TEST manquante alors que EXIGER_BASE=1');
		}
		return;
	}
	const sql = postgres(adresse, { max: 1, onnotice: () => {} });
	try {
		await sql`DROP SCHEMA public CASCADE`;
		await sql`CREATE SCHEMA public`;
		await appliquerMigrations(sql, new URL('../../../../../migrations', import.meta.url).pathname);
	} finally {
		await sql.end();
	}
}
