import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees, cleDeChiffrement } from '#lib/server/application.js';
import { preparerActivation, terminerActivation } from '#lib/server/comptes/connexion.js';
import { Refus } from '#lib/server/comptes/erreurs.js';
import { MotDePasseTropFaible } from '#lib/server/securite/mot-de-passe.js';
import { champ } from '#lib/server/web/formulaires.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.session) redirect(303, '/');
};

export const actions: Actions = {
	motDePasse: async ({ request, params }) => {
		const donnees = await request.formData();
		const motDePasse = champ(donnees, 'mot_de_passe');
		if (motDePasse !== champ(donnees, 'confirmation')) {
			return fail(400, { erreur: 'Les deux mots de passe ne sont pas identiques.' });
		}
		try {
			const { secret, adresse } = await preparerActivation(
				baseDeDonnees(),
				params.jeton,
				motDePasse,
				cleDeChiffrement()
			);
			return { secret, adresse };
		} catch (erreur) {
			if (erreur instanceof MotDePasseTropFaible) {
				return fail(400, { erreur: 'Le mot de passe doit compter 12 caractères au moins.' });
			}
			if (erreur instanceof Refus) {
				return fail(400, { erreur: 'Ce lien d’invitation est déjà utilisé ou expiré.' });
			}
			throw erreur;
		}
	},
	code: async ({ request, params }) => {
		const donnees = await request.formData();
		const code = champ(donnees, 'code');
		const secret = champ(donnees, 'secret');
		const adresse = champ(donnees, 'adresse_configuration');
		try {
			await terminerActivation(baseDeDonnees(), params.jeton, code, cleDeChiffrement());
		} catch (erreur) {
			if (erreur instanceof Refus) {
				return fail(400, {
					secret,
					adresse,
					erreur: 'Code incorrect : reprenez le code affiché maintenant.'
				});
			}
			throw erreur;
		}
		redirect(303, '/connexion?active');
	}
};
