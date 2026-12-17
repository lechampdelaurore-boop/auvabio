// Actions du stock par lot (lot 3.1 ; D-060). Lecture : chacun selon les fermes qu'il voit (F02-R02).
// Écriture directe : la coordination seule, au niveau 3 (valider). Le bâtiment passe par une requête (lot 3.2).
import { RegleNonRespectee } from '../../base/objets';
import { lireRequete } from '../../requetes/requetes';
import {
	CHARGES_PERTE,
	ETATS_JUSTIFICATIF,
	ORIGINES_LOT,
	TYPES_PHOTO,
	TYPES_STOCK
} from '../../base/schema';
import {
	creerLot,
	enregistrerMouvement,
	listerLots,
	niveauParProduit,
	proposerChargeDuLot,
	tracerLot,
	transferer
} from '../../stock/stock';
import {
	envoyerJustificatif,
	listerJustificatifs,
	modifierJustificatif,
	preparerJustificatif,
	relireJustificatif
} from '../../stock/justificatifs';
import { ajouterPhoto, listerPhotos } from '../../stock/photos';
import { calendrierDesReleves } from '../../stock/calendrier-releve';
import { etiquettesDesLots, ETIQUETTES_MAX } from '../../stock/etiquettes';
// Enregistre le type de requête « relevé de stock » (lot 3.2).
import '../../stock/releve';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const a = {
	type: 'instant',
	description:
		'Instant voulu (par défaut : maintenant) ; une date passée donne le niveau de ce moment-là'
} as const;
const prendEffetLe = {
	type: 'instant',
	description: 'Moment où le mouvement a eu lieu (par défaut : maintenant ; jamais dans le futur)'
} as const;

/** Date du jour civil, « AAAA-MM-JJ ». */
function lireJour(valeur: string | undefined, nom: string) {
	if (valeur === undefined) return undefined;
	const jour = valeur.trim();
	if (!/^\d{4}-\d{2}-\d{2}$/.test(jour) || Number.isNaN(Date.parse(`${jour}T00:00:00Z`))) {
		throw new RegleNonRespectee(`« ${nom} » : une date AAAA-MM-JJ est attendue`);
	}
	return jour;
}

export const stockLotsLister = definirAction({
	nom: 'stock.lots.lister',
	description:
		'Liste des lots en stock avec leur niveau (en colis) à l’instant voulu, aujourd’hui compris. Les lots vides restent dans la liste, sauf si l’on demande de les masquer. Une ferme ne voit que ses propres lots.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		a,
		masquer_vides: { type: 'booleen', description: 'Vrai : masquer les lots à zéro colis' },
		produit_id: { type: 'uuid', description: 'Seulement ce produit' },
		ferme_id: { type: 'uuid', description: 'Seulement cette ferme' },
		zone_id: { type: 'uuid', description: 'Seulement cette zone' }
	},
	exemple: { masquer_vides: true },
	executer: async ({ ex, appelant, instant }, p) =>
		(
			await listerLots(ex, appelant.droits, {
				a: p.a ?? instant,
				masquerVides: p.masquer_vides,
				produitId: p.produit_id,
				fermeId: p.ferme_id,
				zoneId: p.zone_id
			})
		).map(versApi)
});

export const stockNiveaux = definirAction({
	nom: 'stock.niveaux',
	description:
		'Niveau total par produit à l’instant voulu, en colis et en grammes (quand le poids par colis est connu).',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { a },
	exemple: {},
	executer: async ({ ex, appelant, instant }, p) =>
		(await niveauParProduit(ex, appelant.droits, p.a ?? instant)).map(versApi)
});

