// « Planification collective » de la coordination (lot 6.4, D-123 ; maquette validée v25, D-119) : ventes
// estimées, lots fixés par le conseil d'administration, positionnement des fermes, réunion plénière (parts de
// chaque ferme, enregistrées tout de suite, « Annuler »), réponse aux demandes, planification qui en découle.
// Le bureau lit sans agir. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { anneeDeCampagne, MOIS_CAMPAGNE } from '#lib/metier/planification.js';
import { jourDeParis } from '#lib/metier/jours.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { campagneChoisie, lireCampagne, lireCampagnes } from '#lib/server/web/planification.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['coordination', 'bureau'] as const;

async function lire<T>(appelant: Parameters<typeof executerAction>[1], nom: string, p = {}) {
	const r = await executerAction(baseDeDonnees(), appelant, nom, { parametres: p });
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	return JSON.parse(JSON.stringify(r.corps.resultat)) as T;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES);
	const coordination = appelant.droits.roles.includes('coordination');
	const campagnes = await lireCampagnes(appelant);
	const choisie = campagneChoisie(
		campagnes,
		url.searchParams.get('campagne'),
		campagnes.campagnes.find((c) => c.positionnement_ouvert),
		campagnes.campagne_a_venir,
		campagnes.campagne_en_cours
	);
	const [lue, fermes, produits, debouches] = await Promise.all([
		choisie ? lireCampagne(appelant, choisie.id) : Promise.resolve(null),
		lire<{ id: string; nom_court: string; etat: string }[]>(appelant, 'fermes.lister'),
		lire<{ id: string; nom: string; unite_planification: string }[]>(
			appelant,
			'produits_planifiables.lister'
		),
		lire<{ id: string; nom: string }[]>(appelant, 'debouches.lister')
	]);
	const anneeAVenir = anneeDeCampagne(jourDeParis(new Date())) + 1;
	const annuler = url.searchParams.get('annuler')?.split(':');
	return {
		coordination,
		campagne: lue,
		autres: campagnes.campagnes.filter((c) => c.id !== choisie?.id),
		aCreer: campagnes.campagnes.some((c) => c.annee === anneeAVenir) ? null : anneeAVenir,
		fermes: fermes.filter((f) => f.etat === 'active').map((f) => ({ id: f.id, nom: f.nom_court })),
		produits: produits.map((p) => ({ id: p.id, nom: p.nom, unite: p.unite_planification })),
		debouches: debouches.map((d) => ({ id: d.id, nom: d.nom })),
		mois: [...MOIS_CAMPAGNE],
		grand: url.searchParams.get('grand') === '1',
		annuler:
			annuler && annuler.length === 3
				? { lot: annuler[0], ferme: annuler[1], part: Number(annuler[2]) }
				: null,
		fait: url.searchParams.get('fait')
	};
};

async function agir(
	locals: App.Locals,
	url: URL,
	request: Request,
	nom: string,
	parametres: (d: FormData) => Record<string, unknown>,
	fait: string | ((d: FormData) => string),
	suite: (d: FormData) => Record<string, string> = () => ({})
) {
	const appelant = appelantDeLaSession(locals, ['coordination']);
	const d = await request.formData();
	const r = await executerAction(baseDeDonnees(), appelant, nom, {
		parametres: parametres(d),
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (r.statut !== 200)
		return fail(r.statut, { erreur: messageDeRefus(r.corps), forme: champ(d, 'forme') });
	const q = new URLSearchParams({ fait: typeof fait === 'string' ? fait : fait(d), ...suite(d) });
	const campagne = champ(d, 'campagne') || url.searchParams.get('campagne');
	if (campagne) q.set('campagne', campagne);
	if (url.searchParams.get('grand') === '1') q.set('grand', '1');
	redirect(303, `?${q.toString()}#${champ(d, 'ancre') || 'haut'}`);
}

const entier = (d: FormData, nom: string) => {
	const v = champ(d, nom).trim();
	return v === '' ? undefined : Number(v);
};

export const actions: Actions = {
	creerCampagne: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.creer_campagne',
			(d) => ({ annee: entier(d, 'annee') }),
			'Campagne créée'
		),
	positionnement: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.positionnement',
			(d) => ({
				campagne_id: champ(d, 'campagne'),
				version: entier(d, 'version'),
				ouvert: champ(d, 'ouvert') === '1'
			}),
			(d) =>
				champ(d, 'ouvert') === '1'
					? 'Positionnement ouvert : les fermes peuvent demander des lots'
					: 'Positionnement fermé'
		),
	estimer: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.estimer',
			(d) => ({
				campagne_id: champ(d, 'campagne'),
				produit_planifiable_id: champ(d, 'produit'),
				quantites: Array.from({ length: 12 }, (_, i) => entier(d, `m-${i + 1}`) ?? 0),
				version: entier(d, 'version')
			}),
			'Ventes estimées enregistrées'
		),
	creerLot: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.creer_lot',
			(d) => ({
				campagne_id: champ(d, 'campagne'),
				produit_planifiable_id: champ(d, 'produit'),
				debouche_id: champ(d, 'debouche') || undefined,
				quantite_mois: entier(d, 'quantite'),
				mois_debut: entier(d, 'debut'),
				mois_fin: entier(d, 'fin')
			}),
			(d) => (champ(d, 'forme') === 'dupliquer' ? 'Lot dupliqué' : 'Lot ajouté'),
			() => ({})
		),
	modifierLot: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.modifier_lot',
			(d) => {
				const etat = champ(d, 'etat');
				if (etat) return { lot_id: champ(d, 'lot'), version: entier(d, 'version'), etat };
				const debouche = champ(d, 'debouche');
				return {
					lot_id: champ(d, 'lot'),
					version: entier(d, 'version'),
					quantite_mois: entier(d, 'quantite'),
					mois_debut: entier(d, 'debut'),
					mois_fin: entier(d, 'fin'),
					...(debouche ? { debouche_id: debouche } : { tous_debouches: true })
				};
			},
			(d) =>
				champ(d, 'etat') === 'supprime'
					? 'Lot supprimé ; « Remettre » le rétablit'
					: champ(d, 'etat') === 'actif'
						? 'Lot remis'
						: 'Lot modifié'
		),
	part: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.changer_part',
			(d) => ({
				lot_id: champ(d, 'lot'),
				version: entier(d, 'version'),
				ferme_id: champ(d, 'ferme'),
				part: entier(d, 'part') ?? 0
			}),
			(d) => (champ(d, 'forme') === 'annuler' ? 'Part remise comme avant' : 'Part enregistrée'),
			(d): Record<string, string> =>
				champ(d, 'forme') === 'annuler'
					? {}
					: {
							annuler: `${champ(d, 'lot')}:${champ(d, 'ferme')}:${entier(d, 'ancienne') ?? 0}`
						}
		),
	repondre: ({ locals, url, request }) =>
		agir(
			locals,
			url,
			request,
			'planification.repondre',
			(d) => ({ campagne_id: champ(d, 'campagne') }),
			'Réponses envoyées aux fermes'
		)
};
