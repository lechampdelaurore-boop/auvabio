// Catalogue des actions de l'API (F25-R02), version v1. Chaque geste d'écran y correspond (F25-R01).
import type { DefinitionAction } from './action';
import * as alertes from './actions/alertes';
import * as assistant from './actions/assistant';
import * as calendrier from './actions/calendrier';
import * as cles from './actions/cles';
import * as commandesStock from './actions/commandes-stock';
import * as planification from './actions/planification';
import * as entrees from './actions/entrees';
import * as rapports from './actions/rapports';
import * as exports from './actions/exports';
import * as fermes from './actions/fermes';
import * as livreurs from './actions/livreurs';
import * as offres from './actions/offres';
import * as prix from './actions/prix';
import * as produits from './actions/produits';
import * as propositions from './actions/propositions';
import * as requetes from './actions/requetes';
import * as reprise from './actions/reprise';
import * as sites from './actions/sites';
import * as socle from './actions/socle';
import * as stock from './actions/stock';
import * as logistiqueCommandes from '../logistique/actions/commandes';
import * as logistiqueJauge from '../logistique/actions/jauge';
import * as logistiqueLivraison from '../logistique/actions/livraison';
import * as logistiquePreparation from '../logistique/actions/preparation';
import * as logistiqueTournees from '../logistique/actions/tournees';

/** Un module d'actions peut aussi exporter des outils : seules les définitions d'action comptent. */
const estAction = (x: unknown): x is DefinitionAction =>
	typeof x === 'object' && x !== null && 'nom' in x && 'executer' in x;

export const ACTIONS: readonly DefinitionAction[] = [
	...Object.values(socle),
	...Object.values(exports),
	...Object.values(fermes),
	...Object.values(produits),
	...Object.values(sites),
	...Object.values(requetes),
	...Object.values(stock),
	...Object.values(calendrier),
	...Object.values(propositions),
	...Object.values(assistant),
	...Object.values(alertes),
	...Object.values(cles),
	...Object.values(livreurs),
	...Object.values(offres),
	...Object.values(prix),
	...Object.values(commandesStock),
	...Object.values(planification),
	...Object.values(entrees),
	...Object.values(rapports),
	...Object.values(reprise),
	...Object.values(logistiqueJauge).filter(estAction),
	...Object.values(logistiqueCommandes).filter(estAction),
	...Object.values(logistiqueTournees).filter(estAction),
	...Object.values(logistiquePreparation).filter(estAction),
	...Object.values(logistiqueLivraison).filter(estAction)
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
		// Ce qu'un assistant obtient en l'appelant (F25-R27) : selon le niveau de son accès.
		pour_un_assistant: action.personnesSeulement
			? 'interdit : réservé à une personne'
			: action.niveau === 4
				? 'interdit : à faire par une personne, dans l’écran'
				: !action.ecriture
					? 'lecture'
					: action.niveau === 3
						? 'proposition à confirmer par une personne'
						: 'exécution directe (brouillon ou préparation)',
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

/** Actions qui retirent, annulent ou désactivent, comptées par la vigilance sur les assistants (F25-R19). */
export const ACTIONS_DE_RETRAIT: readonly string[] = ACTIONS.filter((a) => a.retrait).map(
	(a) => a.nom
);