export const stockLotsTracer = definirAction({
	nom: 'stock.lots.tracer',
	description:
		'Retrouve un lot par son numéro (« L-26-00001 ») ou son identifiant : sa ferme, son produit, son entrée, tous ses mouvements avec leur auteur et leur motif, qui porte chacune de ses pertes (règle des 15 jours) et son historique.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		lot: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 60,
			description: 'Numéro ou identifiant du lot'
		}
	},
	exemple: { lot: 'L-26-00001' },
	executer: async ({ ex, appelant, instant }, p) => {
		const t = await tracerLot(ex, appelant.droits, p.lot, instant);
		return {
			lot: versApi(t.lot),
			mouvements: t.mouvements.map(versApi),
			charges: t.charges.map(versApi),
			photos: (await listerPhotos(ex, { lotId: t.lot.id })).map(versApi),
			historique: t.historique.map(versApi)
		};
	}
});

export const stockLotsCreer = definirAction({
	nom: 'stock.lots.creer',
	description:
		'Fait entrer un lot au stock : produit, ferme d’origine (obligatoire, jamais une ferme sortie), nombre de colis. La zone par défaut du produit est proposée. Le numéro de lot est donné par le logiciel.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		produit_id: { type: 'uuid', obligatoire: true, description: 'Produit' },
		ferme_id: { type: 'uuid', obligatoire: true, description: 'Ferme d’origine' },
		quantite: { type: 'entier', obligatoire: true, min: 1, description: 'Nombre de colis' },
		poids_grammes: {
			type: 'entier',
			min: 0,
			description: 'Poids total, en grammes, s’il a été pesé'
		},
		type_stock: {
			type: 'liste',
			valeurs: TYPES_STOCK,
			description:
				'Courte durée (par défaut), longue conservation, achat-revente, dépôt-vente (produits transformés de fermes adhérentes) ou transit'
		},
		origine: {
			type: 'liste',
			valeurs: ORIGINES_LOT.filter((o) => o !== 'trouve_au_releve'),
			description: 'D’où vient le lot (par défaut : saisie directe)'
		},
		zone_id: { type: 'uuid', description: 'Zone (par défaut : celle du produit)' },
		limite_le: { type: 'texte', longueurMax: 10, description: 'DLC ou DDM, AAAA-MM-JJ' },
		campagne: { type: 'texte', longueurMax: 40, description: 'Campagne (longue conservation)' },
		palox: { type: 'entier', min: 0, description: 'Nombre de palox (longue conservation)' },
		commentaire: { type: 'texte', longueurMax: 2000, description: 'Commentaire libre' },
		prend_effet_le: prendEffetLe
	},
	exemple: { produit_id: UUID_EXEMPLE, ferme_id: UUID_EXEMPLE, quantite: 10 },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(
			await creerLot(
				ex,
				contexte,
				{
					produitId: p.produit_id,
					fermeId: p.ferme_id,
					quantite: p.quantite,
					poidsGrammes: p.poids_grammes,
					typeStock: p.type_stock,
					origine: p.origine,
					zoneId: p.zone_id,
					limiteLe: lireJour(p.limite_le, 'limite_le'),
					campagne: p.campagne?.trim() || undefined,
					palox: p.palox,
					commentaire: p.commentaire,
					prendEffetLe: p.prend_effet_le
				},
				instant
			)
		)
});

/** Mouvements saisis directement ; l'entrée passe par la création du lot, le recalage par un relevé validé. */
const MOUVEMENTS_DIRECTS = ['sortie', 'perte', 'retour_ferme', 'correction'] as const;

