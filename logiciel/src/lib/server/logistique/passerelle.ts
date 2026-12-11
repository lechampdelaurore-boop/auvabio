// Passerelle de l'ensemble « logistique » vers le reste du Cageot (D-091, LOG-01) : il ne lit les produits,
// les fermes ou les réglages du socle que par des actions de l'API, comme le ferait un programme extérieur.
// Ici l'appel reste dans le même serveur et la même transaction ; si l'ensemble rejoint OTF un jour, seule
// cette passerelle changera (appel HTTP à l'API du Cageot).
import type { ContexteAction } from '../api/action';
import { trouverAction } from '../api/catalogue';
import { lireParametres } from '../api/parametres';
import { Refus } from '../comptes/erreurs';

/** Appelle une action de LECTURE du Cageot avec les droits de l'appelant ; refus s'il ne les a pas. */
export async function lireParLApi<T>(
	ctx: ContexteAction,
	nom: string,
	parametres: Record<string, unknown> = {}
): Promise<T> {
	const action = trouverAction(nom);
	if (!action) throw new Error(`action inconnue : ${nom}`);
	if (action.ecriture) throw new Error(`la passerelle ne fait que lire : ${nom}`);
	if (!action.roles.some((role) => ctx.appelant.droits.roles.includes(role))) {
		throw new Refus(`rôle sans droit sur ${nom}`);
	}
	if (ctx.appelant.type === 'acces' && action.niveau > ctx.appelant.niveau) {
		throw new Refus(`niveau ${action.niveau} exigé pour ${nom}`);
	}
	return (await action.executer(
		{ ...ctx, simulation: false },
		lireParametres(action.parametres, parametres)
	)) as T;
}

/** Produit tel que `produits.lister` le rend (champs utiles au lot 14). */
export interface ProduitLu {
	id: string;
	libelle: string;
	produit_planifiable: string;
	poids_colis_grammes: number | null;
	code_emballage: string | null;
	caisse_a_preciser: boolean;
	unite_stock: string;
	zone_defaut: string | null;
	ref_otf: string | null;
	actif: boolean;
}

/** Tous les produits, actifs ou non (une commande peut porter un produit désactivé depuis). */
export const lireProduits = (ctx: ContexteAction) =>
	lireParLApi<ProduitLu[]>(ctx, 'produits.lister', { tout: true });
