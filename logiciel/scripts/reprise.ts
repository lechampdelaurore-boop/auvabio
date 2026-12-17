// Reprise de Zandoly dans Le Cageot (lot 13, D-133, modèle des données § 19).
// Usage : npm run reprise -- simuler <dossier>
// Le dossier (hors dépôt) contient les fichiers d'entrée et, s'il existe, decisions.csv.
// La simulation ne change rien ; elle écrit rapport-reprise.md, rapport-reprise.json et
// decisions-proposees.csv dans le dossier ; la console ne montre que des nombres.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decisionsVersCsv, lireDecisions } from '../src/lib/reprise/decisions';
import { horsDuDepot, lireDossier } from '../src/lib/reprise/dossier';
import { lireFichiers } from '../src/lib/reprise/lecture';
import {
	empreinteDossier,
	rapportDeSimulation,
	rapportEnTexte,
	resumeConsole
} from '../src/lib/reprise/rapport';
import { decisionsProposees, simuler } from '../src/lib/reprise/simulation';
import { DEPOT } from './reprise-extraire';

export function simulerDossier(fichiers: Map<string, string>) {
	const tables = lireFichiers(fichiers);
	const decisions = lireDecisions(fichiers.get('decisions.csv'));
	const plan = simuler(tables, decisions);
	return { plan, empreinte: empreinteDossier(fichiers) };
}

function principal() {
	const [commande, dossier] = process.argv.slice(2);
	if (commande !== 'simuler' || !dossier)
		throw new Error('usage : npm run reprise -- simuler <dossier>');
	if (!horsDuDepot(dossier, DEPOT))
		throw new Error('refus : le dossier de la reprise doit être hors du dépôt');
	const { plan, empreinte } = simulerDossier(lireDossier(dossier));
	const rapport = rapportDeSimulation(plan, empreinte);
	writeFileSync(join(dossier, 'rapport-reprise.md'), rapportEnTexte(rapport));
	writeFileSync(join(dossier, 'rapport-reprise.json'), JSON.stringify(rapport, null, 1));
	writeFileSync(
		join(dossier, 'decisions-proposees.csv'),
		decisionsVersCsv(decisionsProposees(plan))
	);
	console.log(resumeConsole(rapport));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
	try {
		principal();
	} catch (e: unknown) {
		console.error(e instanceof Error ? e.message : e);
		process.exit(1);
	}
}
