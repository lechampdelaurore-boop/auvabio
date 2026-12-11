// Tournées de livraison du jour et leurs garde-fous (lot 14.4 ; F15-R01 à R03, R07, R19 à R26 ; D-101, D-102,
// D-107 ; modèle des données § 10.4). Le calcul (ordre, à placer, charges, synthèse) est dans le cœur
// ($lib/logistique/tournees.ts) ; ici, les tournées enregistrées, les verrous et l'historique.
import { randomUUID } from 'node:crypto';
import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { estJour, type Jour } from '../../logistique/dates';
import { type Fraction, lireFraction } from '../../logistique/fraction';
import { ChargeInvalide } from '../../logistique/jauge';
import {
	ajouterArret,
	arretsRestants,
	arretsSansCommande,
	chargesDeLaTournee,
	clientsAPlacer,
	deplacerArret,
	doublonsDesTypes,
	jourDeSemaine,
	ordonner,
	RefusTournee,
	retirerArret,
	synthese,
	tourneesDesTypes,
	transitsDuJour,
	type Arret,
	type ArretType,
	type ChargementEnPlus,
	type CoordonneesClient,
	type LigneDuJour,
	type TourneeDuJour,
	type TourneeType
} from '../../logistique/tournees';
import type { ContexteAction } from '../api/action';
import type { Executant } from '../base/connexion';
import { tracer } from '../base/historique';
import { auteurId, exigerVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { fiche } from '../referentiels/fiche';
import { commandesDuJour } from './commandes';
import { caissesDuJour, jaugeDuJour, vehicules } from './jauge';
import { lireParLApi, lireProduits } from './passerelle';
import { anomalie, journee, sortieClient, tourneeJour, tourneeType } from './schema';
import { NATURES_EN_MOINS } from '../../logistique/preparation';

type LigneTournee = typeof tourneeJour.$inferSelect;
type LigneType = typeof tourneeType.$inferSelect;

/** Traduit un refus du cœur en règle non respectée (422). */
async function garde<T>(f: () => T | Promise<T>): Promise<T> {
	try {
		return await f();
	} catch (e) {
		if (e instanceof RefusTournee || e instanceof ChargeInvalide) {
			throw new RegleNonRespectee(e.message);
		}
		throw e;
	}
}

export function exigerJour(jour: string): asserts jour is Jour {
	if (!estJour(jour)) throw new RegleNonRespectee('jour AAAA-MM-JJ attendu');
}

// Arrêts et chargements reçus par l'API : vérifiés ici, rangés dans la forme du cœur.

const texte = (v: unknown, nom: string, max: number) => {
	if (typeof v !== 'string' || !v.trim() || v.length > max) {
		throw new RegleNonRespectee(`${nom} : texte de 1 à ${max} caractères attendu`);
	}
	return v.trim();
};
const objet = (v: unknown, nom: string) => {
	if (!v || typeof v !== 'object' || Array.isArray(v)) {
		throw new RegleNonRespectee(`${nom} : objet attendu`);
	}
	return v as Record<string, unknown>;
};
const liste = (v: unknown, nom: string, max: number) => {
	if (!Array.isArray(v) || v.length > max) {
		throw new RegleNonRespectee(`${nom} : liste de ${max} éléments au plus attendue`);
	}
	return v as unknown[];
};

/**
 * Arrêts types reçus : `{ client_ref }` ou `{ collecte: libellé, fermes: [identifiants] }`, dans l'ordre ;
 * l'identifiant d'un arrêt existant est gardé, pour que les chargements le désignent.
 */
export async function lireArretsTypes(ctx: ContexteAction, v: unknown): Promise<ArretType[]> {
	const fermes = new Set(
		(await lireParLApi<{ id: string }[]>(ctx, 'fermes.lister')).map((f) => f.id)
	);
	const vus = new Set<string>();
	return liste(v, 'arrêts', 200).map((x, i) => {
		const a = objet(x, `arrêt ${i + 1}`);
		const id = typeof a.id === 'string' && a.id ? a.id : randomUUID();
		if (vus.has(id)) throw new RegleNonRespectee(`arrêt ${i + 1} : identifiant en double`);
		vus.add(id);
		if (a.client_ref !== undefined) {
			const clientRef = texte(a.client_ref, `arrêt ${i + 1} : client_ref`, 80);
			return { id, nature: 'client', clientRef };
		}
		const libelle = texte(a.collecte, `arrêt ${i + 1} : collecte (libellé du point)`, 120);
		const fermesRefs = liste(a.fermes, `arrêt ${i + 1} : fermes`, 50).map((f) => {
			if (typeof f !== 'string' || !fermes.has(f)) {
				throw new RegleNonRespectee(`arrêt ${i + 1} : ferme inconnue`);
			}
			return f;
		});
		if (fermesRefs.length === 0) {
			throw new RegleNonRespectee(`arrêt ${i + 1} : une collecte doit nommer au moins une ferme`);
		}
		return { id, nature: 'collecte', libelle, fermesRefs };
	});
}

/**
 * Chargement en plus reçu : `{ libelle, caisses: { code, nombre } }` ou `{ libelle, volume_gh, poids_grammes }`,
 * `charge` ('depart' ou identifiant d'arrêt), `depose` (identifiant d'arrêt ou 'retour'), `a_confirmer`.
 */
export function lireChargement(
	v: unknown,
	arrets: { id: string }[],
	recurrent: boolean
): ChargementEnPlus {
	const c = objet(v, 'chargement');
	const ids = new Set(arrets.map((a) => a.id));
	const lieu = (x: unknown, nom: string, permis: string) => {
		const l = x ?? permis;
		if (typeof l !== 'string' || (l !== permis && !ids.has(l))) {
			throw new RegleNonRespectee(`${nom} : « ${permis} » ou un arrêt de la tournée`);
		}
		return l;
	};
	let caisses: ChargementEnPlus['caisses'] = null;
	let volume: Fraction | null = null;
	let poidsGrammes: number | null = null;
	if (c.caisses !== undefined && c.caisses !== null) {
		const k = objet(c.caisses, 'caisses');
		const code = texte(k.code, 'code de caisse', 6);
		const nombre = k.nombre;
		if (typeof nombre !== 'number' || !Number.isInteger(nombre) || nombre < 1 || nombre > 10000) {
			throw new RegleNonRespectee('nombre de caisses : entier de 1 à 10 000');
		}
		caisses = { code, nombre };
	} else {
		if (c.volume_gh !== undefined && c.volume_gh !== null) {
			volume = typeof c.volume_gh === 'string' ? lireFraction(c.volume_gh) : null;
			if (!volume || volume.n <= 0)
				throw new RegleNonRespectee('volume_gh : fraction positive (« 4 », « 2/3 »)');
		}
		if (c.poids_grammes !== undefined && c.poids_grammes !== null) {
			const p = c.poids_grammes;
			if (typeof p !== 'number' || !Number.isInteger(p) || p < 0) {
				throw new RegleNonRespectee('poids_grammes : entier positif');
			}
			poidsGrammes = p;
		}
		if (!volume && poidsGrammes === null) {
			throw new RegleNonRespectee('un chargement donne des caisses, ou un volume ou un poids');
		}
	}
	return {
		id: typeof c.id === 'string' && c.id ? c.id : randomUUID(),
		libelle: texte(c.libelle, 'libellé du chargement', 120),
		caisses,
		volume,
		poidsGrammes,
		charge: lieu(c.charge, 'charge', 'depart'),
		depose: lieu(c.depose, 'depose', 'retour'),
		aConfirmer: recurrent ? false : c.a_confirmer === true
	};
}

// Tournées types

export const typesDeTournee = fiche(tourneeType, {
	type: 'logistique_tournee_type',
	libelle: 'tournée type',
	doublons: { logistique_tournee_type_nom: 'une tournée type porte déjà ce nom' },
	pourHistorique: (t) => ({
		nom: t.nom,
		jours: t.jours,
		zone: t.zone,
		vehicule_id: t.vehiculeId,
		actif: t.actif,
		arrets: t.arrets,
		chargements: t.chargements
	})
});

export function exigerJours(jours: number[]) {
	if (!jours.length || jours.some((j) => !Number.isInteger(j) || j < 1 || j > 6)) {
		throw new RegleNonRespectee('jours de livraison : 1 (lundi) à 6 (samedi), au moins un');
	}
	return [...new Set(jours)].sort();
}

export function exigerZone(zone: string | null | undefined) {
	if (zone && !/^[A-Za-z0-9-]{1,10}$/.test(zone)) {
		throw new RegleNonRespectee('zone : code court (lettres, chiffres, tiret ; 10 au plus)');
	}
	return zone || null;
}

export const versType = (t: LigneType): TourneeType => ({
	id: t.id,
	nom: t.nom,
	jours: t.jours,
	zone: t.zone,
	vehiculeId: t.vehiculeId,
	arrets: t.arrets as ArretType[],
	chargements: t.chargements as TourneeType['chargements']
});

export const listerTypes = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(tourneeType)
		.where(tout ? undefined : eq(tourneeType.actif, true))
		.orderBy(asc(tourneeType.nom));

/** Un client inscrit dans deux tournées types actives du même jour de la semaine (F15-R26). */
export async function doublonsDesTypesActifs(ex: Executant) {
	return doublonsDesTypes((await listerTypes(ex)).map(versType));
}

// Tournées du jour

/** Un seul changement à la fois sur les tournées d'un jour : un client n'est que dans une tournée. */
async function verrouillerJour(ex: Executant, jour: Jour) {
	await ex.execute(
		sql`select pg_advisory_xact_lock(42071404, (${jour}::date - date '2000-01-01')::integer)`
	);
}

export const versTournee = (t: LigneTournee): TourneeDuJour => ({
	id: t.id,
	nom: t.nom,
	typeId: t.typeId,
	zone: t.zone,
	arrets: t.arrets as Arret[],
	chargements: t.chargements as ChargementEnPlus[]
});

export async function tourneesDuJour(ex: Executant, jour: Jour) {
	return ex
		.select()
		.from(tourneeJour)
		.where(and(eq(tourneeJour.jour, jour), ne(tourneeJour.etat, 'supprimee')))
		.orderBy(asc(tourneeJour.creeLe), asc(tourneeJour.nom));
}

export async function lireTournee(ex: Executant, id: string, pourChanger = true) {
	const [t] = await ex.select().from(tourneeJour).where(eq(tourneeJour.id, id));
	if (!t) throw new Introuvable('tournée du jour');
	if (pourChanger && t.etat === 'supprimee') {
		throw new RegleNonRespectee('cette tournée est supprimée');
	}
	if (pourChanger && t.etat === 'terminee') {
		throw new RegleNonRespectee('cette tournée est terminée : elle ne change plus');
	}
	return t;
}

/**
 * Lignes des commandes actives d'un jour, dans la forme du cœur. Les anomalies de préparation validées par la
 * coordination (manquant, refus à l'agréage, quantité modifiée) retirent leurs colis : la jauge, la synthèse
 * et la fiche du livreur suivent, avec la mention « modifié à la préparation » (F16-R21). `telles_que_lues`
 * rend les colis prévus, sans correction (liste de préparation).
 */
export async function lignesDuJour(
	ex: Executant,
	jour: Jour,
	tellesQueLues = false
): Promise<LigneDuJour[]> {
	const { commandes, lignes } = await commandesDuJour(ex, jour);
	const actives = new Map(commandes.filter((c) => c.etat === 'active').map((c) => [c.id, c]));
	const enMoins = new Map<string, number>();
	if (!tellesQueLues && lignes.length) {
		const validees = await ex
			.select({ ligneRef: anomalie.ligneRef, colis: anomalie.colisValides })
			.from(anomalie)
			.where(
				and(
					eq(anomalie.etat, 'validee'),
					inArray(anomalie.nature, [...NATURES_EN_MOINS]),
					inArray(
						anomalie.ligneRef,
						lignes.map((l) => l.id)
					)
				)
			);
		for (const a of validees)
			enMoins.set(a.ligneRef, (enMoins.get(a.ligneRef) ?? 0) + (a.colis ?? 0));
	}
	return lignes.flatMap((l) => {
		const c = actives.get(l.commandeId);
		if (!c) return [];
		const moins = enMoins.get(l.id) ?? 0;
		return [
			{
				ref: l.id,
				commandeRef: c.ref,
				clientRef: c.clientRef,
				produitRef: l.produitRef,
				libelle: l.libelle,
				fermeRef: l.fermeRef,
				colis: Math.max(0, l.colis - moins),
				unites: l.unites,
				provenance: l.provenance,
				modifiee: moins > 0
			}
		];
	});
}

export async function sortiesDuJour(ex: Executant, jour: Jour) {
	return ex
		.select()
		.from(sortieClient)
		.where(and(eq(sortieClient.jour, jour), isNull(sortieClient.annuleeLe)))
		.orderBy(asc(sortieClient.clientRef));
}

async function journeeDe(ex: Executant, jour: Jour) {
	await ex.insert(journee).values({ jour }).onConflictDoNothing();
	const [j] = await ex.select().from(journee).where(eq(journee.jour, jour));
	return j;
}

/** Un changement après la validation la remet « à valider de nouveau » (F15-R25). */
async function journeeChangee(ctx: ContexteAction, jour: Jour) {
	const j = await journeeDe(ctx.ex, jour);
	if (j.etat !== 'validee') return;
	await ctx.ex
		.update(journee)
		.set({ etat: 'a_valider_de_nouveau', modifieLe: ctx.instant, version: j.version + 1 })
		.where(eq(journee.jour, jour));
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_journee',
		objetId: j.id,
		action: 'modification',
		avant: { etat: 'validee' },
		apres: { etat: 'a_valider_de_nouveau' }
	});
}

