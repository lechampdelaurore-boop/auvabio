// Téléchargement d'un tableau en CSV (lot 10.3, D-128 ; RAP-09, RAP-10) : action rapports.exporter, qui inscrit
// l'export au journal des accès. Coordination et bureau seulement.
import { error } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const parametres: Record<string, string> = {};
	for (const nom of ['tableau', 'du', 'au', 'date_vente_id', 'campagne_id']) {
		const v = url.searchParams.get(nom);
		if (v) parametres[nom] = v;
	}
	const r = await executerAction(baseDeDonnees(), appelant, 'rapports.exporter', { parametres });
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const e = r.corps.resultat as { nom_fichier: string; csv: string };
	return new Response(e.csv, {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="${e.nom_fichier}"`,
			'cache-control': 'no-store'
		}
	});
};
