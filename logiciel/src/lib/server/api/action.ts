// Forme commune des actions de l'API (F25-R01, R02, R27).
import type { Base, Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import type { Role } from '../base/schema';
import type { Droits } from '../comptes/droits';
import type { Parametres, Schema } from './parametres';

/** Qui appelle : une personne (écran) ou un accès de service (assistant, programme). */
export type Appelant =
	| { type: 'utilisateur'; id: string; droits: Droits }
	| { type: 'acces'; id: string; droits: Droits; niveau: number; responsableId: string };

export interface ContexteAction {
	ex: Executant;
	/** La base elle-même, hors de toute transaction (lectures d'ensemble comme l'export complet). */
	base: Base;
	appelant: Appelant;
	contexte: ContexteEcriture;
	instant: Date;
	simulation: boolean;
}

export interface DefinitionAction<S extends Schema = Schema> {
	nom: string;
	/** En français simple : ce que fait l'action, pour une personne comme pour un assistant (F25-R02). */
	description: string;
	/** 1 lire, 2 préparer, 3 valider, 4 engager (F25-R27). */
	niveau: 1 | 2 | 3 | 4;
	ecriture: boolean;
	/** Rôles qui peuvent appeler l'action ; les vérifications fines restent dans l'action. */
	roles: readonly Role[];
	parametres: S;
	exemple: Record<string, unknown>;
	executer: (ctx: ContexteAction, parametres: Parametres<S>) => Promise<unknown>;
	/** Retire, annule ou désactive : compté pour la vigilance sur les assistants (F25-R19, D-067). */
	retrait?: boolean;
	/** Réservée à une personne : jamais appelée par un assistant, même en proposition (F25-R16). */
	personnesSeulement?: boolean;
	/** Réponse gardée pour un rejeu ou montrée en simulation : sans aucun secret (lien, clé). */
	sansSecret?: (resultat: unknown) => unknown;
}

export const TOUS_LES_ROLES: readonly Role[] = [
	'ferme',
	'coordination',
	'batiment',
	'bureau',
	'administration'
];

export function definirAction<S extends Schema>(definition: DefinitionAction<S>) {
	return definition as unknown as DefinitionAction;
}
