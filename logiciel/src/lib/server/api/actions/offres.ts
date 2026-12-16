// Actions des offres des fermes (lot 5.2 ; modèle des données § 11.3 ; D-120). Lectures : niveau 1 ;
// saisie de la ferme : niveau 2 ; validation, refus et correction par la coordination : niveau 3.
import { estUnJour } from '../../../metier/jours';
import type { LigneDemandee } from '../../../metier/offres';
import { RegleNonRespectee } from '../../base/objets';
import {
	changerDisponibilite,
	corrigerOffre,
	ecrireOffre,
	lireOffre,
	lireOffreParId,
	livraisonsOuvertes,
	MOTIFS_CHANGEMENT,
	motsDesFermes,
	offresRecues as lireOffresRecues,
	refuserLigne,
	reprendreDerniere,
	retablirLigne,
	validerOffre,
	validerSansAlerte
} from '../../offres/offres';
import { definirAction } from '../action';
import { ParametresInvalides, type Schema } from '../parametres';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Les lignes arrivent en JSON : [{ produit_id, quantite }] ; elles sont vérifiées ici. */
function lireLignes(valeur: unknown): LigneDemandee[] {
	if (!Array.isArray(valeur)) throw new RegleNonRespectee('« lignes » : une liste est attendue');
	if (valeur.length > 300) throw new RegleNonRespectee('« lignes » : 300 lignes au plus');
	return valeur.map((l: unknown) => {
		const ligne = (typeof l === 'object' && l !== null ? l : {}) as Record<string, unknown>;
		if (typeof ligne.produit_id !== 'string' || !UUID.test(ligne.produit_id))
			throw new RegleNonRespectee('« produit_id » : un identifiant (UUID) est attendu');
		if (typeof ligne.quantite !== 'number')
			throw new RegleNonRespectee('« quantite » : un nombre de colis est attendu');
		return { produitId: ligne.produit_id.toLowerCase(), quantite: ligne.quantite };
	});
}

const DATE_ET_FERME = {
	date_vente_id: {
		type: 'uuid',
		obligatoire: true,
		description: 'Date de vente (une tournée, un débouché)'
	},
	ferme_id: {
		type: 'uuid',
		description: 'Ferme ; facultatif pour une personne qui n’a qu’une ferme'
	}
} as const satisfies Schema;

const LIGNES_EXEMPLE = [{ produit_id: UUID_EXEMPLE, quantite: 12 }];

export const offresLivraisonsOuvertes = definirAction({
	nom: 'offres.livraisons_ouvertes',
	description:
		'Pour une ferme : les livraisons encore ouvertes aux offres, rangées par jour où la ferme livre la plateforme, avec le rappel du calendrier (heure limite, bon de commande, heures et lieu de livraison) et l’état de son offre.',
	niveau: 1,
	ecriture: false,
	roles: ['ferme', 'coordination', 'bureau'],
	parametres: {
		ferme_id: DATE_ET_FERME.ferme_id
	},
	exemple: {},
	executer: async ({ ex, appelant, instant }, p) =>
		livraisonsOuvertes(ex, appelant.droits, { fermeId: p.ferme_id }, instant)
});

export const offresLire = definirAction({
	nom: 'offres.lire',
	description:
		'L’offre d’une ferme pour une date de vente : lignes, totaux (colis, kg, caisses), quantités inhabituelles, lignes refusées, mot pour la coordination, rappel du calendrier, produits habituels, et si la ferme peut encore la modifier (sinon pourquoi). Une ferme ne lit que la sienne.',
	niveau: 1,
	ecriture: false,
	roles: ['ferme', 'coordination', 'bureau'],
	parametres: DATE_ET_FERME,
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, instant }, p) =>
		lireOffre(ex, appelant.droits, { dateVenteId: p.date_vente_id, fermeId: p.ferme_id }, instant)
});

export const offresLireParId = definirAction({
	nom: 'offres.lire_par_id',
	description:
		'Une offre par son identifiant, comme « offres.lire ». Une ferme ne lit que la sienne.',
	niveau: 1,
	ecriture: false,
	roles: ['ferme', 'coordination', 'bureau'],
	parametres: { id: { type: 'uuid', obligatoire: true, description: 'Offre' } },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, instant }, p) =>
		lireOffreParId(ex, appelant.droits, p.id, instant)
});

