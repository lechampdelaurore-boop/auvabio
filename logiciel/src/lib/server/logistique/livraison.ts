// Livraison d'un arrêt, réserves, vente à la sauvette, caisses par client, fin de tournée (lot 14.6 ;
// F17-R08, R14 à R21 ; F18-R04, R10, R11, R14 ; D-098 à D-103, D-107 ; modèle des données § 10.6, § 10.7).
// Réserves, ventes et écarts de caisses partent en requêtes par le circuit commun.
import { createHash } from 'node:crypto';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Jour } from '../../logistique/dates';
import {
	caissesDeposees,
	finDeTournee,
	RefusLivraison,
	sommeCaisses,
	stockApres,
	verifierReserve,
	type Caisses,
	type CategorieReserve,
	type LigneLivree
} from '../../logistique/livraison';
import type { ContexteAction } from '../api/action';
import type { Executant } from '../base/connexion';
import { tracer } from '../base/historique';
import { auteurId, Introuvable, RegleNonRespectee } from '../base/objets';
import { creerBrouillon, envoyer } from '../requetes/requetes';
import { enregistrerTypeRequete } from '../requetes/types';
import { formatDe, TAILLE_MAX_PHOTO } from '../stock/photos';
import { lireParLApi, lireProduits } from './passerelle';
import {
	finTournee,
	livraison,
	mouvementCaisse,
	photoLivraison,
	reserve,
	tourneeJour,
	vente
} from './schema';
import {
	changerEtatTournee,
	lignesDuJour,
	lireTournee,
	marquerArret,
	versTournee
} from './tournees';

function garde<T>(f: () => T): T {
	try {
		return f();
	} catch (e) {
		if (e instanceof RefusLivraison) throw new RegleNonRespectee(e.message);
		throw e;
	}
}

// Types de requête du lot 14.6 (§ 10.7) : la cible est l'identifiant de la réserve, de la vente, ou de la fin
// de tournée suivi du code de caisse. Pas de valeur officielle à comparer : chaque ligne se valide une à une.

const reglage = {
	saisissent: ['batiment' as const, 'coordination' as const],
	controlent: ['coordination' as const],
	seuilEcart: 0,
	delaiAlerteHeures: 4
};

async function marquerValidee(
	ex: Executant,
	contexte: Parameters<typeof tracer>[1],
	table: typeof reserve | typeof vente,
	objetType: string,
	id: string
) {
	const [avant] = await ex.select({ etat: table.etat }).from(table).where(eq(table.id, id));
	if (!avant) throw new Introuvable(objetType);
	await ex.update(table).set({ etat: 'validee' }).where(eq(table.id, id));
	await tracer(ex, contexte, {
		objetType,
		objetId: id,
		action: 'validation',
		avant: { etat: avant.etat },
		apres: { etat: 'validee' }
	});
}

enregistrerTypeRequete({
	code: 'reserve_livraison',
	libelle: 'Réserve à la livraison',
	reglageParDefaut: reglage,
	async verifierCible(ex, cible) {
		const [r] = await ex.select({ id: reserve.id }).from(reserve).where(eq(reserve.id, cible));
		if (!r) throw new RegleNonRespectee('réserve inconnue');
	},
	theorique: () => Promise.resolve(null),
	appliquer: (ex, contexte, ligne) =>
		marquerValidee(ex, contexte, reserve, 'logistique_reserve', ligne.cible)
});

enregistrerTypeRequete({
	code: 'vente_sauvette',
	libelle: 'Vente à la sauvette (à ajouter à la commande dans l’outil de vente)',
	reglageParDefaut: reglage,
	async verifierCible(ex, cible) {
		const [v] = await ex.select({ id: vente.id }).from(vente).where(eq(vente.id, cible));
		if (!v) throw new RegleNonRespectee('vente inconnue');
	},
	theorique: () => Promise.resolve(null),
	appliquer: (ex, contexte, ligne) =>
		marquerValidee(ex, contexte, vente, 'logistique_vente', ligne.cible)
});

enregistrerTypeRequete({
	code: 'ecart_caisses',
	libelle: 'Écart de caisses',
	reglageParDefaut: reglage,
	theorique: () => Promise.resolve(null),
	// Validée : prise en compte, sans autre effet (§ 10.7).
	appliquer: () => Promise.resolve()
});