export const stockMouvementsEnregistrer = definirAction({
	nom: 'stock.mouvements.enregistrer',
	description:
		'Enregistre une sortie, une perte, un retour à la ferme ou une correction sur un lot. Rien ne s’efface : une erreur se corrige par une correction en sens inverse. Le niveau du lot ne peut jamais devenir négatif, ni à la date du mouvement ni après. Une perte (y compris déclassement ou non-conformité) d’un lot de courte durée suit la règle des 15 jours : lisez la proposition avec « stock.pertes.proposer_charge », puis donnez « charge » pour la confirmer, ou l’autre valeur avec « motif_charge » pour la changer.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		lot_id: { type: 'uuid', obligatoire: true, description: 'Lot' },
		type: {
			type: 'liste',
			valeurs: MOUVEMENTS_DIRECTS,
			obligatoire: true,
			description: 'Sortie, perte, retour à la ferme ou correction'
		},
		quantite: {
			type: 'entier',
			obligatoire: true,
			description:
				'Colis : positif pour une sortie, une perte ou un retour (le signe est mis par le logiciel) ; signé pour une correction'
		},
		poids_grammes: { type: 'entier', min: 0, description: 'Poids, en grammes' },
		motif: {
			type: 'texte',
			longueurMax: 500,
			description: 'Motif (obligatoire pour une perte ou une correction)'
		},
		charge: {
			type: 'liste',
			valeurs: CHARGES_PERTE,
			description:
				'Perte d’un lot de courte durée : qui la porte (obligatoire). Moins de 15 jours depuis l’entrée : la ferme, colis non payés, 7 jours pour les récupérer ; 15 jours ou plus : l’association, colis payés'
		},
		motif_charge: {
			type: 'texte',
			longueurMax: 500,
			description: 'Obligatoire si « charge » n’est pas la proposition du Cageot : pourquoi'
		},
		prend_effet_le: prendEffetLe
	},
	exemple: { lot_id: UUID_EXEMPLE, type: 'sortie', quantite: 4, motif: 'expédition' },
	executer: async ({ ex, contexte, instant }, p) => {
		if (p.quantite === 0) throw new RegleNonRespectee('un mouvement porte sur au moins un colis');
		if (p.type !== 'correction' && p.quantite < 0) {
			throw new RegleNonRespectee('donnez un nombre de colis positif : le logiciel met le signe');
		}
		if ((p.type === 'perte' || p.type === 'correction') && !p.motif?.trim()) {
			throw new RegleNonRespectee('un motif est obligatoire pour une perte ou une correction');
		}
		const m = await enregistrerMouvement(
			ex,
			contexte,
			{
				lotId: p.lot_id,
				type: p.type,
				quantite: p.type === 'correction' ? p.quantite : -p.quantite,
				poidsGrammes: p.poids_grammes,
				prendEffetLe: p.prend_effet_le ?? instant,
				motif: p.motif,
				...(p.charge || p.motif_charge
					? { charge: { retenue: p.charge, motif: p.motif_charge } }
					: {})
			},
			instant
		);
		return { ...versApi(m), charge: m.charge ? versApi(m.charge) : null };
	}
});

export const stockPertesProposerCharge = definirAction({
	nom: 'stock.pertes.proposer_charge',
	description:
		'Règle des 15 jours (pense-bête des fermes) : ce que Le Cageot propose pour une perte, un déclassement ou une non-conformité d’un lot à l’instant voulu, sans rien écrire. Lot de courte durée de moins de 15 jours depuis son entrée : à la charge de la ferme, colis non payés, 7 jours pour les récupérer ; 15 jours ou plus : à la charge de l’association, colis payés. Les autres types de stock ne suivent pas la règle.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		lot: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 60,
			description: 'Numéro ou identifiant du lot'
		},
		le: {
			type: 'instant',
			description: 'Moment de la perte (par défaut : maintenant)'
		}
	},
	exemple: { lot: 'L-26-00001' },
	executer: async ({ ex, appelant, instant }, p) =>
		proposerChargeDuLot(ex, appelant.droits, p.lot, p.le ?? instant)
});

export const stockTransferer = definirAction({
	nom: 'stock.transferer',
	description:
		'Change un lot de zone (par exemple de la chambre chaude à l’entrepôt). Le niveau ne change pas ; le transfert est tracé.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		lot_id: { type: 'uuid', obligatoire: true, description: 'Lot' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue du lot' },
		zone_id: { type: 'uuid', obligatoire: true, description: 'Zone d’arrivée' }
	},
	exemple: { lot_id: UUID_EXEMPLE, version: 1, zone_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(await transferer(ex, contexte, p.lot_id, p.version, p.zone_id, instant))
});

