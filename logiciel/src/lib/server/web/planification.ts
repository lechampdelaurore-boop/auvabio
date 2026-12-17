// Lectures communes aux écrans de la planification par lots (lot 6, D-123).
import { error } from '@sveltejs/kit';
import type { Campagne, CampagneLue, Campagnes } from '#lib/planification/types.js';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { baseDeDonnees } from '../application';
import { messageDeRefus } from './referentiels';

async function lire<T>(appelant: Appelant, nom: string, parametres: Record<string, unknown>) {
	const r = await executerAction(baseDeDonnees(), appelant, nom, { parametres });
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	return JSON.parse(JSON.stringify(r.corps.resultat)) as T;
}

export const lireCampagnes = (appelant: Appelant) =>
	lire<Campagnes>(appelant, 'planification.campagnes', {});

export const lireCampagne = (appelant: Appelant, campagneId: string) =>
	lire<CampagneLue>(appelant, 'planification.lire', { campagne_id: campagneId });

/** La campagne demandée dans l'adresse, sinon la première trouvée parmi les choix donnés. */
export function campagneChoisie(
	campagnes: Campagnes,
	demandee: string | null,
	...parDefaut: (Campagne | null | undefined)[]
) {
	return (
		campagnes.campagnes.find((c) => c.id === demandee) ??
		parDefaut.find((c): c is Campagne => !!c) ??
		null
	);
}
