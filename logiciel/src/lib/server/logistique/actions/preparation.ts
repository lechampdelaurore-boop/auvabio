// Actions du lot 14.5 : liste de préparation à cocher, anomalies, fin de préparation (modèle des données
// § 10.5, § 10.7, § 10.8 ; F16-R12 à R23 ; D-095 à D-097, D-102, D-107). Chauffeur-livreur (bâtiment) et
// coordination, niveau 2 ; lecture aussi par le bureau.
import {
	quantite,
	TRIS,
	UNITES,
	vue,
	type Filtre,
	type Groupe,
	type LignePreparation,
	type Unite
} from '../../../logistique/preparation';
import { definirAction } from '../../api/action';
import { RegleNonRespectee } from '../../base/objets';
import { NATURES_ANOMALIE } from '../schema';
import {
	cocher,
	envoyerMaintenant,
	lignesDeLaListe,
	noterAnomalie,
	recommencer,
	retirerAnomalie,
	rouvrir,
	terminer
} from '../preparation';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const PREPARENT = ['batiment', 'coordination'] as const;
const tournee = { type: 'uuid', obligatoire: true, description: 'Tournée du jour' } as const;
const ligne = { type: 'uuid', obligatoire: true, description: 'Ligne de la liste' } as const;
const presentation = {
	tri: { type: 'liste', valeurs: TRIS, description: 'Tri (produit au départ)' },
	unite: { type: 'liste', valeurs: UNITES, description: 'Colis (au départ) ou unités' },
	provenance: {
		type: 'liste',
		valeurs: ['stock', 'apport_du_jour'] as const,
		description: 'Filtre : stock seulement, ou apports du jour seulement'
	},
	clients: { type: 'json', description: 'Filtre : références des clients' },
	fermes: { type: 'json', description: 'Filtre : identifiants des fermes' }
} as const;

function lireFiltre(p: {
	provenance?: 'stock' | 'apport_du_jour';
	clients?: unknown;
	fermes?: unknown;
}) {
	const liste = (v: unknown, nom: string) => {
		if (v === undefined) return undefined;
		if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) {
			throw new RegleNonRespectee(`${nom} : liste de références attendue`);
		}
		return v as string[];
	};
	const f: Filtre = {
		provenance: p.provenance,
		clients: liste(p.clients, 'clients'),
		fermes: liste(p.fermes, 'fermes')
	};
	return f;
}

const ligneVersApi = (l: LignePreparation, unite: Unite) => ({
	ligne_ref: l.ref,
	produit: l.produitLibelle,
	produit_id: l.produitRef,
	client: l.clientNom,
	client_ref: l.clientRef,
	rang_livraison: l.rang,
	ferme: l.fermeNom,
	ferme_id: l.fermeRef,
	quantite: quantite(l, unite),
	unite: unite,
	colis: l.colis,
	caisse: l.caisse,
	// S rond plein (stock), T rond cerclé (apport du jour), D-097 ; « à préciser » signalée.
	provenance: l.provenance,
	signe: l.provenance === 'stock' ? 'S' : l.provenance === 'apport_du_jour' ? 'T' : '?',
	transit: l.transit,
	cochee: l.cochee,
	anomalies: l.anomalies.map((a) => ({ id: a.id, nature: a.nature, colis: a.colis, etat: a.etat }))
});

const groupeVersApi = (g: Groupe, unite: Unite) => ({
	titre: g.titre,
	lignes: g.lignes.map((l) => ligneVersApi(l, unite)),
	total_lignes: g.totalLignes,
	total_colis: g.totalColis,
	faites: g.faites
});

async function laVue(
	ctx: Parameters<typeof lignesDeLaListe>[0],
	p: {
		tournee_id: string;
		tri?: (typeof TRIS)[number];
		unite?: Unite;
		provenance?: 'stock' | 'apport_du_jour';
		clients?: unknown;
		fermes?: unknown;
	}
) {
	const tri = p.tri ?? 'produit';
	const unite = p.unite ?? 'colis';
	const { tournee: t, preparation: prep, lignes } = await lignesDeLaListe(ctx, p.tournee_id);
	const v = vue(lignes, tri, lireFiltre(p));
	return { t, prep, tri, unite, v };
}

