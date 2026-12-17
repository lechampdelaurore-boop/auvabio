// « Planification en cours » de la coordination (lot 6.4, D-123 ; maquette validée v25, D-119) : la
// planification calculée de chaque ferme, produit par produit (PLA-09, PLA-12), les fermes sans disponibilité
// grisées et rangées en bas avec un filtre (PLA-11), les aléas non lus d'abord, « Pris en compte » (PLA-10).
// Le bureau lit sans agir. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { MOIS_CAMPAGNE } from '#lib/metier/planification.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { campagneChoisie, lireCampagne, lireCampagnes } from '#lib/server/web/planification.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const campagnes = await lireCampagnes(appelant);
	const choisie = campagneChoisie(
		campagnes,
		url.searchParams.get('campagne'),
		campagnes.campagne_en_cours,
		campagnes.campagne_a_venir,
		campagnes.campagnes[0]
	);
	return {
		coordination: appelant.droits.roles.includes('coordination'),
		campagnes: campagnes.campagnes,
		campagne: choisie ? await lireCampagne(appelant, choisie.id) : null,
		masquer: url.searchParams.get('masquer') === '1',
		mois: [...MOIS_CAMPAGNE],
		fait: url.searchParams.get('fait')
	};
};

export const actions: Actions = {
	prisEnCompte: async ({ locals, request, url }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const r = await executerAction(baseDeDonnees(), appelant, 'planification.alea_pris_en_compte', {
			parametres: { alea_id: champ(d, 'alea') },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const q = new URLSearchParams({ fait: 'Aléa marqué « pris en compte »' });
		for (const n of ['campagne', 'masquer']) {
			const v = url.searchParams.get(n);
			if (v) q.set(n, v);
		}
		redirect(303, `?${q.toString()}#aleas`);
	}
};
