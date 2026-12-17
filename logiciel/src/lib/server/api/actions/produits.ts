// Actions des produits et de ce qui les décrit (lot 1.2, modèle des données § 7 ; D-055).
// Lecture : tout le monde. Écriture : la coordination (niveau 3 pour un assistant).
import { Introuvable } from '../../base/objets';
import { UNITES_PLANIFICATION, UNITES_STOCK } from '../../base/schema';
import {
	caisseAffichee,
	conditionnements,
	debouches,
	emballages,
	familles,
	listerConditionnements,
	listerDebouches,
	listerEmballages,
	listerFamilles,
	listerProduits,
	listerProduitsPlanifiables,
	produits,
	produitsPlanifiables,
	refsProduit,
	type ProduitListe
} from '../../referentiels/produits';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { versApi } from './commun';
import { empreinte } from '../../base/json-canonique';
import { importerProduits } from '../../referentiels/import-produits';
import { RegleNonRespectee } from '../../base/objets';
import type { Executant } from '../../base/connexion';
import { verifierConditionnementReference } from '../../planification/planification';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const versProduit = (p: ProduitListe) => ({ ...versApi(p), caisse: caisseAffichee(p) });

const id = { type: 'uuid', obligatoire: true, description: 'Fiche' } as const;
const version = { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' } as const;
const actif = { type: 'booleen', description: 'Active (vrai) ou désactivée (faux)' } as const;
const tout = {
	type: 'booleen',
	description: 'Vrai : aussi les fiches désactivées (par défaut, seulement les actives)'
} as const;
const ordre = { type: 'entier', min: 0, max: 9999, description: 'Ordre d’affichage' } as const;
const DESCRIPTION_MODIFIER =
	' Il faut donner la version lue : si la fiche a changé entre-temps, rien n’est écrasé et la version actuelle est renvoyée. Une fiche n’est jamais supprimée : elle se désactive.';

// Familles

export const famillesLister = definirAction({
	nom: 'familles.lister',
	description:
		'Liste des familles de produits (légumes racines, fruits…), dans l’ordre d’affichage.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerFamilles(ex, p.tout)).map(versApi)
});

export const famillesCreer = definirAction({
	nom: 'familles.creer',
	description: 'Crée une famille de produits. Le nom doit être unique.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		ordre
	},
	exemple: { nom: 'Légumes racines', ordre: 10 },
	executer: async ({ ex, contexte }, p) =>
		versApi(await familles.creer(ex, contexte, { nom: p.nom.trim(), ordre: p.ordre }))
});

export const famillesModifier = definirAction({
	nom: 'familles.modifier',
	description: 'Renomme, range ou désactive une famille.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		ordre,
		actif
	},
	exemple: { id: UUID_EXEMPLE, version: 1, nom: 'Racines' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await familles.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				ordre: p.ordre,
				actif: p.actif
			})
		)
});

// Débouchés

export const debouchesLister = definirAction({
	nom: 'debouches.lister',
	description:
		'Liste des débouchés (magasin, restauration collective, transformation, maraîchers…).',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerDebouches(ex, p.tout)).map(versApi)
});

const codeDebouche = {
	type: 'texte',
	longueurMax: 30,
	description: 'Code court, en minuscules (ex. : restauration_collective)'
} as const;

export const debouchesCreer = definirAction({
	nom: 'debouches.creer',
	description: 'Crée un débouché. Le code et le nom doivent être uniques.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		code: { ...codeDebouche, obligatoire: true },
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		ordre
	},
	exemple: { code: 'magasin', nom: 'Magasin spécialisé', ordre: 1 },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await debouches.creer(ex, contexte, {
				code: p.code.trim(),
				nom: p.nom.trim(),
				ordre: p.ordre
			})
		)
});

export const debouchesModifier = definirAction({
	nom: 'debouches.modifier',
	description: 'Modifie ou désactive un débouché.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		code: codeDebouche,
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		ordre,
		actif
	},
	exemple: { id: UUID_EXEMPLE, version: 1, nom: 'Magasins' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await debouches.modifier(ex, contexte, p.id, p.version, {
				code: p.code?.trim(),
				nom: p.nom?.trim(),
				ordre: p.ordre,
				actif: p.actif
			})
		)
});

// Emballages (types de caisse, emballages consignés)

const champsEmballage = {
	code: {
		type: 'texte',
		longueurMax: 6,
		description: 'Code en majuscules : PB, PH, GB, GH… (E-05)'
	},
	nom: { type: 'texte', longueurMax: 60, description: 'Nom (« petite haute »…)' },
	contenance: { type: 'texte', longueurMax: 40, description: 'Contenance, en clair' },
	consigne_centimes: {
		type: 'entier',
		min: 0,
		description: 'Valeur de la consigne, en centimes hors taxes'
	}
} as const;

