import { redirect } from '@sveltejs/kit';
import { baseDeDonnees, TEMOIN_SESSION } from '#lib/server/application.js';
import { deconnecter } from '#lib/server/comptes/connexion.js';
import { retirerTemoinSession } from '#lib/server/web/temoins.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
	default: async ({ cookies }) => {
		const jeton = cookies.get(TEMOIN_SESSION);
		if (jeton) await deconnecter(baseDeDonnees(), jeton);
		retirerTemoinSession(cookies);
		redirect(303, '/connexion');
	}
};
