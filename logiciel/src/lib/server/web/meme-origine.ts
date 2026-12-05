// Les cérémonies de clé physique passent par des demandes JSON : on n'accepte que celles venues du site lui-même.
import { error } from '@sveltejs/kit';

export function exigerMemeOrigine(request: Request, url: URL) {
	if (request.headers.get('origin') !== url.origin) error(403, 'demande venue d’un autre site');
}
