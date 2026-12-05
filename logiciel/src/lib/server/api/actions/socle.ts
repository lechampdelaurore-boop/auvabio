// Actions du lot 0 (modèle des données § 7).
import { lireHistorique } from '../../base/historique';
import { changerReglage, lireReglage } from '../../base/reglages';
import { ROLES } from '../../base/schema';
import { changerEtatAccesService, creerAccesService } from '../../comptes/acces-service';
import { attribuerRole, inviter, retirerAcces } from '../../comptes/comptes';
import { aLeRole } from '../../comptes/droits';
import { Refus } from '../../comptes/erreurs';
import { definirAction, TOUS_LES_ROLES } from '../action';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';

export const moiLire = definirAction({
	nom: 'moi.lire',
	description: 'Qui je suis pour le Cageot : mes rôles, ma ferme, mes droits.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: ({ appelant }) =>
		Promise.resolve({
			type: appelant.type,
			id: appelant.id,
			roles: appelant.droits.roles,
			fermes: appelant.droits.fermes,
			saisie_controle: appelant.droits.saisieControle,
			niveau: appelant.type === 'acces' ? appelant.niveau : null
		})
});

export const historiqueLire = definirAction({
	nom: 'historique.lire',
	description:
		"Historique complet d'un objet : chaque création, modification ou archivage, avec avant, après, auteur et voie.",
	niveau: 1,
	ecriture: false,
	// La ferme lira l'historique de ses propres objets quand ils existeront (lot 1).
	roles: ['coordination', 'bureau', 'administration'],
	parametres: {
		objet_type: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 60,
			description: 'Type de l’objet, par exemple « reglage »'
		},
		objet_id: { type: 'uuid', obligatoire: true, description: 'Identifiant de l’objet' }
	},
	exemple: { objet_type: 'reglage', objet_id: UUID_EXEMPLE },
	executer: async ({ ex }, p) =>
		(await lireHistorique(ex, p.objet_type, p.objet_id)).map((ligne) => ({
			numero: ligne.numero,
			action: ligne.action,
			avant: ligne.avant,
			apres: ligne.apres,
			auteur_type: ligne.auteurType,
			auteur_id: ligne.auteurId,
			confirme_par: ligne.confirmePar,
			voie: ligne.voie,
			instant: ligne.instant
		}))
});

export const reglagesLire = definirAction({
	nom: 'reglages.lire',
	description: 'Valeur en vigueur d’un réglage (ou à une date donnée).',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		cle: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 120,
			description: 'Clé du réglage, par exemple « controle.releve.seuil_ecart »'
		},
		a: { type: 'instant', description: 'Date et heure de lecture ; maintenant si absente' }
	},
	exemple: { cle: 'controle.releve.seuil_ecart' },
	executer: async ({ ex, instant }, p) => ({
		cle: p.cle,
		valeur: (await lireReglage(ex, p.cle, p.a ?? instant)) ?? null
	})
});

export const reglagesModifier = definirAction({
	nom: 'reglages.modifier',
	description:
		'Donne une nouvelle valeur à un réglage, à partir d’une date ; l’ancienne valeur reste dans l’historique. Les réglages « securite.… » et « controle.… » (règles du contrôle des saisies) sont réservés au bureau et à l’administration.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: {
		cle: { type: 'texte', obligatoire: true, longueurMax: 120, description: 'Clé du réglage' },
		valeur: {
			type: 'json',
			obligatoire: true,
			description: 'Nouvelle valeur (nombre, texte, liste ou objet)'
		},
		valable_a_partir_de: { type: 'instant', description: 'Date d’effet ; maintenant si absente' }
	},
	exemple: { cle: 'controle.releve.seuil_ecart', valeur: { pourcent: 10 } },
	executer: async ({ ex, appelant, contexte, instant }, p) => {
		// Sécurité, et règles du contrôle des saisies (CTRL-09) : réservées au bureau et à l'administration.
		const reserve = p.cle.startsWith('securite.') || p.cle.startsWith('controle.');
		if (reserve && !aLeRole(appelant.droits, 'bureau', 'administration')) {
			throw new Refus('réglage réservé au bureau et à l’administration');
		}
		const id = await changerReglage(
			ex,
			contexte,
			p.cle,
			p.valeur,
			p.valable_a_partir_de ?? instant
		);
		return { id, cle: p.cle };
	}
});

const choixRole = {
	type: 'liste',
	valeurs: ROLES,
	obligatoire: true,
	description: 'Rôle donné'
} as const;

