// Écran du calendrier des ventes (lot 4, D-064) : dates de vente, livraison des fermes par secteur,
// indisponibilités ; pour la coordination, tournées et jours fériés en réglages. Chaque geste appelle une action
// du catalogue, avec les droits de la personne connectée.
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { ajouterJours, estUnJour, jourDeParis } from '#lib/metier/jours.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { TOUS_LES_ROLES } from '#lib/server/api/action.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

export interface LivraisonVue {
	secteur_id: string;
	secteur: string;
	jour: string;
	debut: string;
	fin: string;
	site: string;
}
export interface DateVue {
	id: string;
	version: number;
	jour: string;
	jour_prevu: string;
	tournee: string;
	debouche: string;
	limite_offres: string;
	bon_commande: string;
	etat: 'ouverte' | 'fermee' | 'annulee';
	motif: string | null;
	offres_ouvertes: boolean;
	indisponible?: boolean;
	livraisons: LivraisonVue[];
}
export interface RegleVue {
	id: string;
	valable_du: string;
	jour_livraison: number;
	limite_offres_jours: number;
	limite_offres_heure: string;
	bon_commande_jours: number;
	bon_commande_heure: string;
	debouches: { id: string; nom: string }[];
	livraisons: {
		secteur_id: string;
		secteur: string;
		jour_relatif: number;
		debut: string;
		fin: string;
		site_id: string;
	}[];
}
export interface TourneeVue {
	id: string;
	nom: string;
	actif: boolean;
	version: number;
	regles: RegleVue[];
}
export interface IndisponibiliteVue {
	id: string;
	version: number;
	ferme_id: string;
	ferme: string;
	du: string;
	au: string;
	motif: string | null;
}
type Choix = { id: string; nom: string };
export interface AccesLivreurVue {
	id: string;
	nom: string;
	jour: string;
	tournee: string;
	etat: 'valable' | 'expire' | 'revoque';
	ouvertures: number;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const db = baseDeDonnees();
	const lire = async <T>(action: string, parametres: Record<string, unknown> = {}) => {
		const r = await executerAction(db, appelant, action, { parametres });
		return r.statut === 200 ? (JSON.parse(JSON.stringify(r.corps.resultat)) as T) : null;
	};
	const aujourdhui = jourDeParis(new Date());
	const demandeDu = url.searchParams.get('du') ?? '';
	const demandeAu = url.searchParams.get('au') ?? '';
	const du = estUnJour(demandeDu) ? demandeDu : aujourdhui;
	const au = estUnJour(demandeAu) && demandeAu >= du ? demandeAu : ajouterJours(du, 27);
	const roles = appelant.droits.roles;
	const coordination = roles.includes('coordination');
	const feriesModifiables = coordination || roles.includes('bureau');
	const ferme = roles.includes('ferme');

	const [dates, tournees, feries, indisponibilites, fermes, debouches, secteurs, sites, livreurs] =
		await Promise.all([
			lire<DateVue[]>('calendrier.dates.lister', { du, au }),
			coordination ? lire<TourneeVue[]>('calendrier.tournees.lister') : Promise.resolve(null),
			lire<{ jour: string; nom: string; regle: string }[]>('calendrier.jours_feries.lister', {
				du: aujourdhui,
				au: ajouterJours(aujourdhui, 400)
			}),
			lire<IndisponibiliteVue[]>('calendrier.indisponibilites.lister'),
			coordination || ferme
				? lire<{ id: string; nom_court: string; etat: string }[]>('fermes.lister')
				: Promise.resolve(null),
			coordination ? lire<Choix[]>('debouches.lister') : Promise.resolve(null),
			coordination ? lire<Choix[]>('secteurs.lister') : Promise.resolve(null),
			coordination ? lire<Choix[]>('sites.lister') : Promise.resolve(null),
			coordination ? lire<AccesLivreurVue[]>('livreurs.acces.lister') : Promise.resolve(null)
		]);
	return {
		du,
		au,
		aujourdhui,
		dates: dates ?? [],
		tournees: tournees ?? [],
		feries: feries ?? [],
		indisponibilites: indisponibilites ?? [],
		fermes: (fermes ?? [])
			.filter((f) => f.etat === 'active')
			.map((f) => ({ id: f.id, nom: f.nom_court })),
		debouches: debouches ?? [],
		secteurs: secteurs ?? [],
		sites: sites ?? [],
		livreurs: livreurs ?? [],
		coordination,
		feriesModifiables,
		ferme,
		cle: randomUUID(),
		fait: url.searchParams.get('fait')
	};
};

