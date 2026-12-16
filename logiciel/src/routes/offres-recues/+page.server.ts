// « Offres reçues » de la coordination (lot 5.4, D-120 ; maquette validée v25, D-119) : une livraison choisie en
// haut (jour et débouché), une ligne par ferme ayant envoyé, la validation d'un geste des offres sans alerte, puis
// offre par offre : valider, refuser ou rétablir une ligne avec motif, corriger avec motif. Fermes sans offre et
// fermes indisponibles en bas. Le bureau lit sans agir. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { ajouterJours, jourDeParis } from '#lib/metier/jours.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['coordination', 'bureau'] as const;

export interface LigneRecue {
	id: string;
	produit_id: string;
	produit: string;
	quantite: number;
	caisse: string | null;
	inhabituelle: boolean;
	moyenne_reference: number | null;
	refusee: boolean;
	refus_motif: string | null;
	version: number;
}
export interface OffreRecue {
	offre_id: string;
	version: number;
	ferme: { id: string; nom_court: string };
	etat: 'envoyee' | 'validee';
	envoyee_le: string | null;
	nombre_lignes: number;
	alertes: string[];
	lignes_refusees: number;
	mot: string | null;
	jour_plateforme: string;
	lignes: LigneRecue[];
	totaux: {
		colis: number;
		kg: number;
		poidsIncomplet: boolean;
		caisses: Record<string, number>;
		caissesAPreciser: number;
	};
}
export interface Recues {
	rappel: {
		date_vente_id: string;
		livraison_clients: string;
		tournee: string;
		debouche: string;
		etat_date: string;
		motif_date: string | null;
		limite_offres: string;
		bon_commande: string;
	};
	offres_ouvertes: boolean;
	recues: OffreRecue[];
	a_valider: number;
	sans_offre: { ferme: { id: string; nom_court: string }; brouillon_non_envoye: boolean }[];
	indisponibles: { ferme: { id: string; nom_court: string }; motif: string | null }[];
	attributions: string;
}
interface DateListee {
	id: string;
	jour: string;
	tournee: string;
	debouche: string;
	etat: string;
	limite_offres: string;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES);
	const db = baseDeDonnees();
	// Les livraisons d'aujourd'hui et des deux semaines à venir : la coordination corrige jusqu'au jour même.
	const aujourdhui = jourDeParis(new Date());
	const l = await executerAction(db, appelant, 'calendrier.dates.lister', {
		parametres: { du: aujourdhui, au: ajouterJours(aujourdhui, 14) }
	});
	if (l.statut !== 200) error(l.statut, messageDeRefus(l.corps));
	const dates = (JSON.parse(JSON.stringify(l.corps.resultat)) as DateListee[]).filter(
		(d) => d.etat !== 'annulee'
	);
	const demandee = url.searchParams.get('date');
	const choisie = dates.find((d) => d.id === demandee) ?? dates[0];
	let recues: Recues | null = null;
	if (choisie) {
		const r = await executerAction(db, appelant, 'offres.recues', {
			parametres: { date_vente_id: choisie.id }
		});
		if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
		recues = JSON.parse(JSON.stringify(r.corps.resultat)) as Recues;
	}
	return {
		dates: dates.map((d) => ({ id: d.id, jour: d.jour, debouche: d.debouche, tournee: d.tournee })),
		choisie: choisie?.id ?? null,
		recues,
		peutAgir: appelant.droits.roles.includes('coordination'),
		vue: url.searchParams.get('vue') === 'produit' ? 'produit' : 'ferme',
		fait: url.searchParams.get('fait'),
		cle: randomUUID()
	};
};

/** Appelle une action de la coordination ; en cas de refus, le message revient sous l'offre concernée. */
async function agir(
	locals: App.Locals,
	d: FormData,
	nom: string,
	parametres: Record<string, unknown>
) {
	const appelant = appelantDeLaSession(locals, ['coordination']);
	const r = await executerAction(baseDeDonnees(), appelant, nom, {
		parametres,
		cleDemande: champ(d, 'cle') || randomUUID()
	});
	if (r.statut !== 200) {
		return { refus: fail(r.statut, { erreur: messageDeRefus(r.corps), offre: champ(d, 'offre') }) };
	}
	return { resultat: r.corps.resultat as Record<string, unknown> };
}

/** Retour à la même livraison et à la même vue (champs cachés du formulaire), avec un message court. */
function revenir(d: FormData, fait: string) {
	const q = new URLSearchParams();
	if (champ(d, 'date')) q.set('date', champ(d, 'date'));
	if (champ(d, 'vue') === 'produit') q.set('vue', 'produit');
	q.set('fait', fait);
	redirect(303, `?${q.toString()}`);
}

export const actions: Actions = {
	valider_sans_alerte: async ({ locals, request }) => {
		const d = await request.formData();
		const r = await agir(locals, d, 'offres.valider_sans_alerte', {
			date_vente_id: champ(d, 'date')
		});
		if (r.refus) return r.refus;
		const { validees, laissees } = r.resultat as { validees: string[]; laissees: unknown[] };
		revenir(d, `${validees.length} validée(s), ${laissees.length} laissée(s) à regarder`);
	},
	valider: async ({ locals, request }) => {
		const d = await request.formData();
		const r = await agir(locals, d, 'offres.valider', {
			id: champ(d, 'offre'),
			version: Number(champ(d, 'version'))
		});
		if (r.refus) return r.refus;
		revenir(d, `Offre de ${champ(d, 'ferme')} validée`);
	},
	refuser: async ({ locals, request }) => {
		const d = await request.formData();
		const r = await agir(locals, d, 'offres.lignes.refuser', {
			id: champ(d, 'ligne'),
			version: Number(champ(d, 'version')),
			motif: champ(d, 'motif').trim()
		});
		if (r.refus) return r.refus;
		revenir(d, `Ligne refusée : ${champ(d, 'ferme')} est prévenue`);
	},
	retablir: async ({ locals, request }) => {
		const d = await request.formData();
		const r = await agir(locals, d, 'offres.lignes.retablir', {
			id: champ(d, 'ligne'),
			version: Number(champ(d, 'version'))
		});
		if (r.refus) return r.refus;
		revenir(d, 'Ligne rétablie');
	},
	corriger: async ({ locals, request }) => {
		const d = await request.formData();
		// Une case par ligne (« q-<produit> ») ; vide ou 0 retire la ligne.
		const lignes = [...d.entries()]
			.filter(([k]) => k.startsWith('q-'))
			.map(([k, v]) => ({
				produit_id: k.slice(2),
				quantite: Number((typeof v === 'string' ? v : '').trim() || 0)
			}))
			.filter((x) => x.quantite !== 0);
		const r = await agir(locals, d, 'offres.corriger', {
			id: champ(d, 'offre'),
			version: Number(champ(d, 'version')),
			lignes,
			motif: champ(d, 'motif').trim()
		});
		if (r.refus) return r.refus;
		revenir(d, `Offre de ${champ(d, 'ferme')} corrigée : la ferme est prévenue`);
	}
};