export const emballagesLister = definirAction({
	nom: 'emballages.lister',
	description: 'Liste des emballages : types de caisse et emballages consignés (F01-R13).',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerEmballages(ex, p.tout)).map(versApi)
});

export const emballagesCreer = definirAction({
	nom: 'emballages.creer',
	description: 'Crée un type de caisse ou un emballage consigné. Le code doit être unique.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		...champsEmballage,
		code: { ...champsEmballage.code, obligatoire: true },
		nom: { ...champsEmballage.nom, obligatoire: true }
	},
	exemple: { code: 'PH', nom: 'Petite haute' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await emballages.creer(ex, contexte, {
				code: p.code.trim(),
				nom: p.nom.trim(),
				contenance: p.contenance?.trim(),
				consigneCentimes: p.consigne_centimes
			})
		)
});

export const emballagesModifier = definirAction({
	nom: 'emballages.modifier',
	description: 'Modifie ou désactive un emballage.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id, version, ...champsEmballage, actif },
	exemple: { id: UUID_EXEMPLE, version: 1, consigne_centimes: 150 },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await emballages.modifier(ex, contexte, p.id, p.version, {
				code: p.code?.trim(),
				nom: p.nom?.trim(),
				contenance: p.contenance?.trim(),
				consigneCentimes: p.consigne_centimes,
				actif: p.actif
			})
		)
});

// Conditionnements

const champsConditionnement = {
	nom: { type: 'texte', longueurMax: 60, description: 'Nom (« colis 10 kg », « botte de 6 »…)' },
	unites_par_colis: { type: 'entier', min: 1, description: 'Unités par colis' },
	poids_net_grammes: { type: 'entier', min: 1, description: 'Poids net par colis, en grammes' }
} as const;

export const conditionnementsLister = definirAction({
	nom: 'conditionnements.lister',
	description: 'Liste des conditionnements.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerConditionnements(ex, p.tout)).map(versApi)
});

export const conditionnementsCreer = definirAction({
	nom: 'conditionnements.creer',
	description:
		'Crée un conditionnement. Le nom doit être unique. Le type de caisse n’est pas ici : il dépend du produit.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		...champsConditionnement,
		nom: { ...champsConditionnement.nom, obligatoire: true }
	},
	exemple: { nom: 'colis 10 kg', poids_net_grammes: 10000 },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await conditionnements.creer(ex, contexte, {
				nom: p.nom.trim(),
				unitesParColis: p.unites_par_colis,
				poidsNetGrammes: p.poids_net_grammes
			})
		)
});

export const conditionnementsModifier = definirAction({
	nom: 'conditionnements.modifier',
	description: 'Modifie ou désactive un conditionnement.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id, version, ...champsConditionnement, actif },
	exemple: { id: UUID_EXEMPLE, version: 1, nom: 'colis 10 kg net' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await conditionnements.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				unitesParColis: p.unites_par_colis,
				poidsNetGrammes: p.poids_net_grammes,
				actif: p.actif
			})
		)
});

// Produits planifiables

const champsPlanifiable = {
	nom: { type: 'texte', longueurMax: 80, description: 'Nom (« Carotte »)' },
	famille_id: { type: 'uuid', description: 'Famille' },
	unite_planification: {
		type: 'liste',
		valeurs: UNITES_PLANIFICATION,
		description: 'Unité dans laquelle on planifie ce produit'
	},
	ref_zandoly: { type: 'texte', longueurMax: 60, description: 'Ancienne référence Zandoly' },
	conditionnement_reference_id: {
		type: 'uuid',
		description:
			'Conditionnement de référence, pour afficher l’équivalent en colis de la planification (lot 6)'
	}
} as const;

/** Vérifie le conditionnement de référence de la fiche écrite (PLA-02) ; l'écriture est annulée sinon. */
async function avecReference<T extends { id: string }>(ex: Executant, fiche: T) {
	await verifierConditionnementReference(ex, fiche.id);
	return fiche;
}

export const planifiablesLister = definirAction({
	nom: 'produits_planifiables.lister',
	description:
		'Liste des produits planifiables (le « type de produit », par exemple « Carotte »), par famille.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerProduitsPlanifiables(ex, p.tout)).map(versApi)
});

export const planifiablesCreer = definirAction({
	nom: 'produits_planifiables.creer',
	description:
		'Crée un produit planifiable. Le nom doit être unique parmi les produits planifiables actifs.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		...champsPlanifiable,
		nom: { ...champsPlanifiable.nom, obligatoire: true },
		famille_id: { ...champsPlanifiable.famille_id, obligatoire: true }
	},
	exemple: { nom: 'Carotte', famille_id: UUID_EXEMPLE, unite_planification: 'colis' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await produitsPlanifiables
				.creer(ex, contexte, {
					nom: p.nom.trim(),
					familleId: p.famille_id,
					unitePlanification: p.unite_planification,
					refZandoly: refsProduit({ refZandoly: p.ref_zandoly }).refZandoly,
					conditionnementReferenceId: p.conditionnement_reference_id
				})
				.then((f) => avecReference(ex, f))
		)
});

