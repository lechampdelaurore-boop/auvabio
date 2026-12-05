// Ajout d'une clé physique depuis « Mon compte » (D-068) : options pour le navigateur, puis vérification.
import { json } from '@sveltejs/kit';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';
import { baseDeDonnees, TEMOIN_SESSION } from '#lib/server/application.js';
import {
	preparerEnregistrement,
	siteDe,
	terminerEnregistrement
} from '#lib/server/comptes/cle-physique.js';
import { Refus } from '#lib/server/comptes/erreurs.js';
import { RegleNonRespectee } from '#lib/server/base/objets.js';
import { exigerMemeOrigine } from '#lib/server/web/meme-origine.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url, cookies, locals }) => {
	exigerMemeOrigine(request, url);
	const jeton = cookies.get(TEMOIN_SESSION);
	if (!jeton || !locals.session) return json({ erreur: 'Reconnectez-vous.' }, { status: 401 });
	const corps = (await request.json()) as {
		etape?: string;
		nom?: string;
		reponse?: RegistrationResponseJSON;
	};
	const db = baseDeDonnees();
	try {
		if (corps.etape === 'options')
			return json(await preparerEnregistrement(db, jeton, siteDe(url)));
		if (corps.etape === 'verifier' && corps.reponse) {
			const ajoutee = await terminerEnregistrement(
				db,
				jeton,
				{ nom: corps.nom ?? '', reponse: corps.reponse },
				siteDe(url)
			);
			return json({ ajoutee });
		}
	} catch (e) {
		if (e instanceof Refus || e instanceof RegleNonRespectee)
			return json({ erreur: e.message }, { status: 400 });
		throw e;
	}
	return json({ erreur: 'demande incomprise' }, { status: 400 });
};