const pourHistorique = (t: TourneeDuJour) => ({
	nom: t.nom,
	arrets: t.arrets.map((a) =>
		a.nature === 'client'
			? { id: a.id, client_ref: a.clientRef, etat: a.etat }
			: { id: a.id, collecte: a.libelle, etat: a.etat }
	),
	chargements: t.chargements.map((c) => ({
		id: c.id,
		libelle: c.libelle,
		a_confirmer: c.aConfirmer
	}))
});

/**
 * Enregistre une tournée changée : version, historique avec l'auteur (F15-R26) ; une tournée validée revient
 * « à valider » et la journée « à valider de nouveau » ; une tournée partie reçoit un avis pour le livreur
 * quand ses arrêts changent (D-101).
 */
async function enregistrer(
	ctx: ContexteAction,
	avant: LigneTournee,
	apres: TourneeDuJour,
	quoi: string,
	autres: Partial<typeof tourneeJour.$inferInsert> = {}
) {
	const arretsChanges = JSON.stringify(avant.arrets) !== JSON.stringify(apres.arrets);
	const partie = avant.etat === 'partie';
	const avis = (avant.avis as unknown[]) ?? [];
	const [ligne] = await ctx.ex
		.update(tourneeJour)
		.set({
			arrets: apres.arrets,
			chargements: apres.chargements,
			etat: avant.etat === 'validee' ? 'a_valider' : avant.etat,
			avis:
				partie && arretsChanges
					? [...avis, { instant: ctx.instant.toISOString(), texte: quoi, acquitte: false }]
					: avis,
			modifieLe: ctx.instant,
			modifiePar: auteurId(ctx.contexte),
			version: avant.version + 1,
			...autres
		})
		.where(eq(tourneeJour.id, avant.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: avant.id,
		action: 'modification',
		avant: { ...pourHistorique(versTournee(avant)), etat: avant.etat },
		apres: { ...pourHistorique(apres), etat: ligne.etat, changement: quoi }
	});
	if (!partie) await journeeChangee(ctx, avant.jour);
	return ligne;
}

