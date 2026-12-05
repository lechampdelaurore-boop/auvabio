// Écran « Propositions à confirmer » (F25-R12, D-065) : la personne voit, en clair, ce qu'un assistant propose
// et l'effet attendu, puis confirme ou refuse, action par action.
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { TOUS_LES_ROLES } from '#lib/server/api/action.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

export interface PropositionVue {
	id: string;
	version: number;
	action: string;
	description: string;
	assistant: string;
	parametres: unknown;
	raison: string | null;
	simulation: unknown;
	etat: 'proposee' | 'confirmee' | 'refusee' | 'expiree' | 'a_refaire';
	proposee_le: string;
	expire_le: string;
	decidee_le: string | null;
	motif: string | null;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const r = await executerAction(baseDeDonnees(), appelant, 'propositions.lister', {
		parametres: {}
	});
	const toutes =
		r.statut === 200 ? (JSON.parse(JSON.stringify(r.corps.resultat)) as PropositionVue[]) : [];
	return {
		enAttente: toutes.filter((p) => p.etat === 'proposee'),
		decidees: toutes.filter((p) => p.etat !== 'proposee').slice(0, 30),
		cle: randomUUID(),
		fait: url.searchParams.get('fait')
	};
};

async function decider(
	locals: App.Locals,
	request: Request,
	action: 'propositions.confirmer' | 'propositions.refuser'
) {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const d = await request.formData();
	const reponse = await executerAction(baseDeDonnees(), appelant, action, {
		parametres: {
			id: champ(d, 'id'),
			version: Number(champ(d, 'version')),
			...(action === 'propositions.refuser' ? { motif: champ(d, 'motif') } : {})
		},
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (reponse.statut !== 200)
		return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
	const etat = (reponse.corps.resultat as { etat?: string }).etat ?? '';
	redirect(303, `?fait=${encodeURIComponent(etat)}`);
}

export const actions: Actions = {
	confirmer: ({ locals, request }) => decider(locals, request, 'propositions.confirmer'),
	refuser: ({ locals, request }) => decider(locals, request, 'propositions.refuser')
};
