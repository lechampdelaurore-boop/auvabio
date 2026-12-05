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
	version: number;
}
export interface TraceVue {
	lot: LotVue & { origine: string };
	mouvements: {
		id: string;
		type: string;
		quantite: number;
		prend_effet_le: string;
		motif: string | null;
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

	const [lots, trace, zones, produits, fermes] = await Promise.all([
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
			: Promise.resolve(null)
	]);
	return {
		lots: lots ?? [],
		jour,
		masquerVides,
		recherche,
		trace,
		coordination,
		zones: zones ?? [],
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
	redirect(303, `?fait=${encodeURIComponent(action)}`);
}

const facultatif = (valeur: string) => (valeur.trim() ? valeur.trim() : undefined);

export const actions: Actions = {
	entrer: ({ locals, request }) =>
		agir(locals, request, 'stock.lots.creer', (d) => ({
			produit_id: champ(d, 'produit_id'),
			ferme_id: champ(d, 'ferme_id'),
			quantite: Number(champ(d, 'quantite')),
			type_stock: champ(d, 'type_stock') || undefined,
			zone_id: facultatif(champ(d, 'zone_id')),
			limite_le: facultatif(champ(d, 'limite_le'))
		})),
	mouvement: ({ locals, request }) =>
		agir(locals, request, 'stock.mouvements.enregistrer', (d) => ({
			lot_id: champ(d, 'lot_id'),
			type: champ(d, 'type'),
			quantite: Number(champ(d, 'quantite')),
			motif: facultatif(champ(d, 'motif'))
		})),
	transferer: ({ locals, request }) =>
		agir(locals, request, 'stock.transferer', (d) => ({
			lot_id: champ(d, 'lot_id'),
			version: Number(champ(d, 'version')),
			zone_id: champ(d, 'zone_id')
		}))
};
