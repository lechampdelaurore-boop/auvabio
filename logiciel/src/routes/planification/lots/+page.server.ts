// « Planification collective » côté ferme (lot 6.3, D-123 ; maquette validée v25, D-119) : les lots fixés par
// le conseil d'administration ; la ferme demande un lot entier ou un demi-lot, ou retire sa demande, pendant le
// positionnement (E-10) ; elle voit ses lots et les réponses. Jamais le nom des autres fermes (PLA-13).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { MOIS_CAMPAGNE } from '#lib/metier/planification.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { campagneChoisie, lireCampagne, lireCampagnes } from '#lib/server/web/planification.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

function fermeChoisie(fermes: string[], demandee: string | null) {
	const fermeId = demandee && fermes.includes(demandee) ? demandee : fermes[0];
	if (!fermeId) error(403, 'Cet écran est réservé aux personnes d’une ferme.');
	return fermeId;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	// La coordination et le bureau ont leurs propres écrans (lot 6.4).
	const roles = locals.session?.droits.roles ?? [];
	if (!roles.includes('ferme') && roles.some((r) => r === 'coordination' || r === 'bureau'))
		redirect(303, '/planification/reunion');
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const fermeId = fermeChoisie(appelant.droits.fermes, url.searchParams.get('ferme'));
	const campagnes = await lireCampagnes(appelant);
	const choisie = campagneChoisie(
		campagnes,
		url.searchParams.get('campagne'),
		campagnes.campagnes.find((c) => c.positionnement_ouvert),
		campagnes.campagne_a_venir,
		campagnes.campagne_en_cours
	);
	const lue = choisie ? await lireCampagne(appelant, choisie.id) : null;
	// Une personne de plusieurs fermes ne voit ici que la ferme choisie.
	const lots = (lue?.lots ?? []).map((l) => ({
		...l,
		mes_parts: (l.mes_parts ?? []).filter((p) => p.ferme_id === fermeId),
		mes_demandes: (l.mes_demandes ?? []).filter((d) => d.ferme_id === fermeId)
	}));
	return {
		fermeId,
		plusieursFermes: appelant.droits.fermes.length > 1,
		campagne: choisie,
		autres: campagnes.campagnes.filter((c) => c.id !== choisie?.id && (c.en_cours || c.a_venir)),
		lots,
		mois: [...MOIS_CAMPAGNE],
		fait: url.searchParams.get('fait')
	};
};

async function agir(
	locals: App.Locals,
	url: URL,
	request: Request,
	nom: string,
	parametres: (d: FormData, fermeId: string) => Record<string, unknown>,
	fait: string
) {
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const d = await request.formData();
	const fermeId = fermeChoisie(appelant.droits.fermes, champ(d, 'ferme'));
	const r = await executerAction(baseDeDonnees(), appelant, nom, {
		parametres: parametres(d, fermeId),
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
	const q = new URLSearchParams({ fait });
	for (const k of ['campagne', 'ferme']) {
		const v = url.searchParams.get(k);
		if (v) q.set(k, v);
	}
	redirect(303, `?${q.toString()}`);
}

export const actions: Actions = {
	demander: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.demander',
			(d, fermeId) => ({
				lot_id: champ(d, 'lot'),
				ferme_id: fermeId,
				part: Number(champ(d, 'part'))
			}),
			'Demande envoyée : la réunion plénière tranchera, vous verrez la réponse ici'
		),
	retirer: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.retirer',
			(d) => ({ demande_id: champ(d, 'demande') }),
			'Demande retirée'
		)
};
