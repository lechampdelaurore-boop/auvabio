// Extraction de la copie de Zandoly vers les fichiers d'entrée de la reprise (REP-03, D-133).
// Usage : npm run reprise:extraire -- <sauvegarde.sql.gz> <empreinte SHA-256> <dossier>
// Lit le fichier de sauvegarde sans le remonter, après avoir vérifié son empreinte ; n'en garde que les
// tables et colonnes de la liste fermée. Le dossier doit être hors du dépôt : il contiendra des données réelles.
import { extraireVersDossier, horsDuDepot } from '../src/lib/reprise/dossier';

export const DEPOT = new URL('../..', import.meta.url).pathname;

async function principal() {
	const [sauvegarde, empreinte, dossier] = process.argv.slice(2);
	if (!sauvegarde || !empreinte || !dossier) {
		throw new Error(
			'usage : npm run reprise:extraire -- <sauvegarde.sql.gz> <empreinte> <dossier>'
		);
	}
	if (!horsDuDepot(dossier, DEPOT)) throw new Error('refus : le dossier doit être hors du dépôt');
	const { fichiers, tablesSautees } = await extraireVersDossier(sauvegarde, empreinte, dossier);
	for (const f of fichiers) console.log(`${f.fichier} : ${f.lignes} lignes`);
	console.log(
		`${fichiers.length} fichiers écrits ; ${tablesSautees} autres tables sautées sans être lues.`
	);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
	principal().catch((e: unknown) => {
		console.error(e instanceof Error ? e.message : e);
		process.exit(1);
	});
}
