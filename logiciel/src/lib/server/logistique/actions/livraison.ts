// Actions du lot 14.6 : livraison d'un arrêt, réserves, vente à la sauvette, caisses par client, fin de
// tournée (modèle des données § 10.6 à § 10.8 ; F17-R08, R14 à R21 ; F18-R04, R10, R11, R14 ; D-098 à D-103,
// D-107). Chauffeur-livreur (bâtiment) et coordination, niveau 2 ; le stock de caisses se lit aussi par le
// bureau.
import { CATEGORIES_RESERVE, RefusLivraison, verifierCaisses } from '../../../logistique/livraison';
import { definirAction } from '../../api/action';
import { RegleNonRespectee } from '../../base/objets';
import {
	finir,
	lireLivraison,
	noterReserve,
	noterVente,
	nonLivre,
	retirerReserve,
	retirerVente,
	rouvrirLivraison,
	stockDesCaisses,
	validerLivraison
} from '../livraison';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const LIVRENT = ['batiment', 'coordination'] as const;
const tournee = { type: 'uuid', obligatoire: true, description: 'Tournée du jour' } as const;
const arret = {
	type: 'texte',
	obligatoire: true,
	longueurMax: 60,
	description: 'Arrêt client de la tournée'
} as const;
const photo = {
	type: 'texte',
	longueurMax: 420_000,
	description: 'Photo en base 64 (JPEG, PNG ou WebP, 300 Ko au plus)'
} as const;

function caisses(v: unknown, nom: string) {
	try {
		return verifierCaisses(v, nom);
	} catch (e) {
		if (e instanceof RefusLivraison) throw new RegleNonRespectee(e.message);
		throw e;
	}
}

export const livraisonsLire = definirAction({
	nom: 'logistique.livraisons.lire',
	description:
		'Fiche de livraison d’un client de la tournée : produits livrés (colis corrigés à la préparation), réserves et ventes notées, caisses déposées pré-remplies par type (et produits dont le type de caisse est à préciser), stock de caisses du client.',
	niveau: 1,
	ecriture: false,
	roles: LIVRENT,
	parametres: { tournee_id: tournee, arret_id: arret },
	exemple: { tournee_id: UUID_EXEMPLE, arret_id: UUID_EXEMPLE },
	executer: async (ctx, p) => {
		const f = await lireLivraison(ctx, p.tournee_id, p.arret_id);
		return {
			client_ref: f.arret.clientRef,
			etat: f.livraison?.etat ?? 'en_cours',
			lignes: f.lignes.map((l) => ({
				ligne_ref: l.ref,
				produit: l.libelle,
				produit_id: l.produitRef,
				colis: l.colis,
				caisse: l.caisse,
				caisse_a_preciser: l.aPreciser === true
			})),
			reserves: f.reserves.map((r) => ({
				id: r.id,
				ligne_ref: r.ligneRef,
				categorie: r.categorie,
				colis: r.colis,
				repris: r.repris,
				commentaire: r.commentaire,
				etat: r.etat
			})),
			ventes: f.ventes.map((v) => ({
				id: v.id,
				produit_id: v.produitRef,
				ferme_id: v.fermeRef,
				colis: v.colis,
				caisse: v.caisse,
				etat: v.etat
			})),
			caisses_deposees_proposees: f.proposees.deposees,
			caisses_a_preciser: f.proposees.aPreciser.map((x) => ({
				ligne_ref: x.ligneRef,
				produit: x.libelle,
				colis: x.colis
			})),
			stock_caisses: f.stock,
			caisses_deposees: f.livraison?.caissesDeposees ?? null,
			caisses_reprises: f.livraison?.caissesReprises ?? null
		};
	}
});

