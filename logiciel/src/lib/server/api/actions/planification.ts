// Actions de la planification par lots (lot 6.2 ; modèle des données § 14.3 ; D-123). Lectures : niveau 1 ;
// demander, retirer, signaler un aléa (ferme), ventes estimées, lots, parts, positionnement, « pris en
// compte » (coordination) : niveau 2 ; créer une campagne, répondre aux demandes : niveau 3.
import { RegleNonRespectee } from '../../base/objets';
import { fermeVisee } from '../../offres/offres';
import {
	aleaPrisEnCompte,
	changerPart,
	changerPositionnement,
	creerCampagne,
	creerLot,
	demanderLot,
	estimerVentes,
	lireCampagne,
	listerCampagnes,
	modifierLot,
	planificationDeLaFerme,
	repondreAuxDemandes,
	retirerDemande,
	signalerAlea
} from '../../planification/planification';
import { definirAction } from '../action';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const LECTEURS = ['coordination', 'bureau', 'ferme'] as const;

const campagne_id = { type: 'uuid', obligatoire: true, description: 'Campagne' } as const;
const lot_id = { type: 'uuid', obligatoire: true, description: 'Lot de planification' } as const;
const version = { type: 'entier', min: 1, obligatoire: true, description: 'Version vue' } as const;
const mois = (description: string) => ({ type: 'entier', description }) as const;

function quantites(valeur: unknown) {
	if (!Array.isArray(valeur) || valeur.some((v) => typeof v !== 'number'))
		throw new RegleNonRespectee('« quantites » : une liste de douze nombres, de mai à avril');
	return valeur as number[];
}

export const planificationCampagnes = definirAction({
	nom: 'planification.campagnes',
	description:
		'Campagnes de planification (de mai à avril, « 2027-2028 »), avec la campagne en cours et la campagne à venir, et si le positionnement des fermes est ouvert.',
	niveau: 1,
	ecriture: false,
	roles: [...LECTEURS],
	parametres: {},
	exemple: {},
	executer: async ({ ex, instant }) => listerCampagnes(ex, instant)
});

export const planificationLire = definirAction({
	nom: 'planification.lire',
	description:
		'Une campagne de planification par lots. Coordination et bureau : par produit planifiable, ventes estimées, lots et attribué par mois (mois surlignés quand les lots dépassent les ventes estimées), fermes sans disponibilité ; lots avec parts et demandes ; aléas ; planification calculée de chaque ferme. Ferme : les lots quand le positionnement est ouvert (sinon ceux où elle a une part ou une demande), ses parts, ses demandes, le nombre d’autres demandes (jamais le nom des autres fermes), ses aléas et sa planification. Quantités en kg ou en pièces, équivalent en colis quand le produit a un conditionnement de référence.',
	niveau: 1,
	ecriture: false,
	roles: [...LECTEURS],
	parametres: { campagne_id },
	exemple: { campagne_id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, instant }, p) =>
		lireCampagne(ex, appelant.droits, p.campagne_id, instant)
});

export const planificationMaPlanification = definirAction({
	nom: 'planification.ma_planification',
	description:
		'Planification d’une ferme pour une campagne, calculée à partir de ses parts de lots (jamais saisie) : par produit planifiable et par débouché, douze mois de mai à avril, total, équivalent en colis et lots d’origine. Lecture seule. Une ferme lit la sienne ; coordination et bureau, celle de la ferme donnée.',
	niveau: 1,
	ecriture: false,
	roles: [...LECTEURS],
	parametres: {
		campagne_id,
		ferme_id: {
			type: 'uuid',
			description: 'Ferme ; facultatif pour une personne qui n’a qu’une ferme'
		}
	},
	exemple: { campagne_id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, instant }, p) =>
		planificationDeLaFerme(ex, p.campagne_id, fermeVisee(appelant.droits, p.ferme_id), instant)
});

export const planificationCreerCampagne = definirAction({
	nom: 'planification.creer_campagne',
	description:
		'Crée la campagne de planification d’une année de départ (2027 : de mai 2027 à avril 2028), positionnement fermé. Une seule par année.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		annee: {
			type: 'entier',
			obligatoire: true,
			description: 'Année de départ (2027 pour 2027-2028)'
		}
	},
	exemple: { annee: 2027 },
	executer: async ({ ex, contexte, instant }, p) => creerCampagne(ex, contexte, p.annee, instant)
});

export const planificationPositionnement = definirAction({
	nom: 'planification.positionnement',
	description:
		'Ouvre ou ferme le positionnement des fermes sur les lots d’une campagne (en général en septembre). Ouvert : les fermes voient les lots et peuvent en demander. Aucun message n’est envoyé hors de l’outil.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		campagne_id,
		version,
		ouvert: { type: 'booleen', obligatoire: true, description: 'Vrai : ouvrir ; faux : fermer' }
	},
	exemple: { campagne_id: UUID_EXEMPLE, version: 1, ouvert: true },
	executer: async ({ ex, contexte, instant }, p) =>
		changerPositionnement(
			ex,
			contexte,
			{ campagneId: p.campagne_id, version: p.version, ouvert: p.ouvert },
			instant
		)
});

