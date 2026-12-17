// Planification par lots (lot 6.2 ; F04-R13 à R15, E-08 à E-17 ; modèle des données § 14, PLA-01 à PLA-14 ;
// D-123). Le conseil d'administration fixe des lots, que la coordination tape ; les fermes en demandent pendant
// le positionnement ; la réunion plénière donne les parts ; la planification de chaque ferme se calcule à
// partir de ses parts. Aucune règle automatique : trop ou pas assez se tranche en réunion (E-11).
import { and, asc, desc, eq, getTableColumns, inArray, max } from 'drizzle-orm';
import { jourDeParis } from '../../metier/jours';
import {
	additionner,
	anneeDeCampagne,
	attribueDuLot,
	CODES_MOTIF_ALEA,
	etatDesParts,
	equivalentColis,
	libelleCampagne,
	moisDuLot,
	MOTIFS_ALEA,
	nombreDeMois,
	PARTS_DEMANDEES,
	planifieDuLot,
	QUANTITE_ESTIMEE_MAX,
	QUANTITE_LOT_MAX,
	raisonPourcentageInvalide,
	sansDisponibilite,
	texteAlea,
	textePart,
	total,
	uniteParColis,
	type MotifAlea,
	type UnitePlanification
} from '../../metier/planification';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, exigerVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import {
	aleaPlanification,
	campagnePlanification,
	conditionnement,
	debouche,
	demandeLot,
	ferme,
	lotPlanification,
	partLot,
	produitPlanifiable,
	ventesEstimees
} from '../base/schema';
import { aLeRole, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';

type Campagne = typeof campagnePlanification.$inferSelect;
type Lot = typeof lotPlanification.$inferSelect;
type Demande = typeof demandeLot.$inferSelect;
type Alea = typeof aleaPlanification.$inferSelect;

export const NON_RETENU = 'Non retenu en réunion plénière.';
export const LOT_SUPPRIME = 'Lot supprimé en réunion plénière.';

const commune = (droits: Droits) => aLeRole(droits, 'coordination', 'bureau');

function exigerMembre(droits: Droits, fermeId: string) {
	if (!droits.fermes.includes(fermeId)) throw new Refus('cette ferme n’est pas la vôtre');
}

// ——— Campagnes (PLA-01) ———

const vueCampagne = (c: Campagne, aujourdhui: string) => {
	const enCours = anneeDeCampagne(aujourdhui);
	return {
		id: c.id,
		annee: c.annee,
		libelle: libelleCampagne(c.annee),
		du: `${c.annee}-05-01`,
		au: `${c.annee + 1}-04-30`,
		en_cours: c.annee === enCours,
		a_venir: c.annee === enCours + 1,
		positionnement_ouvert: c.positionnementOuvert,
		version: c.version
	};
};

export async function listerCampagnes(ex: Executant, instant: Date) {
	const aujourdhui = jourDeParis(instant);
	const lues = await ex
		.select()
		.from(campagnePlanification)
		.orderBy(desc(campagnePlanification.annee));
	const campagnes = lues.map((c) => vueCampagne(c, aujourdhui));
	return {
		campagne_en_cours: campagnes.find((c) => c.en_cours) ?? null,
		campagne_a_venir: campagnes.find((c) => c.a_venir) ?? null,
		campagnes
	};
}

async function chargerCampagne(ex: Executant, id: string, verrou = false) {
	const q = ex.select().from(campagnePlanification).where(eq(campagnePlanification.id, id));
	const [c] = verrou ? await q.for('update') : await q;
	if (!c) throw new Introuvable('campagne de planification');
	return c;
}

export async function creerCampagne(
	ex: Executant,
	contexte: ContexteEcriture,
	annee: number,
	instant: Date
) {
	if (!Number.isInteger(annee) || annee < 2000 || annee > 2200)
		throw new RegleNonRespectee('année de départ invalide (par exemple 2027 pour 2027-2028)');
	const [deja] = await ex
		.select({ id: campagnePlanification.id })
		.from(campagnePlanification)
		.where(eq(campagnePlanification.annee, annee));
	if (deja) throw new RegleNonRespectee(`la campagne ${libelleCampagne(annee)} existe déjà`);
	const auteur = auteurId(contexte);
	const [c] = await ex
		.insert(campagnePlanification)
		.values({ annee, creeLe: instant, creePar: auteur, modifieLe: instant, modifiePar: auteur })
		.returning();
	await tracer(ex, contexte, {
		objetType: 'campagne_planification',
		objetId: c.id,
		action: 'creation',
		apres: { annee, libelle: libelleCampagne(annee) }
	});
	return vueCampagne(c, jourDeParis(instant));
}

export async function changerPositionnement(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { campagneId: string; version: number; ouvert: boolean },
	instant: Date
) {
	const avant = await chargerCampagne(ex, p.campagneId, true);
	exigerVersion(avant, p.version);
	if (avant.positionnementOuvert === p.ouvert)
		throw new RegleNonRespectee(
			p.ouvert ? 'le positionnement est déjà ouvert' : 'le positionnement est déjà fermé'
		);
	const auteur = auteurId(contexte);
	const [apres] = await ex
		.update(campagnePlanification)
		.set({
			positionnementOuvert: p.ouvert,
			modifieLe: instant,
			modifiePar: auteur,
			version: avant.version + 1
		})
		.where(eq(campagnePlanification.id, avant.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'campagne_planification',
		objetId: avant.id,
		action: 'modification',
		avant: { positionnement_ouvert: avant.positionnementOuvert },
		apres: { positionnement_ouvert: apres.positionnementOuvert }
	});
	return vueCampagne(apres, jourDeParis(instant));
}

// ——— Produits planifiables et unités (PLA-02) ———

async function produitsPlanifiables(ex: Executant, ids?: string[]) {
	if (ids && ids.length === 0) return new Map<string, ProduitLu>();
	const lus = await ex
		.select({
			id: produitPlanifiable.id,
			nom: produitPlanifiable.nom,
			unite: produitPlanifiable.unitePlanification,
			actif: produitPlanifiable.actif,
			reference: conditionnement.nom,
			poidsNetGrammes: conditionnement.poidsNetGrammes,
			unitesParColis: conditionnement.unitesParColis
		})
		.from(produitPlanifiable)
		.leftJoin(
			conditionnement,
			eq(conditionnement.id, produitPlanifiable.conditionnementReferenceId)
		)
		.where(ids ? inArray(produitPlanifiable.id, ids) : undefined)
		.orderBy(asc(produitPlanifiable.nom));
	return new Map(
		lus.map((p) => {
			const unite: UnitePlanification = p.unite;
			const parColis =
				p.reference === null
					? null
					: uniteParColis(unite, {
							poidsNetGrammes: p.poidsNetGrammes,
							unitesParColis: p.unitesParColis
						});
			return [p.id, { ...p, unite, parColis }];
		})
	);
}
type ProduitLu = {
	id: string;
	nom: string;
	unite: UnitePlanification;
	actif: boolean;
	reference: string | null;
	parColis: number | null;
};

const vueProduit = (p: ProduitLu) => ({
	produit_planifiable_id: p.id,
	produit: p.nom,
	unite: p.unite,
	conditionnement_reference: p.reference,
	unite_par_colis: p.parColis
});

const colisParMois = (quantites: number[], parColis: number | null) =>
	parColis ? quantites.map((q) => equivalentColis(q, parColis) ?? 0) : null;

async function produitActif(ex: Executant, id: string) {
	const p = (await produitsPlanifiables(ex, [id])).get(id);
	if (!p) throw new Introuvable('produit planifiable');
	if (!p.actif)
		throw new RegleNonRespectee(`« ${p.nom} » n’est plus actif : il ne se planifie pas`);
	return p;
}

async function deboucheActif(ex: Executant, id: string | null) {
	if (id === null) return null;
	const [d] = await ex.select().from(debouche).where(eq(debouche.id, id));
	if (!d) throw new Introuvable('débouché');
	if (!d.actif) throw new RegleNonRespectee(`le débouché « ${d.nom} » n’est plus actif`);
	return d;
}

/** Le conditionnement de référence doit dire combien d'unités de planification fait un colis (PLA-02). */
export async function verifierConditionnementReference(
	ex: Executant,
	produitPlanifiableId: string
) {
	const [p] = await ex
		.select({
			unite: produitPlanifiable.unitePlanification,
			referenceId: produitPlanifiable.conditionnementReferenceId
		})
		.from(produitPlanifiable)
		.where(eq(produitPlanifiable.id, produitPlanifiableId));
	if (!p?.referenceId) return;
	const [c] = await ex.select().from(conditionnement).where(eq(conditionnement.id, p.referenceId));
	if (!c) throw new Introuvable('conditionnement');
	if (!c.actif) throw new RegleNonRespectee(`le conditionnement « ${c.nom} » n’est plus actif`);
	if (p.unite === 'kg' && !c.poidsNetGrammes)
		throw new RegleNonRespectee('ce conditionnement ne dit pas son poids net');
	if (p.unite === 'piece' && !c.unitesParColis)
		throw new RegleNonRespectee('ce conditionnement ne dit pas combien de pièces il contient');
	if (p.unite === 'colis')
		throw new RegleNonRespectee(
			'un produit planifié en colis n’a pas besoin de conditionnement de référence'
		);
}

// ——— Ventes estimées (PLA-03) ———

export async function estimerVentes(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { campagneId: string; produitPlanifiableId: string; quantites: number[]; version?: number },
	instant: Date
) {
	await chargerCampagne(ex, p.campagneId);
	const pp = await produitActif(ex, p.produitPlanifiableId);
	if (p.quantites.length !== 12)
		throw new RegleNonRespectee('donnez douze quantités, de mai à avril');
	for (const q of p.quantites)
		if (!Number.isInteger(q) || q < 0 || q > QUANTITE_ESTIMEE_MAX)
			throw new RegleNonRespectee('chaque quantité estimée est un nombre entier, 0 ou plus');
	const [avant] = await ex
		.select()
		.from(ventesEstimees)
		.where(
			and(
				eq(ventesEstimees.campagneId, p.campagneId),
				eq(ventesEstimees.produitPlanifiableId, p.produitPlanifiableId)
			)
		)
		.for('update');
	const auteur = auteurId(contexte);
	let apres;
	if (avant) {
		if (p.version === undefined)
			throw new RegleNonRespectee('donnez la version vue des ventes estimées');
		exigerVersion(avant, p.version);
		[apres] = await ex
			.update(ventesEstimees)
			.set({
				quantites: p.quantites,
				modifieLe: instant,
				modifiePar: auteur,
				version: avant.version + 1
			})
			.where(eq(ventesEstimees.id, avant.id))
			.returning();
	} else {
		[apres] = await ex
			.insert(ventesEstimees)
			.values({
				campagneId: p.campagneId,
				produitPlanifiableId: p.produitPlanifiableId,
				quantites: p.quantites,
				creeLe: instant,
				creePar: auteur,
				modifieLe: instant,
				modifiePar: auteur
			})
			.returning();
	}
	await tracer(ex, contexte, {
		objetType: 'ventes_estimees',
		objetId: apres.id,
		action: avant ? 'modification' : 'creation',
		avant: avant ? { produit: pp.nom, quantites: avant.quantites } : undefined,
		apres: { produit: pp.nom, quantites: apres.quantites }
	});
	return {
		...vueProduit(pp),
		quantites: apres.quantites,
		total: total(apres.quantites),
		version: apres.version
	};
}

// ——— Lots (PLA-04) ———

async function chargerLot(ex: Executant, id: string, verrou = false) {
	const q = ex.select().from(lotPlanification).where(eq(lotPlanification.id, id));
	const [l] = verrou ? await q.for('update') : await q;
	if (!l) throw new Introuvable('lot de planification');
	return l;
}

function verifierQuantiteEtMois(v: { quantiteMois: number; moisDebut: number; moisFin: number }) {
	if (!Number.isInteger(v.quantiteMois) || v.quantiteMois < 1 || v.quantiteMois > QUANTITE_LOT_MAX)
		throw new RegleNonRespectee('la quantité par mois est un nombre entier, de 1 à 1 000 000');
	for (const m of [v.moisDebut, v.moisFin])
		if (!Number.isInteger(m) || m < 1 || m > 12)
			throw new RegleNonRespectee('les mois vont de 1 (mai) à 12 (avril)');
	if (v.moisDebut > v.moisFin)
		throw new RegleNonRespectee('le mois de fin vient après le mois de début');
}

const vueTraceLot = (l: Lot) => ({
	numero: l.numero,
	produit_planifiable_id: l.produitPlanifiableId,
	debouche_id: l.deboucheId,
	quantite_mois: l.quantiteMois,
	mois_debut: l.moisDebut,
	mois_fin: l.moisFin,
	etat: l.etat
});

export interface NouveauLot {
	campagneId: string;
	produitPlanifiableId: string;
	deboucheId: string | null;
	quantiteMois: number;
	moisDebut: number;
	moisFin: number;
}

export async function creerLot(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: NouveauLot,
	instant: Date
) {
	await chargerCampagne(ex, p.campagneId, true);
	await produitActif(ex, p.produitPlanifiableId);
	await deboucheActif(ex, p.deboucheId);
	verifierQuantiteEtMois(p);
	const [{ dernier }] = await ex
		.select({ dernier: max(lotPlanification.numero) })
		.from(lotPlanification)
		.where(eq(lotPlanification.campagneId, p.campagneId));
	const auteur = auteurId(contexte);
	const [l] = await ex
		.insert(lotPlanification)
		.values({
			...p,
			numero: (dernier ?? 0) + 1,
			creeLe: instant,
			creePar: auteur,
			modifieLe: instant,
			modifiePar: auteur
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'lot_planification',
		objetId: l.id,
		action: 'creation',
		apres: vueTraceLot(l)
	});
	return lireLot(ex, droits, l.id);
}

export interface ChangementLot {
	lotId: string;
	version: number;
	quantiteMois?: number;
	moisDebut?: number;
	moisFin?: number;
	/** null : tous débouchés ; absent : inchangé. */
	deboucheId?: string | null;
	etat?: 'actif' | 'supprime';
}

export async function modifierLot(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: ChangementLot,
	instant: Date
) {
	const avant = await chargerLot(ex, p.lotId, true);
	exigerVersion(avant, p.version);
	const valeurs = {
		quantiteMois: p.quantiteMois ?? avant.quantiteMois,
		moisDebut: p.moisDebut ?? avant.moisDebut,
		moisFin: p.moisFin ?? avant.moisFin,
		deboucheId: p.deboucheId === undefined ? avant.deboucheId : p.deboucheId,
		etat: p.etat ?? avant.etat
	};
	verifierQuantiteEtMois(valeurs);
	if (valeurs.deboucheId !== avant.deboucheId) await deboucheActif(ex, valeurs.deboucheId);
	if (valeurs.etat === 'actif' && avant.etat === 'supprime')
		await produitActif(ex, avant.produitPlanifiableId);
	const inchange =
		valeurs.quantiteMois === avant.quantiteMois &&
		valeurs.moisDebut === avant.moisDebut &&
		valeurs.moisFin === avant.moisFin &&
		valeurs.deboucheId === avant.deboucheId &&
		valeurs.etat === avant.etat;
	if (inchange) throw new RegleNonRespectee('rien à changer');
	const [apres] = await ex
		.update(lotPlanification)
		.set({
			...valeurs,
			modifieLe: instant,
			modifiePar: auteurId(contexte),
			version: avant.version + 1
		})
		.where(eq(lotPlanification.id, avant.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'lot_planification',
		objetId: avant.id,
		action:
			valeurs.etat !== avant.etat
				? valeurs.etat === 'supprime'
					? 'archivage'
					: 'desarchivage'
				: 'modification',
		avant: vueTraceLot(avant),
		apres: vueTraceLot(apres)
	});
	return lireLot(ex, droits, avant.id);
}

// ——— Parts (PLA-07) ———

export async function changerPart(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { lotId: string; version: number; fermeId: string; part: number },
	instant: Date
) {
	const lot = await chargerLot(ex, p.lotId, true);
	exigerVersion(lot, p.version);
	if (lot.etat === 'supprime')
		throw new RegleNonRespectee('ce lot est supprimé : remettez-le avant de donner des parts');
	if (!Number.isInteger(p.part) || p.part < 0 || p.part > 100)
		throw new RegleNonRespectee('la part va de 0 à 100 % du lot');
	const [f] = await ex.select().from(ferme).where(eq(ferme.id, p.fermeId));
	if (!f) throw new Introuvable('ferme');
	const [avant] = await ex
		.select()
		.from(partLot)
		.where(and(eq(partLot.lotId, lot.id), eq(partLot.fermeId, p.fermeId)));
	if (p.part > 0 && f.etat !== 'active')
		throw new RegleNonRespectee(`la ferme ${f.nomCourt} n’est pas active : pas de part`);
	if ((avant?.part ?? 0) === p.part) throw new RegleNonRespectee('rien à changer');
	const auteur = auteurId(contexte);
	if (p.part === 0) {
		await ex.delete(partLot).where(and(eq(partLot.lotId, lot.id), eq(partLot.fermeId, p.fermeId)));
	} else if (avant) {
		await ex
			.update(partLot)
			.set({ part: p.part, changeLe: instant, changePar: auteur })
			.where(and(eq(partLot.lotId, lot.id), eq(partLot.fermeId, p.fermeId)));
	} else {
		await ex.insert(partLot).values({
			lotId: lot.id,
			fermeId: p.fermeId,
			part: p.part,
			changeLe: instant,
			changePar: auteur
		});
	}
	await ex
		.update(lotPlanification)
		.set({ modifieLe: instant, modifiePar: auteur, version: lot.version + 1 })
		.where(eq(lotPlanification.id, lot.id));
	await tracer(ex, contexte, {
		objetType: 'lot_planification',
		objetId: lot.id,
		action: 'modification',
		avant: { numero: lot.numero, ferme_id: p.fermeId, part: avant?.part ?? 0 },
		apres: { numero: lot.numero, ferme_id: p.fermeId, part: p.part }
	});
	return lireLot(ex, droits, lot.id);
}

// ——— Demandes des fermes (PLA-06, PLA-08) ———

export async function demanderLot(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { lotId: string; fermeId: string; part: number },
	instant: Date
) {
	exigerMembre(droits, p.fermeId);
	const lot = await chargerLot(ex, p.lotId, true);
	const campagne = await chargerCampagne(ex, lot.campagneId);
	if (!campagne.positionnementOuvert)
		throw new RegleNonRespectee('le positionnement n’est pas ouvert');
	if (lot.etat !== 'actif') throw new Introuvable('lot de planification');
	if (!(PARTS_DEMANDEES as readonly number[]).includes(p.part))
		throw new RegleNonRespectee('demandez un lot entier ou un demi-lot');
	const parts = await ex.select().from(partLot).where(eq(partLot.lotId, lot.id));
	if (parts.some((x) => x.fermeId === p.fermeId))
		throw new RegleNonRespectee('vous avez déjà une part de ce lot');
	const [enAttente] = await ex
		.select({ id: demandeLot.id })
		.from(demandeLot)
		.where(
			and(
				eq(demandeLot.lotId, lot.id),
				eq(demandeLot.fermeId, p.fermeId),
				eq(demandeLot.etat, 'attente')
			)
		);
	if (enAttente) throw new RegleNonRespectee('vous avez déjà demandé ce lot');
	if (etatDesParts(parts).somme >= 100)
		throw new RegleNonRespectee('ce lot est déjà attribué en entier');
	const [d] = await ex
		.insert(demandeLot)
		.values({
			lotId: lot.id,
			fermeId: p.fermeId,
			partDemandee: p.part,
			demandeeLe: instant,
			demandeePar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'demande_lot',
		objetId: d.id,
		action: 'creation',
		apres: { lot: lot.numero, ferme_id: p.fermeId, part_demandee: p.part }
	});
	return vueDemande(d, lot);
}

export async function retirerDemande(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	demandeId: string,
	instant: Date
) {
	const [d] = await ex.select().from(demandeLot).where(eq(demandeLot.id, demandeId)).for('update');
	if (!d || !droits.fermes.includes(d.fermeId)) throw new Introuvable('demande de lot');
	if (d.etat !== 'attente') throw new RegleNonRespectee('cette demande n’est plus en attente');
	const [apres] = await ex
		.update(demandeLot)
		.set({ etat: 'retiree', repondueLe: instant, repondueePar: auteurId(contexte) })
		.where(eq(demandeLot.id, d.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'demande_lot',
		objetId: d.id,
		action: 'archivage',
		avant: { etat: d.etat },
		apres: { etat: apres.etat }
	});
	return vueDemande(apres, await chargerLot(ex, d.lotId));
}

/** Répond d'un geste à toutes les demandes en attente d'une campagne d'après les parts (PLA-08). */
export async function repondreAuxDemandes(
	ex: Executant,
	contexte: ContexteEcriture,
	campagneId: string,
	instant: Date
) {
	await chargerCampagne(ex, campagneId, true);
	const enAttente = await ex
		.select({ demande: demandeLot, lot: lotPlanification })
		.from(demandeLot)
		.innerJoin(lotPlanification, eq(lotPlanification.id, demandeLot.lotId))
		.where(and(eq(lotPlanification.campagneId, campagneId), eq(demandeLot.etat, 'attente')))
		.for('update', { of: demandeLot });
	if (enAttente.length === 0) throw new RegleNonRespectee('aucune demande en attente');
	const parts = await ex
		.select()
		.from(partLot)
		.where(
			inArray(
				partLot.lotId,
				enAttente.map((x) => x.lot.id)
			)
		);
	const auteur = auteurId(contexte);
	const reponses = [];
	for (const { demande: d, lot } of enAttente) {
		const part =
			lot.etat === 'actif'
				? parts.find((x) => x.lotId === lot.id && x.fermeId === d.fermeId)
				: undefined;
		const valeurs = part
			? { etat: 'acceptee' as const, partAttribuee: part.part, motifRefus: null }
			: {
					etat: 'refusee' as const,
					partAttribuee: null,
					motifRefus: lot.etat === 'supprime' ? LOT_SUPPRIME : NON_RETENU
				};
		const [apres] = await ex
			.update(demandeLot)
			.set({ ...valeurs, repondueLe: instant, repondueePar: auteur })
			.where(eq(demandeLot.id, d.id))
			.returning();
		await tracer(ex, contexte, {
			objetType: 'demande_lot',
			objetId: d.id,
			action: part ? 'validation' : 'refus',
			avant: { etat: d.etat },
			apres: {
				lot: lot.numero,
				ferme_id: d.fermeId,
				etat: apres.etat,
				part_attribuee: apres.partAttribuee,
				motif_refus: apres.motifRefus
			}
		});
		reponses.push(vueDemande(apres, lot));
	}
	return {
		acceptees: reponses.filter((r) => r.etat === 'acceptee').length,
		refusees: reponses.filter((r) => r.etat === 'refusee').length,
		reponses
	};
}

const vueDemande = (d: Demande, lot: Lot) => ({
	id: d.id,
	lot_id: lot.id,
	lot: lot.numero,
	ferme_id: d.fermeId,
	part_demandee: d.partDemandee,
	etat: d.etat,
	demandee_le: d.demandeeLe,
	repondue_le: d.repondueLe,
	part_attribuee: d.partAttribuee,
	motif_refus: d.motifRefus
});

// ——— Aléas (PLA-10, PLA-11) ———

export interface NouvelAlea {
	campagneId: string;
	fermeId: string;
	produitPlanifiableId: string;
	deboucheId: string | null;
	sens: 'moins' | 'plus';
	pourcentage: number | null;
	mois: number | null;
	motif: string | undefined;
	mot: string | null;
}

export async function signalerAlea(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: NouvelAlea,
	instant: Date
) {
	exigerMembre(droits, p.fermeId);
	await chargerCampagne(ex, p.campagneId);
	const pp = await produitActif(ex, p.produitPlanifiableId);
	await deboucheActif(ex, p.deboucheId);
	if (!p.motif || !(CODES_MOTIF_ALEA as string[]).includes(p.motif))
		throw new RegleNonRespectee(
			`choisissez le motif : ${Object.values(MOTIFS_ALEA).join(', ').toLowerCase()}`
		);
	if (p.pourcentage !== null) {
		const raison = raisonPourcentageInvalide(p.sens, p.pourcentage);
		if (raison) throw new RegleNonRespectee(raison);
	}
	if (p.mois !== null && (!Number.isInteger(p.mois) || p.mois < 1 || p.mois > 12))
		throw new RegleNonRespectee('les mois vont de 1 (mai) à 12 (avril)');
	const mot = p.mot?.trim() || null;
	if (mot && mot.length > 500) throw new RegleNonRespectee('le mot fait 500 caractères au plus');
	const [a] = await ex
		.insert(aleaPlanification)
		.values({
			campagneId: p.campagneId,
			fermeId: p.fermeId,
			produitPlanifiableId: pp.id,
			deboucheId: p.deboucheId,
			sens: p.sens,
			pourcentage: p.pourcentage,
			mois: p.mois,
			motif: p.motif as MotifAlea,
			mot,
			envoyeLe: instant,
			envoyePar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'alea_planification',
		objetId: a.id,
		action: 'creation',
		apres: {
			ferme_id: a.fermeId,
			produit: pp.nom,
			sens: a.sens,
			pourcentage: a.pourcentage,
			mois: a.mois,
			motif: a.motif,
			mot: a.mot
		}
	});
	return (await aleasDe(ex, { ids: [a.id] }))[0];
}

export async function aleaPrisEnCompte(
	ex: Executant,
	contexte: ContexteEcriture,
	aleaId: string,
	instant: Date
) {
	const [a] = await ex
		.select()
		.from(aleaPlanification)
		.where(eq(aleaPlanification.id, aleaId))
		.for('update');
	if (!a) throw new Introuvable('aléa de planification');
	if (a.prisEnCompteLe) throw new RegleNonRespectee('cet aléa est déjà pris en compte');
	await ex
		.update(aleaPlanification)
		.set({ prisEnCompteLe: instant, prisEnComptePar: auteurId(contexte) })
		.where(eq(aleaPlanification.id, a.id));
	await tracer(ex, contexte, {
		objetType: 'alea_planification',
		objetId: a.id,
		action: 'validation',
		avant: { pris_en_compte: false },
		apres: { pris_en_compte: true }
	});
	return (await aleasDe(ex, { ids: [a.id] }))[0];
}

async function aleasDe(
	ex: Executant,
	f: { ids?: string[]; campagneId?: string; fermeIds?: string[] }
) {
	const lus: (Alea & { ferme: string; produit: string; debouche: string | null })[] = await ex
		.select({
			...getTableColumns(aleaPlanification),
			ferme: ferme.nomCourt,
			produit: produitPlanifiable.nom,
			debouche: debouche.nom
		})
		.from(aleaPlanification)
		.innerJoin(ferme, eq(ferme.id, aleaPlanification.fermeId))
		.innerJoin(
			produitPlanifiable,
			eq(produitPlanifiable.id, aleaPlanification.produitPlanifiableId)
		)
		.leftJoin(debouche, eq(debouche.id, aleaPlanification.deboucheId))
		.where(
			and(
				f.ids ? inArray(aleaPlanification.id, f.ids) : undefined,
				f.campagneId ? eq(aleaPlanification.campagneId, f.campagneId) : undefined,
				f.fermeIds ? inArray(aleaPlanification.fermeId, f.fermeIds) : undefined
			)
		)
		.orderBy(desc(aleaPlanification.envoyeLe));
	return lus.map((a) => ({
		id: a.id,
		campagne_id: a.campagneId,
		ferme_id: a.fermeId,
		ferme: a.ferme,
		produit_planifiable_id: a.produitPlanifiableId,
		produit: a.produit,
		debouche_id: a.deboucheId,
		debouche: a.debouche,
		sens: a.sens,
		pourcentage: a.pourcentage,
		mois: a.mois,
		motif: a.motif,
		motif_libelle: MOTIFS_ALEA[a.motif],
		mot: a.mot,
		texte: texteAlea(a),
		sans_disponibilite: sansDisponibilite(a),
		envoye_le: a.envoyeLe,
		pris_en_compte: a.prisEnCompteLe !== null,
		pris_en_compte_le: a.prisEnCompteLe
	}));
}

// ——— Lecture d'une campagne (PLA-05, PLA-09, PLA-12, PLA-13) ———

async function donneesCampagne(ex: Executant, campagneId: string, lotIds?: string[]) {
	const lots = await ex
		.select()
		.from(lotPlanification)
		.where(
			lotIds ? inArray(lotPlanification.id, lotIds) : eq(lotPlanification.campagneId, campagneId)
		)
		.orderBy(asc(lotPlanification.numero));
	const ids = lots.map((l) => l.id);
	const [parts, demandes, debouches, fermes] = await Promise.all([
		ids.length
			? ex.select().from(partLot).where(inArray(partLot.lotId, ids)).orderBy(asc(partLot.changeLe))
			: [],
		ids.length
			? ex
					.select()
					.from(demandeLot)
					.where(inArray(demandeLot.lotId, ids))
					.orderBy(asc(demandeLot.demandeeLe))
			: [],
		ex.select({ id: debouche.id, nom: debouche.nom }).from(debouche),
		ex.select({ id: ferme.id, nomCourt: ferme.nomCourt, etat: ferme.etat }).from(ferme)
	]);
	const produits = await produitsPlanifiables(ex, [
		...new Set(lots.map((l) => l.produitPlanifiableId))
	]);
	return {
		lots,
		parts,
		demandes,
		produits,
		deboucheNom: new Map(debouches.map((d) => [d.id, d.nom])),
		fermeNom: new Map(fermes.map((f) => [f.id, f.nomCourt]))
	};
}
type Donnees = Awaited<ReturnType<typeof donneesCampagne>>;

/** Un lot, vu par la coordination (tout) ou par une ferme (ses parts et demandes ; PLA-13). */
function vueLot(lot: Lot, d: Donnees, fermesVues?: string[]) {
	const pp = d.produits.get(lot.produitPlanifiableId)!;
	const parts = d.parts.filter((p) => p.lotId === lot.id);
	const demandes = d.demandes.filter((x) => x.lotId === lot.id);
	const etat = etatDesParts(parts);
	const quantites = moisDuLot(lot);
	const base = {
		id: lot.id,
		numero: lot.numero,
		...vueProduit(pp),
		debouche_id: lot.deboucheId,
		debouche: lot.deboucheId ? (d.deboucheNom.get(lot.deboucheId) ?? null) : null,
		quantite_mois: lot.quantiteMois,
		colis_mois: equivalentColis(lot.quantiteMois, pp.parColis),
		mois_debut: lot.moisDebut,
		mois_fin: lot.moisFin,
		nombre_de_mois: nombreDeMois(lot),
		total: total(quantites),
		etat: lot.etat,
		somme_parts: etat.somme,
		reste: etat.reste,
		version: lot.version
	};
	const vueD = (x: Demande) => ({ ...vueDemande(x, lot), ferme: d.fermeNom.get(x.fermeId) ?? '' });
	if (!fermesVues)
		return {
			...base,
			plus_que_le_lot: etat.plusQueLeLot,
			parts: parts.map((p) => ({
				ferme_id: p.fermeId,
				ferme: d.fermeNom.get(p.fermeId) ?? '',
				part: p.part,
				part_texte: textePart(p.part),
				quantite_mois: Math.round((lot.quantiteMois * p.part) / 100)
			})),
			demandes: demandes.map(vueD),
			attribue: attribueDuLot(lot, etat.somme)
		};
	const miennes = parts.filter((p) => fermesVues.includes(p.fermeId));
	return {
		...base,
		mes_parts: miennes.map((p) => ({
			ferme_id: p.fermeId,
			part: p.part,
			part_texte: textePart(p.part)
		})),
		mes_demandes: demandes.filter((x) => fermesVues.includes(x.fermeId)).map(vueD),
		autres_demandes: demandes.filter((x) => x.etat === 'attente' && !fermesVues.includes(x.fermeId))
			.length
	};
}

/** Planification calculée de chaque ferme (PLA-09) : produit × débouché × mois. */
function planificationDes(d: Donnees, fermeIds?: string[]) {
	const parFerme = new Map<string, Map<string, LignePlanif>>();
	for (const lot of d.lots) {
		if (lot.etat !== 'actif') continue;
		const pp = d.produits.get(lot.produitPlanifiableId)!;
		for (const p of d.parts.filter((x) => x.lotId === lot.id)) {
			if (fermeIds && !fermeIds.includes(p.fermeId)) continue;
			const lignes = parFerme.get(p.fermeId) ?? new Map<string, LignePlanif>();
			parFerme.set(p.fermeId, lignes);
			const cle = `${pp.id}|${lot.deboucheId ?? ''}`;
			const l: LignePlanif = lignes.get(cle) ?? {
				pp,
				deboucheId: lot.deboucheId,
				quantites: Array<number>(12).fill(0),
				lots: []
			};
			l.quantites = additionner(l.quantites, planifieDuLot(lot, p.part));
			l.lots.push({ lot: lot.numero, part: p.part, part_texte: textePart(p.part) });
			lignes.set(cle, l);
		}
	}
	return [...parFerme.entries()]
		.map(([fermeId, lignes]) => ({
			ferme_id: fermeId,
			ferme: d.fermeNom.get(fermeId) ?? '',
			lignes: [...lignes.values()]
				.sort(
					(a, b) =>
						a.pp.nom.localeCompare(b.pp.nom, 'fr') ||
						(a.deboucheId ? d.deboucheNom.get(a.deboucheId)! : '').localeCompare(
							b.deboucheId ? d.deboucheNom.get(b.deboucheId)! : '',
							'fr'
						)
				)
				.map((l) => ({
					...vueProduit(l.pp),
					debouche_id: l.deboucheId,
					debouche: l.deboucheId ? (d.deboucheNom.get(l.deboucheId) ?? null) : null,
					quantites: l.quantites,
					colis: colisParMois(l.quantites, l.pp.parColis),
					total: total(l.quantites),
					lots: l.lots
				}))
		}))
		.sort((a, b) => a.ferme.localeCompare(b.ferme, 'fr'));
}
type LignePlanif = {
	pp: ProduitLu;
	deboucheId: string | null;
	quantites: number[];
	lots: { lot: number; part: number; part_texte: string }[];
};

export async function lireCampagne(
	ex: Executant,
	droits: Droits,
	campagneId: string,
	instant: Date
) {
	const c = await chargerCampagne(ex, campagneId);
	const campagne = vueCampagne(c, jourDeParis(instant));
	if (commune(droits)) {
		const d = await donneesCampagne(ex, c.id);
		const [estimees, aleas] = await Promise.all([
			ex.select().from(ventesEstimees).where(eq(ventesEstimees.campagneId, c.id)),
			aleasDe(ex, { campagneId: c.id })
		]);
		const autres = await produitsPlanifiables(ex, [
			...new Set(estimees.map((e) => e.produitPlanifiableId))
		]);
		for (const [id, p] of autres) d.produits.set(id, p);
		const sansDispo = aleas.filter((a) => a.sans_disponibilite);
		const lots = d.lots.map((l) => vueLot(l, d));
		const produits = [...d.produits.values()]
			.filter(
				(p) =>
					lots.some((l) => l.produit_planifiable_id === p.id) ||
					estimees.some((e) => e.produitPlanifiableId === p.id)
			)
			.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
			.map((p) => {
				const e = estimees.find((x) => x.produitPlanifiableId === p.id);
				const actifs = lots.filter((l) => l.produit_planifiable_id === p.id && l.etat === 'actif');
				const lotsParMois = actifs.reduce(
					(s, l) =>
						additionner(
							s,
							moisDuLot({
								quantiteMois: l.quantite_mois,
								moisDebut: l.mois_debut,
								moisFin: l.mois_fin
							})
						),
					Array(12).fill(0) as number[]
				);
				const attribue = actifs.reduce(
					(s, l) => additionner(s, 'attribue' in l ? l.attribue : []),
					Array(12).fill(0) as number[]
				);
				const ventes = e?.quantites ?? null;
				return {
					...vueProduit(p),
					ventes_estimees: ventes,
					ventes_estimees_version: e?.version ?? null,
					lots_par_mois: lotsParMois,
					attribue_par_mois: attribue,
					// Mois surlignés : plus de lots que de ventes estimées (PLA-12).
					depasse: lotsParMois.map((q, i) => ventes !== null && q > ventes[i]),
					fermes_sans_disponibilite: [
						...new Set(
							sansDispo.filter((a) => a.produit_planifiable_id === p.id).map((a) => a.ferme_id)
						)
					]
				};
			});
		return {
			...campagne,
			produits,
			lots,
			demandes_en_attente: d.demandes.filter((x) => x.etat === 'attente').length,
			aleas,
			planification: planificationDes(d)
		};
	}
	// Ferme : les lots actifs quand le positionnement est ouvert ; sinon ceux où elle a une part ou une
	// demande ; jamais le nom des autres fermes (PLA-05, PLA-13).
	const fermesVues = droits.fermes;
	const d = await donneesCampagne(ex, c.id);
	const siens = (l: Lot) =>
		d.parts.some((p) => p.lotId === l.id && fermesVues.includes(p.fermeId)) ||
		d.demandes.some((x) => x.lotId === l.id && fermesVues.includes(x.fermeId));
	const visibles = d.lots.filter(
		(l) =>
			(l.etat === 'actif' && (c.positionnementOuvert || siens(l))) ||
			(l.etat === 'supprime' && siens(l))
	);
	const estimees = await ex
		.select()
		.from(ventesEstimees)
		.where(eq(ventesEstimees.campagneId, c.id));
	return {
		...campagne,
		lots: visibles.map((l) => ({
			...vueLot(l, d, fermesVues),
			ventes_estimees: c.positionnementOuvert
				? (estimees.find((e) => e.produitPlanifiableId === l.produitPlanifiableId)?.quantites ??
					null)
				: null
		})),
		aleas: await aleasDe(ex, { campagneId: c.id, fermeIds: fermesVues }),
		planification: planificationDes(d, fermesVues)
	};
}

export async function lireLot(ex: Executant, droits: Droits, lotId: string) {
	const lot = await chargerLot(ex, lotId);
	const d = await donneesCampagne(ex, lot.campagneId, [lot.id]);
	return vueLot(lot, d, commune(droits) ? undefined : droits.fermes);
}

/** Planification calculée d'une ferme pour une campagne (PLA-09). */
export async function planificationDeLaFerme(
	ex: Executant,
	campagneId: string,
	fermeId: string,
	instant: Date
) {
	const c = await chargerCampagne(ex, campagneId);
	const d = await donneesCampagne(ex, c.id);
	const [p] = planificationDes(d, [fermeId]);
	return {
		...vueCampagne(c, jourDeParis(instant)),
		ferme_id: fermeId,
		lignes: p?.lignes ?? []
	};
}

// ——— « Ma journée » ———

/** Coordination : demandes de lot en attente et aléas non lus, par campagne. */
export async function aVoirPourLaCoordination(ex: Executant) {
	const demandes = await ex
		.select({ campagneId: lotPlanification.campagneId })
		.from(demandeLot)
		.innerJoin(lotPlanification, eq(lotPlanification.id, demandeLot.lotId))
		.where(eq(demandeLot.etat, 'attente'));
	const aleas = (await aleasDe(ex, {})).filter((a) => !a.pris_en_compte);
	return {
		demandes_de_lot_en_attente: demandes.length,
		aleas_non_lus: aleas.slice(0, 30).map((a) => ({
			id: a.id,
			ferme: a.ferme,
			texte: `${a.ferme} : ${a.texte}`,
			mot: a.mot
		}))
	};
}

/** Ferme : positionnements ouverts et réponses à ses demandes des campagnes qui ne sont pas passées. */
export async function aVoirPourLaFerme(ex: Executant, droits: Droits, instant: Date) {
	if (droits.fermes.length === 0) return { positionnement_ouvert: [], reponses: [] };
	const enCours = anneeDeCampagne(jourDeParis(instant));
	const campagnes = (await ex.select().from(campagnePlanification)).filter(
		(c) => c.annee >= enCours
	);
	const ouvertes = campagnes.filter((c) => c.positionnementOuvert);
	const ids = campagnes.map((c) => c.id);
	const reponses = ids.length
		? await ex
				.select({ demande: demandeLot, lot: lotPlanification })
				.from(demandeLot)
				.innerJoin(lotPlanification, eq(lotPlanification.id, demandeLot.lotId))
				.where(
					and(
						inArray(lotPlanification.campagneId, ids),
						inArray(demandeLot.fermeId, droits.fermes),
						inArray(demandeLot.etat, ['acceptee', 'refusee'])
					)
				)
		: [];
	return {
		positionnement_ouvert: ouvertes.map((c) => ({
			campagne_id: c.id,
			libelle: libelleCampagne(c.annee)
		})),
		reponses: reponses.map((r) => vueDemande(r.demande, r.lot))
	};
}

// ——— Pour l'aide aux entrées en stock (lot 10 bis, ENT-09) ———

/**
 * Planification calculée de toutes les fermes pour la campagne d'une année de départ, débouchés additionnés
 * (clé « ferme|produit planifiable », douze mois), et fermes sans disponibilité (aléa « moins, 100 % »).
 * Rien si la campagne n'existe pas.
 */
export async function planifieDeLaCampagne(ex: Executant, annee: number) {
	const [c] = await ex
		.select()
		.from(campagnePlanification)
		.where(eq(campagnePlanification.annee, annee));
	if (!c) return null;
	const d = await donneesCampagne(ex, c.id);
	const parFerme = new Map<string, number[]>();
	for (const f of planificationDes(d))
		for (const l of f.lignes) {
			const cle = `${f.ferme_id}|${l.produit_planifiable_id}`;
			parFerme.set(cle, additionner(parFerme.get(cle) ?? Array<number>(12).fill(0), l.quantites));
		}
	const sansDisponibilite = (await aleasDe(ex, { campagneId: c.id }))
		.filter((a) => a.sans_disponibilite)
		.map((a) => ({
			ferme_id: a.ferme_id,
			produit_planifiable_id: a.produit_planifiable_id,
			envoye_le: a.envoye_le
		}));
	return { parFerme, sansDisponibilite };
}
