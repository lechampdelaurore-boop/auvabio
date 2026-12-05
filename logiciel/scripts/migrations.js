// Application des migrations de la base (lot 0.2, D-047).
// Fichiers SQL de logiciel/migrations/, appliqués dans l'ordre de leur nom, chacun dans une transaction.
// Une migration déjà appliquée dont le fichier a changé est refusée : on ajoute une migration, on ne réécrit pas.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/** Verrou partagé : deux démarrages simultanés n'appliquent pas deux fois la même migration. */
const VERROU = 4_207_2026;

/**
 * @param {string} dossier
 * @returns {Promise<{ nom: string, sql: string, empreinte: string }[]>}
 */
export async function lireMigrations(dossier) {
	const noms = (await readdir(dossier)).filter((nom) => /^\d{4}_[a-z0-9_]+\.sql$/.test(nom)).sort();
	/** @type {{ nom: string, sql: string, empreinte: string }[]} */
	const migrations = [];
	for (const nom of noms) {
		const sql = await readFile(path.join(dossier, nom), 'utf8');
		const empreinte = createHash('sha256').update(sql).digest('hex');
		migrations.push({ nom, sql, empreinte });
	}
	return migrations;
}

/**
 * Applique les migrations manquantes. Renvoie les noms des migrations appliquées par cet appel.
 * @param {import('postgres').Sql} sql
 * @param {string} dossier
 * @returns {Promise<string[]>}
 */
export async function appliquerMigrations(sql, dossier) {
	const migrations = await lireMigrations(dossier);
	/** @type {string[]} */
	const appliquees = [];
	await sql.begin(async (tx) => {
		await tx`SELECT pg_advisory_xact_lock(${VERROU})`;
		await tx`CREATE TABLE IF NOT EXISTS migration_appliquee (
			nom text PRIMARY KEY,
			empreinte text NOT NULL,
			appliquee_le timestamptz NOT NULL DEFAULT now()
		)`;
		/** @type {{ nom: string, empreinte: string }[]} */
		const deja = await tx`SELECT nom, empreinte FROM migration_appliquee`;
		const connues = new Map(deja.map((ligne) => [ligne.nom, ligne.empreinte]));
		for (const nom of connues.keys()) {
			if (!migrations.some((m) => m.nom === nom)) {
				throw new Error(`migration ${nom} appliquée en base mais absente du dossier`);
			}
		}
		for (const migration of migrations) {
			const empreinte = connues.get(migration.nom);
			if (empreinte !== undefined) {
				if (empreinte !== migration.empreinte) {
					throw new Error(
						`migration ${migration.nom} modifiée après application : ajouter une nouvelle migration`
					);
				}
				continue;
			}
			await tx.unsafe(migration.sql);
			await tx`INSERT INTO migration_appliquee (nom, empreinte) VALUES (${migration.nom}, ${migration.empreinte})`;
			appliquees.push(migration.nom);
		}
	});
	return appliquees;
}

// Lancement direct : node scripts/migrations.js (lit DATABASE_URL, ne l'affiche jamais).
if (import.meta.url === `file://${process.argv[1]}`) {
	const adresse = process.env.DATABASE_URL;
	if (!adresse) {
		console.error('DATABASE_URL manquante : aucune migration appliquée.');
		process.exit(1);
	}
	const { default: postgres } = await import('postgres');
	const sql = postgres(adresse, { max: 1, onnotice: () => {} });
	try {
		const appliquees = await appliquerMigrations(
			sql,
			new URL('../migrations', import.meta.url).pathname
		);
		console.log(
			appliquees.length ? `Migrations appliquées : ${appliquees.join(', ')}` : 'Base à jour.'
		);
	} finally {
		await sql.end();
	}
}
