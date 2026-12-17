// Actions des commandes de stock aux fermes (lot 8.2 ; modèle des données § 13.3 ; D-122). Lectures : niveau 1 ;
// préparer un brouillon et répondre (ferme) : niveau 2 ; envoyer et annuler : niveau 3.
import { estUnJour } from '../../../metier/jours';
import { RegleNonRespectee } from '../../base/objets';
import {
	annulerCommande,
	envoyerCommande,
	listerCommandes,
	preparerCommande,
	repondre,
	type LigneDemandee
} from '../../commandes-stock/commandes-stock';
import { fermeVisee } from '../../offres/offres';
import { definirAction } from '../action';
import { ParametresInvalides } from '../parametres';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const objet = (v: unknown) =>
	(typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;

function uuid(v: unknown, nom: string) {
	if (typeof v !== 'string' || !UUID.test(v))
		throw new RegleNonRespectee(`« ${nom} » : un identifiant (UUID) est attendu`);
	return v.toLowerCase();
}

/** Les lignes arrivent en JSON : [{ ferme_id, produit_id, colis }]. */
function lireLignes(valeur: unknown): LigneDemandee[] {
	if (!Array.isArray(valeur)) throw new RegleNonRespectee('« lignes » : une liste est attendue');
	return valeur.map((v: unknown) => {
		const l = objet(v);
		if (typeof l.colis !== 'number')
			throw new RegleNonRespectee('« colis » : un nombre entier de colis est attendu');
		return {
			fermeId: uuid(l.ferme_id, 'ferme_id'),
			produitId: uuid(l.produit_id, 'produit_id'),
			colis: l.colis
		};
	});
}

/** Les quantités promises arrivent en JSON : [{ produit_id, colis }]. */
function lirePromis(valeur: unknown) {
	if (valeur === undefined) return undefined;
	if (!Array.isArray(valeur)) throw new RegleNonRespectee('« promis » : une liste est attendue');
	return valeur.map((v: unknown) => {
		const l = objet(v);
		if (typeof l.colis !== 'number')
			throw new RegleNonRespectee('« colis » : un nombre entier de colis est attendu');
		return { produitId: uuid(l.produit_id, 'produit_id'), colis: l.colis };
	});
}

const jour = (v: string | undefined, nom: string) => {
	if (v === undefined) return undefined;
	if (!estUnJour(v)) throw new ParametresInvalides(`${nom} : un jour AAAA-MM-JJ`);
	return v;
};

export const commandesStockLister = definirAction({
	nom: 'commandes_stock.lister',
	description:
		'Commandes de stock aux fermes (pour regarnir le stock de la plateforme, pas des commandes de clients). Coordination et bureau : les brouillons et les commandes des jours de livraison depuis deux semaines, avec, par ferme, les colis demandés, promis et manquants, la réponse (motif, mot, heure) et le manque total par produit. Ferme : ses commandes envoyées ou annulées depuis une semaine, ses lignes seulement, l’heure limite de réponse, le rappel des horaires et sa réponse.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau', 'ferme'],
	parametres: {
		commande_id: { type: 'uuid', description: 'Une seule commande' },
		du: { type: 'texte', longueurMax: 10, description: 'Jours de livraison à partir de AAAA-MM-JJ' }
	},
	exemple: {},
	executer: async ({ ex, appelant, instant }, p) =>
		listerCommandes(
			ex,
			appelant.droits,
			{ commandeId: p.commande_id, du: jour(p.du, 'du') },
			instant
		)
});

export const commandesStockPreparer = definirAction({
	nom: 'commandes_stock.preparer',
	description:
		'Crée un brouillon de commande de stock, ou remplace celui donné (version vue) : jour de livraison (un jour de livraison du stock à venir, lundi ou jeudi au départ) et lignes par ferme (ferme active, produit actif, de 1 à 10 000 colis, une ligne par ferme et par produit). Aucune ferme ne voit un brouillon.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		commande_id: { type: 'uuid', description: 'Brouillon à remplacer (rien : nouveau brouillon)' },
		version: { type: 'entier', min: 1, description: 'Version vue du brouillon à remplacer' },
		jour_livraison: {
			type: 'texte',
			longueurMax: 10,
			obligatoire: true,
			description: 'Jour de livraison AAAA-MM-JJ'
		},
		lignes: {
			type: 'json',
			obligatoire: true,
			description: 'Liste de { ferme_id, produit_id, colis }'
		}
	},
	exemple: {
		jour_livraison: '2026-12-14',
		lignes: [{ ferme_id: UUID_EXEMPLE, produit_id: UUID_EXEMPLE, colis: 4 }]
	},
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		preparerCommande(
			ex,
			contexte,
			appelant.droits,
			{
				commandeId: p.commande_id,
				version: p.version,
				jourLivraison: jour(p.jour_livraison, 'jour_livraison')!,
				lignes: lireLignes(p.lignes)
			},
			instant
		)
});

