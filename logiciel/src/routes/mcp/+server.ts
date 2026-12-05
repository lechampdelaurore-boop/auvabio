// Connecteur pour assistant IA (lot 12, D-066) : https://<adresse du Cageot>/mcp, au standard MCP.
// Authentification : « Authorization: Bearer <clé d'accès de service> », saisie par la personne qui configure
// l'assistant (F25-R10) ; jamais une session de personne. Outils en lecture seule.
import { json } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { authentifierAcces } from '#lib/server/comptes/acces-service.js';
import { creerConnecteur } from '#lib/server/connecteur/mcp.js';
import type { RequestHandler } from './$types';

const connecteur = creerConnecteur(baseDeDonnees);

const servir: RequestHandler = async ({ request }) => {
	const autorisation = request.headers.get('authorization') ?? '';
	const acces = autorisation.startsWith('Bearer ')
		? await authentifierAcces(baseDeDonnees(), autorisation.slice(7).trim())
		: null;
	if (!acces) {
		return json(
			{
				jsonrpc: '2.0',
				id: null,
				error: { code: -32001, message: 'clé d’accès de service exigée (Authorization: Bearer …)' }
			},
			{ status: 401, headers: { 'www-authenticate': 'Bearer', 'cache-control': 'no-store' } }
		);
	}
	const reponse = await connecteur(request, {
		type: 'acces',
		id: acces.id,
		droits: acces.droits,
		niveau: acces.niveau,
		responsableId: acces.responsableId,
		limites: acces.limites
	});
	reponse.headers.set('cache-control', 'no-store');
	return reponse;
};

export const POST = servir;
export const GET = servir;
export const DELETE = servir;
