// Écran « Alertes et assistants » (F24-R01, R02 ; F25-R19 ; D-067) : le bureau et l'administration voient les
// alertes, dont les suspensions automatiques d'assistants, et les règlent à la source (réactiver ou révoquer
// l'accès) ou les classent avec un motif. Le tableau des accès ne montre jamais de clé.
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['bureau', 'administration'] as const;

export interface AlerteVue {
	id: string;
	version: number;
	type: string;
	message: string;
	objet_type: string;
	objet_id: string;
	details: Record<string, unknown>;
	etat: 'ouverte' | 'traitee' | 'classee';
	creee_le: string;
	fermee_le: string | null;
	motif: string | null;
	remontee: boolean;
}

export interface AccesVue {
	id: string;
	nom: string;
	role: string;
	niveau: number;
	etat: 'actif' | 'suspendu' | 'revoque';
	expire_le: string;
	dernier_appel: string | null;
	responsable: string;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES);
	const db = baseDeDonnees();
	const [alertes, acces] = await Promise.all([
		executerAction(db, appelant, 'alertes.lister', { parametres: {} }),
		executerAction(db, appelant, 'acces_service.lister', { parametres: {} })
	]);
	const toutes =
		alertes.statut === 200
			? (JSON.parse(JSON.stringify(alertes.corps.resultat)) as AlerteVue[])
			: [];
	return {
		ouvertes: toutes.filter((a) => a.etat === 'ouverte'),
		fermees: toutes.filter((a) => a.etat !== 'ouverte').slice(0, 30),
		acces:
			acces.statut === 200 ? (JSON.parse(JSON.stringify(acces.corps.resultat)) as AccesVue[]) : [],
		cle: randomUUID(),
		fait: url.searchParams.get('fait')
	};
};

async function agir(
	locals: App.Locals,
	request: Request,
	action: 'acces_service.reactiver' | 'acces_service.revoquer' | 'alertes.classer'
) {
	const appelant = appelantDeLaSession(locals, ROLES);
	const d = await request.formData();
	const parametres =
		action === 'alertes.classer'
			? { id: champ(d, 'id'), version: Number(champ(d, 'version')), motif: champ(d, 'motif') }
			: { acces_id: champ(d, 'acces_id') };
	const reponse = await executerAction(baseDeDonnees(), appelant, action, {
		parametres,
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (reponse.statut !== 200)
		return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
	redirect(303, `?fait=${action.split('.')[1]}`);
}

export const actions: Actions = {
	reactiver: ({ locals, request }) => agir(locals, request, 'acces_service.reactiver'),
	revoquer: ({ locals, request }) => agir(locals, request, 'acces_service.revoquer'),
	classer: ({ locals, request }) => agir(locals, request, 'alertes.classer')
};
