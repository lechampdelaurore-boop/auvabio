// Alertes et accès des assistants (F24-R01, R02 ; F25-R19 ; D-067). Les alertes de sécurité restent entre
// personnes : un assistant ne les lit ni ne les classe.
import { ETATS_ALERTE } from '../../base/schema';
import { listerAccesService } from '../../comptes/acces-service';
import { classerAlerte, listerAlertes } from '../../comptes/alertes';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';

export const alertesLister = definirAction({
	nom: 'alertes.lister',
	description:
		'Alertes destinées à vos rôles, les plus récentes d’abord ; celles d’un rôle dont vous êtes le suppléant apparaissent quand elles restent ouvertes au-delà du délai de remontée. Une alerte se règle à la source (par exemple, réactiver ou révoquer l’assistant suspendu). Réservé à une personne.',
	niveau: 1,
	ecriture: false,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		etat: { type: 'liste', valeurs: ETATS_ALERTE, description: 'Seulement cet état' }
	},
	exemple: { etat: 'ouverte' },
	executer: async ({ ex, appelant, instant }, p) =>
		(await listerAlertes(ex, appelant.droits, { etat: p.etat }, instant)).map(versApi)
});

export const alertesClasser = definirAction({
	nom: 'alertes.classer',
	description:
		'Classe une alerte sans agir sur sa cause, avec un motif obligatoire (par exemple : fausse alerte vérifiée). Pour un assistant suspendu, mieux vaut le réactiver ou le révoquer : l’alerte se ferme alors toute seule. Réservé à une personne.',
	niveau: 3,
	ecriture: true,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Alerte' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		motif: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 500,
			description: 'Pourquoi la classer'
		}
	},
	exemple: { id: UUID_EXEMPLE, version: 1, motif: 'fausse alerte : essai de l’assistant' },
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		versApi(await classerAlerte(ex, contexte, appelant.droits, p, instant))
});

export const accesServiceLister = definirAction({
	nom: 'acces_service.lister',
	description:
		'Les accès des assistants et programmes : nom, rôle, niveau, état (actif, suspendu, révoqué), expiration, dernier appel, personne responsable. Jamais leur clé.',
	niveau: 1,
	ecriture: false,
	personnesSeulement: true,
	roles: ['bureau', 'administration'],
	parametres: {},
	exemple: {},
	executer: async ({ ex }) => (await listerAccesService(ex)).map(versApi)
});
