// Point d'entrée unique des actions (F25-R01) : POST /api/v1/actions/<nom>
// Corps JSON : { "parametres": { … }, "simulation": true|false, "raison": "…" } ; en-tête « cle-demande » pour toute écriture.
// Authentification : session de l'écran, ou « Authorization: Bearer <clé d'accès de service> ».
import { json } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import type { Appelant } from '#lib/server/api/action.js';
import { executerAction } from '#lib/server/api/executer.js';
import { authentifierAcces } from '#lib/server/comptes/acces-service.js';
import type { LimitesAppels } from '#lib/server/base/schema.js';
import type { RequestHandler } from './$types';

const sansCache = { 'cache-control': 'no-store' };

export const POST: RequestHandler = async ({ request, locals, params }) => {
	const db = baseDeDonnees();
	let appelant: (Appelant & { limites?: LimitesAppels }) | null = null;
	const autorisation = request.headers.get('authorization') ?? '';
	if (autorisation.startsWith('Bearer ')) {
		const acces = await authentifierAcces(db, autorisation.slice(7).trim());
		if (acces) {
			appelant = {
				type: 'acces',
				id: acces.id,
				droits: acces.droits,
				niveau: acces.niveau,
				responsableId: acces.responsableId,
				limites: acces.limites
			};
		}
	} else if (locals.session) {
		appelant = {
			type: 'utilisateur',
			id: locals.session.utilisateur.id,
			droits: locals.session.droits
		};
	}
	if (!appelant) {
		return json(
			{ erreur: { code: 'non_authentifie', message: 'connexion ou clé d’accès exigée' } },
			{ status: 401, headers: sansCache }
		);
	}

	let corps: unknown;
	try {
		corps = await request.json();
	} catch {
		return json(
			{ erreur: { code: 'corps_invalide', message: 'corps JSON attendu' } },
			{ status: 400, headers: sansCache }
		);
	}
	const { parametres, simulation, raison } = (corps ?? {}) as {
		parametres?: unknown;
		simulation?: unknown;
		raison?: unknown;
	};
	const reponse = await executerAction(db, appelant, params.nom, {
		parametres,
		simulation: simulation === true,
		raison: typeof raison === 'string' ? raison : undefined,
		cleDemande: request.headers.get('cle-demande') ?? undefined
	});
	return json(reponse.corps, { status: reponse.statut, headers: sansCache });
};