export const stockPhotosAjouter = definirAction({
	nom: 'stock.photos.ajouter',
	description:
		'Joint une photo (JPEG, PNG ou WebP, réduite à 300 Ko au plus par le téléphone, en base 64) à une ligne de relevé ou à un lot. Elle suit le lot (E-27). La « cle_appareil » évite un doublon si l’envoi est rejoué.',
	niveau: 2,
	ecriture: true,
	roles: ['batiment', 'coordination'],
	parametres: {
		ligne_id: { type: 'uuid', description: 'Ligne du relevé' },
		lot_id: { type: 'uuid', description: 'Lot' },
		contenu: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 420_000,
			description: 'Photo en base 64'
		},
		type_mime: { type: 'liste', valeurs: TYPES_PHOTO, description: 'Format annoncé' },
		prise_le: { type: 'instant', description: 'Moment de la prise de vue' },
		cle_appareil: {
			type: 'texte',
			longueurMax: 200,
			description: 'Clé unique tirée par l’appareil'
		}
	},
	exemple: {
		ligne_id: UUID_EXEMPLE,
		contenu: '/9j/4AAQSkZJRg…',
		cle_appareil: 'telephone-2c9f-photo-1'
	},
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		versApi(
			await ajouterPhoto(
				ex,
				contexte,
				appelant.droits,
				{
					ligneId: p.ligne_id,
					lotId: p.lot_id,
					contenu: p.contenu,
					typeMime: p.type_mime,
					priseLe: p.prise_le,
					cleAppareil: p.cle_appareil
				},
				instant
			)
		)
});

export const stockPhotosLister = definirAction({
	nom: 'stock.photos.lister',
	description:
		'Photos d’un lot ou d’une requête (sans leur contenu) ; chacune se lit à l’adresse /photos/<id>, pour qui a le droit de voir le lot ou la requête.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		lot_id: { type: 'uuid', description: 'Lot' },
		requete_id: { type: 'uuid', description: 'Requête (relevé)' }
	},
	exemple: { lot_id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, contexte, instant }, p) => {
		if (!p.lot_id === !p.requete_id) {
			throw new RegleNonRespectee('donnez soit « lot_id », soit « requete_id »');
		}
		if (p.lot_id) {
			// Même visibilité que le lot lui-même (une ferme : ses lots seulement).
			await tracerLot(ex, appelant.droits, p.lot_id, instant);
			return (await listerPhotos(ex, { lotId: p.lot_id })).map(versApi);
		}
		const q = await lireRequete(ex, contexte, appelant.droits, p.requete_id ?? '', instant);
		return (await listerPhotos(ex, { ligneIds: q.lignes.map((l) => l.id) })).map(versApi);
	}
});

const justificatif = { type: 'uuid', obligatoire: true, description: 'Justificatif' } as const;
const versionJustificatif = {
	type: 'entier',
	obligatoire: true,
	min: 1,
	description: 'Version lue'
} as const;

export const stockJustificatifsPreparer = definirAction({
	nom: 'stock.justificatifs.preparer',
	description:
		'Prépare en brouillon le justificatif d’une perte pour la ferme : lot, produit, attendu, compté, perte en colis et en kilos, constat, photos. Rien ne part : il faut le relire, puis l’envoyer dans l’écran.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		mouvement_id: { type: 'uuid', obligatoire: true, description: 'Mouvement de perte' }
	},
	exemple: { mouvement_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte }, p) =>
		versApi(await preparerJustificatif(ex, contexte, p.mouvement_id))
});

export const stockJustificatifsModifier = definirAction({
	nom: 'stock.justificatifs.modifier',
	description:
		'Corrige le texte d’un justificatif non envoyé ; il redevient un brouillon à relire.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: justificatif,
		version: versionJustificatif,
		texte: { type: 'texte', obligatoire: true, longueurMax: 4000, description: 'Texte' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, texte: 'Justificatif de perte…' },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(await modifierJustificatif(ex, contexte, p.id, p.version, p.texte, instant))
});