export const planificationEstimer = definirAction({
	nom: 'planification.estimer',
	description:
		'Ventes estimées d’un produit planifiable pour une campagne : douze quantités entières (0 ou plus), de mai à avril, dans l’unité du produit. Remplace les précédentes (donner alors la version vue). Les ventes de l’an passé sont dans l’outil de vente : rien n’est calculé à leur place.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		campagne_id,
		produit_planifiable_id: { type: 'uuid', obligatoire: true, description: 'Produit planifiable' },
		quantites: { type: 'json', obligatoire: true, description: 'Douze nombres, de mai à avril' },
		version: { type: 'entier', min: 1, description: 'Version vue des ventes estimées déjà tapées' }
	},
	exemple: {
		campagne_id: UUID_EXEMPLE,
		produit_planifiable_id: UUID_EXEMPLE,
		quantites: [0, 0, 0, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 0]
	},
	executer: async ({ ex, contexte, instant }, p) =>
		estimerVentes(
			ex,
			contexte,
			{
				campagneId: p.campagne_id,
				produitPlanifiableId: p.produit_planifiable_id,
				quantites: quantites(p.quantites),
				version: p.version
			},
			instant
		)
});

export const planificationCreerLot = definirAction({
	nom: 'planification.creer_lot',
	description:
		'Crée un lot fixé par le conseil d’administration : produit planifiable actif, débouché (rien : tous débouchés), quantité par mois (de 1 à 1 000 000, dans l’unité du produit) et période (mois 1 = mai … 12 = avril). Numéroté dans la campagne. Pour dupliquer un lot, le recréer avec les mêmes valeurs.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		campagne_id,
		produit_planifiable_id: { type: 'uuid', obligatoire: true, description: 'Produit planifiable' },
		debouche_id: { type: 'uuid', description: 'Débouché ; rien : tous débouchés' },
		quantite_mois: { type: 'entier', obligatoire: true, description: 'Quantité par mois' },
		mois_debut: { ...mois('Premier mois (1 = mai … 12 = avril)'), obligatoire: true },
		mois_fin: { ...mois('Dernier mois (1 = mai … 12 = avril)'), obligatoire: true }
	},
	exemple: {
		campagne_id: UUID_EXEMPLE,
		produit_planifiable_id: UUID_EXEMPLE,
		quantite_mois: 600,
		mois_debut: 4,
		mois_fin: 11
	},
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		creerLot(
			ex,
			contexte,
			appelant.droits,
			{
				campagneId: p.campagne_id,
				produitPlanifiableId: p.produit_planifiable_id,
				deboucheId: p.debouche_id ?? null,
				quantiteMois: p.quantite_mois,
				moisDebut: p.mois_debut,
				moisFin: p.mois_fin
			},
			instant
		)
});

export const planificationModifierLot = definirAction({
	nom: 'planification.modifier_lot',
	description:
		'Change un lot (version vue) : quantité par mois, mois de début ou de fin, débouché (ou tous débouchés), ou le supprime (« supprime ») ou le remet (« actif »). Jamais effacé ; tout est tracé. La planification des fermes qui en ont une part change aussitôt.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		lot_id,
		version,
		quantite_mois: { type: 'entier', description: 'Quantité par mois' },
		mois_debut: mois('Premier mois (1 = mai … 12 = avril)'),
		mois_fin: mois('Dernier mois (1 = mai … 12 = avril)'),
		debouche_id: { type: 'uuid', description: 'Nouveau débouché' },
		tous_debouches: { type: 'booleen', description: 'Vrai : le lot vaut pour tous les débouchés' },
		etat: {
			type: 'liste',
			valeurs: ['actif', 'supprime'] as const,
			description: 'supprime : retirer le lot ; actif : le remettre'
		}
	},
	exemple: { lot_id: UUID_EXEMPLE, version: 1, quantite_mois: 400 },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		modifierLot(
			ex,
			contexte,
			appelant.droits,
			{
				lotId: p.lot_id,
				version: p.version,
				quantiteMois: p.quantite_mois,
				moisDebut: p.mois_debut,
				moisFin: p.mois_fin,
				deboucheId: p.tous_debouches ? null : p.debouche_id,
				etat: p.etat
			},
			instant
		)
});

export const planificationChangerPart = definirAction({
	nom: 'planification.changer_part',
	description:
		'Réunion plénière : donne, change ou retire (0) la part d’une ferme active dans un lot, en pour cent (25, 50, 75 ou 100 à l’écran ; de 0 à 100 ici), avec la version du lot vue. Enregistré tout de suite. Une somme des parts au-dessus de 100 % est signalée (« plus_que_le_lot »), jamais bloquée : la réunion tranche.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		lot_id,
		version,
		ferme_id: { type: 'uuid', obligatoire: true, description: 'Ferme' },
		part: { type: 'entier', obligatoire: true, description: 'Part en pour cent (0 : retirer)' }
	},
	exemple: { lot_id: UUID_EXEMPLE, version: 1, ferme_id: UUID_EXEMPLE, part: 50 },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		changerPart(
			ex,
			contexte,
			appelant.droits,
			{ lotId: p.lot_id, version: p.version, fermeId: p.ferme_id, part: p.part },
			instant
		)
});

