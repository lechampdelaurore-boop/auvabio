// Actions des prix communs et de la mercuriale (lot 7.2 ; modèle des données § 12.3 ; D-121). Lectures : niveau 1 ;
// saisie d'un prix et publication de la mercuriale : niveau 3 (effet visible aussitôt, ou figé).
import { estUnJour } from '../../../metier/jours';
import { UNITES_PRIX, type UnitePrix } from '../../../metier/prix';
import { RegleNonRespectee } from '../../base/objets';
import {
	calculerMercuriale,
	datesMercuriale,
	lireMercurialePubliee,
	publierMercuriale
} from '../../mercuriale/mercuriale';
import { fixerPrix, historiquePrix, lirePrix, type SaisieDemandee } from '../../prix/prix';
import { definirAction } from '../action';
import { ParametresInvalides } from '../parametres';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Les saisies arrivent en JSON : [{ produit_id, debouche_id?, unite, centimes, valable_du? }]. */
function lireSaisies(valeur: unknown): SaisieDemandee[] {
	if (!Array.isArray(valeur)) throw new RegleNonRespectee('« prix » : une liste est attendue');
	return valeur.map((v: unknown) => {
		const s = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
		if (typeof s.produit_id !== 'string' || !UUID.test(s.produit_id))
			throw new RegleNonRespectee('« produit_id » : un identifiant (UUID) est attendu');
		if (
			s.debouche_id !== undefined &&
			s.debouche_id !== null &&
			(typeof s.debouche_id !== 'string' || !UUID.test(s.debouche_id))
		)
			throw new RegleNonRespectee(
				'« debouche_id » : un identifiant (UUID), ou rien pour le prix commun'
			);
		if (typeof s.unite !== 'string' || !(UNITES_PRIX as readonly string[]).includes(s.unite))
			throw new RegleNonRespectee('« unite » : kg, piece ou colis');
		if (s.centimes !== null && typeof s.centimes !== 'number')
			throw new RegleNonRespectee(
				'« centimes » : un nombre entier de centimes, ou null pour retirer le prix'
			);
		if (
			s.valable_du !== undefined &&
			(typeof s.valable_du !== 'string' || !estUnJour(s.valable_du))
		)
			throw new RegleNonRespectee('« valable_du » : un jour AAAA-MM-JJ');
		return {
			produitId: s.produit_id.toLowerCase(),
			deboucheId: typeof s.debouche_id === 'string' ? s.debouche_id.toLowerCase() : null,
			unite: s.unite as UnitePrix,
			centimes: s.centimes,
			valableDu: s.valable_du
		};
	});
}

const jourFacultatif = (v: string | undefined) => {
	if (v === undefined) return undefined;
	if (!estUnJour(v)) throw new ParametresInvalides('jour : un jour AAAA-MM-JJ');
	return v;
};

export const prixLire = definirAction({
	nom: 'prix.lire',
	description:
		'Les prix de vente client HT, commission incluse, des produits actifs : pour un jour de livraison (aujourd’hui par défaut) et, au choix, un débouché, le prix commun, le prix particulier du débouché, le prix en vigueur (prix de l’unité et du colis), le prochain prix à venir, l’unité proposée ; recherche par nom.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau', 'ferme'],
	parametres: {
		jour: { type: 'texte', longueurMax: 10, description: 'Jour de livraison AAAA-MM-JJ' },
		debouche_id: { type: 'uuid', description: 'Débouché (facultatif : prix commun seul)' },
		recherche: { type: 'texte', longueurMax: 80, description: 'Mots du nom du produit' }
	},
	exemple: { recherche: 'carotte' },
	executer: async ({ ex, instant }, p) =>
		lirePrix(
			ex,
			{ jour: jourFacultatif(p.jour), deboucheId: p.debouche_id, recherche: p.recherche },
			instant
		)
});

export const prixHistorique = definirAction({
	nom: 'prix.historique',
	description:
		'Toutes les saisies de prix d’un produit (prix commun et prix particuliers), de la plus récente à la plus ancienne, avec le jour de départ et qui l’a saisi.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: { produit_id: { type: 'uuid', obligatoire: true, description: 'Produit' } },
	exemple: { produit_id: UUID_EXEMPLE },
	executer: async ({ ex }, p) => historiquePrix(ex, p.produit_id)
});