export const preparationLire = definirAction({
	nom: 'logistique.preparation.lire',
	description:
		'Liste de préparation d’une tournée : groupes selon le tri (produit, client par ordre alphabétique, livraison, fournisseur), quantités en colis ou en unités, provenance de chaque ligne (S stock, T apport du jour), coches et anomalies ; transit entre zones dans un bloc à part, hors de l’avancement ; avancement de toute la liste, filtre ou non ; ce que le filtre cache.',
	niveau: 1,
	ecriture: false,
	roles: ['batiment', 'coordination', 'bureau'],
	parametres: { tournee_id: tournee, ...presentation },
	exemple: { tournee_id: UUID_EXEMPLE, tri: 'client', provenance: 'stock' },
	executer: async (ctx, p) => {
		const { t, prep, tri, unite, v } = await laVue(ctx, p);
		return {
			tournee: t.nom,
			jour: t.jour,
			etat: prep?.etat ?? 'en_cours',
			figee: prep?.etat === 'terminee',
			tri,
			unite,
			avancement: v.avancement,
			partielle: v.partielle,
			groupes: v.groupes.map((g) => groupeVersApi(g, unite)),
			transit: v.transit.map((g) => groupeVersApi(g, unite))
		};
	}
});

export const preparationBonPapier = definirAction({
	nom: 'logistique.preparation.bon_papier',
	description:
		'Bon de préparation à imprimer, avec les mêmes lignes que l’écran : blocs par groupe avec leur total (lignes, colis), une case à cocher et la place d’écrire une anomalie par ligne, « Préparé par » et « Fini à », bloc du transit entre zones avec le client et la tournée de destination. Avec un filtre : « LISTE PARTIELLE » en tête et au pied, le filtre, n lignes sur N.',
	niveau: 1,
	ecriture: false,
	roles: ['batiment', 'coordination', 'bureau'],
	parametres: { tournee_id: tournee, ...presentation },
	exemple: { tournee_id: UUID_EXEMPLE, tri: 'produit', provenance: 'stock' },
	executer: async (ctx, p) => {
		const { t, prep, tri, unite, v } = await laVue(ctx, p);
		const bloc = (g: Groupe) => ({
			titre: g.titre,
			lignes: g.lignes.map((l) => ({
				case: l.cochee ? '☑' : '☐',
				signe: l.provenance === 'stock' ? 'S' : l.provenance === 'apport_du_jour' ? 'T' : '?',
				produit: l.produitLibelle,
				client: l.clientNom,
				ferme: l.fermeNom,
				quantite: quantite(l, unite),
				caisse: l.caisse,
				transit: l.transit,
				anomalie: ''
			})),
			total: `${g.totalLignes} ligne(s), ${g.totalColis} colis`
		});
		return {
			titre: `Bon de préparation · ${t.nom} · ${t.jour}`,
			en_tete: v.partielle?.texte ?? null,
			pied: v.partielle?.texte ?? null,
			tri,
			unite,
			blocs: v.groupes.map(bloc),
			transit: v.transit.map(bloc),
			avancement: `${v.avancement.faites} lignes faites sur ${v.avancement.total}`,
			prepare_par: prep?.termineePar ?? null,
			fini_a: prep?.termineeLe ?? null
		};
	}
});

export const preparationCocher = definirAction({
	nom: 'logistique.preparation.cocher',
	description:
		'Coche une ligne prête ; elle reste dans la liste, à sa place, marquée faite. Refusé si la préparation est terminée (figée).',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: { tournee_id: tournee, ligne_ref: ligne },
	exemple: { tournee_id: UUID_EXEMPLE, ligne_ref: UUID_EXEMPLE },
	executer: (ctx, p) =>
		cocher(ctx, { tourneeId: p.tournee_id, ligneRef: p.ligne_ref, cochee: true })
});

export const preparationDecocher = definirAction({
	nom: 'logistique.preparation.decocher',
	description: 'Décoche une ligne. Refusé si la préparation est terminée (figée).',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: { tournee_id: tournee, ligne_ref: ligne },
	exemple: { tournee_id: UUID_EXEMPLE, ligne_ref: UUID_EXEMPLE },
	executer: (ctx, p) =>
		cocher(ctx, { tourneeId: p.tournee_id, ligneRef: p.ligne_ref, cochee: false })
});

