import type { Handle } from '@sveltejs/kit/hooks';
import { baseDeDonnees, TEMOIN_SESSION } from '#lib/server/application.js';
import { genererSiBesoin } from '#lib/server/calendrier/planification.js';
import { lireSession } from '#lib/server/comptes/connexion.js';

export const handle: Handle = async ({ event, resolve }) => {
	// Dates de vente à venir : au plus une fois par heure, sans faire attendre la demande.
	void genererSiBesoin(baseDeDonnees());
	const jeton = event.cookies.get(TEMOIN_SESSION);
	event.locals.session = jeton ? await lireSession(baseDeDonnees(), jeton) : null;
	const reponse = await resolve(event);
	reponse.headers.set('x-content-type-options', 'nosniff');
	reponse.headers.set('x-frame-options', 'DENY');
	reponse.headers.set('referrer-policy', 'same-origin');
	return reponse;
};