export const utilisateursInviter = definirAction({
	nom: 'utilisateurs.inviter',
	description:
		'Invite une personne avec un premier rôle. Répond un lien d’activation à usage unique, valable 7 jours, à transmettre à la personne ; il n’est montré qu’une fois.',
	niveau: 4,
	ecriture: true,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: {
		nom_affiche: { type: 'texte', obligatoire: true, longueurMax: 120, description: 'Nom affiché' },
		adresse: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 254,
			description: 'Adresse électronique de connexion'
		},
		role: choixRole,
		ferme_id: { type: 'uuid', description: 'Ferme, pour le rôle « ferme » seulement' },
		droit_saisie_controle: {
			type: 'booleen',
			description: 'Droit S « saisir pour contrôle » (bureau seulement)'
		}
	},
	exemple: {
		nom_affiche: 'Anne Alouettes',
		adresse: 'anne@exemple.invalid',
		role: 'ferme',
		ferme_id: UUID_EXEMPLE
	},
	executer: async ({ ex, contexte, instant }, p) => {
		const { utilisateurId, jeton } = await inviter(
			ex,
			contexte,
			{ nomAffiche: p.nom_affiche, adresse: p.adresse },
			{ role: p.role, fermeId: p.ferme_id, droitSaisieControle: p.droit_saisie_controle },
			instant
		);
		return { utilisateur_id: utilisateurId, lien_activation: `/invitation/${jeton}` };
	},
	sansSecret: (resultat) => ({ ...(resultat as object), lien_activation: null })
});

export const utilisateursAttribuerRole = definirAction({
	nom: 'utilisateurs.attribuer_role',
	description: 'Donne un rôle de plus à une personne, éventuellement pour une période.',
	niveau: 4,
	ecriture: true,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: {
		utilisateur_id: { type: 'uuid', obligatoire: true, description: 'Personne' },
		role: choixRole,
		ferme_id: { type: 'uuid', description: 'Ferme, pour le rôle « ferme » seulement' },
		droit_saisie_controle: { type: 'booleen', description: 'Droit S (bureau seulement)' }
	},
	exemple: { utilisateur_id: UUID_EXEMPLE, role: 'batiment' },
	executer: async ({ ex, contexte, instant }, p) => ({
		attribution_id: await attribuerRole(
			ex,
			contexte,
			p.utilisateur_id,
			{ role: p.role, fermeId: p.ferme_id, droitSaisieControle: p.droit_saisie_controle },
			instant
		)
	})
});

export const utilisateursRetirer = definirAction({
	nom: 'utilisateurs.retirer',
	description:
		'Retire tout de suite tous les accès d’une personne qui part : plus aucune connexion possible.',
	niveau: 4,
	ecriture: true,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: { utilisateur_id: { type: 'uuid', obligatoire: true, description: 'Personne' } },
	exemple: { utilisateur_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, instant }, p) => {
		await retirerAcces(ex, contexte, p.utilisateur_id, instant);
		return { utilisateur_id: p.utilisateur_id, etat: 'retire' };
	}
});

export const accesServiceCreer = definirAction({
	nom: 'acces_service.creer',
	description:
		'Crée l’accès d’un assistant ou d’un programme, avec un rôle et un niveau (1 lire par défaut). La clé secrète n’est montrée qu’une fois : la personne la saisit elle-même dans l’assistant.',
	niveau: 4,
	ecriture: true,
	roles: ['bureau', 'administration'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 120, description: 'Nom de l’assistant' },
		role: choixRole,
		ferme_id: { type: 'uuid', description: 'Ferme, pour le rôle « ferme » seulement' },
		niveau: {
			type: 'entier',
			min: 1,
			max: 3,
			description: '1 lire (par défaut), 2 préparer, 3 valider'
		}
	},
	exemple: { nom: 'Assistant de la coordination', role: 'coordination', niveau: 1 },
	executer: async ({ ex, contexte, instant }, p) => {
		const cree = await creerAccesService(
			ex,
			contexte,
			{ nom: p.nom, role: p.role, fermeId: p.ferme_id, niveau: p.niveau },
			instant
		);
		return { acces_id: cree.id, cle_secrete: cree.secret, expire_le: cree.expireLe };
	},
	sansSecret: (resultat) => ({ ...(resultat as object), cle_secrete: null })
});

const changerEtat = (nom: string, etat: 'suspendu' | 'revoque' | 'actif', description: string) =>
	definirAction({
		nom,
		description,
		niveau: 4,
		ecriture: true,
		roles: ['bureau', 'administration'],
		parametres: { acces_id: { type: 'uuid', obligatoire: true, description: 'Accès de service' } },
		exemple: { acces_id: UUID_EXEMPLE },
		executer: async ({ ex, contexte, instant }, p) => {
			await changerEtatAccesService(ex, contexte, p.acces_id, etat, instant);
			return { acces_id: p.acces_id, etat };
		}
	});

export const accesServiceSuspendre = changerEtat(
	'acces_service.suspendre',
	'suspendu',
	'Suspend un accès de service ; il pourra être réactivé.'
);
export const accesServiceReactiver = changerEtat(
	'acces_service.reactiver',
	'actif',
	'Réactive un accès de service suspendu.'
);
export const accesServiceRevoquer = changerEtat(
	'acces_service.revoquer',
	'revoque',
	'Révoque définitivement un accès de service.'
);
