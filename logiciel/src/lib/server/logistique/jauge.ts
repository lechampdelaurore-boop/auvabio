// Véhicules et réglages de la jauge (lot 14.2 ; F15-R14 à R22 ; D-086 à D-090, D-107 ; modèle § 10.2).
// Le calcul lui-même est dans le cœur ($lib/logistique/jauge.ts) ; ici, les réglages datés et leur lecture.
import { and, asc, eq, isNull, lte, or, gt } from 'drizzle-orm';
import {
	dansLaPeriode,
	enVigueur,
	estJour,
	estJourDuMois,
	type Jour
} from '../../logistique/dates';
import { type Fraction, comparer, fraction, ZERO } from '../../logistique/fraction';
import {
	calculerJauge,
	type CaisseJauge,
	type CapaciteJauge,
	type Charge,
	type Jauge,
	type ProduitJauge,
	SEUILS_DE_DEPART,
	type Seuils
} from '../../logistique/jauge';
import type { ContexteAction } from '../api/action';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import { fiche } from '../referentiels/fiche';
import { lireProduits, type ProduitLu } from './passerelle';
import { caisse, capacite, encombrement, reservePeriode, vehicule } from './schema';

export const CLE_SEUILS = 'logistique.jauge.seuils';

export const vehicules = fiche(vehicule, {
	type: 'logistique_vehicule',
	libelle: 'véhicule',
	doublons: { logistique_vehicule_nom: 'un véhicule porte déjà ce nom' },
	pourHistorique: (v) => ({ nom: v.nom, actif: v.actif })
});

export const listerVehicules = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(vehicule)
		.where(tout ? undefined : eq(vehicule.actif, true))
		.orderBy(asc(vehicule.nom));

function exigerJour(jour: string, nom = 'la date') {
	if (!estJour(jour)) throw new RegleNonRespectee(`${nom} doit être un jour AAAA-MM-JJ valide`);
}

const fractionOuRien = (n: number | null, d: number | null) =>
	n === null || d === null ? null : fraction(n, d);

// Capacités

export interface NouvelleCapacite {
	valableDu: Jour;
	volume: Fraction | null;
	chargeUtileGrammes: number | null;
	reserveVolume: Fraction;
	reserveGrammes: number;
}

function verifierReserve(volume: Fraction | null, charge: number | null, rv: Fraction, rg: number) {
	if (volume && comparer(rv, volume) >= 0) {
		throw new RegleNonRespectee('la réserve doit rester plus petite que la capacité du véhicule');
	}
	if (charge !== null && rg >= charge) {
		throw new RegleNonRespectee('la réserve doit rester plus petite que la charge utile');
	}
}

/** Nouvelle capacité datée : la précédente reste pour les tournées d'avant (F15-R17, LOG-06). */
export async function fixerCapacite(
	ex: Executant,
	contexte: ContexteEcriture,
	vehiculeId: string,
	c: NouvelleCapacite
) {
	exigerJour(c.valableDu);
	await vehicules.lire(ex, vehiculeId);
	verifierReserve(c.volume, c.chargeUtileGrammes, c.reserveVolume, c.reserveGrammes);
	const [ligne] = await ex
		.insert(capacite)
		.values({
			vehiculeId,
			valableDu: c.valableDu,
			volumeN: c.volume?.n ?? null,
			volumeD: c.volume?.d ?? null,
			chargeUtileGrammes: c.chargeUtileGrammes,
			reserveN: c.reserveVolume.n,
			reserveD: c.reserveVolume.d,
			reserveGrammes: c.reserveGrammes,
			creePar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'logistique_vehicule',
		objetId: vehiculeId,
		action: 'modification',
		apres: {
			capacite_valable_du: c.valableDu,
			volume: c.volume ? `${c.volume.n}/${c.volume.d}` : null,
			charge_utile_grammes: c.chargeUtileGrammes,
			reserve: `${c.reserveVolume.n}/${c.reserveVolume.d}`,
			reserve_grammes: c.reserveGrammes
		}
	});
	return ligne;
}

// Réserves par période

export interface NouvellePeriode {
	du: { mois: number; jour: number };
	au: { mois: number; jour: number };
	reserveVolume: Fraction;
	reserveGrammes: number;
	valableDu: Jour;
}

