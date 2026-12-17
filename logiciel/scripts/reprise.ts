// Reprise de Zandoly dans Le Cageot (lot 13, D-133, modèle des données § 19).
// Usage :
//   npm run reprise -- simuler <dossier>
//   npm run reprise -- ecrire <dossier> <empreinte>     (base : DATABASE_URL_REPRISE)
// Le dossier (hors dépôt) contient les fichiers d'entrée et, s'il existe, decisions.csv. La simulation ne
// change rien (avec DATABASE_URL_REPRISE, elle tient compte de ce que la base contient déjà). L'écriture
// n'a lieu que dans une base d'essai (nom contenant « essai » ou « reprise ») et exige l'empreinte de la
// simulation. Les rapports et les décisions proposées s'écrivent dans le dossier ; la console ne montre
// que des nombres.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { creerBase } from '../src/lib/server/base/connexion';
import { baseDEssai } from '../src/lib/server/reprise/ecriture';
import { ecrireDepuisDossier, simulerDansLaBase } from '../src/lib/server/reprise/lancer';
import { decisionsVersCsv, lireDecisions } from '../src/lib/reprise/decisions';
import { horsDuDepot, lireDossier } from '../src/lib/reprise/dossier';
import { lireFichiers } from '../src/lib/reprise/lecture';
import {
	empreinteDossier,
	rapportDeSimulation,
	rapportEnTexte,
	resumeConsole,
	type Rapport
} from '../src/lib/reprise/rapport';
import { decisionsProposees, simuler, type PlanReprise } from '../src/lib/reprise/simulation';
import { appliquerMigrations } from './migrations.js';
import { DEPOT } from './reprise-extraire';

function ecrireRapports(dossier: string, rapport: Rapport, plan?: PlanReprise) {
	writeFileSync(join(dossier, 'rapport-reprise.md'), rapportEnTexte(rapport));
	writeFileSync(join(dossier, 'rapport-reprise.json'), JSON.stringify(rapport, null, 1));
	if (plan)
		writeFileSync(
			join(dossier, 'decisions-proposees.csv'),
			decisionsVersCsv(decisionsProposees(plan))
		);
	console.log(resumeConsole(rapport));
}

async function principal() {
	const [commande, dossier, empreinte] = process.argv.slice(2);
	if (!['simuler', 'ecrire'].includes(commande) || !dossier) {
		throw new Error('usage : npm run reprise -- simuler <dossier> | ecrire <dossier> <empreinte>');
	}
	if (!horsDuDepot(dossier, DEPOT))
		throw new Error('refus : le dossier de la reprise doit être hors du dépôt');
	const fichiers = lireDossier(dossier);
	const adresse = process.env.DATABASE_URL_REPRISE;
	if (commande === 'simuler' && !adresse) {
		const plan = simuler(lireFichiers(fichiers), lireDecisions(fichiers.get('decisions.csv')));
		ecrireRapports(dossier, rapportDeSimulation(plan, empreinteDossier(fichiers)), plan);
		return;
	}
	if (!adresse) throw new Error('DATABASE_URL_REPRISE manquante');
	if (!baseDEssai(adresse)) {
		throw new Error(
			'refus : base d’essai seulement : le nom doit contenir « essai » ou « reprise »'
		);
	}
	const { sql, db } = creerBase(adresse, { connexionsMax: 2 });
	try {
		if (commande === 'simuler') {
			const { plan, rapport } = await simulerDansLaBase(db, fichiers);
			ecrireRapports(dossier, rapport, plan);
			return;
		}
		await appliquerMigrations(sql, new URL('../migrations', import.meta.url).pathname);
		ecrireRapports(dossier, await ecrireDepuisDossier(db, fichiers, empreinte));
	} finally {
		await sql.end();
	}
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
	principal().catch((e: unknown) => {
		console.error(e instanceof Error ? e.message : e);
		process.exit(1);
	});
}