const PARAMETRES_ECRITURE = {
	...DATE_ET_FERME,
	version: {
		type: 'entier',
		min: 0,
		description: 'Version de l’offre ouverte à l’écran (absente ou 0 pour une offre nouvelle)'
	},
	lignes: {
		type: 'json',
		obligatoire: true,
		description:
			'Toutes les lignes de l’offre : liste de { produit_id, quantite } en colis entiers ; une quantité 0 retire la ligne'
	},
	mot: {
		type: 'texte',
		longueurMax: 500,
		description: 'Un mot pour la coordination (facultatif)'
	},
	confirmer_inhabituel: {
		type: 'booleen',
		description: 'Confirme les quantités inhabituelles signalées par une réponse précédente'
	}
} as const satisfies Schema;

export const offresEcrire = definirAction({
	nom: 'offres.ecrire',
	description:
		'Enregistre l’offre de la ferme (toutes ses lignes et son mot), jusqu’à l’heure limite. Un brouillon reste un brouillon ; une offre déjà envoyée ou validée devient une nouvelle version « envoyée », à valider de nouveau. Une quantité très différente de l’habitude demande une confirmation : sans elle, rien n’est enregistré et la réponse liste les lignes à confirmer.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: PARAMETRES_ECRITURE,
	exemple: {
		date_vente_id: UUID_EXEMPLE,
		version: 0,
		lignes: LIGNES_EXEMPLE,
		mot: 'livraison vers 8 h 30'
	},
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		ecrireOffre(
			ex,
			contexte,
			appelant.droits,
			{
				dateVenteId: p.date_vente_id,
				fermeId: p.ferme_id,
				version: p.version,
				lignes: lireLignes(p.lignes),
				mot: p.mot ?? null,
				envoyer: false,
				confirmer: p.confirmer_inhabituel === true
			},
			instant
		)
});

export const offresEnvoyer = definirAction({
	nom: 'offres.envoyer',
	description:
		'Enregistre et envoie l’offre de la ferme à la coordination (au moins un produit), jusqu’à l’heure limite. Même contrôle des quantités inhabituelles que « offres.ecrire ».',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: PARAMETRES_ECRITURE,
	exemple: { date_vente_id: UUID_EXEMPLE, version: 1, lignes: LIGNES_EXEMPLE },
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		ecrireOffre(
			ex,
			contexte,
			appelant.droits,
			{
				dateVenteId: p.date_vente_id,
				fermeId: p.ferme_id,
				version: p.version,
				lignes: lireLignes(p.lignes),
				mot: p.mot ?? null,
				envoyer: true,
				confirmer: p.confirmer_inhabituel === true
			},
			instant
		)
});

export const offresReprendreDerniere = definirAction({
	nom: 'offres.reprendre_derniere',
	description:
		'« Reprendre ma dernière offre » : recopie en brouillon les lignes de la dernière offre envoyée de la ferme pour la même tournée et le même débouché ; les produits qui ne sont plus proposés sont signalés. Rien n’est envoyé.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: DATE_ET_FERME,
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		reprendreDerniere(
			ex,
			contexte,
			appelant.droits,
			{ dateVenteId: p.date_vente_id, fermeId: p.ferme_id },
			instant
		)
});

export const offresChangerDisponibilite = definirAction({
	nom: 'offres.changer_disponibilite',
	description:
		'« Changer ma disponibilité » : après l’heure limite et jusqu’au bon de commande (réglage offres.changement.jusqua), la ferme demande une nouvelle quantité pour un produit de son offre envoyée, avec un motif. La demande part en contrôle à la coordination ; l’offre ne change qu’à sa validation. Avant l’heure limite, la ferme modifie son offre elle-même.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: {
		...DATE_ET_FERME,
		produit_id: { type: 'uuid', obligatoire: true, description: 'Produit de l’offre' },
		quantite: {
			type: 'entier',
			obligatoire: true,
			min: 0,
			max: 9999,
			description: 'Nouvelle quantité en colis (0 = je ne livre plus ce produit)'
		},
		motif: {
			type: 'liste',
			valeurs: MOTIFS_CHANGEMENT,
			obligatoire: true,
			description: 'Motif du changement'
		},
		commentaire: { type: 'texte', longueurMax: 500, description: 'Précision pour la coordination' }
	},
	exemple: {
		date_vente_id: UUID_EXEMPLE,
		produit_id: UUID_EXEMPLE,
		quantite: 6,
		motif: 'récolte plus faible'
	},
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		changerDisponibilite(
			ex,
			contexte,
			appelant.droits,
			{
				dateVenteId: p.date_vente_id,
				fermeId: p.ferme_id,
				produitId: p.produit_id,
				quantite: p.quantite,
				motif: p.motif,
				commentaire: p.commentaire
			},
			instant
		)
});

