// Familles, débouchés, emballages, conditionnements, produits planifiables et produits
// (F01-R01 à R03, R05 à R07, R10, R13 ; E-05, E-06 ; D-055).
import { and, asc, eq, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import {
	conditionnement,
	debouche,
	emballage,
	famille,
	produit,
	produitPlanifiable,
	zone
} from '../base/schema';
import { fiche, texteOuRien } from './fiche';

export const familles = fiche(famille, {
	type: 'famille',
	libelle: 'famille',
	doublons: { famille_nom: 'une famille porte déjà ce nom' },
	pourHistorique: (f) => ({ nom: f.nom, ordre: f.ordre, actif: f.actif })
});

export const debouches = fiche(debouche, {
	type: 'debouche',
	libelle: 'débouché',
	doublons: {
		debouche_code: 'un débouché porte déjà ce code',
		debouche_nom: 'un débouché porte déjà ce nom'
	},
	regles: { debouche_code_check: 'code : lettres minuscules, chiffres et « _ », 30 au plus' },
	pourHistorique: (d) => ({ code: d.code, nom: d.nom, ordre: d.ordre, actif: d.actif })
});

export const emballages = fiche(emballage, {
	type: 'emballage',
	libelle: 'emballage',
	doublons: { emballage_code: 'un emballage porte déjà ce code' },
	regles: { emballage_code_check: 'code : lettres majuscules et chiffres, 6 au plus (ex. : PH)' },
	pourHistorique: (e) => ({
		code: e.code,
		nom: e.nom,
		contenance: e.contenance,
		consigne_centimes: e.consigneCentimes,
		actif: e.actif
	})
});

export const conditionnements = fiche(conditionnement, {
	type: 'conditionnement',
	libelle: 'conditionnement',
	doublons: { conditionnement_nom: 'un conditionnement porte déjà ce nom' },
	pourHistorique: (c) => ({
		nom: c.nom,
		unites_par_colis: c.unitesParColis,
		poids_net_grammes: c.poidsNetGrammes,
		actif: c.actif
	})
});

export const produitsPlanifiables = fiche(produitPlanifiable, {
	type: 'produit_planifiable',
	libelle: 'produit planifiable',
	doublons: {
		produit_planifiable_nom: 'un produit planifiable actif porte déjà ce nom',
		produit_planifiable_ref_zandoly:
			'référence Zandoly déjà utilisée par un autre produit planifiable'
	},
	existant: async (ex, contrainte, valeurs) => {
		if (contrainte !== 'produit_planifiable_nom' || typeof valeurs.nom !== 'string')
			return undefined;
		const [p] = await ex
			.select({ id: produitPlanifiable.id, nom: produitPlanifiable.nom })
			.from(produitPlanifiable)
			.where(
				and(
					sql`lower(${produitPlanifiable.nom}) = lower(${valeurs.nom})`,
					eq(produitPlanifiable.actif, true)
				)
			);
		return p;
	},
	pourHistorique: (p) => ({
		nom: p.nom,
		famille_id: p.familleId,
		unite_planification: p.unitePlanification,
		actif: p.actif,
		ref_zandoly: p.refZandoly,
		conditionnement_reference_id: p.conditionnementReferenceId
	})
});

/** Le produit actif qui a déjà ce produit planifiable, ce conditionnement, ce débouché et ce libellé (F01-T01, D-134). */
async function produitDejaActif(ex: Executant, valeurs: Record<string, unknown>) {
	let combinaison = valeurs;
	if (typeof valeurs.id === 'string') {
		// Modification : la combinaison est celle de la fiche, changée de ce que la demande change.
		const [actuel] = await ex.select().from(produit).where(eq(produit.id, valeurs.id));
		combinaison = { ...actuel, ...valeurs };
	}
	const [p] = await ex
		.select({ id: produit.id, libelle: produit.libelle })
		.from(produit)
		.where(
			and(
				eq(produit.actif, true),
				eq(produit.produitPlanifiableId, String(combinaison.produitPlanifiableId)),
				eq(produit.conditionnementId, String(combinaison.conditionnementId)),
				sql`${produit.deboucheId} is not distinct from ${(combinaison.deboucheId as string | null | undefined) ?? null}`,
				sql`lower(btrim(${produit.libelle})) = lower(btrim(${typeof combinaison.libelle === 'string' ? combinaison.libelle : ''}))`,
				typeof valeurs.id === 'string' ? sql`${produit.id} <> ${valeurs.id}` : undefined
			)
		);
	return p;
}

export const produits = fiche(produit, {
	type: 'produit',
	libelle: 'produit',
	doublons: {
		produit_combinaison:
			'ce produit existe déjà : même produit planifiable, même conditionnement, même débouché, même libellé',
		produit_ref_zandoly: 'référence Zandoly déjà utilisée par un autre produit',
		produit_ref_socleo: 'référence Socleo déjà utilisée par un autre produit',
		produit_ref_otf: 'référence OTF déjà utilisée par un autre produit'
	},
	regles: {
		produit_poids_si_kg: 'un produit au kilo doit avoir un poids par colis (F01-R05)',
		produit_caisse_coherente:
			'un produit ne peut pas avoir un type de caisse et « caisse à préciser » à la fois'
	},
	existant: (ex, contrainte, valeurs) =>
		contrainte === 'produit_combinaison'
			? produitDejaActif(ex, valeurs)
			: Promise.resolve(undefined),
	pourHistorique: (p) => ({
		produit_planifiable_id: p.produitPlanifiableId,
		conditionnement_id: p.conditionnementId,
		debouche_id: p.deboucheId,
		libelle: p.libelle,
		unite_stock: p.uniteStock,
		poids_colis_grammes: p.poidsColisGrammes,
		emballage_id: p.emballageId,
		caisse_a_preciser: p.caisseAPreciser,
		conservation_jours: p.conservationJours,
		zone_defaut_id: p.zoneDefautId,
		gere_par_lot: p.gereParLot,
		actif: p.actif,
		ref_zandoly: p.refZandoly,
		ref_socleo: p.refSocleo,
		ref_otf: p.refOtf
	})
});

export const refsProduit = (d: {
	refZandoly?: string | null;
	refSocleo?: string | null;
	refOtf?: string | null;
}) => ({
	refZandoly: texteOuRien(d.refZandoly),
	refSocleo: texteOuRien(d.refSocleo),
	refOtf: texteOuRien(d.refOtf)
});

/** Ce que l'écran affiche pour la caisse d'un produit (S1-06, E-05, E-06). */
export function caisseAffichee(p: { codeEmballage: string | null; caisseAPreciser: boolean }) {
	if (p.codeEmballage) return p.codeEmballage;
	return p.caisseAPreciser ? 'caisse à préciser' : 'sans caisse';
}

// Listes : par défaut, seulement les fiches actives (les listes de saisie) ; `tout` pour l'administration.

export const listerFamilles = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(famille)
		.where(tout ? undefined : eq(famille.actif, true))
		.orderBy(asc(famille.ordre), asc(famille.nom));

export const listerDebouches = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(debouche)
		.where(tout ? undefined : eq(debouche.actif, true))
		.orderBy(asc(debouche.ordre), asc(debouche.nom));

export const listerEmballages = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(emballage)
		.where(tout ? undefined : eq(emballage.actif, true))
		.orderBy(asc(emballage.code));

export const listerConditionnements = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(conditionnement)
		.where(tout ? undefined : eq(conditionnement.actif, true))
		.orderBy(asc(conditionnement.nom));

export const listerProduitsPlanifiables = (ex: Executant, tout = false) =>
	ex
		.select({
			id: produitPlanifiable.id,
			nom: produitPlanifiable.nom,
			familleId: produitPlanifiable.familleId,
			famille: famille.nom,
			unitePlanification: produitPlanifiable.unitePlanification,
			actif: produitPlanifiable.actif,
			refZandoly: produitPlanifiable.refZandoly,
			conditionnementReferenceId: produitPlanifiable.conditionnementReferenceId,
			version: produitPlanifiable.version
		})
		.from(produitPlanifiable)
		.innerJoin(famille, eq(famille.id, produitPlanifiable.familleId))
		.where(tout ? undefined : eq(produitPlanifiable.actif, true))
		.orderBy(asc(famille.ordre), asc(famille.nom), asc(produitPlanifiable.nom));

/** Produits avec ce qui les décrit en clair, rangés sous leur produit planifiable (F01-T02, F01-T05). */
export function listerProduits(
	ex: Executant,
	filtre: { tout?: boolean; produitPlanifiableId?: string; id?: string } = {}
) {
	return ex
		.select({
			id: produit.id,
			libelle: produit.libelle,
			produitPlanifiableId: produit.produitPlanifiableId,
			produitPlanifiable: produitPlanifiable.nom,
			famille: famille.nom,
			conditionnementId: produit.conditionnementId,
			conditionnement: conditionnement.nom,
			deboucheId: produit.deboucheId,
			debouche: debouche.nom,
			uniteStock: produit.uniteStock,
			poidsColisGrammes: produit.poidsColisGrammes,
			emballageId: produit.emballageId,
			codeEmballage: emballage.code,
			caisseAPreciser: produit.caisseAPreciser,
			conservationJours: produit.conservationJours,
			zoneDefautId: produit.zoneDefautId,
			zoneDefaut: zone.nom,
			gereParLot: produit.gereParLot,
			actif: produit.actif,
			refZandoly: produit.refZandoly,
			refSocleo: produit.refSocleo,
			refOtf: produit.refOtf,
			version: produit.version
		})
		.from(produit)
		.innerJoin(produitPlanifiable, eq(produitPlanifiable.id, produit.produitPlanifiableId))
		.innerJoin(famille, eq(famille.id, produitPlanifiable.familleId))
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.leftJoin(debouche, eq(debouche.id, produit.deboucheId))
		.leftJoin(emballage, eq(emballage.id, produit.emballageId))
		.leftJoin(zone, eq(zone.id, produit.zoneDefautId))
		.where(
			and(
				filtre.tout || filtre.id ? undefined : eq(produit.actif, true),
				filtre.produitPlanifiableId
					? eq(produit.produitPlanifiableId, filtre.produitPlanifiableId)
					: undefined,
				filtre.id ? eq(produit.id, filtre.id) : undefined
			)
		)
		.orderBy(asc(famille.ordre), asc(produitPlanifiable.nom), asc(produit.libelle));
}

export type ProduitListe = Awaited<ReturnType<typeof listerProduits>>[number];