export const planifiablesModifier = definirAction({
	nom: 'produits_planifiables.modifier',
	description: 'Modifie ou désactive un produit planifiable.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		...champsPlanifiable,
		sans_reference: {
			type: 'booleen',
			description: 'Vrai : retire le conditionnement de référence'
		},
		actif
	},
	exemple: { id: UUID_EXEMPLE, version: 1, unite_planification: 'kg' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await produitsPlanifiables
				.modifier(ex, contexte, p.id, p.version, {
					nom: p.nom?.trim(),
					familleId: p.famille_id,
					unitePlanification: p.unite_planification,
					refZandoly: refsProduit({ refZandoly: p.ref_zandoly }).refZandoly,
					conditionnementReferenceId: p.sans_reference ? null : p.conditionnement_reference_id,
					actif: p.actif
				})
				.then((f) => avecReference(ex, f))
		)
});

// Produits

const champsProduit = {
	produit_planifiable_id: { type: 'uuid', description: 'Produit planifiable (« Carotte »)' },
	conditionnement_id: { type: 'uuid', description: 'Conditionnement (« colis 10 kg »)' },
	debouche_id: { type: 'uuid', description: 'Débouché réservé ; absent = tous les débouchés' },
	libelle: {
		type: 'texte',
		longueurMax: 120,
		description: 'Ce qui le distingue de ses variantes, en clair (F01-R03)'
	},
	unite_stock: { type: 'liste', valeurs: UNITES_STOCK, description: 'Unité de stock' },
	poids_colis_grammes: {
		type: 'entier',
		min: 1,
		description: 'Poids par colis, en grammes ; obligatoire pour un produit au kilo'
	},
	emballage_id: { type: 'uuid', description: 'Type de caisse fixé par la norme (E-05)' },
	caisse_a_preciser: {
		type: 'booleen',
		description: 'Vrai si la norme ne dit rien pour ce produit (E-06)'
	},
	conservation_jours: {
		type: 'entier',
		min: 1,
		max: 3650,
		description: 'Durée de conservation type, en jours'
	},
	zone_defaut_id: {
		type: 'uuid',
		description: 'Zone où le produit est rangé quand rien d’autre n’est dit (F01-R12)'
	},
	gere_par_lot: { type: 'booleen', description: 'Géré par lot (vrai par défaut)' },
	ref_zandoly: { type: 'texte', longueurMax: 60, description: 'Ancienne référence Zandoly' },
	ref_socleo: { type: 'texte', longueurMax: 60, description: 'Ancienne référence Socleo' },
	ref_otf: { type: 'texte', longueurMax: 60, description: 'Référence Ouvre ta ferme' }
} as const;

async function lireProduit(ex: Parameters<typeof listerProduits>[0], idProduit: string) {
	const [p] = await listerProduits(ex, { id: idProduit });
	if (!p) throw new Introuvable('produit');
	return versProduit(p);
}

export const produitsLister = definirAction({
	nom: 'produits.lister',
	description:
		'Liste des produits vendus, rangés par famille et produit planifiable, avec leur conditionnement, débouché et type de caisse.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		tout,
		produit_planifiable_id: { type: 'uuid', description: 'Seulement ce produit planifiable' }
	},
	exemple: {},
	executer: async ({ ex }, p) =>
		(
			await listerProduits(ex, { tout: p.tout, produitPlanifiableId: p.produit_planifiable_id })
		).map(versProduit)
});

export const produitsLire = definirAction({
	nom: 'produits.lire',
	description: 'Fiche d’un produit, même désactivé.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { id },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex }, p) => lireProduit(ex, p.id)
});

export const produitsCreer = definirAction({
	nom: 'produits.creer',
	description:
		'Crée un produit vendu : un produit planifiable dans un conditionnement, éventuellement réservé à un débouché. Refusé s’il existe déjà, avec la fiche existante.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		...champsProduit,
		produit_planifiable_id: { ...champsProduit.produit_planifiable_id, obligatoire: true },
		conditionnement_id: { ...champsProduit.conditionnement_id, obligatoire: true },
		libelle: { ...champsProduit.libelle, obligatoire: true }
	},
	exemple: {
		produit_planifiable_id: UUID_EXEMPLE,
		conditionnement_id: UUID_EXEMPLE,
		libelle: 'Carotte, colis 10 kg',
		unite_stock: 'kg',
		poids_colis_grammes: 10000
	},
	executer: async ({ ex, contexte }, p) => {
		const cree = await produits.creer(ex, contexte, {
			produitPlanifiableId: p.produit_planifiable_id,
			conditionnementId: p.conditionnement_id,
			deboucheId: p.debouche_id,
			libelle: p.libelle.trim(),
			uniteStock: p.unite_stock,
			poidsColisGrammes: p.poids_colis_grammes,
			emballageId: p.emballage_id,
			caisseAPreciser: p.caisse_a_preciser,
			conservationJours: p.conservation_jours,
			zoneDefautId: p.zone_defaut_id,
			gereParLot: p.gere_par_lot,
			...refsProduit({ refZandoly: p.ref_zandoly, refSocleo: p.ref_socleo, refOtf: p.ref_otf })
		});
		return lireProduit(ex, cree.id);
	}
});

