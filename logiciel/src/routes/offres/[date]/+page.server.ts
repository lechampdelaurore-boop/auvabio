// « Mon offre » (lot 5.3, D-120 ; maquette validée v25, D-119) : rappel du calendrier, produits habituels déjà listés,
// une case de quantité par ligne, ajout d'un produit par recherche, « Un mot pour la coordination » toujours ouvert,
// totaux, envoi. Chaque geste appelle une action du catalogue avec les droits de la personne connectée (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import type { UnitePrix } from '#lib/metier/prix.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

export interface LigneVue {
	id: string;
	produit_id: string;
	produit: string;
	quantite: number;
	caisse: string | null;
	inhabituelle: boolean;
	moyenne_reference: number | null;
	refusee: boolean;
	refus_motif: string | null;
}
export interface Totaux {
	colis: number;
	kg: number;
	poidsIncomplet: boolean;
	caisses: Record<string, number>;
	caissesAPreciser: number;
}
export interface OffreLue {
	ferme: { id: string; nom_court: string };
	rappel: {
		date_vente_id: string;
		livraison_clients: string;
		tournee: string;
		debouche: string;
		debouche_id: string;
		etat_date: string;
		motif_date: string | null;
		limite_offres: string;
		bon_commande: string;
		livraison_ferme: { jour: string; debut: string; fin: string; site: string } | null;
		jour_plateforme: string;
	};
	offre: {
		id: string;
		etat: 'brouillon' | 'envoyee' | 'validee';
		mot: string | null;
		envoyee_le: string | null;
		version: number;
		lignes: LigneVue[];
		totaux: Totaux;
		montant: { centimes: number; incomplet: boolean };
	} | null;
	prix: Record<string, { unite: UnitePrix; centimes: number; prix_colis_centimes: number | null }>;
	modifiable: boolean;
	raison: string | null;
	close: boolean;
	produits_habituels: { produit_id: string; produit: string }[];
	changement_possible: boolean;
	changements: {
		requete_id: string;
		ligne_offre_id: string;
		avant: number | null;
		demandee: number | null;
		etat: string;
		commentaire: string | null;
		commentaire_controle: string | null;
		saisie_le: string;
		a_reporter: string | null;
	}[];
}
export interface AConfirmer {
	produit_id: string;
	message: string;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const db = baseDeDonnees();
	const ferme = url.searchParams.get('ferme') ?? undefined;
	const r = await executerAction(db, appelant, 'offres.lire', {
		parametres: { date_vente_id: params.date, ...(ferme ? { ferme_id: ferme } : {}) }
	});
	if (r.statut !== 200) error(r.statut === 400 ? 404 : r.statut, messageDeRefus(r.corps));
	const lue = JSON.parse(JSON.stringify(r.corps.resultat)) as OffreLue;
	const p = await executerAction(db, appelant, 'produits.lister', { parametres: {} });
	const produits = (
		(p.statut === 200 ? p.corps.resultat : []) as {
			id: string;
			libelle: string;
			actif: boolean;
			debouche_id: string | null;
			caisse: string;
			caisse_a_preciser: boolean;
			poids_colis_grammes: number | null;
		}[]
	)
		// Seulement les produits actifs et permis pour ce débouché (F05-R09).
		.filter((x) => x.actif && (!x.debouche_id || x.debouche_id === lue.rappel.debouche_id))
		.map((x) => ({
			id: x.id,
			libelle: x.libelle,
			// Libellé montré (« PH », « caisse à préciser », « sans caisse ») et code seul, pour les totaux.
			etiquette: x.caisse,
			caisse: x.caisse_a_preciser || x.caisse === 'sans caisse' ? null : x.caisse,
			caisseAPreciser: x.caisse_a_preciser,
			poids: x.poids_colis_grammes,
			// Prix de vente client HT, commission incluse, pour information (lot 7, E-04).
			prix: lue.prix[x.id] ?? null
		}))
		.sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr'));
	return { ...lue, produits, cle: randomUUID(), fait: url.searchParams.get('fait') };
};