export async function fixerReservePeriode(
	ex: Executant,
	contexte: ContexteEcriture,
	vehiculeId: string,
	p: NouvellePeriode
) {
	exigerJour(p.valableDu);
	if (!estJourDuMois(p.du) || !estJourDuMois(p.au)) {
		throw new RegleNonRespectee('jour et mois de la période invalides');
	}
	await vehicules.lire(ex, vehiculeId);
	const [ligne] = await ex
		.insert(reservePeriode)
		.values({
			vehiculeId,
			duMois: p.du.mois,
			duJour: p.du.jour,
			auMois: p.au.mois,
			auJour: p.au.jour,
			reserveN: p.reserveVolume.n,
			reserveD: p.reserveVolume.d,
			reserveGrammes: p.reserveGrammes,
			valableDu: p.valableDu,
			creePar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'logistique_reserve_periode',
		objetId: ligne.id,
		action: 'creation',
		apres: {
			vehicule_id: vehiculeId,
			du: `${p.du.jour}/${p.du.mois}`,
			au: `${p.au.jour}/${p.au.mois}`,
			reserve: `${p.reserveVolume.n}/${p.reserveVolume.d}`,
			reserve_grammes: p.reserveGrammes,
			valable_du: p.valableDu
		}
	});
	return ligne;
}

/** Retire une période à partir d'un jour : elle vaut encore pour les tournées d'avant (M-03). */
export async function retirerReservePeriode(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	du: Jour
) {
	exigerJour(du);
	const [avant] = await ex.select().from(reservePeriode).where(eq(reservePeriode.id, id));
	if (!avant) throw new Introuvable('réserve par période');
	if (avant.retireeDu) throw new RegleNonRespectee('cette période est déjà retirée');
	if (du <= avant.valableDu) {
		throw new RegleNonRespectee('le retrait doit venir après le début de la période');
	}
	const [apres] = await ex
		.update(reservePeriode)
		.set({ retireeDu: du, retireePar: auteurId(contexte) })
		.where(eq(reservePeriode.id, id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'logistique_reserve_periode',
		objetId: id,
		action: 'archivage',
		avant: { retiree_du: null },
		apres: { retiree_du: du }
	});
	return apres;
}

// Caisses et encombrements

export interface NouvelleCaisse {
	code: string;
	valableDu: Jour;
	coefficient: Fraction | null;
	poidsVideGrammes: number | null;
	placeVide: Fraction | null;
}

export async function fixerCaisse(ex: Executant, contexte: ContexteEcriture, c: NouvelleCaisse) {
	exigerJour(c.valableDu);
	if (!/^[A-Z0-9]{1,6}$/.test(c.code)) {
		throw new RegleNonRespectee('code de caisse : 1 à 6 majuscules ou chiffres (GH, GB, PH, PB…)');
	}
	const [ligne] = await ex
		.insert(caisse)
		.values({
			code: c.code,
			valableDu: c.valableDu,
			coefficientN: c.coefficient?.n ?? null,
			coefficientD: c.coefficient?.d ?? null,
			poidsVideGrammes: c.poidsVideGrammes,
			placeVideN: c.placeVide?.n ?? null,
			placeVideD: c.placeVide?.d ?? null,
			creePar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'logistique_caisse',
		objetId: ligne.id,
		action: 'creation',
		apres: {
			code: c.code,
			valable_du: c.valableDu,
			coefficient: c.coefficient ? `${c.coefficient.n}/${c.coefficient.d}` : null,
			poids_vide_grammes: c.poidsVideGrammes,
			place_vide: c.placeVide ? `${c.placeVide.n}/${c.placeVide.d}` : null
		}
	});
	return ligne;
}

