import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees, cleDeChiffrement, TEMOIN_SESSION } from '#lib/server/application.js';
import { confirmerSecondFacteur } from '#lib/server/comptes/connexion.js';
import { retirerTemoinSession } from '#lib/server/web/temoins.js';
import { champ } from '#lib/server/web/formulaires.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, cookies }) => {
	if (locals.session) redirect(303, '/');
	if (!cookies.get(TEMOIN_SESSION)) redirect(303, '/connexion');
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const jeton = cookies.get(TEMOIN_SESSION);
		if (!jeton) redirect(303, '/connexion');
		const code = champ(await request.formData(), 'code');
		const resultat = await confirmerSecondFacteur(baseDeDonnees(), jeton, code, cleDeChiffrement());
		if (resultat.statut === 'ouverte') redirect(303, '/');
		if (resultat.statut === 'bloque') {
			retirerTemoinSession(cookies);
			return fail(429, { erreur: 'Trop d’essais : attendez 15 minutes avant de réessayer.' });
		}
		return fail(400, { erreur: 'Code incorrect ou expiré. Reprenez le code affiché maintenant.' });
	}
};
