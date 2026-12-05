// Les dates de vente s'engendrent seules (F03-R02) : au plus une fois par heure, à l'occasion d'une demande
// au serveur, sans la faire attendre. Pas de tâche planifiée à part : rien à installer ni à payer (D-047).
import type { Executant } from '../base/connexion';
import { SYSTEME } from '../base/contexte';
import { genererDates } from './calendrier';

const UNE_HEURE = 3_600_000;
let derniere = 0;
let enCours: Promise<unknown> | null = null;

export function genererSiBesoin(
	ex: Executant,
	instant = new Date(),
	journal: (e: unknown) => void = console.error
) {
	if (enCours || instant.getTime() - derniere < UNE_HEURE) return enCours;
	derniere = instant.getTime();
	enCours = genererDates(ex, SYSTEME, instant)
		.catch((e: unknown) => {
			// Un échec n'empêche pas la demande ; on réessaiera dans dix minutes.
			derniere = instant.getTime() - UNE_HEURE + 600_000;
			journal(e);
		})
		.finally(() => {
			enCours = null;
		});
	return enCours;
}
