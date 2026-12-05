// Accès des livreurs extérieurs (F02-R07 ; D-069) : un lien pour un jour et une tournée, qui expire seul.
// Créer et révoquer restent des gestes de personne : le lien est un secret, montré une seule fois.
import type { Role } from '../../base/schema';
import {
	creerAccesLivreur,
	listerAccesLivreur,
	revoquerAccesLivreur
} from '../../calendrier/livreur';
import { Refus } from '../../comptes/erreurs';
import { definirAction, type ContexteAction } from '../action';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const ROLES: readonly Role[] = ['coordination', 'bureau', 'administration'];

function contextePersonne(ctx: ContexteAction) {
	const { contexte } = ctx;
	if (contexte.auteur.type !== 'utilisateur') throw new Refus('geste réservé à une personne');
	return { ...contexte, auteur: contexte.auteur };
}

export const livreursAccesCreer = definirAction({
	nom: 'livreurs.acces.creer',
	description:
		'Crée l’accès d’un livreur extérieur pour un jour et une tournée : un lien à lui transmettre, montré une seule fois, qui expire seul à minuit le soir de ce jour. Il y voit la tournée du jour (livraison des fermes par secteur, fermes disponibles), sans compte. Réservé à une personne.',
	niveau: 3,
	ecriture: true,
	personnesSeulement: true,
	roles: ROLES,
	parametres: {
		nom: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 80,
			description: 'Comment désigner le livreur (jamais son adresse ni son téléphone)'
		},
		jour: { type: 'texte', obligatoire: true, longueurMax: 10, description: 'Jour (AAAA-MM-JJ)' },
		tournee_id: { type: 'uuid', obligatoire: true, description: 'Tournée' }
	},
	exemple: { nom: 'Transporteur du jeudi', jour: '2026-12-10', tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		versApi(
			await creerAccesLivreur(
				ctx.ex,
				contextePersonne(ctx),
				{ nom: p.nom, jour: p.jour, tourneeId: p.tournee_id },
				ctx.instant
			)
		),
	sansSecret: (resultat) => ({ ...(resultat as object), lien: null })
});

export const livreursAccesLister = definirAction({
	nom: 'livreurs.acces.lister',
	description:
		'Accès des livreurs extérieurs des sept derniers jours et à venir : nom, jour, tournée, état (valable, expiré, révoqué), nombre d’ouvertures. Jamais le lien.',
	niveau: 1,
	ecriture: false,
	roles: ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex, instant }) => (await listerAccesLivreur(ex, instant)).map(versApi)
});

export const livreursAccesRevoquer = definirAction({
	nom: 'livreurs.acces.revoquer',
	description:
		'Révoque tout de suite l’accès d’un livreur extérieur (lien perdu, livreur remplacé). Réservé à une personne.',
	niveau: 3,
	ecriture: true,
	personnesSeulement: true,
	roles: ROLES,
	parametres: { id: { type: 'uuid', obligatoire: true, description: 'Accès de livreur' } },
	exemple: { id: UUID_EXEMPLE },
	executer: async (ctx, p) => revoquerAccesLivreur(ctx.ex, contextePersonne(ctx), p.id, ctx.instant)
});
