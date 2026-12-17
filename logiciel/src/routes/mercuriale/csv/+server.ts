// Téléchargement d'une version publiée de la mercuriale en CSV (lot 7.3, MER-10) : aucun nom de ferme.
import { error } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const numero = Number(url.searchParams.get('version')) || undefined;
	const r = await executerAction(baseDeDonnees(), appelant, 'mercuriale.lire_publiee', {
		parametres: { date_vente_id: url.searchParams.get('date') ?? '', numero }
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const p = r.corps.resultat as {
		date: { jour: string; debouche: string };
		version: { numero: number };
		csv: string;
	};
	const nom = `mercuriale-${p.date.jour}-${p.date.debouche}-v${p.version.numero}`
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9-]+/g, '-');
	return new Response(p.csv, {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="${nom}.csv"`
		}
	});
};