export async function fixerEncombrement(
	ctx: ContexteAction,
	produitRef: string,
	valableDu: Jour,
	volume: Fraction
) {
	exigerJour(valableDu);
	const produit = (await lireProduits(ctx)).find((p) => p.id === produitRef);
	if (!produit) throw new Introuvable('produit');
	if (produit.code_emballage || produit.caisse_a_preciser) {
		throw new RegleNonRespectee(
			'un encombrement ne se donne qu’à un produit sans caisse ; ce produit a une caisse ou une caisse à préciser'
		);
	}
	const [ligne] = await ctx.ex
		.insert(encombrement)
		.values({
			produitRef,
			valableDu,
			volumeN: volume.n,
			volumeD: volume.d,
			creePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_encombrement',
		objetId: ligne.id,
		action: 'creation',
		apres: { produit_ref: produitRef, valable_du: valableDu, volume: `${volume.n}/${volume.d}` }
	});
	return ligne;
}

// Lecture des réglages d'un jour

/** Réglages des caisses en vigueur un jour donné, par code. */
export async function caissesDuJour(ex: Executant, jour: Jour) {
	const lignes = await ex.select().from(caisse).where(lte(caisse.valableDu, jour));
	const parCode = new Map<string, CaisseJauge>();
	for (const code of new Set(lignes.map((l) => l.code))) {
		const l = enVigueur(
			lignes.filter((x) => x.code === code).map((x) => ({ ...x, ordre: x.creeLe.getTime() })),
			jour
		)!;
		parCode.set(code, {
			code,
			coefficient: fractionOuRien(l.coefficientN, l.coefficientD),
			poidsVideGrammes: l.poidsVideGrammes,
			placeVide: fractionOuRien(l.placeVideN, l.placeVideD)
		});
	}
	return parCode;
}

export async function encombrementsDuJour(ex: Executant, jour: Jour) {
	const lignes = await ex.select().from(encombrement).where(lte(encombrement.valableDu, jour));
	const parProduit = new Map<string, Fraction>();
	for (const ref of new Set(lignes.map((l) => l.produitRef))) {
		const l = enVigueur(
			lignes.filter((x) => x.produitRef === ref).map((x) => ({ ...x, ordre: x.creeLe.getTime() })),
			jour
		)!;
		parProduit.set(ref, fraction(l.volumeN, l.volumeD));
	}
	return parProduit;
}

export interface ReserveDuJour {
	volume: Fraction;
	grammes: number;
}

/**
 * Capacité d'un véhicule un jour donné : la capacité datée en vigueur ; la réserve est celle de la période
 * du jour, sinon la réserve par défaut ; la réserve du jour d'une tournée l'emporte sur les deux (F15-T17).
 */
export async function capaciteDuJour(
	ex: Executant,
	vehiculeId: string,
	jour: Jour,
	reserveDuJour?: ReserveDuJour | null
): Promise<CapaciteJauge & { origineReserve: 'aucune' | 'defaut' | 'periode' | 'jour' }> {
	exigerJour(jour);
	await vehicules.lire(ex, vehiculeId);
	const lignes = await ex
		.select()
		.from(capacite)
		.where(and(eq(capacite.vehiculeId, vehiculeId), lte(capacite.valableDu, jour)));
	const c = enVigueur(
		lignes.map((x) => ({ ...x, ordre: x.creeLe.getTime() })),
		jour
	);
	const base: CapaciteJauge = c
		? {
				volume: fractionOuRien(c.volumeN, c.volumeD),
				poidsGrammes: c.chargeUtileGrammes,
				reserveVolume: fraction(c.reserveN, c.reserveD),
				reservePoidsGrammes: c.reserveGrammes
			}
		: { volume: null, poidsGrammes: null, reserveVolume: ZERO, reservePoidsGrammes: 0 };
	if (reserveDuJour) {
		return {
			...base,
			reserveVolume: reserveDuJour.volume,
			reservePoidsGrammes: reserveDuJour.grammes,
			origineReserve: 'jour'
		};
	}
	const periodes = (
		await ex
			.select()
			.from(reservePeriode)
			.where(
				and(
					eq(reservePeriode.vehiculeId, vehiculeId),
					lte(reservePeriode.valableDu, jour),
					or(isNull(reservePeriode.retireeDu), gt(reservePeriode.retireeDu, jour))
				)
			)
	).filter((p) =>
		dansLaPeriode(jour, { mois: p.duMois, jour: p.duJour }, { mois: p.auMois, jour: p.auJour })
	);
	const p = enVigueur(
		periodes.map((x) => ({ ...x, ordre: x.creeLe.getTime() })),
		jour
	);
	if (p) {
		return {
			...base,
			reserveVolume: fraction(p.reserveN, p.reserveD),
			reservePoidsGrammes: p.reserveGrammes,
			origineReserve: 'periode'
		};
	}
	const aucune = base.reserveVolume.n === 0 && base.reservePoidsGrammes === 0;
	return { ...base, origineReserve: aucune ? 'aucune' : 'defaut' };
}

