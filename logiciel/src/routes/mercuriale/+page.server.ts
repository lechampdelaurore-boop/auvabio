// « Mercuriale » de la coordination (lot 7.3, D-121 ; maquette validée v25, D-119) : une livraison choisie en haut
// (jour et débouché), la mercuriale calculée maintenant (offert, stock, disponible, prix, changements depuis la
// dernière publication), « Publier », puis le tableau prêt à recopier dans l'outil de vente. Le bureau lit sans
// publier. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import type { UnitePrix } from '#lib/metier/prix.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

interface DateMercuriale {
	date_vente_id: string;
	jour: string;
	tournee: string;
	debouche: string;
	etat: string;
	derniere_version: { numero: number; publiee_le: string } | null;
}
export interface LigneCalculee {
	produit_id: string;
	produit: string;
	conditionnement: string;
	offert: number;
	a_valider: number;
	stock: number;
	disponible: number;
	unite: UnitePrix | null;
	prix_unite_centimes: number | null;
	prix_colis_centimes: number | null;
	prix_source: 'debouche' | 'commun' | null;
	dlc_proche: boolean;
	prix_manquant: boolean;
	changements: string[];
	ecart_fort: boolean;
}
interface Version {
	numero: number;
	publiee_le: string;
	publiee_par: string | null;
	nombre_lignes: number;
}
interface Calcul {
	date: {
		id: string;
		jour: string;
		tournee: string;
		debouche: string;
		etat: string;
		motif: string | null;
		limite_offres: string;
	};
	derniere_version: Version | null;
	lignes: LigneCalculee[];
	retires: { produit_id: string; produit: string; disponible_avant: number }[];
	alertes: {
		colis_a_valider: number;
		prix_manquants: string[];
		dlc_proches: string[];
		ecarts_forts: string[];
	};
	nombre_changements: number;
	publiable: boolean;
	raison_non_publiable: string | null;
	commandes: string;
	stock_commun: string;
	dlc_proche_jours: number;
}
interface Publiee {
	version: Version;
	tableau: string;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const db = baseDeDonnees();
	const l = await executerAction(db, appelant, 'mercuriale.dates', { parametres: {} });
	if (l.statut !== 200) error(l.statut, messageDeRefus(l.corps));
	const dates = (JSON.parse(JSON.stringify(l.corps.resultat)) as DateMercuriale[]).filter(
		(d) => d.etat !== 'annulee'
	);
	const demandee = url.searchParams.get('date');
	const choisie = dates.find((d) => d.date_vente_id === demandee) ?? dates[0];
	let calcul: Calcul | null = null;
	let publiee: Publiee | null = null;
	if (choisie) {
		const r = await executerAction(db, appelant, 'mercuriale.calculer', {
			parametres: { date_vente_id: choisie.date_vente_id }
		});
		if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
		calcul = JSON.parse(JSON.stringify(r.corps.resultat)) as Calcul;
		if (calcul.derniere_version) {
			const p = await executerAction(db, appelant, 'mercuriale.lire_publiee', {
				parametres: { date_vente_id: choisie.date_vente_id }
			});
			if (p.statut !== 200) error(p.statut, messageDeRefus(p.corps));
			publiee = JSON.parse(JSON.stringify(p.corps.resultat)) as Publiee;
		}
	}
	return {
		dates: dates.map((d) => ({
			id: d.date_vente_id,
			jour: d.jour,
			debouche: d.debouche,
			publiee: d.derniere_version !== null
		})),
		choisie: choisie?.date_vente_id ?? null,
		calcul,
		publiee,
		peutPublier: appelant.droits.roles.includes('coordination'),
		fait: url.searchParams.get('fait'),
		cle: randomUUID()
	};
};

export const actions: Actions = {
	publier: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const date = champ(d, 'date');
		const r = await executerAction(baseDeDonnees(), appelant, 'mercuriale.publier', {
			parametres: {
				date_vente_id: date,
				version_vue: Number(champ(d, 'version_vue')),
				confirmer_ecarts: champ(d, 'confirmer') === '1'
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const res = r.corps.resultat as
			{ publiee: true; version: Version } | { publiee: false; a_confirmer: { message: string }[] };
		if (!res.publiee) return { aConfirmer: res.a_confirmer.map((x) => x.message) };
		const q = new URLSearchParams({
			date,
			fait: `Version ${res.version.numero} publiée : le tableau est prêt à recopier`
		});
		redirect(303, `?${q.toString()}`);
	}
};