/** Envoie des lignes en une requête d'un type donné ; rend la requête et ses lignes, dans l'ordre donné. */
async function envoyerEnRequete(
	ctx: ContexteAction,
	type: string,
	commentaire: string,
	lignes: { cible: string; quantite: number }[]
) {
	if (!lignes.length) return null;
	const { requete: brouillon } = await creerBrouillon(
		ctx.ex,
		ctx.contexte,
		ctx.appelant.droits,
		{ type, commentaire, lignes },
		ctx.instant
	);
	const r = await envoyer(ctx.ex, ctx.contexte, brouillon.id, brouillon.version, ctx.instant);
	return { requeteId: r.requete.id, lignes: r.lignes };
}

// Photos (dépôt chez un client absent, réserve)

async function garderPhoto(ctx: ContexteAction, contenu: string) {
	if (!/^[A-Za-z0-9+/]+={0,2}$/.test(contenu)) {
		throw new RegleNonRespectee('photo : contenu en base 64 attendu');
	}
	const octets = Buffer.from(contenu, 'base64');
	if (octets.length > TAILLE_MAX_PHOTO) {
		throw new RegleNonRespectee(
			'photo trop lourde : 300 Ko au plus (le téléphone la réduit avant l’envoi)'
		);
	}
	const format = formatDe(octets);
	if (!format) throw new RegleNonRespectee('format de photo non reconnu (JPEG, PNG ou WebP)');
	const [p] = await ctx.ex
		.insert(photoLivraison)
		.values({
			typeMime: format,
			octets,
			empreinte: createHash('sha256').update(octets).digest('hex'),
			priseLe: ctx.instant,
			creePar: auteurId(ctx.contexte)
		})
		.returning({ id: photoLivraison.id });
	return p.id;
}

// Lecture d'une livraison

/** Stock de caisses de clients : somme de leurs mouvements, par code (F18-R11). */
export async function stockDesCaisses(ex: Executant, clients?: string[]) {
	const lignes = await ex
		.select({
			client: mouvementCaisse.clientRef,
			code: mouvementCaisse.code,
			total: sql<number>`sum(${mouvementCaisse.quantite})::integer`
		})
		.from(mouvementCaisse)
		.where(
			clients ? inArray(mouvementCaisse.clientRef, clients.length ? clients : ['']) : undefined
		)
		.groupBy(mouvementCaisse.clientRef, mouvementCaisse.code)
		.orderBy(asc(mouvementCaisse.clientRef), asc(mouvementCaisse.code));
	const parClient = new Map<string, Caisses>();
	for (const l of lignes) {
		if (!l.total) continue;
		const c = parClient.get(l.client) ?? {};
		c[l.code] = l.total;
		parClient.set(l.client, c);
	}
	return parClient;
}

async function arretClient(
	ctx: ContexteAction,
	tourneeId: string,
	arretId: string,
	pourChanger = true
) {
	const t = await lireTournee(ctx.ex, tourneeId, pourChanger);
	const a = versTournee(t).arrets.find((x) => x.id === arretId);
	if (!a || a.nature !== 'client') throw new Introuvable('arrêt client de cette tournée');
	return { tournee: t, arret: a };
}

/** Lignes livrées à un client, avec la caisse de chaque produit (colis corrigés par la préparation). */
async function lignesDuClient(ctx: ContexteAction, jour: Jour, clientRef: string) {
	const [lignes, produits] = await Promise.all([lignesDuJour(ctx.ex, jour), lireProduits(ctx)]);
	const parId = new Map(produits.map((p) => [p.id, p]));
	return lignes
		.filter((l) => l.clientRef === clientRef)
		.map((l): LigneLivree => {
			const p = l.produitRef ? parId.get(l.produitRef) : undefined;
			return {
				ref: l.ref,
				produitRef: l.produitRef,
				libelle: p?.libelle ?? l.libelle,
				colis: l.colis,
				caisse: p?.code_emballage ?? null,
				aPreciser: !p || p.caisse_a_preciser
			};
		});
}

async function livraisonDe(ex: Executant, tourneeId: string, arretId: string) {
	const [l] = await ex
		.select()
		.from(livraison)
		.where(and(eq(livraison.tourneeId, tourneeId), eq(livraison.arretId, arretId)));
	return l ?? null;
}

