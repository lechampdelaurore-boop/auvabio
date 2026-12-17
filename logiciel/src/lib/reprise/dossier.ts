// Fichiers de la reprise sur le disque du serveur (REP-02, REP-03) : extraction de la sauvegarde vers
// un dossier, lecture d'un dossier. Le dossier est toujours hors du dépôt : il contient des données réelles.
import { createHash } from 'node:crypto';
import {
	createReadStream,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	writeFileSync
} from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { versCsv } from '../metier/csv';
import { RepriseRefusee } from './lecture';
import { extraireSauvegarde } from './sauvegarde';

export async function empreinteFichier(chemin: string) {
	const h = createHash('sha256');
	for await (const morceau of createReadStream(chemin)) h.update(morceau as Buffer);
	return h.digest('hex');
}

/** Vrai si le dossier n'est ni le dépôt ni l'un de ses sous-dossiers (liens suivis). */
export function horsDuDepot(dossier: string, depot: string) {
	const racine = realpathSync(depot);
	const reel = existsSync(dossier) ? realpathSync(dossier) : resolve(dossier);
	return !(reel === racine || reel.startsWith(racine + '/'));
}

export async function extraireVersDossier(sauvegarde: string, empreinte: string, dossier: string) {
	const lue = await empreinteFichier(sauvegarde);
	if (lue !== empreinte.trim().toLowerCase()) {
		throw new RepriseRefusee(
			'empreinte différente : fichier changé ou mauvais fichier ; rien n’est écrit'
		);
	}
	let flux: NodeJS.ReadableStream = createReadStream(sauvegarde);
	if (sauvegarde.endsWith('.gz')) flux = flux.pipe(createGunzip());
	const { tables, tablesSautees } = await extraireSauvegarde(
		createInterface({ input: flux, crlfDelay: Infinity })
	);
	mkdirSync(dossier, { recursive: true });
	for (const t of tables)
		writeFileSync(join(dossier, `${t.fichier}.csv`), versCsv(t.entete, t.lignes));
	return {
		fichiers: tables.map((t) => ({ fichier: `${t.fichier}.csv`, lignes: t.lignes.length })),
		tablesSautees
	};
}

export function lireDossier(dossier: string) {
	if (!existsSync(dossier)) throw new RepriseRefusee(`dossier introuvable : ${dossier}`);
	const fichiers = new Map<string, string>();
	for (const nom of readdirSync(dossier))
		fichiers.set(nom, readFileSync(join(dossier, nom), 'utf8'));
	return fichiers;
}