export const planificationDemander = definirAction({
	nom: 'planification.demander',
	description:
		'Demande d’une ferme sur un lot, pendant le positionnement : lot entier (100) ou demi-lot (50). Une seule demande en attente par lot ; pas sur un lot où la ferme a déjà une part, ni sur un lot déjà attribué en entier. La coordination la voit aussitôt ; la réunion plénière tranche.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: {
		lot_id,
		ferme_id: {
			type: 'uuid',
			description: 'Ferme ; facultatif pour une personne qui n’a qu’une ferme'
		},
		part: { type: 'entier', obligatoire: true, description: '100 : lot entier ; 50 : demi-lot' }
	},
	exemple: { lot_id: UUID_EXEMPLE, part: 100 },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		demanderLot(
			ex,
			contexte,
			appelant.droits,
			{ lotId: p.lot_id, fermeId: fermeVisee(appelant.droits, p.ferme_id), part: p.part },
			instant
		)
});

export const planificationRetirer = definirAction({
	nom: 'planification.retirer',
	description: 'Retire une demande de lot encore en attente (ferme).',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: { demande_id: { type: 'uuid', obligatoire: true, description: 'Demande de lot' } },
	exemple: { demande_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		retirerDemande(ex, contexte, appelant.droits, p.demande_id, instant)
});

export const planificationRepondre = definirAction({
	nom: 'planification.repondre',
	description:
		'Répond d’un geste à toutes les demandes de lot en attente d’une campagne, d’après les parts : acceptée (avec la part attribuée) si la ferme a une part du lot ; sinon refusée, « Non retenu en réunion plénière. » ou « Lot supprimé en réunion plénière. ». Chaque ferme voit sa réponse ; aucun message n’est envoyé hors de l’outil.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { campagne_id },
	exemple: { campagne_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, instant }, p) =>
		repondreAuxDemandes(ex, contexte, p.campagne_id, instant)
});

export const planificationSignalerAlea = definirAction({
	nom: 'planification.signaler_alea',
	description:
		'Aléa de planification d’une ferme, pour information (la planification ne change pas) : produit planifiable, campagne, débouché (facultatif), moins ou plus que planifié, ampleur en pourcentage (facultative ; 100 au plus en moins), mois à partir duquel (facultatif, 1 = mai), motif parmi climat, maladie, erreur, autre, et un mot. La coordination le voit aussitôt.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme'],
	parametres: {
		campagne_id,
		ferme_id: {
			type: 'uuid',
			description: 'Ferme ; facultatif pour une personne qui n’a qu’une ferme'
		},
		produit_planifiable_id: { type: 'uuid', obligatoire: true, description: 'Produit planifiable' },
		debouche_id: { type: 'uuid', description: 'Débouché (facultatif)' },
		sens: {
			type: 'liste',
			valeurs: ['moins', 'plus'] as const,
			obligatoire: true,
			description: 'moins ou plus que planifié'
		},
		pourcentage: { type: 'entier', description: 'Ampleur estimée, en pour cent' },
		mois: mois('À partir de ce mois (1 = mai … 12 = avril)'),
		motif: {
			type: 'texte',
			longueurMax: 20,
			description: 'climat, maladie, erreur ou autre'
		},
		mot: { type: 'texte', longueurMax: 500, description: 'Un mot pour la coordination' }
	},
	exemple: {
		campagne_id: UUID_EXEMPLE,
		produit_planifiable_id: UUID_EXEMPLE,
		sens: 'moins',
		pourcentage: 25,
		mois: 7,
		motif: 'maladie'
	},
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		signalerAlea(
			ex,
			contexte,
			appelant.droits,
			{
				campagneId: p.campagne_id,
				fermeId: fermeVisee(appelant.droits, p.ferme_id),
				produitPlanifiableId: p.produit_planifiable_id,
				deboucheId: p.debouche_id ?? null,
				sens: p.sens,
				pourcentage: p.pourcentage ?? null,
				mois: p.mois ?? null,
				motif: p.motif,
				mot: p.mot ?? null
			},
			instant
		)
});

export const planificationAleaPrisEnCompte = definirAction({
	nom: 'planification.alea_pris_en_compte',
	description:
		'La coordination marque un aléa de planification « pris en compte » ; la ferme le voit. La planification ne change pas ; si un lot doit bouger, cela se décide avec la ferme.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: { alea_id: { type: 'uuid', obligatoire: true, description: 'Aléa' } },
	exemple: { alea_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, instant }, p) =>
		aleaPrisEnCompte(ex, contexte, p.alea_id, instant)
});
