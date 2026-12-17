// Écran du stock par lot (lot 3.1, D-060) : chaque geste appelle une action du catalogue, avec les droits de la
// personne connectée (une ferme ne voit que ses lots ; seule la coordination écrit).
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { TOUS_LES_ROLES } from '#lib/server/api/action.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import { finDuJourAParis } from '#lib/server/web/dates.js';
import type { PropositionVue } from '#lib/metier/regle-15-jours.js';
import type { Actions, PageServerLoad } from './$types';

export interface LotVue {
	id: string;
	numero: string;
	produit: string;
	ferme: string;
	type_stock: string;
	entre_le: string;
	limite_le: string | null;
	zone_id: string | null;
	zone: string | null;
	niveau: number;
	/** Âge en jours d'un lot de courte durée (règle des 15 jours), null pour les autres (D-108). */
	age_jours: number | null;
	seuil_age: 'j12' | 'j15' | null;
	version: number;
}
export interface JustificatifVue {
	id: string;
	version: number;
	etat: string;
	texte: string;
	numero: string;
	ferme: string;
	mouvement_id: string;
	envoye_le: string | null;
}
export interface TraceVue {
	lot: LotVue & { origine: string };
	photos: { id: string; prise_le: string }[];
	mouvements: {
		id: string;
		type: string;
		quantite: number;
		prend_effet_le: string;
		motif: string | null;
	}[];
	/** Qui porte chaque perte (règle des 15 jours, D-081). */
	charges: {
		id: string;
		mouvement_id: string;
		age_jours: number;
		proposee: string;
		retenue: string;
		motif_changement: string | null;
		texte: string;
		outil_de_vente: string;
	}[];
}
type Choix = { id: string; nom: string };

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
	const db = baseDeDonnees();
	const lire = async <T>(action: string, parametres: Record<string, unknown> = {}) => {
		const r = await executerAction(db, appelant, action, { parametres });
		return r.statut === 200 ? (r.corps.resultat as T) : null;
	};
	const jour = url.searchParams.get('au') ?? '';
	const a = /^\d{4}-\d{2}-\d{2}$/.test(jour) ? finDuJourAParis(jour) : undefined;
	const masquerVides = url.searchParams.get('vides') === 'masquer';
	const recherche = (url.searchParams.get('lot') ?? '').trim();
	const coordination = appelant.droits.roles.includes('coordination');
	const exporter = coordination || appelant.droits.roles.includes('bureau');
	const typeDemande = url.searchParams.get('type') ?? '';

	const membreDeFerme = appelant.droits.roles.includes('ferme');
	const [lots, trace, zones, produits, fermes, justificatifs] = await Promise.all([
		lire<LotVue[]>('stock.lots.lister', {
			...(a ? { a: (a < new Date() ? a : new Date()).toISOString() } : {}),
			masquer_vides: masquerVides
		}),
		recherche ? lire<TraceVue>('stock.lots.tracer', { lot: recherche }) : Promise.resolve(null),
		coordination ? lire<Choix[]>('zones.lister') : Promise.resolve(null),
		coordination
			? lire<{ id: string; libelle: string }[]>('produits.lister')
			: Promise.resolve(null),
		coordination
			? lire<{ id: string; nom_court: string; etat: string }[]>('fermes.lister')
			: Promise.resolve(null),
		// Une ferme voit les justificatifs qu'elle a reçus (E-28).
		membreDeFerme && !coordination
			? lire<JustificatifVue[]>('stock.justificatifs.lister', { etat: 'envoye' })
			: Promise.resolve(null)
	]);
	// La coordination voit ceux du lot recherché, et ce que Le Cageot proposerait pour une perte aujourd'hui.
	const [duLot, proposition] =
		coordination && trace
			? await Promise.all([
					lire<JustificatifVue[]>('stock.justificatifs.lister', { lot_id: trace.lot.id }),
					lire<PropositionVue>('stock.pertes.proposer_charge', { lot: trace.lot.id })
				])
			: [null, null];
	return {
		lots: (lots ?? []).filter((l) => !typeDemande || l.type_stock === typeDemande),
		typeDemande,
		exporter,
		jour,
		masquerVides,
		recherche,
		trace,
		coordination,
		zones: zones ?? [],
		justificatifs: duLot ?? justificatifs ?? [],
		proposition,
		produits: (produits ?? []).map((p) => ({ id: p.id, nom: p.libelle })),
		fermes: (fermes ?? [])
			.filter((f) => f.etat !== 'sortie')
			.map((f) => ({ id: f.id, nom: f.nom_court })),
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
	// Après un geste sur la fiche d'un lot, on y revient.
	const lot = champ(donnees, 'lot');
	redirect(
		303,
		`?${lot ? `lot=${encodeURIComponent(lot)}&` : ''}fait=${encodeURIComponent(action)}`
	);
}

const facultatif = (valeur: string) => (valeur.trim() ? valeur.trim() : undefined);

export const actions: Actions = {
	// Après l'entrée, la fiche du nouveau lot s'ouvre avec « Imprimer l'étiquette » (ETQ-05).
	entrer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, TOUS_LES_ROLES);
		const d = await request.formData();
		const reponse = await executerAction(baseDeDonnees(), appelant, 'stock.lots.creer', {
			parametres: {
				produit_id: champ(d, 'produit_id'),
				ferme_id: champ(d, 'ferme_id'),
				quantite: Number(champ(d, 'quantite')),
				type_stock: champ(d, 'type_stock') || undefined,
				zone_id: facultatif(champ(d, 'zone_id')),
				limite_le: facultatif(champ(d, 'limite_le'))
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (reponse.statut !== 200)
			return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
		const { numero } = reponse.corps.resultat as { numero: string };
		redirect(303, `?lot=${encodeURIComponent(numero)}&fait=stock.lots.creer`);
	},
	mouvement: ({ locals, request }) =>
		agir(locals, request, 'stock.mouvements.enregistrer', (d) => ({
			lot_id: champ(d, 'lot_id'),
			type: champ(d, 'type'),
			quantite: Number(champ(d, 'quantite')),
			motif: facultatif(champ(d, 'motif'))
		})),
	// Perte, déclassement ou non-conformité depuis la fiche du lot, avec la règle des 15 jours (D-081).
	perte: ({ locals, request }) =>
		agir(locals, request, 'stock.mouvements.enregistrer', (d) => ({
			lot_id: champ(d, 'lot_id'),
			type: 'perte',
			quantite: Number(champ(d, 'quantite')),
			motif: facultatif(champ(d, 'motif')),
			charge: facultatif(champ(d, 'charge')),
			motif_charge: facultatif(champ(d, 'motif_charge'))
		})),
	preparerJustificatif: ({ locals, request }) =>
		agir(locals, request, 'stock.justificatifs.preparer', (d) => ({
			mouvement_id: champ(d, 'mouvement_id')
		})),
	modifierJustificatif: ({ locals, request }) =>
		agir(locals, request, 'stock.justificatifs.modifier', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version')),
			texte: champ(d, 'texte')
		})),
	relireJustificatif: ({ locals, request }) =>
		agir(locals, request, 'stock.justificatifs.relire', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version'))
		})),
	envoyerJustificatif: ({ locals, request }) =>
		agir(locals, request, 'stock.justificatifs.envoyer', (d) => ({
			id: champ(d, 'id'),
			version: Number(champ(d, 'version'))
		})),
	transferer: ({ locals, request }) =>
		agir(locals, request, 'stock.transferer', (d) => ({
			lot_id: champ(d, 'lot_id'),
			version: Number(champ(d, 'version')),
			zone_id: champ(d, 'zone_id')
		}))
};
