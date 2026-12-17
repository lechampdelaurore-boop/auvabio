// Écrans d'administration des référentiels (lot 1.4, D-057) : chaque écran est décrit ici et ne fait
// qu'appeler les actions du catalogue (F25-R01) ; les formulaires sont tirés des paramètres des actions.
import type { Appelant } from '../api/action';
import { trouverAction } from '../api/catalogue';
import { executerAction } from '../api/executer';
import type { Champ } from '../api/parametres';
import type { Base } from '../base/connexion';

export interface Colonne {
	cle: string;
	titre: string;
}

export interface Bouton {
	action: string;
	libelle: string;
	/** Le bouton ne s'affiche que si la fiche a cette valeur (ex. : `actif` vrai pour « Désactiver »). */
	si?: { cle: string; valeur: unknown };
}

export interface Ecran {
	titre: string;
	description: string;
	lister: string;
	creer: string;
	modifier: string;
	colonnes: Colonne[];
	/** Actions de plus, une par bouton sur chaque ligne (ex. : désactiver un produit). */
	boutons?: Bouton[];
}

export const ECRANS: Record<string, Ecran> = {
	fermes: {
		titre: 'Fermes',
		description:
			'Fermes adhérentes : nom court, état, secteur de livraison, minimum de livraison en colis (commande de stock).',
		lister: 'fermes.lister',
		creer: 'fermes.creer',
		modifier: 'fermes.modifier',
		colonnes: [
			{ cle: 'nom_court', titre: 'Nom court' },
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'etat', titre: 'État' },
			{ cle: 'secteur_id', titre: 'Secteur' },
			{ cle: 'minimum_livraison_colis', titre: 'Minimum (colis)' }
		]
	},
	secteurs: {
		titre: 'Secteurs',
		description: 'Secteurs de livraison des fermes.',
		lister: 'secteurs.lister',
		creer: 'secteurs.creer',
		modifier: 'secteurs.modifier',
		colonnes: [
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	produits: {
		titre: 'Produits',
		description:
			'Produits vendus : un produit planifiable dans un conditionnement, avec son type de caisse et sa zone.',
		lister: 'produits.lister',
		creer: 'produits.creer',
		modifier: 'produits.modifier',
		colonnes: [
			{ cle: 'libelle', titre: 'Produit' },
			{ cle: 'famille', titre: 'Famille' },
			{ cle: 'conditionnement', titre: 'Conditionnement' },
			{ cle: 'debouche', titre: 'Débouché réservé' },
			{ cle: 'caisse', titre: 'Caisse' },
			{ cle: 'zone_defaut', titre: 'Zone' },
			{ cle: 'actif', titre: 'Actif' }
		],
		boutons: [
			{ action: 'produits.desactiver', libelle: 'Désactiver', si: { cle: 'actif', valeur: true } },
			{ action: 'produits.reactiver', libelle: 'Réactiver', si: { cle: 'actif', valeur: false } }
		]
	},
	'produits-planifiables': {
		titre: 'Produits planifiables',
		description: 'Le « type de produit » (Carotte…), sur lequel on planifie et on répartit.',
		lister: 'produits_planifiables.lister',
		creer: 'produits_planifiables.creer',
		modifier: 'produits_planifiables.modifier',
		colonnes: [
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'famille', titre: 'Famille' },
			{ cle: 'unite_planification', titre: 'Unité de planification' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	familles: {
		titre: 'Familles',
		description: 'Familles de produits, dans l’ordre d’affichage.',
		lister: 'familles.lister',
		creer: 'familles.creer',
		modifier: 'familles.modifier',
		colonnes: [
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'ordre', titre: 'Ordre' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	conditionnements: {
		titre: 'Conditionnements',
		description:
			'Colis, bottes, sacs… Le type de caisse dépend du produit, pas du conditionnement.',
		lister: 'conditionnements.lister',
		creer: 'conditionnements.creer',
		modifier: 'conditionnements.modifier',
		colonnes: [
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'unites_par_colis', titre: 'Unités par colis' },
			{ cle: 'poids_net_grammes', titre: 'Poids net (g)' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	emballages: {
		titre: 'Caisses et emballages',
		description: 'Types de caisse (PB, PH, GB, GH…) et emballages consignés.',
		lister: 'emballages.lister',
		creer: 'emballages.creer',
		modifier: 'emballages.modifier',
		colonnes: [
			{ cle: 'code', titre: 'Code' },
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'contenance', titre: 'Contenance' },
			{ cle: 'consigne_centimes', titre: 'Consigne (centimes)' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	debouches: {
		titre: 'Débouchés',
		description: 'Magasin, restauration collective, transformation…',
		lister: 'debouches.lister',
		creer: 'debouches.creer',
		modifier: 'debouches.modifier',
		colonnes: [
			{ cle: 'code', titre: 'Code' },
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'ordre', titre: 'Ordre' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	sites: {
		titre: 'Sites',
		description: 'Plateformes et points de rendez-vous.',
		lister: 'sites.lister',
		creer: 'sites.creer',
		modifier: 'sites.modifier',
		colonnes: [
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'role', titre: 'Rôle' },
			{ cle: 'actif', titre: 'Actif' }
		]
	},
	zones: {
		titre: 'Zones',
		description: 'Zones de stockage de chaque site, dans l’ordre du relevé de stock.',
		lister: 'zones.lister',
		creer: 'zones.creer',
		modifier: 'zones.modifier',
		colonnes: [
			{ cle: 'site', titre: 'Site' },
			{ cle: 'nom', titre: 'Nom' },
			{ cle: 'ordre_releve', titre: 'Ordre de relevé' },
			{ cle: 'actif', titre: 'Actif' }
		]
	}
};

/** Pour chaque paramètre qui désigne une autre fiche : où trouver la liste, et quoi afficher. */
export const LIENS: Record<string, { lister: string; libelle: (f: Fiche) => string }> = {
	secteur_id: { lister: 'secteurs.lister', libelle: (f) => String(f.nom) },
	famille_id: { lister: 'familles.lister', libelle: (f) => String(f.nom) },
	produit_planifiable_id: { lister: 'produits_planifiables.lister', libelle: (f) => String(f.nom) },
	conditionnement_id: { lister: 'conditionnements.lister', libelle: (f) => String(f.nom) },
	debouche_id: { lister: 'debouches.lister', libelle: (f) => String(f.nom) },
	emballage_id: {
		lister: 'emballages.lister',
		libelle: (f) => `${String(f.code)} (${String(f.nom)})`
	},
	zone_defaut_id: {
		lister: 'zones.lister',
		libelle: (f) => `${String(f.site)} / ${String(f.nom)}`
	},
	site_id: { lister: 'sites.lister', libelle: (f) => String(f.nom) }
};

export type Fiche = Record<string, unknown> & { id: string; version: number };

export interface ChampFormulaire {
	nom: string;
	type: Champ['type'];
	description: string;
	obligatoire: boolean;
	valeurs?: readonly string[];
	options?: { valeur: string; libelle: string }[];
}

/** Champs d'un formulaire, tirés des paramètres de l'action (sans `id` ni `version`, portés à part). */
export async function champsDe(
	db: Base,
	appelant: Appelant,
	nomAction: string
): Promise<ChampFormulaire[]> {
	const action = trouverAction(nomAction);
	if (!action) return [];
	const champs: ChampFormulaire[] = [];
	for (const [nom, champ] of Object.entries(action.parametres)) {
		if (nom === 'id' || nom === 'version') continue;
		const lien = LIENS[nom];
		champs.push({
			nom,
			type: champ.type,
			description: champ.description,
			obligatoire: champ.obligatoire ?? false,
			...('valeurs' in champ ? { valeurs: champ.valeurs } : {}),
			...(lien
				? {
						options: (await lister(db, appelant, lien.lister)).map((f) => ({
							valeur: f.id,
							libelle: lien.libelle(f)
						}))
					}
				: {})
		});
	}
	return champs;
}

export async function lister(db: Base, appelant: Appelant, action: string, tout = false) {
	const reponse = await executerAction(db, appelant, action, {
		parametres: tout ? { tout: true } : {}
	});
	return reponse.statut === 200 ? ((reponse.corps.resultat as Fiche[]) ?? []) : [];
}

/**
 * Paramètres d'une action, lus dans un formulaire selon la description de l'action. Un champ vide n'est
 * pas envoyé (la fiche garde sa valeur) ; un nombre ou un choix oui / non est converti.
 */
export function parametresDuFormulaire(nomAction: string, donnees: FormData) {
	const action = trouverAction(nomAction);
	const parametres: Record<string, unknown> = {};
	if (!action) return parametres;
	for (const [nom, champ] of Object.entries(action.parametres)) {
		const brut = donnees.get(nom);
		if (typeof brut !== 'string' || brut.trim() === '') continue;
		const valeur = brut.trim();
		if (champ.type === 'entier') parametres[nom] = /^-?\d+$/.test(valeur) ? Number(valeur) : valeur;
		else if (champ.type === 'booleen') parametres[nom] = valeur === 'oui';
		else parametres[nom] = valeur;
	}
	return parametres;
}

/** Message clair pour la personne, à partir d'une réponse refusée de l'API. */
export function messageDeRefus(corps: Record<string, unknown>) {
	const erreur = corps.erreur as { code?: string; message?: string } | undefined;
	if (!erreur) return 'Demande refusée.';
	const message = erreur.message ?? 'demande refusée';
	return message.charAt(0).toUpperCase() + message.slice(1) + '.';
}
