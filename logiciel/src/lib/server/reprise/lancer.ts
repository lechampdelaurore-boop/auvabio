// Lancement de la reprise depuis un dossier lu (lot 13.3 ; REP-04, REP-05) : simulation sur l'état actuel
// de la base, puis, en écriture, contrôle de l'empreinte avant d'écrire quoi que ce soit.
import { lireDecisions } from '../../reprise/decisions';
import { lireFichiers, RepriseRefusee } from '../../reprise/lecture';
import { empreinteDossier, rapportDeSimulation } from '../../reprise/rapport';
import { simuler } from '../../reprise/simulation';
import type { Base } from '../base/connexion';
import { ecrireReprise, lireExistant } from './ecriture';

export async function simulerDansLaBase(db: Base, fichiers: Map<string, string>) {
	const plan = simuler(
		lireFichiers(fichiers),
		lireDecisions(fichiers.get('decisions.csv')),
		await lireExistant(db)
	);
	return { plan, rapport: rapportDeSimulation(plan, empreinteDossier(fichiers)) };
}

export async function ecrireDepuisDossier(
	db: Base,
	fichiers: Map<string, string>,
	empreinte: string | undefined
) {
	const attendue = empreinteDossier(fichiers);
	if (!empreinte || empreinte.trim().toLowerCase() !== attendue) {
		throw new RepriseRefusee(
			'faites d’abord la simulation de ce dossier, puis relancez avec l’empreinte qu’elle donne'
		);
	}
	const { plan } = await simulerDansLaBase(db, fichiers);
	return ecrireReprise(db, plan, attendue);
}