/** Lignes envoyées par l'écran : [{ produit_id, quantite }], en JSON dans un champ caché. */
function lignesDuFormulaire(d: FormData) {
	try {
		const lues = JSON.parse(champ(d, 'lignes') || '[]') as unknown;
		return Array.isArray(lues) ? (lues as unknown[]) : [];
	} catch {
		return [];
	}
}

async function enregistrer(
	locals: App.Locals,
	request: Request,
	params: { date: string },
	url: URL,
	action: 'offres.ecrire' | 'offres.envoyer'
) {
	const appelant = appelantDeLaSession(locals, ['ferme']);
	const d = await request.formData();
	const lignes = lignesDuFormulaire(d);
	const mot = champ(d, 'mot').trim();
	const ferme = url.searchParams.get('ferme');
	const r = await executerAction(baseDeDonnees(), appelant, action, {
		parametres: {
			date_vente_id: params.date,
			...(ferme ? { ferme_id: ferme } : {}),
			version: Number(champ(d, 'version') || 0),
			lignes,
			...(mot ? { mot } : {}),
			confirmer_inhabituel: champ(d, 'confirmer') === 'oui'
		},
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (r.statut !== 200) {
		return fail(r.statut, { erreur: messageDeRefus(r.corps), lignes, mot });
	}
	const resultat = r.corps.resultat as { enregistree: boolean; a_confirmer?: AConfirmer[] };
	if (!resultat.enregistree) {
		// Quantités inhabituelles : rien n'est enregistré ; l'écran demande de confirmer (F05-R07).
		// Ce n'est pas une erreur : la page revient normalement, avec la question.
		return {
			aConfirmer: resultat.a_confirmer ?? [],
			envoyer: action === 'offres.envoyer',
			lignes,
			mot
		};
	}
	redirect(
		303,
		`?${ferme ? `ferme=${ferme}&` : ''}fait=${action === 'offres.envoyer' ? 'envoyee' : 'enregistree'}`
	);
}

export const actions: Actions = {
	enregistrer: ({ locals, request, params, url }) =>
		enregistrer(locals, request, params, url, 'offres.ecrire'),
	envoyer: ({ locals, request, params, url }) =>
		enregistrer(locals, request, params, url, 'offres.envoyer'),
	changer: async ({ locals, request, params, url }) => {
		// « Changer ma disponibilité » (OFF-09) : une demande part en contrôle à la coordination.
		const appelant = appelantDeLaSession(locals, ['ferme']);
		const d = await request.formData();
		const ferme = url.searchParams.get('ferme');
		const quantite = champ(d, 'quantite').trim();
		const commentaire = champ(d, 'commentaire').trim();
		const r = await executerAction(baseDeDonnees(), appelant, 'offres.changer_disponibilite', {
			parametres: {
				date_vente_id: params.date,
				...(ferme ? { ferme_id: ferme } : {}),
				produit_id: champ(d, 'produit'),
				quantite: /^\d{1,4}$/.test(quantite) ? Number(quantite) : -1,
				motif: champ(d, 'motif'),
				...(commentaire ? { commentaire } : {})
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const res = r.corps.resultat as { produit: string; impact: string };
		return { demande: `${res.produit} : ${res.impact}` };
	},
	reprendre: async ({ locals, request, params, url }) => {
		const appelant = appelantDeLaSession(locals, ['ferme']);
		const d = await request.formData();
		const ferme = url.searchParams.get('ferme');
		const r = await executerAction(baseDeDonnees(), appelant, 'offres.reprendre_derniere', {
			parametres: { date_vente_id: params.date, ...(ferme ? { ferme_id: ferme } : {}) },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const omis = (r.corps.resultat as { omis: { produit: string; raison: string }[] }).omis;
		return {
			repris: true,
			omis: omis.map((o) => `${o.produit} ${o.raison}`)
		};
	}
};