async function livraisonPourEcrire(ctx: ContexteAction, tourneeId: string, arretId: string) {
	const { tournee: t, arret } = await arretClient(ctx, tourneeId, arretId);
	if (t.etat !== 'partie') {
		throw new RegleNonRespectee(
			'la tournée n’est pas partie : la livraison se note pendant la tournée'
		);
	}
	await ctx.ex
		.insert(livraison)
		.values({ tourneeId, arretId, clientRef: arret.clientRef })
		.onConflictDoNothing();
	const [l] = await ctx.ex
		.select()
		.from(livraison)
		.where(and(eq(livraison.tourneeId, tourneeId), eq(livraison.arretId, arretId)))
		.for('update');
	return { tournee: t, arret, livraison: l };
}

const exigerEnCours = (l: { etat: string }) => {
	if (l.etat !== 'en_cours') {
		throw new RegleNonRespectee('cette livraison est déjà validée : la rouvrir pour la changer');
	}
};

const reservesDe = (ex: Executant, livraisonId: string) =>
	ex
		.select()
		.from(reserve)
		.where(
			and(
				eq(reserve.livraisonId, livraisonId),
				inArray(reserve.etat, ['a_envoyer', 'envoyee', 'validee'])
			)
		)
		.orderBy(asc(reserve.saisieLe));

const ventesDe = (ex: Executant, livraisonId: string) =>
	ex
		.select()
		.from(vente)
		.where(
			and(
				eq(vente.livraisonId, livraisonId),
				inArray(vente.etat, ['a_envoyer', 'envoyee', 'validee'])
			)
		)
		.orderBy(asc(vente.saisieLe));

/** Fiche de livraison d'un client : lignes, réserves, ventes, caisses pré-remplies, stock de caisses. */
export async function lireLivraison(ctx: ContexteAction, tourneeId: string, arretId: string) {
	const { tournee: t, arret } = await arretClient(ctx, tourneeId, arretId, false);
	const l = await livraisonDe(ctx.ex, tourneeId, arretId);
	const lignes = await lignesDuClient(ctx, t.jour, arret.clientRef);
	const reserves = l ? await reservesDe(ctx.ex, l.id) : [];
	const ventes = l ? await ventesDe(ctx.ex, l.id) : [];
	const proposees = caissesDeposees(lignes, reserves, ventes);
	const stock = (await stockDesCaisses(ctx.ex, [arret.clientRef])).get(arret.clientRef) ?? {};
	return { tournee: t, arret, livraison: l, lignes, reserves, ventes, proposees, stock };
}

// Réserves et ventes

export async function noterReserve(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		arretId: string;
		ligneRef: string;
		categorie: CategorieReserve;
		colis: number;
		repris: boolean | null;
		commentaire: string | null;
		photo: string | null;
	}
) {
	const {
		tournee: t,
		arret,
		livraison: l
	} = await livraisonPourEcrire(ctx, e.tourneeId, e.arretId);
	exigerEnCours(l);
	const lignes = await lignesDuClient(ctx, t.jour, arret.clientRef);
	const ligne = lignes.find((x) => x.ref === e.ligneRef);
	if (!ligne) throw new RegleNonRespectee('ce produit n’est pas livré à ce client');
	const repris = e.categorie === 'manquant' ? null : e.repris;
	const deja = await reservesDe(ctx.ex, l.id);
	garde(() => verifierReserve(ligne, deja, { ...e, repris }));
	const photoId = e.photo ? await garderPhoto(ctx, e.photo) : null;
	const [r] = await ctx.ex
		.insert(reserve)
		.values({
			livraisonId: l.id,
			ligneRef: e.ligneRef,
			categorie: e.categorie,
			colis: e.colis,
			repris,
			commentaire: e.commentaire?.trim() || null,
			photoId,
			saisieLe: ctx.instant,
			creePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_reserve',
		objetId: r.id,
		action: 'creation',
		apres: { ligne_ref: e.ligneRef, categorie: e.categorie, colis: e.colis, repris }
	});
	return r;
}

