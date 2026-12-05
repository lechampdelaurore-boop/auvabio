import type { Cookies } from '@sveltejs/kit';
import { TEMOIN_SESSION } from '../application';
import { SECURITE } from '../comptes/connexion';

/** Témoin de session : illisible par les scripts de la page, envoyé seulement à ce site. */
export function poserTemoinSession(cookies: Cookies, jeton: string) {
	cookies.set(TEMOIN_SESSION, jeton, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: SECURITE.dureeSessionJours * 86_400
	});
}

export function retirerTemoinSession(cookies: Cookies) {
	cookies.delete(TEMOIN_SESSION, { path: '/' });
}
