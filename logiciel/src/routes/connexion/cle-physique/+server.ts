// Second temps de la connexion par clé physique (D-068) : options pour le navigateur, puis vérification.
import { json } from '@sveltejs/kit';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { baseDeDonnees, TEMOIN_SESSION } from '#lib/server/application.js';
import {
	confirmerParCle,
	preparerConnexionParCle,
	siteDe
} from '#lib/server/comptes/cle-physique.js';
import { exigerMemeOrigine } from '#lib/server/web/meme-origine.js';
import { retirerTemoinSession } from '#lib/server/web/temoins.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url, cookies }) => {
	exigerMemeOrigine(request, url);
	const jeton = cookies.get(TEMOIN_SESSION);
	if (!jeton) return json({ erreur: 'Reprenez la connexion depuis le début.' }, { status: 401 });
	const corps = (await request.json()) as { etape?: string; reponse?: AuthenticationResponseJSON };
	const db = baseDeDonnees();
	if (corps.etape === 'options') {
		const options = await preparerConnexionParCle(db, jeton, siteDe(url));
		return options
			? json(options)
			: json({ erreur: 'Aucune clé physique pour ce compte.' }, { status: 404 });
	}
	if (corps.etape === 'verifier' && corps.reponse) {
		const r = await confirmerParCle(db, jeton, corps.reponse, siteDe(url));
		if (r.statut === 'ouverte') return json({ ouverte: true });
		if (r.statut === 'bloque') {
			retirerTemoinSession(cookies);
			return json(
				{ erreur: 'Trop d’essais : attendez 15 minutes avant de réessayer.' },
				{ status: 429 }
			);
		}
		return json({ erreur: 'Clé non reconnue ou délai dépassé : réessayez.' }, { status: 400 });
	}
	return json({ erreur: 'demande incomprise' }, { status: 400 });
};