export const livraisonsReserver = definirAction({
	nom: 'logistique.livraisons.reserver',
	description:
		'Note une réserve du client sur un produit livré (toujours un produit non conforme) : catégorie (manquant, détérioré, défaut de DLC ou DDM, défaut d’agréage, défaut d’étiquetage, autre avec commentaire), colis (au plus ce que la ligne compte, réserves déjà notées déduites), repris dans le camion ou laissé (sans objet pour un manquant), une photo. Elle part en requête à la coordination à la validation de la livraison.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		tournee_id: tournee,
		arret_id: arret,
		ligne_ref: { type: 'uuid', obligatoire: true, description: 'Produit livré (ligne)' },
		categorie: {
			type: 'liste',
			obligatoire: true,
			valeurs: CATEGORIES_RESERVE,
			description: 'Catégorie'
		},
		colis: { type: 'entier', obligatoire: true, min: 1, max: 100_000, description: 'Colis' },
		repris: { type: 'booleen', description: 'Repris dans le camion (vrai) ou laissé (faux)' },
		commentaire: { type: 'texte', longueurMax: 500, description: 'Commentaire' },
		photo
	},
	exemple: {
		tournee_id: UUID_EXEMPLE,
		arret_id: UUID_EXEMPLE,
		ligne_ref: UUID_EXEMPLE,
		categorie: 'deteriore',
		colis: 1,
		repris: true
	},
	executer: async (ctx, p) => {
		const r = await noterReserve(ctx, {
			tourneeId: p.tournee_id,
			arretId: p.arret_id,
			ligneRef: p.ligne_ref,
			categorie: p.categorie,
			colis: p.colis,
			repris: p.repris ?? null,
			commentaire: p.commentaire ?? null,
			photo: p.photo ?? null
		});
		return { id: r.id, categorie: r.categorie, colis: r.colis, repris: r.repris, etat: r.etat };
	}
});

export const livraisonsRetirerReserve = definirAction({
	nom: 'logistique.livraisons.retirer_reserve',
	description: 'Retire une réserve pas encore envoyée.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: { reserve_id: { type: 'uuid', obligatoire: true, description: 'Réserve' } },
	exemple: { reserve_id: UUID_EXEMPLE },
	executer: (ctx, p) => retirerReserve(ctx, p.reserve_id)
});

export const livraisonsVendre = definirAction({
	nom: 'logistique.livraisons.vendre',
	description:
		'Vente à la sauvette : un client accepte des colis en trop ; produit et ferme choisis librement, colis, commentaire. Si le produit n’a pas de type de caisse connu, donner « caisse » (code) ou « sans_caisse ». Part en requête à la coordination, qui l’ajoute à la commande dans l’outil de vente.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		tournee_id: tournee,
		arret_id: arret,
		produit_id: { type: 'uuid', obligatoire: true, description: 'Produit' },
		ferme_id: { type: 'uuid', obligatoire: true, description: 'Ferme' },
		colis: { type: 'entier', obligatoire: true, min: 1, max: 100_000, description: 'Colis' },
		caisse: { type: 'texte', longueurMax: 6, description: 'Code de caisse (GH, PH…)' },
		sans_caisse: { type: 'booleen', description: 'Le produit part sans caisse' },
		commentaire: { type: 'texte', longueurMax: 500, description: 'Commentaire' }
	},
	exemple: {
		tournee_id: UUID_EXEMPLE,
		arret_id: UUID_EXEMPLE,
		produit_id: UUID_EXEMPLE,
		ferme_id: UUID_EXEMPLE,
		colis: 2
	},
	executer: async (ctx, p) => {
		const caisse = p.sans_caisse ? null : p.caisse?.trim().toUpperCase();
		if (caisse !== undefined && caisse !== null && !/^[A-Z0-9]{1,6}$/.test(caisse)) {
			throw new RegleNonRespectee('code de caisse invalide');
		}
		const v = await noterVente(ctx, {
			tourneeId: p.tournee_id,
			arretId: p.arret_id,
			produitRef: p.produit_id,
			fermeRef: p.ferme_id,
			colis: p.colis,
			caisse,
			commentaire: p.commentaire ?? null
		});
		return { id: v.id, colis: v.colis, caisse: v.caisse, etat: v.etat };
	}
});