async function retirerNotee(
	ctx: ContexteAction,
	table: typeof reserve | typeof vente,
	objetType: string,
	id: string,
	confirmer: boolean
) {
	const [x] = await ctx.ex
		.select({ id: table.id, etat: table.etat, livraisonId: table.livraisonId })
		.from(table)
		.where(eq(table.id, id));
	if (!x) throw new Introuvable(objetType === 'logistique_reserve' ? 'réserve' : 'vente');
	const [l] = await ctx.ex.select().from(livraison).where(eq(livraison.id, x.livraisonId));
	exigerEnCours(l);
	if (x.etat !== 'a_envoyer')
		throw new RegleNonRespectee('déjà envoyée : la coordination la traite');
	if (!confirmer) throw new RegleNonRespectee('confirmation demandée pour retirer');
	await ctx.ex.update(table).set({ etat: 'retiree' }).where(eq(table.id, id));
	await tracer(ctx.ex, ctx.contexte, {
		objetType,
		objetId: id,
		action: 'archivage',
		avant: { etat: x.etat },
		apres: { etat: 'retiree' }
	});
	return { id, etat: 'retiree' };
}

export const retirerReserve = (ctx: ContexteAction, id: string) =>
	retirerNotee(ctx, reserve, 'logistique_reserve', id, true);

export const retirerVente = (ctx: ContexteAction, id: string, confirmer: boolean) =>
	retirerNotee(ctx, vente, 'logistique_vente', id, confirmer);

/**
 * Vente à la sauvette (F17-R17, R21) : produit et ferme choisis librement ; si le produit n'a pas de type de
 * caisse connu, le code est demandé (ou « sans caisse »).
 */
export async function noterVente(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		arretId: string;
		produitRef: string;
		fermeRef: string;
		colis: number;
		caisse: string | null | undefined;
		commentaire: string | null;
	}
) {
	const { livraison: l } = await livraisonPourEcrire(ctx, e.tourneeId, e.arretId);
	exigerEnCours(l);
	const p = (await lireProduits(ctx)).find((x) => x.id === e.produitRef);
	if (!p) throw new Introuvable('produit');
	const fermes = await lireParLApi<{ id: string }[]>(ctx, 'fermes.lister');
	if (!fermes.some((f) => f.id === e.fermeRef)) throw new Introuvable('ferme');
	let caisse: string | null;
	if (e.caisse !== undefined) caisse = e.caisse;
	else if (p.code_emballage) caisse = p.code_emballage;
	else if (p.caisse_a_preciser) {
		throw new RegleNonRespectee(
			'type de caisse inconnu pour ce produit : le donner, ou « sans caisse »'
		);
	} else caisse = null;
	if (!Number.isInteger(e.colis) || e.colis < 1) {
		throw new RegleNonRespectee('une vente porte au moins 1 colis');
	}
	const [v] = await ctx.ex
		.insert(vente)
		.values({
			livraisonId: l.id,
			produitRef: e.produitRef,
			fermeRef: e.fermeRef,
			colis: e.colis,
			caisse,
			commentaire: e.commentaire?.trim() || null,
			saisieLe: ctx.instant,
			creePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_vente',
		objetId: v.id,
		action: 'creation',
		apres: { produit_ref: e.produitRef, ferme_ref: e.fermeRef, colis: e.colis, caisse }
	});
	return v;
}

// Validation d'une livraison

/**
 * Valide la livraison d'un client (F17-R19, F18-R04, R10, R14) : réceptionnaire, ou client absent avec la
 * photo du dépôt ; caisses déposées (pré-remplies, corrigeables ; un produit « caisse à préciser » attend son
 * code) et reprises ; un stock de caisses qui deviendrait négatif avertit et attend la confirmation, puis
 * l'écart part en requête. Les mouvements de caisses ne s'écrivent qu'une fois. Réserves et ventes partent en
 * requêtes à la coordination.
 */
