import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees, cleDeChiffrement, TEMOIN_SESSION } from '#lib/server/application.js';
import { etatSecondFacteur } from '#lib/server/comptes/cle-physique.js';
import { confirmerSecondFacteur } from '#lib/server/comptes/connexion.js';
import { retirerTemoinSession } from '#lib/server/web/temoins.js';
import { champ } from '#lib/server/web/formulaires.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, cookies }) => {
	if (locals.session) redirect(303, '/');
	const jeton = cookies.get(TEMOIN_SESSION);
	if (!jeton) redirect(303, '/connexion');
	const etat = await etatSecondFacteur(baseDeDonnees(), jeton);
	return { cles: etat?.cles ?? 0, cleExigee: etat?.exigee ?? false };
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const jeton = cookies.get(TEMOIN_SESSION);
		if (!jeton) redirect(303, '/connexion');
		const code = champ(await request.formData(), 'code');
		const resultat = await confirmerSecondFacteur(baseDeDonnees(), jeton, code, cleDeChiffrement());
		if (resultat.statut === 'ouverte') redirect(303, '/');
		if (resultat.statut === 'cle_exigee') {
			return fail(403, {
				erreur: 'Votre rôle exige la clé physique : branchez-la ou approchez-la, puis touchez-la.'
			});
		}
		if (resultat.statut === 'bloque') {
			retirerTemoinSession(cookies);
			return fail(429, { erreur: 'Trop d’essais : attendez 15 minutes avant de réessayer.' });
		}
		return fail(400, { erreur: 'Code incorrect ou expiré. Reprenez le code affiché maintenant.' });
	}
};
