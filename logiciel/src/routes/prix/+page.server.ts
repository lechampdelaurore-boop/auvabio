// « Prix » de la coordination (lot 7.3, D-121 ; maquette validée v25, D-119) : les prix de vente client HT,
// commission incluse, décidés par le groupe prix (E-04). Une recherche, un débouché au choix (prix commun par
// défaut), une case par produit et son unité ; on enregistre seulement ce qui a changé, à partir du jour choisi.
// Le bureau lit sans saisir. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { estUnJour, jourDeParis } from '#lib/metier/jours.js';
import { lireEuros, UNITES_PRIX, type UnitePrix } from '#lib/metier/prix.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

type VuePrix =
	| { retire: true; valable_du: string; unite: UnitePrix }
	| {
			retire: false;
			unite: UnitePrix;
			centimes: number;
			prix_colis_centimes: number | null;
			valable_du: string;
	  };
export interface ProduitPrix {
	produit_id: string;
	produit: string;
	conditionnement: string;
	unite_stock: 'kg' | 'piece';
	poids_colis_grammes: number | null;
	unites_par_colis: number | null;
	unites_permises: UnitePrix[];
	unite_proposee: UnitePrix;
	commun: VuePrix | null;
	commun_a_venir: VuePrix | null;
	particulier: VuePrix | null;
	particulier_a_venir: VuePrix | null;
	en_vigueur: { unite: UnitePrix; centimes: number; prix_colis_centimes: number | null } | null;
}
interface LecturePrix {
	jour: string;
	debouche_id: string | null;
	debouches: { id: string; code: string; nom: string }[];
	derniere_mise_a_jour: string | null;
	produits: ProduitPrix[];
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const debouche = url.searchParams.get('debouche') || undefined;
	const recherche = url.searchParams.get('q')?.trim() || undefined;
	const r = await executerAction(baseDeDonnees(), appelant, 'prix.lire', {
		parametres: { debouche_id: debouche, recherche }
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	return {
		lecture: JSON.parse(JSON.stringify(r.corps.resultat)) as LecturePrix,
		recherche: recherche ?? '',
		peutSaisir: appelant.droits.roles.includes('coordination'),
		aujourdhui: jourDeParis(new Date()),
		fait: url.searchParams.get('fait'),
		cle: randomUUID()
	};
};

/** Retour à la même recherche et au même débouché, avec un message court. */
function revenir(d: FormData, fait: string) {
	const q = new URLSearchParams();
	if (champ(d, 'debouche')) q.set('debouche', champ(d, 'debouche'));
	if (champ(d, 'q')) q.set('q', champ(d, 'q'));
	q.set('fait', fait);
	redirect(303, `?${q.toString()}`);
}

interface Saisie {
	produit_id: string;
	debouche_id?: string;
	unite: UnitePrix;
	centimes: number | null;
	valable_du: string;
}

export const actions: Actions = {
	enregistrer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		let saisies: Saisie[];
		const confirmation = champ(d, 'saisies');
		if (confirmation) {
			// Deuxième passage, après « Confirmer ces prix » : les mêmes saisies, telles quelles.
			saisies = JSON.parse(confirmation) as Saisie[];
		} else {
			const valableDu = champ(d, 'valable_du') || jourDeParis(new Date());
			if (!estUnJour(valableDu)) return fail(400, { erreur: 'Jour de départ illisible.' });
			const debouche = champ(d, 'debouche') || undefined;
			saisies = [];
			const illisibles: string[] = [];
			// Une case par produit (« px-<id> »), son unité (« u-<id> ») et la valeur affichée au départ (« o-<id> »).
			for (const [cle, valeur] of d.entries()) {
				if (!cle.startsWith('px-') || typeof valeur !== 'string') continue;
				const id = cle.slice(3);
				const unite = champ(d, `u-${id}`) as UnitePrix;
				const avant = `${champ(d, `o-${id}`)}|${champ(d, `ou-${id}`)}`;
				const texte = valeur.trim();
				if (`${texte}|${unite}` === avant) continue;
				if (!UNITES_PRIX.includes(unite)) continue;
				if (texte === '') {
					// Case vidée : le prix est retiré à partir du jour choisi (seulement s'il y en avait un).
					if (champ(d, `o-${id}`) !== '')
						saisies.push({
							produit_id: id,
							debouche_id: debouche,
							unite,
							centimes: null,
							valable_du: valableDu
						});
					continue;
				}
				const centimes = lireEuros(texte);
				if (centimes === null || centimes === 0) {
					illisibles.push(champ(d, `n-${id}`) || id);
					continue;
				}
				saisies.push({
					produit_id: id,
					debouche_id: debouche,
					unite,
					centimes,
					valable_du: valableDu
				});
			}
			if (illisibles.length)
				return fail(400, {
					erreur: `Montant illisible pour : ${illisibles.join(', ')}. Tapez par exemple 1,20.`
				});
			if (saisies.length === 0) return fail(400, { erreur: 'Aucun prix n’a changé.' });
		}
		const r = await executerAction(baseDeDonnees(), appelant, 'prix.fixer', {
			parametres: { prix: saisies, confirmer_ecarts: champ(d, 'confirmer') === '1' },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const res = r.corps.resultat as
			| { enregistre: true; saisies: { centimes: number | null }[] }
			| { enregistre: false; a_confirmer: { message: string }[] };
		if (!res.enregistre) {
			return {
				aConfirmer: res.a_confirmer.map((x) => x.message),
				saisies: JSON.stringify(saisies)
			};
		}
		const retires = res.saisies.filter((s) => s.centimes === null).length;
		const fixes = res.saisies.length - retires;
		revenir(
			d,
			[
				fixes ? `${fixes} prix enregistré${fixes > 1 ? 's' : ''}` : '',
				retires ? `${retires} prix retiré${retires > 1 ? 's' : ''}` : ''
			]
				.filter(Boolean)
				.join(', ')
		);
	}
};
