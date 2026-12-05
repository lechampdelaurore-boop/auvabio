// Page du livreur extérieur (F02-R07, F02-T03 ; D-069) : ouverte par son lien, sans compte, seulement pour sa
// tournée du jour ; refusée une fois le lien expiré ou révoqué.
import { error } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { ouvrirAccesLivreur } from '#lib/server/calendrier/livreur.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
	const tournee = await ouvrirAccesLivreur(baseDeDonnees(), params.jeton, new Date());
	if (!tournee) error(410, 'Lien expiré ou révoqué : demandez un nouveau lien à la coordination.');
	return { tournee: JSON.parse(JSON.stringify(tournee)) as typeof tournee };
};
