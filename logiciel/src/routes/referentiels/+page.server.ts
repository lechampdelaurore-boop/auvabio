import { appelantDeLaSession, ROLES_REFERENTIELS } from '#lib/server/web/appelant.js';
import { ECRANS } from '#lib/server/web/referentiels.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const appelant = appelantDeLaSession(locals, ROLES_REFERENTIELS);
	return {
		ecrans: Object.entries(ECRANS).map(([cle, e]) => ({
			cle,
			titre: e.titre,
			description: e.description
		})),
		peutImporter: appelant.droits.roles.some((r) => r === 'coordination' || r === 'administration')
	};
};