export const livraisonsRetirerVente = definirAction({
	nom: 'logistique.livraisons.retirer_vente',
	description: 'Retire une vente à la sauvette pas encore envoyée ; « confirmer » est demandé.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		vente_id: { type: 'uuid', obligatoire: true, description: 'Vente' },
		confirmer: { type: 'booleen', description: 'Confirmer le retrait' }
	},
	exemple: { vente_id: UUID_EXEMPLE, confirmer: true },
	executer: (ctx, p) => retirerVente(ctx, p.vente_id, p.confirmer === true)
});

export const livraisonsValider = definirAction({
	nom: 'logistique.livraisons.valider',
	description:
		'Valide la livraison d’un client : réceptionnaire, ou « client_absent » avec la photo du dépôt (obligatoire) ; caisses reprises par code ; caisses déposées pré-remplies (à donner seulement pour les corriger) ; type de caisse des produits « à préciser » (« caisses_precises » : { ligne : code ou null }). Si le compte de caisses du client passerait sous zéro, refuse en le disant, sauf avec « confirmer » : l’écart part alors à la coordination. Réserves et ventes partent en requêtes.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		tournee_id: tournee,
		arret_id: arret,
		receptionnaire: { type: 'texte', longueurMax: 120, description: 'Qui a réceptionné' },
		client_absent: { type: 'booleen', description: 'Client absent (photo du dépôt obligatoire)' },
		photo,
		caisses_reprises: { type: 'json', description: 'Caisses reprises : { "GH": 2 }' },
		caisses_deposees: {
			type: 'json',
			description: 'Caisses déposées, pour corriger la proposition'
		},
		caisses_precises: {
			type: 'json',
			description: 'Type de caisse des produits à préciser : { ligne_ref: "PH" ou null }'
		},
		saisie_differee: {
			type: 'booleen',
			description: 'Livraison faite sur papier, saisie après coup'
		},
		confirmer: { type: 'booleen', description: 'Confirmer un compte de caisses sous zéro' }
	},
	exemple: {
		tournee_id: UUID_EXEMPLE,
		arret_id: UUID_EXEMPLE,
		receptionnaire: 'Le gérant',
		caisses_reprises: { GH: 2 }
	},
	executer: async (ctx, p) => {
		const precises: Record<string, string | null> = {};
		if (p.caisses_precises !== undefined) {
			const v = p.caisses_precises;
			if (!v || typeof v !== 'object' || Array.isArray(v)) {
				throw new RegleNonRespectee('caisses_precises : objet { ligne_ref: code ou null } attendu');
			}
			for (const [ref, code] of Object.entries(v)) {
				if (code !== null && (typeof code !== 'string' || !/^[A-Z0-9]{1,6}$/.test(code))) {
					throw new RegleNonRespectee(`caisses_precises : code invalide pour ${ref}`);
				}
				precises[ref] = code as string | null;
			}
		}
		const r = await validerLivraison(ctx, {
			tourneeId: p.tournee_id,
			arretId: p.arret_id,
			receptionnaire: p.receptionnaire ?? null,
			clientAbsent: p.client_absent === true,
			photo: p.photo ?? null,
			reprises:
				p.caisses_reprises === undefined ? {} : caisses(p.caisses_reprises, 'caisses_reprises'),
			deposees:
				p.caisses_deposees === undefined
					? undefined
					: caisses(p.caisses_deposees, 'caisses_deposees'),
			precises,
			saisieDifferee: p.saisie_differee === true,
			confirmer: p.confirmer === true
		});
		return {
			etat: r.livraison.etat,
			caisses_deposees: r.livraison.caissesDeposees,
			caisses_reprises: r.livraison.caissesReprises,
			reserves_requete: r.reserves_requete,
			ventes_requete: r.ventes_requete,
			ecart_requete: r.ecart_requete,
			comptes_sous_zero: r.negatifs
		};
	}
});