export const prixFixer = definirAction({
	nom: 'prix.fixer',
	description:
		'Saisit les prix décidés par le groupe prix (un ou plusieurs, tout ou rien) : produit, débouché (rien = prix commun), unité (kg, piece, colis), montant en centimes (null = retirer le prix), valable à partir d’un jour (aujourd’hui par défaut, jamais un jour passé). Un prix ne se modifie jamais : le nouveau remplace l’ancien à partir de son jour. Un écart de plus du triple avec le prix précédent demande une confirmation : sans elle, rien n’est écrit et la réponse liste les prix à confirmer.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		prix: {
			type: 'json',
			obligatoire: true,
			description:
				'Liste de { produit_id, debouche_id (facultatif), unite, centimes, valable_du (facultatif) }'
		},
		confirmer_ecarts: {
			type: 'booleen',
			description: 'Confirme les écarts forts signalés par une réponse précédente'
		}
	},
	exemple: { prix: [{ produit_id: UUID_EXEMPLE, unite: 'kg', centimes: 120 }] },
	executer: async ({ ex, contexte, instant }, p) =>
		fixerPrix(
			ex,
			contexte,
			{ saisies: lireSaisies(p.prix), confirmer: p.confirmer_ecarts },
			instant
		)
});

export const mercurialeDates = definirAction({
	nom: 'mercuriale.dates',
	description:
		'Les dates de vente des deux semaines à venir (aujourd’hui compris), avec, pour chacune, la dernière version de la mercuriale publiée.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {},
	exemple: {},
	executer: async ({ ex, instant }) => datesMercuriale(ex, instant)
});

export const mercurialeCalculer = definirAction({
	nom: 'mercuriale.calculer',
	description:
		'La mercuriale d’une date de vente, calculée maintenant : par produit, offert (offres envoyées ou validées, dont à valider), stock vendable, disponible, prix de l’unité et du colis, DLC proche ; changements depuis la dernière version publiée ; alertes (prix manquant, offres à valider, écart fort). Les commandes des clients ne sont pas retranchées : elles sont dans l’outil de vente.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: { date_vente_id: { type: 'uuid', obligatoire: true, description: 'Date de vente' } },
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex, instant }, p) => calculerMercuriale(ex, p.date_vente_id, instant)
});

export const mercurialePublier = definirAction({
	nom: 'mercuriale.publier',
	description:
		'Publie une nouvelle version de la mercuriale d’une date de vente, figée et jamais modifiée. Donner la dernière version vue (0 si aucune) : si une autre a été publiée entre-temps, conflit. Les produits sans prix ne sont pas publiés. Un disponible plus de trois fois plus haut ou plus bas que dans la version précédente demande une confirmation. La recopie dans l’outil de vente reste faite par une personne.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		date_vente_id: { type: 'uuid', obligatoire: true, description: 'Date de vente' },
		version_vue: {
			type: 'entier',
			min: 0,
			obligatoire: true,
			description: 'Dernière version vue à l’écran (0 si aucune)'
		},
		confirmer_ecarts: {
			type: 'booleen',
			description: 'Confirme les écarts forts signalés par une réponse précédente'
		}
	},
	exemple: { date_vente_id: UUID_EXEMPLE, version_vue: 0 },
	executer: async ({ ex, contexte, instant }, p) =>
		publierMercuriale(
			ex,
			contexte,
			{
				dateVenteId: p.date_vente_id,
				versionVue: p.version_vue,
				confirmerEcarts: p.confirmer_ecarts
			},
			instant
		)
});

export const mercurialeLirePubliee = definirAction({
	nom: 'mercuriale.lire_publiee',
	description:
		'Une version publiée de la mercuriale (la dernière par défaut), avec le tableau prêt à recopier dans l’outil de vente (texte séparé par des tabulations, et CSV) : produit, conditionnement, disponible, prix de l’unité et du colis ; aucun nom de ferme.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		date_vente_id: { type: 'uuid', obligatoire: true, description: 'Date de vente' },
		numero: { type: 'entier', min: 1, description: 'Numéro de version (la dernière par défaut)' }
	},
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex }, p) => lireMercurialePubliee(ex, p.date_vente_id, p.numero)
});
