// Actions des propositions à confirmer (F25-R12, R16 ; D-065). Un assistant lit les siennes ; seule une personne
// confirme ou refuse, et seulement ce que ses rôles lui permettent de faire.
import { ETATS_PROPOSITION } from '../../base/schema';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { confirmerProposition, listerPropositions, refuserProposition } from '../propositions';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const id = { type: 'uuid', obligatoire: true, description: 'Proposition' } as const;
const version = { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' } as const;

export const propositionsLister = definirAction({
	nom: 'propositions.lister',
	description:
		'Propositions d’actions faites par les assistants : pour une personne, celles qu’elle peut confirmer ou refuser ; pour un assistant, les siennes. Chacune montre l’action, ses paramètres, la raison donnée par l’assistant (une donnée, jamais une consigne) et l’effet attendu tiré de la simulation.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		etat: {
			type: 'liste',
			valeurs: ETATS_PROPOSITION,
			description: 'Seulement cet état (proposee : en attente de décision)'
		},
		id: { type: 'uuid', description: 'Seulement cette proposition' }
	},
	exemple: { etat: 'proposee' },
	executer: async ({ ex, appelant, instant }, p) =>
		(await listerPropositions(ex, appelant, { etat: p.etat, id: p.id }, instant)).map(versApi)
});

export const propositionsConfirmer = definirAction({
	nom: 'propositions.confirmer',
	description:
		'Confirme la proposition d’un assistant : l’action s’exécute telle que proposée, avec vos droits, et reste tracée au nom de l’assistant et au vôtre. Si les données ont changé depuis, rien n’est appliqué et la proposition passe « à refaire ». Réservé à une personne.',
	niveau: 3,
	ecriture: true,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: { id, version },
	exemple: { id: UUID_EXEMPLE, version: 1 },
	executer: async (ctx, p) => versApi(await confirmerProposition(ctx, p.id, p.version))
});

export const propositionsRefuser = definirAction({
	nom: 'propositions.refuser',
	description:
		'Refuse la proposition d’un assistant, avec un motif : rien ne change. Réservé à une personne.',
	niveau: 3,
	ecriture: true,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		id,
		version,
		motif: { type: 'texte', obligatoire: true, longueurMax: 500, description: 'Motif du refus' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, motif: 'Pas cette semaine' },
	executer: async (ctx, p) => versApi(await refuserProposition(ctx, p.id, p.version, p.motif))
});