export const stockJustificatifsRelire = definirAction({
	nom: 'stock.justificatifs.relire',
	description: 'Marque le justificatif comme relu : il peut alors être envoyé.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id: justificatif, version: versionJustificatif },
	exemple: { id: UUID_EXEMPLE, version: 1 },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(await relireJustificatif(ex, contexte, p.id, p.version, instant))
});

export const stockJustificatifsEnvoyer = definirAction({
	nom: 'stock.justificatifs.envoyer',
	description:
		'Envoie à la ferme un justificatif relu : il paraît dans son espace. Action à fort enjeu (niveau 4) : jamais par un assistant.',
	niveau: 4,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id: justificatif, version: versionJustificatif },
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(await envoyerJustificatif(ex, contexte, p.id, p.version, instant))
});

export const stockJustificatifsLister = definirAction({
	nom: 'stock.justificatifs.lister',
	description:
		'Justificatifs de perte : tous pour la coordination, le bureau et l’administration ; pour une ferme, ceux qui lui ont été envoyés.',
	niveau: 1,
	ecriture: false,
	roles: ['ferme', 'coordination', 'bureau', 'administration'],
	parametres: {
		lot_id: { type: 'uuid', description: 'Seulement ce lot' },
		etat: { type: 'liste', valeurs: ETATS_JUSTIFICATIF, description: 'Seulement cet état' }
	},
	exemple: {},
	executer: async ({ ex, appelant }, p) =>
		(await listerJustificatifs(ex, appelant.droits, { lotId: p.lot_id, etat: p.etat })).map(versApi)
});

export const stockRelevesCalendrier = definirAction({
	nom: 'stock.releves.calendrier',
	description:
		'Calendrier des relevés du stock (lot 9) : si aujourd’hui est un jour de relevé, le prochain jour de relevé, et pour chaque zone active qui a du stock, dans l’ordre de relevé : son dernier relevé envoyé (quand, par qui, état), « à relever aujourd’hui », « relevée aujourd’hui », jours depuis le dernier relevé, « en retard » (plus de N jours, réglage, ou jamais relevée). Lecture seule.',
	niveau: 1,
	ecriture: false,
	roles: ['batiment', 'coordination', 'bureau'],
	parametres: {},
	exemple: {},
	executer: async ({ ex, instant }) => calendrierDesReleves(ex, instant)
});

export const stockLotsEtiquettes = definirAction({
	nom: 'stock.lots.etiquettes',
	description: `Étiquettes de lot à imprimer (10 × 6 cm) : pour les numéros donnés (un lot vide compris), ou à défaut pour tous les lots non vides, d’un type au besoin ; au plus ${ETIQUETTES_MAX}. Chaque étiquette donne le produit, le conditionnement et la caisse, la ferme, l’entrée, la DLC, la zone, le type et les barres du code-barres Code 128 du numéro (« 1 » barre, « 0 » espace) ; avec le format d’impression en vigueur (a4 ou rouleau).`,
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		lots: {
			type: 'json',
			description: `Liste de numéros de lot (« L-26-00001 »), au plus ${ETIQUETTES_MAX}`
		},
		type_stock: {
			type: 'liste',
			valeurs: TYPES_STOCK,
			description: 'Sans numéros : seulement ce type'
		},
		a
	},
	exemple: { lots: ['L-26-00001'] },
	executer: async ({ ex, appelant, instant }, p) => {
		if (
			p.lots !== undefined &&
			(!Array.isArray(p.lots) ||
				p.lots.some((n: unknown) => typeof n !== 'string' || n.length > 30))
		) {
			throw new RegleNonRespectee('« lots » : une liste de numéros de lot est attendue');
		}
		const r = await etiquettesDesLots(
			ex,
			appelant.droits,
			{ numeros: p.lots as string[] | undefined, typeStock: p.type_stock },
			p.a ?? instant
		);
		return { format: r.format, etiquettes: r.etiquettes.map(versApi) };
	}
});