export const commandesStockEnvoyer = definirAction({
	nom: 'commandes_stock.envoyer',
	description:
		'Envoie un brouillon de commande de stock aux fermes (version vue) : il ne se change plus. L’heure limite de réponse est, par défaut, 18 h le jour de l’envoi (le lendemain après 18 h ; réglage), ou celle donnée ; elle doit tomber avant le jour de livraison. Le rappel des horaires de livraison du stock est copié sur la commande. Aucun message n’est envoyé hors de l’outil.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		commande_id: { type: 'uuid', obligatoire: true, description: 'Commande à envoyer' },
		version: { type: 'entier', min: 1, obligatoire: true, description: 'Version vue' },
		limite_reponse: { type: 'instant', description: 'Heure limite de réponse (facultative)' }
	},
	exemple: { commande_id: UUID_EXEMPLE, version: 1 },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		envoyerCommande(
			ex,
			contexte,
			appelant.droits,
			{ commandeId: p.commande_id, version: p.version, limiteReponse: p.limite_reponse },
			instant
		)
});

export const commandesStockAnnuler = definirAction({
	nom: 'commandes_stock.annuler',
	description:
		'Annule un brouillon ou une commande de stock envoyée (version vue, motif obligatoire). Les fermes voient « Commande annulée » et le motif ; plus aucune réponse n’est possible.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		commande_id: { type: 'uuid', obligatoire: true, description: 'Commande à annuler' },
		version: { type: 'entier', min: 1, obligatoire: true, description: 'Version vue' },
		motif: { type: 'texte', longueurMax: 500, obligatoire: true, description: 'Motif' }
	},
	exemple: { commande_id: UUID_EXEMPLE, version: 2, motif: 'stock suffisant finalement' },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		annulerCommande(
			ex,
			contexte,
			appelant.droits,
			{ commandeId: p.commande_id, version: p.version, motif: p.motif },
			instant
		)
});

export const commandesStockRepondre = definirAction({
	nom: 'commandes_stock.repondre',
	description:
		'Réponse d’une ferme à une commande de stock, une seule fois et avant l’heure limite (après : appeler la coordination) : « livrerai » ; « partie » (quantités promises par produit, à la baisse seulement, au moins une baissée, motif parmi recolte_faible, qualite, erreur, autre, et un mot facultatif) ; « non » (motif en quelques mots). La coordination est prévenue aussitôt, sans rien à accepter.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: {
		commande_id: { type: 'uuid', obligatoire: true, description: 'Commande de stock' },
		ferme_id: {
			type: 'uuid',
			description: 'Ferme ; facultatif pour une personne qui n’a qu’une ferme'
		},
		reponse: {
			type: 'liste',
			valeurs: ['livrerai', 'partie', 'non'] as const,
			obligatoire: true,
			description: 'livrerai, partie ou non'
		},
		promis: {
			type: 'json',
			description: 'Pour « partie » : liste de { produit_id, colis } promis (les autres restent)'
		},
		motif: {
			type: 'texte',
			longueurMax: 500,
			description: 'Pour « partie » : un code ; pour « non » : quelques mots'
		},
		mot: { type: 'texte', longueurMax: 500, description: 'Un mot pour la coordination' }
	},
	exemple: {
		commande_id: UUID_EXEMPLE,
		reponse: 'partie',
		promis: [{ produit_id: UUID_EXEMPLE, colis: 1 }],
		motif: 'recolte_faible'
	},
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		repondre(
			ex,
			contexte,
			appelant.droits,
			{
				commandeId: p.commande_id,
				fermeId: fermeVisee(appelant.droits, p.ferme_id),
				reponse: p.reponse,
				promis: lirePromis(p.promis),
				motif: p.motif,
				mot: p.mot
			},
			instant
		)
});