/** Instant auquel lire un réglage du socle pour un jour : la fin de ce jour, sans dépasser maintenant. */
export function instantDesReglages(jour: Jour, maintenant: Date) {
	const fin = new Date(`${jour}T23:59:59.999Z`);
	return fin < maintenant ? fin : maintenant;
}

/** Seuils orange et rouge en vigueur (réglage du socle, F15-R04) ; 90 % et 100 % au départ. */
export async function seuilsDuJour(ex: Executant, a: Date): Promise<Seuils> {
	const valeur = (await lireReglage(ex, CLE_SEUILS, a)) as Partial<Seuils> | undefined;
	const orange = Number(valeur?.orange);
	const rouge = Number(valeur?.rouge);
	return Number.isInteger(orange) && Number.isInteger(rouge) && orange > 0 && orange <= rouge
		? { orange, rouge }
		: SEUILS_DE_DEPART;
}

/** Ce que la jauge sait des produits : caisse, poids par colis, encombrement d'un produit sans caisse. */
export function produitsPourJauge(produits: ProduitLu[], encombrements: Map<string, Fraction>) {
	const parId = new Map<string, ProduitJauge>();
	for (const p of produits) {
		parId.set(p.id, {
			ref: p.id,
			libelle: p.libelle,
			poidsColisGrammes: p.poids_colis_grammes,
			caisse: p.code_emballage
				? { nature: 'caisse', code: p.code_emballage }
				: p.caisse_a_preciser
					? { nature: 'a_preciser' }
					: { nature: 'sans_caisse', encombrement: encombrements.get(p.id) ?? null }
		});
	}
	return parId;
}

const SANS_VEHICULE = {
	volume: null,
	poidsGrammes: null,
	reserveVolume: ZERO,
	reservePoidsGrammes: 0,
	origineReserve: 'aucune' as const
};

/** Jauge d'un chargement un jour donné, avec les réglages de ce jour (LOG-06). */
export async function jaugeDuJour(
	ctx: ContexteAction,
	e: {
		/** null = tournée sans véhicule : totaux seuls, sans pourcentage ni couleur (F15-T09). */
		vehiculeId: string | null;
		jour: Jour;
		arrets: number;
		charges: Charge[];
		reserveDuJour?: ReserveDuJour | null;
	}
): Promise<{ jauge: Jauge; capacite: Awaited<ReturnType<typeof capaciteDuJour>> }> {
	const cap = e.vehiculeId
		? await capaciteDuJour(ctx.ex, e.vehiculeId, e.jour, e.reserveDuJour)
		: SANS_VEHICULE;
	const [caisses, encombrements, produits, seuils] = await Promise.all([
		caissesDuJour(ctx.ex, e.jour),
		encombrementsDuJour(ctx.ex, e.jour),
		lireProduits(ctx),
		seuilsDuJour(ctx.ex, instantDesReglages(e.jour, ctx.instant))
	]);
	const jauge = calculerJauge({
		arrets: e.arrets,
		charges: e.charges,
		produits: produitsPourJauge(produits, encombrements),
		caisses,
		capacite: cap,
		seuils
	});
	return { jauge, capacite: cap };
}

export async function listerReglagesJauge(ex: Executant) {
	const [caisses, encombrements, capacites, periodes] = await Promise.all([
		ex.select().from(caisse).orderBy(asc(caisse.code), asc(caisse.valableDu), asc(caisse.creeLe)),
		ex
			.select()
			.from(encombrement)
			.orderBy(asc(encombrement.produitRef), asc(encombrement.valableDu)),
		ex.select().from(capacite).orderBy(asc(capacite.valableDu), asc(capacite.creeLe)),
		ex.select().from(reservePeriode).orderBy(asc(reservePeriode.valableDu))
	]);
	return { caisses, encombrements, capacites, periodes };
}
