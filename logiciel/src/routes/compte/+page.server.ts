// « Mon compte » (D-068) : la personne ajoute ou retire ses clés physiques.
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { TOUS_LES_ROLES } from '#lib/server/api/action.js';
import { executerAction } from '#lib/server/api/executer.js';
import { cleAttendue } from '#lib/server/comptes/cle-physique.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

export interface CleVue {
	id: string;
	nom: string;
	ajoutee_le: string;
	derniere_utilisation: string | null;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const db = baseDeDonnees();
	const r = await executerAction(db, appelant, 'cles_physiques.lister', { parametres: {} });
	return {
		cles: r.statut === 200 ? (JSON.parse(JSON.stringify(r.corps.resultat)) as CleVue[]) : [],
		attendue: await cleAttendue(db, appelant.droits, new Date()),
		cle: randomUUID(),
		fait: url.searchParams.get('fait')
	};
};

export const actions: Actions = {
	retirer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
		const d = await request.formData();
		const r = await executerAction(baseDeDonnees(), appelant, 'cles_physiques.retirer', {
			parametres: { id: champ(d, 'id') },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		redirect(303, '?fait=retiree');
	}
};
