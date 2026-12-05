// Catalogue des actions de l'API (F25-R02), version v1. Chaque geste d'écran y correspond (F25-R01).
import type { DefinitionAction } from './action';
import * as calendrier from './actions/calendrier';
import * as exports from './actions/exports';
import * as fermes from './actions/fermes';
import * as produits from './actions/produits';
import * as requetes from './actions/requetes';
import * as sites from './actions/sites';
import * as socle from './actions/socle';
import * as stock from './actions/stock';

export const ACTIONS: readonly DefinitionAction[] = [
	...Object.values(socle),
	...Object.values(exports),
	...Object.values(fermes),
	...Object.values(produits),
	...Object.values(sites),
	...Object.values(requetes),
	...Object.values(stock),
	...Object.values(calendrier)
];

const parNom = new Map(ACTIONS.map((action) => [action.nom, action]));

export const trouverAction = (nom: string) => parNom.get(nom);

/** Catalogue lisible par une personne comme par un assistant : sans rien exécuter. */
export function decrireCatalogue() {
	return ACTIONS.map((action) => ({
		nom: action.nom,
		description: action.description,
		niveau: action.niveau,
		ecriture: action.ecriture,
		roles: action.roles,
		parametres: Object.fromEntries(
			Object.entries(action.parametres).map(([nom, champ]) => [
				nom,
				{
					type: champ.type,
					obligatoire: champ.obligatoire ?? false,
					description: champ.description,
					...('valeurs' in champ ? { valeurs: champ.valeurs } : {})
				}
			])
		),
		exemple: action.exemple
	}));
}
