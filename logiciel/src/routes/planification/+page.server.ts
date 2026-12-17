// « Ma planification » de la ferme (lot 6.3, D-123 ; maquette validée v25, D-119) : campagne en cours et à
// venir, en lecture seule, calculée à partir des parts de lots (E-08, E-10) ; « Signaler un aléa » (E-15, E-16).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { MOIS_CAMPAGNE, MOTIFS_ALEA } from '#lib/metier/planification.js';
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
		redirect(303, '/planification/commune');
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const fermeId = fermeChoisie(appelant.droits.fermes, url.searchParams.get('ferme'));
	const campagnes = await lireCampagnes(appelant);
	const choisie = campagneChoisie(
		campagnes,
		url.searchParams.get('campagne'),
		campagnes.campagne_en_cours,
		campagnes.campagne_a_venir
	);
	const lue = choisie ? await lireCampagne(appelant, choisie.id) : null;
	const ouverte = campagnes.campagnes.find((c) => c.positionnement_ouvert) ?? null;
	return {
		fermeId,
		plusieursFermes: appelant.droits.fermes.length > 1,
		enCours: campagnes.campagne_en_cours,
		aVenir: campagnes.campagne_a_venir,
		campagne: choisie,
		lignes: lue?.planification.find((p) => p.ferme_id === fermeId)?.lignes ?? [],
		aleas: lue?.aleas.filter((a) => a.ferme_id === fermeId) ?? [],
		positionnementOuvert: ouverte,
		motifs: Object.entries(MOTIFS_ALEA).map(([code, libelle]) => ({ code, libelle })),
		mois: [...MOIS_CAMPAGNE],
		fait: url.searchParams.get('fait')
	};
};

export const actions: Actions = {
	alea: async ({ locals, request, url }) => {
		const appelant = appelantDeLaSession(locals, ['ferme']);
		const d = await request.formData();
		const fermeId = fermeChoisie(appelant.droits.fermes, champ(d, 'ferme'));
		const libre = champ(d, 'pourcentage_libre').trim();
		const choisi = champ(d, 'pourcentage');
		const pourcentage = libre || choisi;
		const ligne = champ(d, 'ligne');
		const r = await executerAction(baseDeDonnees(), appelant, 'planification.signaler_alea', {
			parametres: {
				campagne_id: champ(d, 'campagne'),
				ferme_id: fermeId,
				produit_planifiable_id: champ(d, 'produit'),
				debouche_id: champ(d, 'debouche') || undefined,
				sens: champ(d, 'sens') || undefined,
				pourcentage: pourcentage ? Number(pourcentage) : undefined,
				mois: champ(d, 'mois') ? Number(champ(d, 'mois')) : undefined,
				motif: champ(d, 'motif') || undefined,
				mot: champ(d, 'mot').trim() || undefined
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps), ligne });
		const q = new URLSearchParams({
			fait: 'Envoyé à la coordination, pour information. Pas besoin de téléphoner'
		});
		if (url.searchParams.get('campagne')) q.set('campagne', url.searchParams.get('campagne')!);
		if (url.searchParams.get('ferme')) q.set('ferme', fermeId);
		redirect(303, `?${q.toString()}`);
	}
};
