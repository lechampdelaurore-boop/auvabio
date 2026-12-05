import { json } from '@sveltejs/kit';
import { VERSION_API } from '#lib/version.js';
import type { RequestHandler } from './$types';

/**
 * État de santé du service, lu par la surveillance et la page d'état (E7.6).
 * Ne renvoie aucune donnée de l'association.
 */
export const GET: RequestHandler = () => {
	return json(
		{ etat: 'ok', service: 'le-cageot', api: VERSION_API },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