/**
 * Crée les tournées du jour à partir des tournées types actives et des commandes lues (F15-R02) ; un type
 * déjà préparé ce jour n'est pas refait (on peut relancer après une nouvelle lecture des commandes).
 */
export async function preparerJour(ctx: ContexteAction, jour: Jour) {
	exigerJour(jour);
	await verrouillerJour(ctx.ex, jour);
	const [types, existantes, lignes, sorties] = await Promise.all([
		listerTypes(ctx.ex),
		tourneesDuJour(ctx.ex, jour),
		lignesDuJour(ctx.ex, jour),
		sortiesDuJour(ctx.ex, jour)
	]);
	const dejaFaits = new Set(existantes.map((t) => t.typeId));
	const aFaire = types.filter((t) => !dejaFaits.has(t.id));
	const places = new Set([
		...existantes.flatMap((t) =>
			versTournee(t).arrets.flatMap((a) => (a.nature === 'client' ? [a.clientRef] : []))
		),
		...sorties.map((s) => s.clientRef)
	]);
	const nouvelles = tourneesDesTypes(aFaire.map(versType), jour, lignes, places, () =>
		randomUUID()
	);
	const vehiculeDe = new Map(aFaire.map((t) => [t.id, t.vehiculeId]));
	for (const t of nouvelles) {
		const [ligne] = await ctx.ex
			.insert(tourneeJour)
			.values({
				id: t.id,
				jour,
				typeId: t.typeId,
				nom: t.nom,
				zone: t.zone,
				vehiculeId: vehiculeDe.get(t.typeId!) ?? null,
				arrets: t.arrets,
				chargements: t.chargements,
				creePar: auteurId(ctx.contexte),
				modifiePar: auteurId(ctx.contexte)
			})
			.returning();
		await tracer(ctx.ex, ctx.contexte, {
			objetType: 'logistique_tournee_jour',
			objetId: ligne.id,
			action: 'creation',
			apres: { jour, type_id: t.typeId, ...pourHistorique(t) }
		});
	}
	if (nouvelles.length) await journeeChangee(ctx, jour);
	return { creees: nouvelles.length, deja_preparees: existantes.length };
}

