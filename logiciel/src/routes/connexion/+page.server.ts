import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { connecter } from '#lib/server/comptes/connexion.js';
import { poserTemoinSession } from '#lib/server/web/temoins.js';
import { champ } from '#lib/server/web/formulaires.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.session) redirect(303, '/');
	return { active: url.searchParams.has('active') };
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const donnees = await request.formData();
		const adresse = champ(donnees, 'adresse');
		const motDePasse = champ(donnees, 'mot_de_passe');
		const resultat = await connecter(baseDeDonnees(), adresse, motDePasse);
		if (resultat.statut === 'bloque') {
			return fail(429, {
				adresse,
				erreur: 'Trop d’essais : attendez 15 minutes avant de réessayer.'
			});
		}
		if (resultat.statut === 'refus') {
			return fail(400, { adresse, erreur: 'Adresse ou mot de passe incorrect.' });
		}
		poserTemoinSession(cookies, resultat.jeton);
		redirect(303, '/connexion/code');
	}
};
