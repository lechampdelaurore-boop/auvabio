// « Mes offres » de la ferme (lot 5.3, D-120 ; maquette validée v25, D-119) : les livraisons ouvertes, rangées par
// jour où la ferme livre la plateforme (E-21, E-38), avec l'état de son offre. Lecture seule : l'offre se saisit
// dans l'écran « Mon offre ».
import { error } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { PageServerLoad } from './$types';

export interface LivraisonOuverte {
	date_vente_id: string;
	livraison_clients: string;
	tournee: string;
	debouche: string;
	limite_offres: string;
	bon_commande: string;
	jour_plateforme: string;
	livraison_ferme: { jour: string; debut: string; fin: string; site: string } | null;
	offre: { id: string; etat: 'brouillon' | 'envoyee' | 'validee'; version: number } | null;
	indisponible: boolean;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const fermes = appelant.droits.fermes;
	const demandee = url.searchParams.get('ferme');
	const fermeId = demandee && fermes.includes(demandee) ? demandee : fermes[0];
	if (!fermeId) error(403, 'Cet écran est réservé aux personnes d’une ferme.');
	const r = await executerAction(baseDeDonnees(), appelant, 'offres.livraisons_ouvertes', {
		parametres: { ferme_id: fermeId }
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const livraisons = JSON.parse(JSON.stringify(r.corps.resultat)) as LivraisonOuverte[];
	// Une ligne par jour de livraison à la plateforme, puis une par débouché (E-22).
	const jours = new Map<string, LivraisonOuverte[]>();
	for (const l of livraisons)
		jours.set(l.jour_plateforme, [...(jours.get(l.jour_plateforme) ?? []), l]);
	return {
		fermeId,
		plusieursFermes: fermes.length > 1,
		fermes,
		jours: [...jours].map(([jour, liste]) => ({ jour, liste }))
	};
};
