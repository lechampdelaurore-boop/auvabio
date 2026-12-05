import postgres from 'postgres';
import { appliquerMigrations } from '../scripts/migrations.js';

export default async function preparer() {
	const adresse = process.env.DATABASE_URL_E2E;
	if (!adresse)
		throw new Error('DATABASE_URL_E2E manquante (base jetable pour les essais de bout en bout)');
	const sql = postgres(adresse, { max: 1, onnotice: () => {} });
	try {
		await sql`DROP SCHEMA public CASCADE`;
		await sql`CREATE SCHEMA public`;
		await appliquerMigrations(sql, new URL('../migrations', import.meta.url).pathname);
	} finally {
		await sql.end();
	}
}
