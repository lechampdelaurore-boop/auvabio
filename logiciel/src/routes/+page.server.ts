import type { PageServerLoad } from './$types';

const LIBELLES = {
	ferme: 'Ferme',
	coordination: 'Coordination',
	batiment: 'Bâtiment (chauffeur-livreur)',
	bureau: 'Bureau',
	administration: 'Administration'
} as const;

export const load: PageServerLoad = ({ locals }) => {
	const session = locals.session;
	if (!session) return { personne: null };
	return {
		personne: {
			nom: session.utilisateur.nomAffiche,
			roles: session.droits.roles.map((role) => LIBELLES[role]),
			referentiels: session.droits.roles.some(
				(r) => r === 'coordination' || r === 'bureau' || r === 'administration'
			),
			alertes: session.droits.roles.some((r) => r === 'bureau' || r === 'administration'),
			ferme: session.droits.roles.includes('ferme'),
			offresRecues: session.droits.roles.some((r) => r === 'coordination' || r === 'bureau')
		}
	};
};
