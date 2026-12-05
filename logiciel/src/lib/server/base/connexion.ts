import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export function creerBase(adresse: string, options: { connexionsMax?: number } = {}) {
	const sql = postgres(adresse, { max: options.connexionsMax ?? 10, onnotice: () => {} });
	const db = drizzle(sql, { schema });
	return { sql, db };
}

export type Base = ReturnType<typeof creerBase>['db'];
/** Une transaction ou la base elle-même : toutes les écritures acceptent l'une ou l'autre. */
export type Executant = Base | Parameters<Parameters<Base['transaction']>[0]>[0];