export const livraisonsNonLivre = definirAction({
	nom: 'logistique.livraisons.non_livre',
	description:
		'Note un client « non livré », avec son motif ; « confirmer » rappelle que les colis reviennent à la plateforme.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		tournee_id: tournee,
		arret_id: arret,
		motif: { type: 'texte', obligatoire: true, longueurMax: 300, description: 'Motif' },
		confirmer: { type: 'booleen', description: 'Confirmer' }
	},
	exemple: {
		tournee_id: UUID_EXEMPLE,
		arret_id: UUID_EXEMPLE,
		motif: 'magasin fermé',
		confirmer: true
	},
	executer: async (ctx, p) => {
		const l = await nonLivre(ctx, {
			tourneeId: p.tournee_id,
			arretId: p.arret_id,
			motif: p.motif,
			confirmer: p.confirmer === true
		});
		return { etat: l.etat, motif: l.motifNonLivre };
	}
});

export const livraisonsRouvrir = definirAction({
	nom: 'logistique.livraisons.rouvrir',
	description:
		'Rouvre une livraison validée : ses caisses sont annulées par des mouvements inverses, le client redevient « à livrer » et la fin de tournée est à refaire.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: { tournee_id: tournee, arret_id: arret },
	exemple: { tournee_id: UUID_EXEMPLE, arret_id: UUID_EXEMPLE },
	executer: async (ctx, p) => {
		const l = await rouvrirLivraison(ctx, { tourneeId: p.tournee_id, arretId: p.arret_id });
		return { etat: l.etat };
	}
});

export const caissesClientsLister = definirAction({
	nom: 'logistique.caisses_clients.lister',
	description:
		'Stock de caisses de chaque client, par type (somme des dépôts, reprises et annulations), sur une seule liste ; un compte négatif est montré tel quel.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'batiment', 'bureau'],
	parametres: { clients: { type: 'json', description: 'Références des clients (tous si absent)' } },
	exemple: {},
	executer: async ({ ex }, p) => {
		let clients: string[] | undefined;
		if (p.clients !== undefined) {
			if (!Array.isArray(p.clients) || p.clients.some((c) => typeof c !== 'string')) {
				throw new RegleNonRespectee('clients : liste de références attendue');
			}
			clients = p.clients as string[];
		}
		const stock = await stockDesCaisses(ex, clients);
		return [...stock].map(([client_ref, caisses]) => ({ client_ref, caisses }));
	}
});

export const tourneesFinir = definirAction({
	nom: 'logistique.tournees.finir',
	description:
		'Fin de tournée, quand chaque client est livré ou « non livré » : compteur du camion au retour (obligatoire, pas inférieur au départ, repris du dernier retour du véhicule), heure de retour (maintenant si absente), caisses vides ramenées par type (les reprises si absentes) ; un écart part en requête à la coordination. Rend les kilomètres et ce qui revient.',
	niveau: 2,
	ecriture: true,
	roles: LIVRENT,
	parametres: {
		tournee_id: tournee,
		compteur_retour: {
			type: 'entier',
			min: 0,
			max: 9_999_999,
			description: 'Compteur au retour (km)'
		},
		compteur_depart: {
			type: 'entier',
			min: 0,
			max: 9_999_999,
			description: 'Compteur au départ, si aucun retour n’est connu pour ce véhicule'
		},
		heure_retour: { type: 'instant', description: 'Heure de retour' },
		caisses_ramenees: { type: 'json', description: 'Caisses vides ramenées : { "GH": 1 }' }
	},
	exemple: { tournee_id: UUID_EXEMPLE, compteur_retour: 12096, caisses_ramenees: { GH: 1 } },
	executer: (ctx, p) =>
		finir(ctx, {
			tourneeId: p.tournee_id,
			compteurDepart: p.compteur_depart ?? null,
			compteurRetour: p.compteur_retour ?? null,
			heureRetour: p.heure_retour ?? null,
			ramenees:
				p.caisses_ramenees === undefined
					? undefined
					: caisses(p.caisses_ramenees, 'caisses_ramenees')
		})
});