export const produitsModifier = definirAction({
	nom: 'produits.modifier',
	description: 'Modifie la fiche d’un produit.' + DESCRIPTION_MODIFIER,
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id, version, ...champsProduit },
	exemple: { id: UUID_EXEMPLE, version: 1, caisse_a_preciser: false, emballage_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte }, p) => {
		await produits.modifier(ex, contexte, p.id, p.version, {
			produitPlanifiableId: p.produit_planifiable_id,
			conditionnementId: p.conditionnement_id,
			deboucheId: p.debouche_id,
			libelle: p.libelle?.trim(),
			uniteStock: p.unite_stock,
			poidsColisGrammes: p.poids_colis_grammes,
			emballageId: p.emballage_id,
			// Choisir un type de caisse lève « caisse à préciser » (E-06).
			caisseAPreciser: p.emballage_id ? false : p.caisse_a_preciser,
			conservationJours: p.conservation_jours,
			zoneDefautId: p.zone_defaut_id,
			gereParLot: p.gere_par_lot,
			...refsProduit({ refZandoly: p.ref_zandoly, refSocleo: p.ref_socleo, refOtf: p.ref_otf })
		});
		return lireProduit(ex, p.id);
	}
});

export const produitsDesactiver = definirAction({
	nom: 'produits.desactiver',
	description:
		'Désactive un produit : il sort des listes de saisie mais reste lisible dans l’historique et peut être réactivé (F01-R07).',
	niveau: 3,
	ecriture: true,
	retrait: true,
	roles: ['coordination'],
	parametres: { id, version },
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte }, p) => {
		await produits.modifier(
			ex,
			contexte,
			p.id,
			p.version,
			{ actif: false },
			{ action: 'archivage' }
		);
		return lireProduit(ex, p.id);
	}
});

export const produitsReactiver = definirAction({
	nom: 'produits.reactiver',
	description:
		'Réactive un produit désactivé (par exemple en début de saison). Refusé si un produit actif identique existe.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id, version },
	exemple: { id: UUID_EXEMPLE, version: 3 },
	executer: async ({ ex, contexte }, p) => {
		await produits.modifier(
			ex,
			contexte,
			p.id,
			p.version,
			{ actif: true },
			{ action: 'desarchivage' }
		);
		return lireProduit(ex, p.id);
	}
});

export const produitsImporter = definirAction({
	nom: 'produits.importer',
	description:
		'Importe une liste de produits depuis un tableau CSV (colonnes : produit_planifiable, libelle, conditionnement, et au choix debouche, unite_stock, poids_colis_kg, caisse, zone, conservation_jours, ref_zandoly, ref_socleo, ref_otf). Toujours en simulation d’abord : la simulation dit ce qui serait créé et les cas à trancher, et donne une empreinte ; l’import réel exige cette empreinte, pour le même fichier. Rien n’est créé pour une ligne à trancher.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination', 'administration'],
	parametres: {
		csv: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 2_000_000,
			description: 'Contenu du fichier CSV (séparateur « ; » ou « , »), avec sa ligne d’en-tête'
		},
		empreinte: {
			type: 'texte',
			longueurMax: 64,
			description:
				'Empreinte rendue par la simulation du même fichier (obligatoire hors simulation)'
		}
	},
	exemple: {
		csv: 'produit_planifiable;libelle;conditionnement;poids_colis_kg;caisse\nCarotte;Carotte, colis 10 kg;colis 10 kg;10;PH'
	},
	executer: async ({ ex, contexte, simulation }, p) => {
		// Fins de ligne ramenées à une seule forme : un formulaire web les change en route.
		const csv = p.csv.replace(/\r\n?/g, '\n');
		const attendue = empreinte({ csv });
		if (!simulation && p.empreinte !== attendue) {
			throw new RegleNonRespectee(
				'faites d’abord la simulation de ce fichier, puis relancez avec l’empreinte qu’elle donne'
			);
		}
		const bilan = await importerProduits(ex, contexte, csv);
		return { ...bilan, empreinte: attendue };
	}
});