export const offresRecues = definirAction({
	nom: 'offres.recues',
	description:
		'Offres reçues pour une date de vente : une ligne par ferme qui a envoyé (état, lignes, totaux, quantités inhabituelles, mot de la ferme), le nombre d’offres à valider, les fermes sans offre (dont les brouillons jamais envoyés) et les fermes indisponibles.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: { date_vente_id: DATE_ET_FERME.date_vente_id },
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex, instant }, p) => lireOffresRecues(ex, p.date_vente_id, instant)
});

export const offresMots = definirAction({
	nom: 'offres.mots',
	description:
		'Mots des fermes (« Un mot pour la coordination ») des offres envoyées pour les livraisons d’une période, avec le nom court de la ferme. Lecture seule.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		du: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Premier jour de livraison (AAAA-MM-JJ)'
		},
		au: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Dernier jour de livraison (AAAA-MM-JJ)'
		}
	},
	exemple: { du: '2026-12-14', au: '2026-12-21' },
	executer: async ({ ex }, p) => {
		const du = estUnJour(p.du) ? p.du : null;
		const au = estUnJour(p.au) ? p.au : null;
		if (!du || !au) throw new ParametresInvalides('du et au : des jours AAAA-MM-JJ');
		return motsDesFermes(ex, du, au);
	}
});

export const offresValider = definirAction({
	nom: 'offres.valider',
	description:
		'Valide une offre envoyée, dans la version vue à l’écran. La ferme peut encore la modifier jusqu’à l’heure limite : elle redevient alors à valider.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Offre' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version vue à l’écran' }
	},
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte, instant }, p) =>
		validerOffre(ex, contexte, { offreId: p.id, version: p.version }, instant)
});

export const offresValiderSansAlerte = definirAction({
	nom: 'offres.valider_sans_alerte',
	description:
		'Valide d’un geste toutes les offres envoyées d’une date de vente qui n’ont aucune quantité inhabituelle ; les autres restent à regarder une par une.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { date_vente_id: DATE_ET_FERME.date_vente_id },
	exemple: { date_vente_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, instant }, p) =>
		validerSansAlerte(ex, contexte, p.date_vente_id, instant)
});

export const offresLignesRefuser = definirAction({
	nom: 'offres.lignes.refuser',
	description:
		'Refuse une ligne d’une offre envoyée, avec un motif ; elle ne compte plus. La ferme voit le motif et reçoit une alerte.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Ligne d’offre' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version de la ligne' },
		motif: { type: 'texte', obligatoire: true, longueurMax: 500, description: 'Motif du refus' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, motif: 'calibre hors cahier des charges' },
	executer: async ({ ex, contexte, instant }, p) =>
		refuserLigne(ex, contexte, { ligneId: p.id, version: p.version, motif: p.motif }, instant)
});

export const offresLignesRetablir = definirAction({
	nom: 'offres.lignes.retablir',
	description: 'Revient sur le refus d’une ligne : elle compte de nouveau.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Ligne d’offre' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version de la ligne' }
	},
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte, instant }, p) =>
		retablirLigne(ex, contexte, { ligneId: p.id, version: p.version }, instant)
});

export const offresCorriger = definirAction({
	nom: 'offres.corriger',
	description:
		'Modification d’une offre par la coordination (par exemple après un appel de la ferme), avec un motif obligatoire, jusqu’au jour de livraison : toutes les lignes sont données. L’état de l’offre ne change pas ; la ferme est prévenue.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Offre' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version vue à l’écran' },
		lignes: PARAMETRES_ECRITURE.lignes,
		motif: { type: 'texte', obligatoire: true, longueurMax: 500, description: 'Motif' }
	},
	exemple: { id: UUID_EXEMPLE, version: 2, lignes: LIGNES_EXEMPLE, motif: 'appel de la ferme' },
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		corrigerOffre(
			ex,
			contexte,
			appelant.droits,
			{ offreId: p.id, version: p.version, lignes: lireLignes(p.lignes), motif: p.motif },
			instant
		)
});