export async function creerPonctuelle(
	ctx: ContexteAction,
	e: { jour: Jour; nom: string; zone: string | null; vehiculeId: string | null }
) {
	exigerJour(e.jour);
	await verrouillerJour(ctx.ex, e.jour);
	if (e.vehiculeId) await vehicules.lire(ctx.ex, e.vehiculeId);
	const existantes = await tourneesDuJour(ctx.ex, e.jour);
	if (existantes.some((t) => t.nom.toLowerCase() === e.nom.trim().toLowerCase())) {
		throw new RegleNonRespectee('une tournée de ce jour porte déjà ce nom');
	}
	const [ligne] = await ctx.ex
		.insert(tourneeJour)
		.values({
			jour: e.jour,
			nom: e.nom.trim(),
			zone: exigerZone(e.zone),
			vehiculeId: e.vehiculeId,
			creePar: auteurId(ctx.contexte),
			modifiePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: ligne.id,
		action: 'creation',
		apres: { jour: e.jour, nom: ligne.nom, ponctuelle: true }
	});
	await journeeChangee(ctx, e.jour);
	return ligne;
}

/** Lit la tournée à changer, verrouille son jour, vérifie la version donnée (M-02). */
async function pourChanger(ctx: ContexteAction, id: string, version?: number) {
	const t0 = await lireTournee(ctx.ex, id);
	await verrouillerJour(ctx.ex, t0.jour);
	const t = await lireTournee(ctx.ex, id);
	if (version !== undefined) exigerVersion(t, version);
	return t;
}

