import type { Handle } from '@sveltejs/kit/hooks';
import { baseDeDonnees, TEMOIN_SESSION } from '#lib/server/application.js';
import { genererSiBesoin } from '#lib/server/calendrier/planification.js';
import { lireSession } from '#lib/server/comptes/connexion.js';
import { alerterSiBesoin } from '#lib/server/stock/age-des-lots.js';

export const handle: Handle = async ({ event, resolve }) => {
	// Dates de vente à venir : au plus une fois par heure, sans faire attendre la demande.
	void genererSiBesoin(baseDeDonnees());
	// Alertes J+12 et J+15 des lots de courte durée : de même, au plus une fois par heure (D-108).
	void alerterSiBesoin(baseDeDonnees());
	const jeton = event.cookies.get(TEMOIN_SESSION);
	event.locals.session = jeton ? await lireSession(baseDeDonnees(), jeton) : null;
	const reponse = await resolve(event);
	reponse.headers.set('x-content-type-options', 'nosniff');
	reponse.headers.set('x-frame-options', 'DENY');
	reponse.headers.set('referrer-policy', 'same-origin');
	return reponse;
};