async function agir(
	locals: App.Locals,
	request: Request,
	action: string,
	parametres: (d: FormData) => Record<string, unknown>
) {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const donnees = await request.formData();
	let lus: Record<string, unknown>;
	try {
		lus = parametres(donnees);
	} catch (e) {
		return fail(400, { erreur: e instanceof Error ? e.message : 'formulaire incomplet' });
	}
	const reponse = await executerAction(baseDeDonnees(), appelant, action, {
		parametres: lus,
		cleDemande: champ(donnees, 'cle') || randomUUID()
	});
	if (reponse.statut !== 200)
		return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
	const retour = champ(donnees, 'retour');
	redirect(303, `?${retour ? `${retour}&` : ''}fait=${encodeURIComponent(action)}`);
}

const facultatif = (valeur: string) => (valeur.trim() ? valeur.trim() : undefined);

/** Règle d'une tournée saisie à l'écran : un bloc de livraison par secteur coché. */
function regleDuFormulaire(d: FormData) {
	const livraisons = d
		.getAll('secteur')
		.filter((s): s is string => typeof s === 'string')
		.map((s) => ({
			secteur_id: s,
			jour_relatif: Number(champ(d, `jour_relatif_${s}`) || 0),
			debut: champ(d, `debut_${s}`),
			fin: champ(d, `fin_${s}`),
			site_id: champ(d, 'site_id')
		}));
	return {
		valable_du: champ(d, 'valable_du'),
		jour_livraison: Number(champ(d, 'jour_livraison')),
		limite_offres_jours: Number(champ(d, 'limite_offres_jours')),
		limite_offres_heure: champ(d, 'limite_offres_heure'),
		bon_commande_jours: Number(champ(d, 'bon_commande_jours')),
		bon_commande_heure: champ(d, 'bon_commande_heure'),
		debouches: d.getAll('debouche').filter((x) => typeof x === 'string'),
		livraisons
	};
}

export const actions: Actions = {
	// Le lien du livreur n'est montré qu'une fois : il revient dans la réponse du formulaire, jamais dans l'adresse.
	livreur: async ({ locals, request, url }) => {
		const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
		const d = await request.formData();
		const r = await executerAction(baseDeDonnees(), appelant, 'livreurs.acces.creer', {
			parametres: {
				nom: champ(d, 'nom'),
				jour: champ(d, 'jour'),
				tournee_id: champ(d, 'tournee_id')
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const cree = r.corps.resultat as { lien: string | null; nom: string; jour: string };
		return {
			lienLivreur: cree.lien ? new URL(cree.lien, url.origin).toString() : null,
			pourLivreur: `${cree.nom}, ${cree.jour}`
		};
	},
	revoquerLivreur: ({ locals, request }) =>
		agir(locals, request, 'livreurs.acces.revoquer', (d) => ({ id: champ(d, 'id') })),
	fermer: ({ locals, request }) =>
		agir(locals, request, 'calendrier.dates.fermer', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version')),
			etat: champ(d, 'etat'),
			motif: champ(d, 'motif')
		})),
	rouvrir: ({ locals, request }) =>
		agir(locals, request, 'calendrier.dates.rouvrir', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version'))
		})),
	generer: ({ locals, request }) => agir(locals, request, 'calendrier.dates.generer', () => ({})),
	declarer: ({ locals, request }) =>
		agir(locals, request, 'calendrier.indisponibilites.declarer', (d) => ({
			ferme_id: champ(d, 'ferme_id'),
			du: champ(d, 'du'),
			au: champ(d, 'au'),
			motif: facultatif(champ(d, 'motif'))
		})),
	retirer: ({ locals, request }) =>
		agir(locals, request, 'calendrier.indisponibilites.retirer', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version'))
		})),
	ferie: ({ locals, request }) =>
		agir(locals, request, 'calendrier.jours_feries.ecrire', (d) => ({
			jour: champ(d, 'jour'),
			nom: champ(d, 'nom'),
			regle: champ(d, 'regle')
		})),
	remplirAnnee: ({ locals, request }) =>
		agir(locals, request, 'calendrier.jours_feries.remplir_annee', (d) => ({
			annee: Number(champ(d, 'annee')),
			regle: champ(d, 'regle')
		})),
	creerTournee: ({ locals, request }) =>
		agir(locals, request, 'calendrier.tournees.creer', (d) => ({
			nom: champ(d, 'nom'),
			...regleDuFormulaire(d)
		})),
	changerRegle: ({ locals, request }) =>
		agir(locals, request, 'calendrier.tournees.changer_regle', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version')),
			...regleDuFormulaire(d),
			recalculer_dates_ouvertes: champ(d, 'recalculer') === 'oui'
		})),
	pause: ({ locals, request }) =>
		agir(locals, request, 'calendrier.tournees.modifier', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version')),
			actif: champ(d, 'actif') === 'oui'
		}))
};
