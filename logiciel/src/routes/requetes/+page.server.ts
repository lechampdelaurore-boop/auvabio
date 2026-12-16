// « À contrôler » et « Mes requêtes » (CTRL-12, lot 2, D-059) : chaque bouton appelle une action du catalogue.
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import { TOUS_LES_ROLES } from '#lib/server/api/action.js';
import type { PropositionVue } from '#lib/metier/regle-15-jours.js';
import type { Actions, PageServerLoad } from './$types';

export interface LigneVue {
	id: string;
	numero: number;
	cible: string;
	libelle: string;
	autres_saisies: number;
	complement: Record<string, unknown> | null;
	quantite: number | null;
	non_trouve: boolean;
	theorique: number | null;
	ecart: number | null;
	couleur: string;
	etat: string;
	commentaire_controle: string | null;
}
export interface RequeteVue {
	id: string;
	version: number;
	type: string;
	etat: string;
	saisie_le: string;
	en_retard: boolean;
	commentaire: string | null;
	lignes: LigneVue[];
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const db = baseDeDonnees();
	const lire = async (action: string) => {
		const r = await executerAction(db, appelant, action, { parametres: {} });
		return r.statut === 200 ? (r.corps.resultat as RequeteVue[]) : [];
	};
	const [aControler, miennes] = await Promise.all([
		lire('requetes.a_controler'),
		lire('requetes.lister_miennes')
	]);
	// Fermes proposées pour un lot non prévu (E-25) : seulement s'il y en a un à préciser.
	const nonPrevu = aControler.some((q) => q.lignes.some((l) => l.cible.startsWith('nouveau:')));
	const fermes = nonPrevu
		? await executerAction(db, appelant, 'fermes.lister', { parametres: {} }).then((r) =>
				r.statut === 200
					? (r.corps.resultat as { id: string; nom_court: string; etat: string }[])
							.filter((f) => f.etat !== 'sortie')
							.map((f) => ({ id: f.id, nom: f.nom_court }))
					: []
			)
		: [];
	// Photos prises au relevé, rangées ligne par ligne pour la personne qui contrôle (E-27).
	const photos: Record<string, string[]> = {};
	for (const q of aControler.filter((x) => x.type === 'releve_stock')) {
		const r = await executerAction(db, appelant, 'stock.photos.lister', {
			parametres: { requete_id: q.id }
		});
		if (r.statut !== 200) continue;
		for (const p of r.corps.resultat as { id: string; ligne_requete_id: string | null }[]) {
			if (p.ligne_requete_id) (photos[p.ligne_requete_id] ??= []).push(p.id);
		}
	}
	// Règle des 15 jours (D-081) : pour chaque écart négatif d'un lot existant, ce que Le Cageot propose si
	// l'écart est validé en perte, à la date de la saisie.
	const propositions: Record<string, PropositionVue> = {};
	for (const q of aControler.filter((x) => x.type === 'releve_stock')) {
		for (const l of q.lignes) {
			if (l.etat !== 'en_attente' || l.cible.startsWith('nouveau:') || !((l.ecart ?? 0) < 0)) {
				continue;
			}
			const r = await executerAction(db, appelant, 'stock.pertes.proposer_charge', {
				parametres: { lot: l.cible, le: q.saisie_le }
			});
			if (r.statut === 200) propositions[l.id] = r.corps.resultat as PropositionVue;
		}
	}
	// Libellé de chaque type de requête, pour l'écrire en clair (« Changement de disponibilité »).
	const types = await executerAction(db, appelant, 'requetes.types', { parametres: {} });
	const libellesTypes = Object.fromEntries(
		(types.statut === 200 ? (types.corps.resultat as { code: string; libelle: string }[]) : []).map(
			(t) => [t.code, t.libelle]
		)
	);
	return {
		aControler,
		miennes,
		libellesTypes,
		fermes,
		photos,
		propositions,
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
	const reponse = await executerAction(baseDeDonnees(), appelant, action, {
		parametres: parametres(donnees),
		cleDemande: champ(donnees, 'cle') || randomUUID()
	});
	if (reponse.statut !== 200)
		return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
	redirect(303, `?fait=${encodeURIComponent(action)}`);
}

const requete = (d: FormData) => ({ id: champ(d, 'id'), version: Number(champ(d, 'version')) });

export const actions: Actions = {
	validerSansEcart: ({ locals, request }) =>
		agir(locals, request, 'requetes.valider_lignes', (d) => ({ ...requete(d), sans_ecart: true })),
	validerLigne: ({ locals, request }) =>
		agir(locals, request, 'requetes.valider_lignes', (d) => ({
			...requete(d),
			lignes: [champ(d, 'ligne_id')]
		})),
	renvoyerLigne: ({ locals, request }) =>
		agir(locals, request, 'requetes.renvoyer_ligne', (d) => ({
			ligne_id: champ(d, 'ligne_id'),
			commentaire: champ(d, 'commentaire')
		})),
	corrigerLigne: ({ locals, request }) =>
		agir(locals, request, 'requetes.corriger_ligne', (d) =>
			champ(d, 'non_trouve') === 'oui'
				? { ligne_id: champ(d, 'ligne_id'), non_trouve: true }
				: { ligne_id: champ(d, 'ligne_id'), quantite: Number(champ(d, 'quantite')) }
		),
	choisirFerme: ({ locals, request }) =>
		agir(locals, request, 'requetes.completer_ligne', (d) => ({
			ligne_id: champ(d, 'ligne_id'),
			ferme_id: champ(d, 'ferme_id')
		})),
	validerEnPerte: async ({ locals, request }) => {
		// Deux gestes du catalogue : préciser « en perte » avec le motif, puis valider la ligne (E-28).
		const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
		const d = await request.formData();
		const db = baseDeDonnees();
		const cle = champ(d, 'cle') || randomUUID();
		const precise = await executerAction(db, appelant, 'requetes.completer_ligne', {
			parametres: {
				ligne_id: champ(d, 'ligne_id'),
				en_perte: true,
				motif: champ(d, 'motif').trim() || undefined,
				// Qui porte la perte (règle des 15 jours, D-081), confirmé ou changé avec son motif.
				charge: champ(d, 'charge') || undefined,
				motif_charge: champ(d, 'motif_charge').trim() || undefined
			},
			cleDemande: `${cle}-p`
		});
		if (precise.statut !== 200)
			return fail(precise.statut, { erreur: messageDeRefus(precise.corps) });
		const q = precise.corps.resultat as { id: string; version: number };
		const valide = await executerAction(db, appelant, 'requetes.valider_lignes', {
			parametres: { id: q.id, version: q.version, lignes: [champ(d, 'ligne_id')] },
			cleDemande: `${cle}-v`
		});
		if (valide.statut !== 200) return fail(valide.statut, { erreur: messageDeRefus(valide.corps) });
		redirect(303, '?fait=perte');
	},
	envoyer: ({ locals, request }) => agir(locals, request, 'requetes.envoyer', requete),
	annuler: ({ locals, request }) => agir(locals, request, 'requetes.annuler', requete)
};
