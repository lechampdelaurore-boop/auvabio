import { error, redirect } from '@sveltejs/kit';
import type { Appelant } from '../api/action';
import type { Role } from '../base/schema';

/** La personne connectée, comme appelant des actions ; sinon, retour à la connexion. */
export function appelantDeLaSession(
	locals: App.Locals,
	rolesPermis: readonly Role[]
): Appelant & { type: 'utilisateur' } {
	const session = locals.session;
	if (!session) redirect(303, '/connexion');
	if (!session.droits.roles.some((r) => rolesPermis.includes(r))) {
		error(403, 'Cet écran est réservé à la coordination, au bureau et à l’administration.');
	}
	return { type: 'utilisateur', id: session.utilisateur.id, droits: session.droits };
}

export const ROLES_REFERENTIELS: readonly Role[] = ['coordination', 'bureau', 'administration'];
