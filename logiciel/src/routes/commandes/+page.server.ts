// « Mes commandes » de la ferme (lot 8.3, D-122 ; maquette validée v25, D-119) : les commandes de stock de la
// plateforme, à part des commandes des clients (E-18), avec le rappel des horaires (E-19), l'heure limite et les
// trois réponses (F12-R24). Les bons de commande des clients restent dans l'outil de vente.
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import type { CommandeStock } from '#lib/commandes-stock/types.js';
import { MOTIFS_PARTIE } from '#lib/metier/commandes-stock.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

function fermeChoisie(fermes: string[], demandee: string | null) {
	const fermeId = demandee && fermes.includes(demandee) ? demandee : fermes[0];
	if (!fermeId) error(403, 'Cet écran est réservé aux personnes d’une ferme.');
	return fermeId;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const fermes = appelant.droits.fermes;
	const fermeId = fermeChoisie(fermes, url.searchParams.get('ferme'));
	const r = await executerAction(baseDeDonnees(), appelant, 'commandes_stock.lister', {
		parametres: {}
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const commandes = (JSON.parse(JSON.stringify(r.corps.resultat)) as CommandeStock[])
		.map((c) => ({ ...c, part: c.fermes.find((f) => f.ferme_id === fermeId) }))
		.filter((c) => c.part !== undefined);
	return {
		fermeId,
		plusieursFermes: fermes.length > 1,
		commandes,
		motifs: Object.entries(MOTIFS_PARTIE).map(([code, libelle]) => ({ code, libelle })),
		fait: url.searchParams.get('fait')
	};
};

export const actions: Actions = {
	repondre: async ({ locals, request, url }) => {
		const appelant = appelantDeLaSession(locals, ['ferme']);
		const d = await request.formData();
		const fermeId = fermeChoisie(appelant.droits.fermes, champ(d, 'ferme'));
		const reponse = champ(d, 'reponse');
		const commandeId = champ(d, 'commande');
		const promis =
			reponse === 'partie'
				? [...d.keys()]
						.filter((k) => k.startsWith('q-'))
						.map((k) => ({ produit_id: k.slice(2), colis: Number(champ(d, k)) }))
				: undefined;
		const r = await executerAction(baseDeDonnees(), appelant, 'commandes_stock.repondre', {
			parametres: {
				commande_id: commandeId,
				ferme_id: fermeId,
				reponse,
				promis,
				motif: champ(d, 'motif') || undefined,
				mot: champ(d, 'mot').trim() || undefined
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200)
			return fail(r.statut, { erreur: messageDeRefus(r.corps), commande: commandeId, reponse });
		const q = new URLSearchParams({
			fait:
				reponse === 'livrerai'
					? 'Réponse envoyée : vous livrerez'
					: reponse === 'partie'
						? 'Baisse envoyée : la coordination est prévenue'
						: 'Réponse envoyée : la coordination cherchera une autre ferme'
		});
		if (url.searchParams.get('ferme')) q.set('ferme', fermeId);
		redirect(303, `?${q.toString()}`);
	}
};