export const preparationNoterAnomalie = definirAction({
	nom: 'logistique.preparation.noter_anomalie',
	description:
		'Note une anomalie sur une ligne : manquant, refusé à l’agréage (la photo se joint ensuite à la ligne de requête par « stock.photos.ajouter »), quantité modifiée (colis en moins), autre lot (donner le lot), autre (commentaire obligatoire). Colis : au moins 1, au plus ce qui reste sur la ligne ; plusieurs anomalies par ligne. Elle part à la coordination à « Préparation terminée », ou tout de suite par « envoyer_maintenant ».',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: {
		tournee_id: tournee,
		ligne_ref: ligne,
		nature: {
			type: 'liste',
			obligatoire: true,
			valeurs: NATURES_ANOMALIE,
			description: 'Nature de l’anomalie'
		},
		colis: { type: 'entier', obligatoire: true, min: 1, max: 100_000, description: 'Colis' },
		commentaire: { type: 'texte', longueurMax: 500, description: 'Commentaire' },
		lot: { type: 'texte', longueurMax: 80, description: 'Lot pris (autre lot)' }
	},
	exemple: { tournee_id: UUID_EXEMPLE, ligne_ref: UUID_EXEMPLE, nature: 'manquant', colis: 2 },
	executer: async (ctx, p) => {
		const a = await noterAnomalie(ctx, {
			tourneeId: p.tournee_id,
			ligneRef: p.ligne_ref,
			nature: p.nature,
			colis: p.colis,
			commentaire: p.commentaire ?? null,
			lotRef: p.lot ?? null
		});
		return { id: a.id, ligne_ref: a.ligneRef, nature: a.nature, colis: a.colis, etat: a.etat };
	}
});

export const preparationRetirerAnomalie = definirAction({
	nom: 'logistique.preparation.retirer_anomalie',
	description:
		'Retire une anomalie qui n’est pas encore envoyée ; ses colis redeviennent disponibles.',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: { anomalie_id: { type: 'uuid', obligatoire: true, description: 'Anomalie' } },
	exemple: { anomalie_id: UUID_EXEMPLE },
	executer: async (ctx, p) => {
		const a = await retirerAnomalie(ctx, p.anomalie_id);
		return { id: a.id, etat: a.etat };
	}
});

export const preparationEnvoyerMaintenant = definirAction({
	nom: 'logistique.preparation.envoyer_maintenant',
	description:
		'Envoie tout de suite une anomalie urgente (un manque) à la coordination, sans attendre la fin de la préparation.',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: { anomalie_id: { type: 'uuid', obligatoire: true, description: 'Anomalie' } },
	exemple: { anomalie_id: UUID_EXEMPLE },
	executer: (ctx, p) => envoyerMaintenant(ctx, p.anomalie_id)
});

export const preparationTerminer = definirAction({
	nom: 'logistique.preparation.terminer',
	description:
		'« Préparation terminée » : s’il reste des lignes non cochées (transit compris), refuse en disant combien, sauf avec « confirmer » ; puis envoie toutes les anomalies non envoyées en une seule requête à la coordination et fige la liste.',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: {
		tournee_id: tournee,
		confirmer: { type: 'booleen', description: 'Terminer malgré des lignes non cochées' }
	},
	exemple: { tournee_id: UUID_EXEMPLE, confirmer: true },
	executer: async (ctx, p) => {
		const r = await terminer(ctx, { tourneeId: p.tournee_id, confirmer: p.confirmer === true });
		return {
			etat: r.preparation.etat,
			terminee_le: r.preparation.termineeLe,
			non_cochees: r.non_cochees,
			envoi: r.envoi
		};
	}
});

export const preparationRouvrir = definirAction({
	nom: 'logistique.preparation.rouvrir',
	description:
		'Rouvre une préparation terminée pour la modifier ; la coordination est prévenue. Un nouvel envoi ne portera que les anomalies nouvelles.',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: { tournee_id: tournee },
	exemple: { tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) => {
		const r = await rouvrir(ctx, p.tournee_id);
		return { etat: r.etat, rouverte_le: r.rouverteLe };
	}
});

export const preparationRecommencer = definirAction({
	nom: 'logistique.preparation.recommencer',
	description:
		'Efface les coches et les anomalies non envoyées d’une préparation en cours ; sans « confirmer », dit ce qui serait effacé.',
	niveau: 2,
	ecriture: true,
	roles: PREPARENT,
	parametres: {
		tournee_id: tournee,
		confirmer: { type: 'booleen', description: 'Confirmer l’effacement' }
	},
	exemple: { tournee_id: UUID_EXEMPLE, confirmer: true },
	executer: (ctx, p) =>
		recommencer(ctx, { tourneeId: p.tournee_id, confirmer: p.confirmer === true })
});