export async function validerLivraison(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		arretId: string;
		receptionnaire: string | null;
		clientAbsent: boolean;
		photo: string | null;
		deposees?: Caisses;
		reprises: Caisses;
		precises: Record<string, string | null>;
		saisieDifferee: boolean;
		confirmer: boolean;
	}
) {
	const {
		tournee: t,
		arret,
		livraison: l
	} = await livraisonPourEcrire(ctx, e.tourneeId, e.arretId);
	exigerEnCours(l);
	if (e.clientAbsent && !e.photo) throw new RegleNonRespectee('photo du dépôt obligatoire');
	if (!e.clientAbsent && !e.receptionnaire?.trim()) {
		throw new RegleNonRespectee('choisir le réceptionnaire, ou « client absent »');
	}
	const lignes = await lignesDuClient(ctx, t.jour, arret.clientRef);
	const reserves = await reservesDe(ctx.ex, l.id);
	const ventes = await ventesDe(ctx.ex, l.id);
	const proposees = caissesDeposees(lignes, reserves, ventes, e.precises);
	if (!e.deposees && proposees.aPreciser.length) {
		throw new RegleNonRespectee(
			`type de caisse à préciser pour : ${proposees.aPreciser.map((x) => `${x.libelle} (${x.colis} colis)`).join(', ')}`
		);
	}
	const deposees = e.deposees ?? proposees.deposees;
	const stock = (await stockDesCaisses(ctx.ex, [arret.clientRef])).get(arret.clientRef) ?? {};
	const { negatifs } = stockApres(stock, deposees, e.reprises);
	if (negatifs.length && !e.confirmer) {
		throw new RegleNonRespectee(
			`le compte de caisses du client passerait sous zéro (${negatifs.map((n) => `${n.code} : ${n.solde}`).join(', ')}) : confirmer si ce sont bien les caisses reprises`
		);
	}
	const photoId = e.clientAbsent && e.photo ? await garderPhoto(ctx, e.photo) : null;
	const par = auteurId(ctx.contexte);
	const mouvements = [
		...Object.entries(deposees).map(([code, n]) => ({
			code,
			quantite: n,
			nature: 'depot' as const
		})),
		...Object.entries(e.reprises).map(([code, n]) => ({
			code,
			quantite: -n,
			nature: 'reprise' as const
		}))
	].filter((m) => m.quantite !== 0);
	if (mouvements.length) {
		await ctx.ex.insert(mouvementCaisse).values(
			mouvements.map((m) => ({
				...m,
				clientRef: arret.clientRef,
				livraisonId: l.id,
				instant: ctx.instant,
				creePar: par
			}))
		);
	}
	const [apres] = await ctx.ex
		.update(livraison)
		.set({
			etat: 'livree',
			receptionnaire: e.clientAbsent ? null : e.receptionnaire!.trim(),
			clientAbsent: e.clientAbsent,
			photoDepotId: photoId,
			saisieDifferee: e.saisieDifferee,
			caissesDeposees: deposees,
			caissesReprises: e.reprises,
			valideeLe: ctx.instant,
			valideePar: par,
			version: l.version + 1
		})
		.where(eq(livraison.id, l.id))
		.returning();
	await marquerArret(ctx, t.id, arret.id, 'livre');
	const qui = `${t.nom} · ${arret.clientRef}`;
	const envoiReserves = await envoyerEnRequete(
		ctx,
		'reserve_livraison',
		`Réserves · ${qui}`,
		reserves.filter((r) => r.etat === 'a_envoyer').map((r) => ({ cible: r.id, quantite: r.colis }))
	);
	for (const ligne of envoiReserves?.lignes ?? []) {
		await ctx.ex
			.update(reserve)
			.set({ etat: 'envoyee', requeteId: envoiReserves!.requeteId, ligneRequeteId: ligne.id })
			.where(eq(reserve.id, ligne.cible));
	}
	const envoiVentes = await envoyerEnRequete(
		ctx,
		'vente_sauvette',
		`Ventes à la sauvette · ${qui}`,
		ventes.filter((v) => v.etat === 'a_envoyer').map((v) => ({ cible: v.id, quantite: v.colis }))
	);
	for (const ligne of envoiVentes?.lignes ?? []) {
		await ctx.ex
			.update(vente)
			.set({ etat: 'envoyee', requeteId: envoiVentes!.requeteId, ligneRequeteId: ligne.id })
			.where(eq(vente.id, ligne.cible));
	}
	const envoiEcart = await envoyerEnRequete(
		ctx,
		'ecart_caisses',
		`Compte de caisses sous zéro · ${qui}`,
		negatifs.map((n) => ({ cible: `${l.id}:${n.code}`, quantite: -n.solde }))
	);
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_livraison',
		objetId: l.id,
		action: 'validation',
		avant: { etat: l.etat },
		apres: {
			etat: 'livree',
			client_absent: e.clientAbsent,
			caisses_deposees: deposees,
			caisses_reprises: e.reprises,
			saisie_differee: e.saisieDifferee
		}
	});
	return {
		livraison: apres,
		reserves_requete: envoiReserves?.requeteId ?? null,
		ventes_requete: envoiVentes?.requeteId ?? null,
		ecart_requete: envoiEcart?.requeteId ?? null,
		negatifs
	};
}