export async function ajouterArretClient(
	ctx: ContexteAction,
	e: { tourneeId: string; clientRef: string; rang?: number; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const jour = t.jour;
	const [lignes, sorties, toutes] = await Promise.all([
		lignesDuJour(ctx.ex, jour),
		sortiesDuJour(ctx.ex, jour),
		tourneesDuJour(ctx.ex, jour)
	]);
	if (!lignes.some((l) => l.clientRef === e.clientRef)) {
		throw new RegleNonRespectee('ce client n’a pas de commande active ce jour');
	}
	if (sorties.some((s) => s.clientRef === e.clientRef)) {
		throw new RegleNonRespectee(
			'ce client est sorti des tournées de ce jour : le remettre à placer d’abord'
		);
	}
	let horsType = true;
	if (t.typeId) {
		const type = await typesDeTournee.lire(ctx.ex, t.typeId);
		horsType = !versType(type).arrets.some(
			(a) => a.nature === 'client' && a.clientRef === e.clientRef
		);
	}
	const apres = await garde(() =>
		ajouterArret(
			versTournee(t),
			{ id: randomUUID(), nature: 'client', clientRef: e.clientRef, horsType },
			toutes.map(versTournee),
			e.rang
		)
	);
	return enregistrer(
		ctx,
		t,
		apres,
		`client ${e.clientRef} ajouté${horsType ? ' (hors tournée type)' : ''}`
	);
}

export async function ajouterCollecte(
	ctx: ContexteAction,
	e: { tourneeId: string; arret: ArretType; rang?: number; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const collecte = e.arret;
	if (collecte.nature !== 'collecte') throw new RegleNonRespectee('collecte attendue');
	const toutes = (await tourneesDuJour(ctx.ex, t.jour)).map(versTournee);
	const dejaCollectees = new Set(
		toutes.flatMap((x) => x.arrets.flatMap((a) => (a.nature === 'collecte' ? a.fermesRefs : [])))
	);
	if (collecte.fermesRefs.some((f) => dejaCollectees.has(f))) {
		throw new RegleNonRespectee('une de ces fermes est déjà collectée par une tournée de ce jour');
	}
	const apres = await garde(() =>
		ajouterArret(versTournee(t), { ...collecte, id: randomUUID() }, toutes, e.rang)
	);
	return enregistrer(ctx, t, apres, `collecte « ${collecte.libelle} » ajoutée`);
}

export async function retirerUnArret(
	ctx: ContexteAction,
	e: { tourneeId: string; arretId: string; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const { tournee, retire } = await garde(() => retirerArret(versTournee(t), e.arretId));
	const quoi =
		retire.nature === 'client'
			? `client ${retire.clientRef} retiré (à placer)`
			: `collecte « ${retire.libelle} » retirée`;
	return enregistrer(ctx, t, tournee, quoi);
}

export async function deplacerUnArret(
	ctx: ContexteAction,
	e: { tourneeId: string; arretId: string; versId: string; rang?: number; version?: number }
) {
	const de = await pourChanger(ctx, e.tourneeId, e.version);
	const vers = await lireTournee(ctx.ex, e.versId);
	if (vers.jour !== de.jour)
		throw new RegleNonRespectee('les deux tournées doivent être du même jour');
	const r = await garde(() => deplacerArret(versTournee(de), versTournee(vers), e.arretId, e.rang));
	const arret = versTournee(de).arrets.find((a) => a.id === e.arretId)!;
	const qui =
		arret.nature === 'client' ? `client ${arret.clientRef}` : `collecte « ${arret.libelle} »`;
	// Dans la tournée d'arrivée, un client qui n'est pas dans son type est « hors tournée type ».
	if (arret.nature === 'client') {
		let horsType = true;
		if (vers.typeId) {
			const type = versType(await typesDeTournee.lire(ctx.ex, vers.typeId));
			horsType = !type.arrets.some((a) => a.nature === 'client' && a.clientRef === arret.clientRef);
		}
		r.vers = {
			...r.vers,
			arrets: r.vers.arrets.map((a) => (a.id === arret.id ? { ...a, horsType } : a))
		};
	}
	await enregistrer(ctx, de, r.de, `${qui} déplacé vers ${vers.nom}`);
	return enregistrer(ctx, vers, r.vers, `${qui} reçu de ${de.nom}`);
}

export async function ordonnerTournee(
	ctx: ContexteAction,
	e: { tourneeId: string; ordre: string[]; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const apres = await garde(() => ordonner(versTournee(t), e.ordre));
	return enregistrer(ctx, t, apres, 'ordre des arrêts changé');
}

export async function changerVehicule(
	ctx: ContexteAction,
	e: { tourneeId: string; vehiculeId: string | null; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	if (t.etat === 'partie')
		throw new RegleNonRespectee('la tournée est partie : son véhicule ne change plus');
	if (e.vehiculeId) await vehicules.lire(ctx.ex, e.vehiculeId);
	return enregistrer(ctx, t, versTournee(t), `véhicule changé`, { vehiculeId: e.vehiculeId });
}

/** Réserve du jour d'une tournée (F15-T17) : avec son motif ; `null` revient à la réserve du véhicule. */
export async function changerReserve(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		reserve: { volume: Fraction; grammes: number; motif: string } | null;
		version?: number;
	}
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	if (e.reserve && !e.reserve.motif.trim()) {
		throw new RegleNonRespectee('une réserve du jour se donne avec son motif');
	}
	return enregistrer(
		ctx,
		t,
		versTournee(t),
		e.reserve ? `réserve du jour : ${e.reserve.motif.trim()}` : 'réserve du jour retirée',
		{
			reserveN: e.reserve?.volume.n ?? null,
			reserveD: e.reserve?.volume.d ?? null,
			reserveGrammes: e.reserve?.grammes ?? null,
			reserveMotif: e.reserve?.motif.trim() ?? null
		}
	);
}

export async function ecrireChargement(
	ctx: ContexteAction,
	e: { tourneeId: string; chargement: unknown; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const tournee = versTournee(t);
	const c = lireChargement(e.chargement, tournee.arrets, false);
	const existe = tournee.chargements.some((x) => x.id === c.id);
	const chargements = existe
		? tournee.chargements.map((x) => (x.id === c.id ? c : x))
		: [...tournee.chargements, c];
	return enregistrer(
		ctx,
		t,
		{ ...tournee, chargements },
		`chargement « ${c.libelle} » ${existe ? 'changé' : 'ajouté'}`
	);
}

export async function retirerChargement(
	ctx: ContexteAction,
	e: { tourneeId: string; chargementId: string; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	const tournee = versTournee(t);
	const c = tournee.chargements.find((x) => x.id === e.chargementId);
	if (!c) throw new Introuvable('chargement en plus');
	return enregistrer(
		ctx,
		t,
		{ ...tournee, chargements: tournee.chargements.filter((x) => x.id !== c.id) },
		`chargement « ${c.libelle} » retiré`
	);
}

/**
 * Supprime une tournée du jour (F15-R26) : jamais partie ; si elle a des clients, la confirmation est
 * demandée et ils retournent « à placer ».
 */
export async function supprimerTournee(
	ctx: ContexteAction,
	e: { tourneeId: string; confirmer: boolean; version?: number }
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	if (t.etat === 'partie') throw new RegleNonRespectee('une tournée partie ne se supprime pas');
	const clients = versTournee(t).arrets.filter((a) => a.nature === 'client');
	if (clients.length && !e.confirmer) {
		throw new RegleNonRespectee(
			`confirmation demandée : ${clients.length} client${clients.length > 1 ? 's retourneront' : ' retournera'} « à placer »`
		);
	}
	const [ligne] = await ctx.ex
		.update(tourneeJour)
		.set({
			etat: 'supprimee',
			modifieLe: ctx.instant,
			modifiePar: auteurId(ctx.contexte),
			version: t.version + 1
		})
		.where(eq(tourneeJour.id, t.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: t.id,
		action: 'archivage',
		avant: { etat: t.etat, ...pourHistorique(versTournee(t)) },
		apres: {
			etat: 'supprimee',
			a_placer: clients.map((a) => (a.nature === 'client' ? a.clientRef : ''))
		}
	});
	await journeeChangee(ctx, t.jour);
	return ligne;
}

// « À placer », sorties et validation (F15-R03, F15-R25)

export async function sortirClient(
	ctx: ContexteAction,
	e: { jour: Jour; clientRef: string; nature: 'transporteur' | 'report'; motif: string | null }
) {
	exigerJour(e.jour);
	await verrouillerJour(ctx.ex, e.jour);
	const motif = e.motif?.trim() || null;
	if (e.nature === 'report' && !motif) {
		throw new RegleNonRespectee(
			'un report se donne avec son motif (client fermé, livraison avancée…)'
		);
	}
	const [lignes, toutes, sorties] = await Promise.all([
		lignesDuJour(ctx.ex, e.jour),
		tourneesDuJour(ctx.ex, e.jour),
		sortiesDuJour(ctx.ex, e.jour)
	]);
	if (!lignes.some((l) => l.clientRef === e.clientRef)) {
		throw new RegleNonRespectee('ce client n’a pas de commande active ce jour');
	}
	if (sorties.some((s) => s.clientRef === e.clientRef)) {
		throw new RegleNonRespectee('ce client est déjà sorti des tournées de ce jour');
	}
	const dans = toutes.find((t) =>
		versTournee(t).arrets.some((a) => a.nature === 'client' && a.clientRef === e.clientRef)
	);
	if (dans) {
		throw new RegleNonRespectee(`ce client est dans la tournée ${dans.nom} : l’en retirer d’abord`);
	}
	const [ligne] = await ctx.ex
		.insert(sortieClient)
		.values({
			jour: e.jour,
			clientRef: e.clientRef,
			nature: e.nature,
			motif,
			creePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_sortie_client',
		objetId: ligne.id,
		action: 'creation',
		apres: { jour: e.jour, client_ref: e.clientRef, nature: e.nature, motif }
	});
	await journeeChangee(ctx, e.jour);
	return ligne;
}

export async function remettreAPlacer(ctx: ContexteAction, e: { jour: Jour; clientRef: string }) {
	exigerJour(e.jour);
	await verrouillerJour(ctx.ex, e.jour);
	const [s] = (await sortiesDuJour(ctx.ex, e.jour)).filter((x) => x.clientRef === e.clientRef);
	if (!s) throw new Introuvable('sortie de ce client ce jour');
	const [ligne] = await ctx.ex
		.update(sortieClient)
		.set({ annuleeLe: ctx.instant, annuleePar: auteurId(ctx.contexte) })
		.where(eq(sortieClient.id, s.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_sortie_client',
		objetId: s.id,
		action: 'archivage',
		avant: { nature: s.nature, motif: s.motif },
		apres: { remis_a_placer: true }
	});
	await journeeChangee(ctx, e.jour);
	return ligne;
}

/** État complet d'un jour : tournées, « à placer », sorties, transit, alertes ; jauges si demandées. */
export async function etatDuJour(ctx: ContexteAction, jour: Jour, avecJauges = true) {
	exigerJour(jour);
	const [lignes, lignesTournees, sorties, j, doublons] = await Promise.all([
		lignesDuJour(ctx.ex, jour),
		tourneesDuJour(ctx.ex, jour),
		sortiesDuJour(ctx.ex, jour),
		ctx.ex.select().from(journee).where(eq(journee.jour, jour)),
		doublonsDesTypesActifs(ctx.ex)
	]);
	const toutes = lignesTournees.map(versTournee);
	const aPlacer = clientsAPlacer(lignes, toutes, new Set(sorties.map((s) => s.clientRef)));
	const { transits, collecteApresClient } = transitsDuJour(toutes, lignes);
	const semaine = jourDeSemaine(jour);
	const tournees = [];
	for (const ligne of lignesTournees) {
		const t = versTournee(ligne);
		const alertes = arretsSansCommande(t, lignes).map((a) => ({
			arret_id: a.id,
			texte: 'ce client n’a plus de commande active ce jour'
		}));
		let jauge = null;
		let restant = null;
		if (avecJauges) {
			const reserveDuJour =
				ligne.reserveN !== null && ligne.reserveD !== null
					? { volume: { n: ligne.reserveN, d: ligne.reserveD }, grammes: ligne.reserveGrammes ?? 0 }
					: null;
			jauge = await garde(() =>
				jaugeDuJour(ctx, {
					vehiculeId: ligne.vehiculeId,
					jour,
					arrets: t.arrets.length,
					charges: chargesDeLaTournee(t, lignes, toutes),
					reserveDuJour
				})
			);
			if (ligne.etat === 'partie') {
				restant = await garde(() =>
					jaugeDuJour(ctx, {
						vehiculeId: ligne.vehiculeId,
						jour,
						arrets: arretsRestants(t),
						charges: chargesDeLaTournee(t, lignes, toutes, true),
						reserveDuJour
					})
				);
			}
		}
		tournees.push({ ligne, tournee: t, alertes, jauge, restant });
	}
	return {
		jour,
		etat: j[0]?.etat ?? 'a_valider',
		validee_le: j[0]?.valideeLe ?? null,
		tournees,
		a_placer: aPlacer,
		sorties,
		transits,
		collecte_apres_client: collecteApresClient,
		doublons_des_types: doublons.filter((d) => d.jour === semaine)
	};
}

/** Valide les tournées d'un jour (F15-R25) : impossible tant qu'un client reste à placer. */
export async function validerJour(ctx: ContexteAction, jour: Jour) {
	exigerJour(jour);
	await verrouillerJour(ctx.ex, jour);
	const e = await etatDuJour(ctx, jour, false);
	if (e.a_placer.length) {
		throw new RegleNonRespectee(
			`${e.a_placer.length} client${e.a_placer.length > 1 ? 's restent' : ' reste'} « à placer » : les placer, ou les sortir (transporteur, report)`
		);
	}
	if (e.collecte_apres_client.length) {
		throw new RegleNonRespectee(
			'une collecte passe après le client qu’elle doit livrer dans la même tournée : changer l’ordre'
		);
	}
	if (!e.tournees.length) throw new RegleNonRespectee('aucune tournée ce jour');
	const j = await journeeDe(ctx.ex, jour);
	if (j.etat === 'validee')
		throw new RegleNonRespectee('les tournées de ce jour sont déjà validées');
	await ctx.ex
		.update(tourneeJour)
		.set({ etat: 'validee', modifieLe: ctx.instant, modifiePar: auteurId(ctx.contexte) })
		.where(and(eq(tourneeJour.jour, jour), eq(tourneeJour.etat, 'a_valider')));
	const [apres] = await ctx.ex
		.update(journee)
		.set({
			etat: 'validee',
			valideeLe: ctx.instant,
			valideePar: auteurId(ctx.contexte),
			modifieLe: ctx.instant,
			version: j.version + 1
		})
		.where(eq(journee.jour, jour))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_journee',
		objetId: j.id,
		action: 'validation',
		avant: { etat: j.etat },
		apres: { etat: 'validee', tournees: e.tournees.map((t) => t.ligne.nom) }
	});
	return apres;
}

/** Départ d'une tournée : la journée doit être validée ; la jauge au départ est gardée (F15-R20). */
export async function partir(
	ctx: ContexteAction,
	e: { tourneeId: string; version?: number },
	versApi: (jauge: Awaited<ReturnType<typeof jaugeDuJour>>) => unknown
) {
	const t = await pourChanger(ctx, e.tourneeId, e.version);
	if (t.etat === 'partie') throw new RegleNonRespectee('cette tournée est déjà partie');
	if (t.etat !== 'validee') {
		throw new RegleNonRespectee('les tournées de ce jour doivent être validées avant le départ');
	}
	const jour = t.jour;
	const [lignes, toutes] = await Promise.all([
		lignesDuJour(ctx.ex, jour),
		tourneesDuJour(ctx.ex, jour)
	]);
	const tournee = versTournee(t);
	const jauge = await garde(() =>
		jaugeDuJour(ctx, {
			vehiculeId: t.vehiculeId,
			jour,
			arrets: tournee.arrets.length,
			charges: chargesDeLaTournee(tournee, lignes, toutes.map(versTournee)),
			reserveDuJour:
				t.reserveN !== null && t.reserveD !== null
					? { volume: { n: t.reserveN, d: t.reserveD }, grammes: t.reserveGrammes ?? 0 }
					: null
		})
	);
	const [ligne] = await ctx.ex
		.update(tourneeJour)
		.set({
			etat: 'partie',
			partieLe: ctx.instant,
			jaugeDepart: versApi(jauge),
			modifieLe: ctx.instant,
			modifiePar: auteurId(ctx.contexte),
			version: t.version + 1
		})
		.where(eq(tourneeJour.id, t.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: t.id,
		action: 'modification',
		avant: { etat: t.etat },
		apres: { etat: 'partie' }
	});
	return ligne;
}

/** Le livreur a lu les avis de changement de sa tournée (D-101). */
export async function acquitterAvis(ctx: ContexteAction, e: { tourneeId: string }) {
	const t = await lireTournee(ctx.ex, e.tourneeId);
	const avis = (t.avis as { acquitte: boolean }[]).map((a) => ({ ...a, acquitte: true }));
	const [ligne] = await ctx.ex
		.update(tourneeJour)
		.set({ avis })
		.where(eq(tourneeJour.id, t.id))
		.returning();
	return ligne;
}

// Synthèse transporteur (F15-R23)

export async function syntheseTransporteur(ctx: ContexteAction, tourneeId: string) {
	const t = await lireTournee(ctx.ex, tourneeId, false);
	const jour = t.jour;
	const [lignes, { clients }, produits, caisses] = await Promise.all([
		lignesDuJour(ctx.ex, jour),
		commandesDuJour(ctx.ex, jour),
		lireProduits(ctx),
		caissesDuJour(ctx.ex, jour)
	]);
	const coordonnees = new Map<string, CoordonneesClient>(
		clients.map((c) => [
			c.ref,
			{ nom: c.nom, adresse: c.adresse, telephone: c.telephone, observations: c.observations }
		])
	);
	const parId = new Map(produits.map((p) => [p.id, p]));
	const poidsDuColis = (ref: string | null) => {
		const p = ref ? parId.get(ref) : undefined;
		if (!p || p.poids_colis_grammes === null) return null;
		if (p.caisse_a_preciser) return null;
		if (!p.code_emballage) return p.poids_colis_grammes;
		const vide = caisses.get(p.code_emballage)?.poidsVideGrammes;
		return vide === undefined || vide === null ? null : p.poids_colis_grammes + vide;
	};
	return { ligne: t, synthese: synthese(versTournee(t), lignes, coordonnees, poidsDuColis) };
}

/**
 * État d'un arrêt client changé par sa livraison (lot 14.6) : livré, non livré, ou de nouveau à livrer quand
 * la livraison est rouverte. Tracé ; ni avis au livreur, ni journée à revalider (ce n'est pas un changement
 * de tournée).
 */
export async function marquerArret(
	ctx: ContexteAction,
	tourneeId: string,
	arretId: string,
	etat: Arret['etat']
) {
	const t = await lireTournee(ctx.ex, tourneeId);
	await verrouillerJour(ctx.ex, t.jour);
	const tournee = versTournee(t);
	const avant = tournee.arrets.find((a) => a.id === arretId);
	if (!avant) throw new Introuvable('arrêt de cette tournée');
	const arrets = tournee.arrets.map((a) => (a.id === arretId ? { ...a, etat } : a));
	await ctx.ex
		.update(tourneeJour)
		.set({
			arrets,
			modifieLe: ctx.instant,
			modifiePar: auteurId(ctx.contexte),
			version: t.version + 1
		})
		.where(eq(tourneeJour.id, t.id));
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: t.id,
		action: 'modification',
		avant: { arret_id: arretId, etat: avant.etat },
		apres: { arret_id: arretId, etat }
	});
}

/** Passe une tournée partie à « terminée », ou une tournée terminée de nouveau à « partie ». */
export async function changerEtatTournee(
	ctx: ContexteAction,
	tourneeId: string,
	etat: 'partie' | 'terminee'
) {
	const [t] = await ctx.ex.select().from(tourneeJour).where(eq(tourneeJour.id, tourneeId));
	if (!t) throw new Introuvable('tournée du jour');
	if (t.etat === etat) return t;
	const [apres] = await ctx.ex
		.update(tourneeJour)
		.set({
			etat,
			modifieLe: ctx.instant,
			modifiePar: auteurId(ctx.contexte),
			version: t.version + 1
		})
		.where(eq(tourneeJour.id, t.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_tournee_jour',
		objetId: t.id,
		action: 'modification',
		avant: { etat: t.etat },
		apres: { etat }
	});
	return apres;
}
