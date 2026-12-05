// Actions du stock par lot (lot 3.1 ; D-060). Lecture : chacun selon les fermes qu'il voit (F02-R02).
// Écriture directe : la coordination seule, au niveau 3 (valider). Le bâtiment passe par une requête (lot 3.2).
import { RegleNonRespectee } from '../../base/objets';
import { ORIGINES_LOT, TYPES_STOCK } from '../../base/schema';
import {
	creerLot,
	enregistrerMouvement,
	listerLots,
	niveauParProduit,
	tracerLot,
	transferer
} from '../../stock/stock';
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
		'Retrouve un lot par son numéro (« L-26-00001 ») ou son identifiant : sa ferme, son produit, son entrée, tous ses mouvements avec leur auteur et leur motif, et son historique.',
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
			description: 'Courte durée (par défaut), longue conservation, achat-revente ou transit'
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
		'Enregistre une sortie, une perte, un retour à la ferme ou une correction sur un lot. Rien ne s’efface : une erreur se corrige par une correction en sens inverse. Le niveau du lot ne peut jamais devenir négatif, ni à la date du mouvement ni après.',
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
		return versApi(
			await enregistrerMouvement(
				ex,
				contexte,
				{
					lotId: p.lot_id,
					type: p.type,
					quantite: p.type === 'correction' ? p.quantite : -p.quantite,
					poidsGrammes: p.poids_grammes,
					prendEffetLe: p.prend_effet_le ?? instant,
					motif: p.motif
				},
				instant
			)
		);
	}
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
