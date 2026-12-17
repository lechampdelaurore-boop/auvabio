// Historique des prix d'un produit (lot 7.3, D-121) : toutes les saisies, de la plus récente à la plus ancienne.
import { error } from '@sveltejs/kit';
import type { UnitePrix } from '#lib/metier/prix.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { PageServerLoad } from './$types';

interface Historique {
	produit: string;
	conditionnement: string;
	saisies: {
		id: string;
		debouche: string;
		unite: UnitePrix;
		centimes: number | null;
		prix_colis_centimes: number | null;
		valable_du: string;
		saisi_le: string;
		saisi_par: string | null;
	}[];
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const r = await executerAction(baseDeDonnees(), appelant, 'prix.historique', {
		parametres: { produit_id: url.searchParams.get('produit') ?? '' }
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	return { historique: JSON.parse(JSON.stringify(r.corps.resultat)) as Historique };
};