/** « Non livré » (F17-R19) : motif et confirmation ; les colis reviennent à la plateforme. */
export async function nonLivre(
	ctx: ContexteAction,
	e: { tourneeId: string; arretId: string; motif: string; confirmer: boolean }
) {
	const {
		tournee: t,
		arret,
		livraison: l
	} = await livraisonPourEcrire(ctx, e.tourneeId, e.arretId);
	exigerEnCours(l);
	if (!e.motif.trim()) throw new RegleNonRespectee('« non livré » demande un motif');
	if (!e.confirmer) {
		throw new RegleNonRespectee(
			'confirmation demandée : les colis de ce client reviennent à la plateforme'
		);
	}
	const [apres] = await ctx.ex
		.update(livraison)
		.set({
			etat: 'non_livree',
			motifNonLivre: e.motif.trim(),
			valideeLe: ctx.instant,
			valideePar: auteurId(ctx.contexte),
			version: l.version + 1
		})
		.where(eq(livraison.id, l.id))
		.returning();
	await marquerArret(ctx, t.id, arret.id, 'non_livre');
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_livraison',
		objetId: l.id,
		action: 'modification',
		avant: { etat: l.etat },
		apres: { etat: 'non_livree', motif: e.motif.trim() }
	});
	return apres;
}

/**
 * Rouvre une livraison validée : ses mouvements de caisses sont annulés par des mouvements inverses, l'arrêt
 * redevient « à livrer », et la fin de tournée est à refaire (F17-T13).
 */
export async function rouvrirLivraison(
	ctx: ContexteAction,
	e: { tourneeId: string; arretId: string }
) {
	const [t0] = await ctx.ex.select().from(tourneeJour).where(eq(tourneeJour.id, e.tourneeId));
	if (!t0) throw new Introuvable('tournée du jour');
	const l = await livraisonDe(ctx.ex, e.tourneeId, e.arretId);
	if (!l || l.etat === 'en_cours') throw new RegleNonRespectee('cette livraison n’est pas validée');
	const [fin] = await ctx.ex.select().from(finTournee).where(eq(finTournee.tourneeId, e.tourneeId));
	if (fin && fin.etat === 'terminee') {
		await ctx.ex
			.update(finTournee)
			.set({ etat: 'a_refaire', version: fin.version + 1 })
			.where(eq(finTournee.id, fin.id));
	}
	if (t0.etat === 'terminee') await changerEtatTournee(ctx, t0.id, 'partie');
	const mouvements = await ctx.ex
		.select()
		.from(mouvementCaisse)
		.where(eq(mouvementCaisse.livraisonId, l.id));
	const parCode = sommeCaisses(mouvements.map((m) => ({ [m.code]: m.quantite })));
	const inverses = Object.entries(parCode).filter(([, n]) => n !== 0);
	if (inverses.length) {
		await ctx.ex.insert(mouvementCaisse).values(
			inverses.map(([code, n]) => ({
				clientRef: l.clientRef,
				code,
				quantite: -n,
				nature: 'annulation' as const,
				livraisonId: l.id,
				instant: ctx.instant,
				creePar: auteurId(ctx.contexte)
			}))
		);
	}
	const [apres] = await ctx.ex
		.update(livraison)
		.set({ etat: 'en_cours', valideeLe: null, valideePar: null, version: l.version + 1 })
		.where(eq(livraison.id, l.id))
		.returning();
	await marquerArret(ctx, e.tourneeId, e.arretId, 'a_livrer');
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_livraison',
		objetId: l.id,
		action: 'modification',
		avant: { etat: l.etat },
		apres: { etat: 'en_cours', rouverte: true, fin_de_tournee_a_refaire: Boolean(fin) }
	});
	return apres;
}

// Fin de tournée

/** Compteur au départ : celui du dernier retour du même véhicule (F17-R08). */
async function dernierRetour(ex: Executant, vehiculeId: string | null, sauf: string) {
	if (!vehiculeId) return null;
	const [f] = await ex
		.select({ compteur: finTournee.compteurRetour, tournee: finTournee.tourneeId })
		.from(finTournee)
		.where(and(eq(finTournee.vehiculeId, vehiculeId), sql`${finTournee.tourneeId} <> ${sauf}`))
		.orderBy(desc(finTournee.heureRetour))
		.limit(1);
	return f?.compteur ?? null;
}

export async function finir(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		compteurDepart: number | null;
		compteurRetour: number | null;
		heureRetour: Date | null;
		ramenees?: Caisses;
	}
) {
	const t = await lireTournee(ctx.ex, e.tourneeId);
	if (t.etat !== 'partie') throw new RegleNonRespectee('la tournée n’est pas partie');
	const tournee = versTournee(t);
	const restent = tournee.arrets.filter((a) => a.nature === 'client' && a.etat === 'a_livrer');
	if (restent.length) {
		throw new RegleNonRespectee(
			`${restent.length} client(s) ni livré(s) ni noté(s) « non livré » : finir les livraisons d’abord`
		);
	}
	const livraisons = await ctx.ex.select().from(livraison).where(eq(livraison.tourneeId, t.id));
	const reprises = sommeCaisses(
		livraisons.filter((l) => l.etat === 'livree').map((l) => l.caissesReprises as Caisses)
	);
	const [deja] = await ctx.ex.select().from(finTournee).where(eq(finTournee.tourneeId, t.id));
	const depart =
		e.compteurDepart ?? deja?.compteurDepart ?? (await dernierRetour(ctx.ex, t.vehiculeId, t.id));
	const calcul = garde(() =>
		finDeTournee({
			compteurDepart: depart,
			compteurRetour: e.compteurRetour,
			reprises,
			ramenees: e.ramenees
		})
	);
	const valeurs = {
		tourneeId: t.id,
		vehiculeId: t.vehiculeId,
		etat: 'terminee' as const,
		compteurDepart: depart,
		compteurRetour: e.compteurRetour!,
		heureRetour: e.heureRetour ?? ctx.instant,
		caissesRamenees: calcul.ramenees,
		ecarts: calcul.ecarts,
		valideeLe: ctx.instant,
		valideePar: auteurId(ctx.contexte)
	};
	const [fin] = deja
		? await ctx.ex
				.update(finTournee)
				.set({ ...valeurs, version: deja.version + 1 })
				.where(eq(finTournee.id, deja.id))
				.returning()
		: await ctx.ex.insert(finTournee).values(valeurs).returning();
	const envoi = await envoyerEnRequete(
		ctx,
		'ecart_caisses',
		`Fin de tournée · ${t.nom} du ${t.jour} : caisses ramenées et reprises ne concordent pas`,
		calcul.ecarts.map((x) => ({ cible: `${fin.id}:${x.code}`, quantite: Math.abs(x.ecart) }))
	);
	if (envoi) {
		await ctx.ex
			.update(finTournee)
			.set({ requeteId: envoi.requeteId })
			.where(eq(finTournee.id, fin.id));
	}
	await changerEtatTournee(ctx, t.id, 'terminee');
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_fin_tournee',
		objetId: fin.id,
		action: 'validation',
		apres: { km: calcul.km, ramenees: calcul.ramenees, ecarts: calcul.ecarts }
	});
	// Ce qui revient : colis des clients non livrés et colis repris sur réserve (F17-R08).
	const nonLivres = tournee.arrets.filter((a) => a.nature === 'client' && a.etat === 'non_livre');
	const lignes = await lignesDuJour(ctx.ex, t.jour);
	const reprisSurReserve = livraisons.length
		? await ctx.ex
				.select({ colis: reserve.colis })
				.from(reserve)
				.where(
					and(
						inArray(
							reserve.livraisonId,
							livraisons.map((l) => l.id)
						),
						eq(reserve.repris, true),
						inArray(reserve.etat, ['envoyee', 'validee'])
					)
				)
		: [];
	return {
		km: calcul.km,
		compteur_depart: depart,
		compteur_retour: e.compteurRetour,
		heure_retour: valeurs.heureRetour,
		caisses_ramenees: calcul.ramenees,
		ecarts: calcul.ecarts,
		ecart_requete: envoi?.requeteId ?? null,
		revient: {
			colis_non_livres: lignes
				.filter((x) => nonLivres.some((a) => a.nature === 'client' && a.clientRef === x.clientRef))
				.reduce((s, x) => s + x.colis, 0),
			colis_repris_sur_reserve: reprisSurReserve.reduce((s, r) => s + r.colis, 0)
		}
	};
}
