// Liste de préparation d'une tournée du jour (lot 14.5 ; F16-R12 à R23 ; D-095 à D-097, D-102, D-107 ;
// modèle des données § 10.5, § 10.7). La liste se calcule ; ici, les coches, les anomalies, la fin de
// préparation et l'envoi groupé des anomalies par le circuit commun des requêtes.
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
	nonCochees,
	RefusPreparation,
	verifierAnomalie,
	type AnomalieDeLigne,
	type LignePreparation,
	type NatureAnomalie
} from '../../logistique/preparation';
import { transitsDuJour } from '../../logistique/tournees';
import type { ContexteAction } from '../api/action';
import type { Executant } from '../base/connexion';
import { tracer } from '../base/historique';
import { auteurId, Introuvable, RegleNonRespectee } from '../base/objets';
import { alerte } from '../base/schema';
import { creerBrouillon, envoyer } from '../requetes/requetes';
import { enregistrerTypeRequete } from '../requetes/types';
import { commandesDuJour } from './commandes';
import { lireParLApi, lireProduits } from './passerelle';
import { anomalie, coche, commandeLue, ligneLue, preparation, tourneeJour } from './schema';
import { lignesDuJour, lireTournee, tourneesDuJour, versTournee } from './tournees';

export const TYPE_ANOMALIE = 'anomalie_preparation';

/** Traduit un refus du cœur en règle non respectée (422). */
function garde<T>(f: () => T): T {
	try {
		return f();
	} catch (e) {
		if (e instanceof RefusPreparation) throw new RegleNonRespectee(e.message);
		throw e;
	}
}

// Type de requête « anomalie de préparation » (§ 10.7) : une ligne = une anomalie (cible : son identifiant),
// quantité = colis. Pas de valeur officielle à comparer : chaque ligne se valide une à une, ou se renvoie.
enregistrerTypeRequete({
	code: TYPE_ANOMALIE,
	libelle: 'Anomalie de préparation',
	reglageParDefaut: {
		saisissent: ['batiment', 'coordination'],
		controlent: ['coordination'],
		seuilEcart: 0,
		delaiAlerteHeures: 2
	},
	async verifierCible(ex, cible) {
		const [a] = await ex.select().from(anomalie).where(eq(anomalie.id, cible));
		if (!a) throw new RegleNonRespectee('anomalie de préparation inconnue');
	},
	theorique: () => Promise.resolve(null),
	async appliquer(ex, contexte, ligne) {
		const colis = ligne.nonTrouve ? 0 : (ligne.quantite ?? 0);
		const [avant] = await ex.select().from(anomalie).where(eq(anomalie.id, ligne.cible));
		if (!avant) throw new Introuvable('anomalie de préparation');
		await ex
			.update(anomalie)
			.set({ etat: 'validee', colisValides: colis })
			.where(eq(anomalie.id, avant.id));
		await tracer(ex, contexte, {
			objetType: 'logistique_anomalie',
			objetId: avant.id,
			action: 'validation',
			avant: { etat: avant.etat },
			apres: { etat: 'validee', colis_valides: colis }
		});
	},
	async decrireCibles(ex, cibles) {
		const lignes = cibles.length
			? await ex
					.select({
						id: anomalie.id,
						nature: anomalie.nature,
						colis: anomalie.colis,
						libelle: ligneLue.libelle,
						client: commandeLue.clientRef,
						tournee: tourneeJour.nom
					})
					.from(anomalie)
					.innerJoin(ligneLue, eq(ligneLue.id, anomalie.ligneRef))
					.innerJoin(commandeLue, eq(commandeLue.id, ligneLue.commandeId))
					.innerJoin(preparation, eq(preparation.id, anomalie.preparationId))
					.innerJoin(tourneeJour, eq(tourneeJour.id, preparation.tourneeId))
					.where(inArray(anomalie.id, cibles))
			: [];
		return new Map(
			lignes.map((l) => [
				l.id,
				`${l.tournee} · ${l.client} · ${l.libelle} · ${l.nature.replace('_', ' ')} · ${l.colis} colis`
			])
		);
	}
});

// Lecture

async function preparationDe(ex: Executant, tourneeId: string) {
	const [p] = await ex.select().from(preparation).where(eq(preparation.tourneeId, tourneeId));
	return p ?? null;
}

async function preparationPourEcrire(ctx: ContexteAction, tourneeId: string) {
	const t = await lireTournee(ctx.ex, tourneeId);
	await ctx.ex.insert(preparation).values({ tourneeId }).onConflictDoNothing();
	const [p] = await ctx.ex
		.select()
		.from(preparation)
		.where(eq(preparation.tourneeId, tourneeId))
		.for('update');
	return { tournee: t, preparation: p };
}

function exigerEnCours(p: { etat: string }) {
	if (p.etat === 'terminee') {
		throw new RegleNonRespectee(
			'la préparation est terminée et figée : la rouvrir pour cocher ou noter une anomalie'
		);
	}
}

/** Les lignes de la liste d'une tournée : ses clients, et le transit entre zones qu'ils reçoivent, à part. */
export async function lignesDeLaListe(ctx: ContexteAction, tourneeId: string) {
	const t = await lireTournee(ctx.ex, tourneeId, false);
	const jour = t.jour;
	const [lignes, toutes, { clients }, produits, fermes, prep] = await Promise.all([
		lignesDuJour(ctx.ex, jour, true),
		tourneesDuJour(ctx.ex, jour),
		commandesDuJour(ctx.ex, jour),
		lireProduits(ctx),
		lireParLApi<{ id: string; nom_court: string }[]>(ctx, 'fermes.lister'),
		preparationDe(ctx.ex, tourneeId)
	]);
	const tournee = versTournee(t);
	const rangDe = new Map<string, number>();
	let rang = 0;
	for (const a of tournee.arrets) if (a.nature === 'client') rangDe.set(a.clientRef, ++rang);
	const { transits } = transitsDuJour(toutes.map(versTournee), lignes);
	const sensDe = new Map(
		transits.filter((x) => x.vers?.tourneeId === t.id).map((x) => [x.ligneRef, x.sens ?? 'transit'])
	);
	const nomClient = new Map(clients.map((c) => [c.ref, c.nom]));
	const produit = new Map(produits.map((p) => [p.id, p]));
	const nomFerme = new Map(fermes.map((f) => [f.id, f.nom_court]));
	const cochees = prep
		? new Set(
				(
					await ctx.ex
						.select({ ref: coche.ligneRef })
						.from(coche)
						.where(eq(coche.preparationId, prep.id))
				).map((c) => c.ref)
			)
		: new Set<string>();
	const anomalies = prep
		? await ctx.ex
				.select()
				.from(anomalie)
				.where(eq(anomalie.preparationId, prep.id))
				.orderBy(asc(anomalie.saisieLe))
		: [];
	const liste: LignePreparation[] = lignes
		.filter((l) => rangDe.has(l.clientRef))
		.map((l) => {
			const p = l.produitRef ? produit.get(l.produitRef) : undefined;
			return {
				ref: l.ref,
				clientRef: l.clientRef,
				clientNom: nomClient.get(l.clientRef) ?? l.clientRef,
				rang: rangDe.get(l.clientRef)!,
				produitRef: l.produitRef,
				produitLibelle: p?.libelle ?? l.libelle,
				fermeRef: l.fermeRef,
				fermeNom: (l.fermeRef && nomFerme.get(l.fermeRef)) || 'ferme à préciser',
				colis: l.colis,
				unites: l.unites ?? null,
				provenance: l.provenance,
				caisse: p?.code_emballage ?? null,
				cochee: cochees.has(l.ref),
				anomalies: anomalies
					.filter((a) => a.ligneRef === l.ref && a.etat !== 'retiree')
					.map((a): AnomalieDeLigne => ({
						id: a.id,
						nature: a.nature,
						colis: a.colis,
						etat: a.etat
					})),
				transit: sensDe.get(l.ref) ?? null
			};
		});
	return { tournee: t, preparation: prep, lignes: liste, anomalies };
}

// Coches

export async function cocher(
	ctx: ContexteAction,
	e: { tourneeId: string; ligneRef: string; cochee: boolean }
) {
	const { preparation: p } = await preparationPourEcrire(ctx, e.tourneeId);
	exigerEnCours(p);
	const { lignes } = await lignesDeLaListe(ctx, e.tourneeId);
	if (!lignes.some((l) => l.ref === e.ligneRef)) {
		throw new RegleNonRespectee('cette ligne n’est pas dans la liste de cette tournée');
	}
	if (e.cochee) {
		await ctx.ex
			.insert(coche)
			.values({
				preparationId: p.id,
				ligneRef: e.ligneRef,
				cocheeLe: ctx.instant,
				cocheePar: auteurId(ctx.contexte)
			})
			.onConflictDoNothing();
	} else {
		await ctx.ex
			.delete(coche)
			.where(and(eq(coche.preparationId, p.id), eq(coche.ligneRef, e.ligneRef)));
	}
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_preparation',
		objetId: p.id,
		action: 'modification',
		apres: { ligne_ref: e.ligneRef, cochee: e.cochee }
	});
	return { ligne_ref: e.ligneRef, cochee: e.cochee };
}

// Anomalies

export async function noterAnomalie(
	ctx: ContexteAction,
	e: {
		tourneeId: string;
		ligneRef: string;
		nature: NatureAnomalie;
		colis: number;
		commentaire: string | null;
		lotRef: string | null;
	}
) {
	const { preparation: p } = await preparationPourEcrire(ctx, e.tourneeId);
	exigerEnCours(p);
	const { lignes } = await lignesDeLaListe(ctx, e.tourneeId);
	const ligne = lignes.find((l) => l.ref === e.ligneRef);
	if (!ligne) throw new RegleNonRespectee('cette ligne n’est pas dans la liste de cette tournée');
	garde(() => verifierAnomalie(ligne, e));
	const [a] = await ctx.ex
		.insert(anomalie)
		.values({
			preparationId: p.id,
			ligneRef: e.ligneRef,
			nature: e.nature,
			colis: e.colis,
			commentaire: e.commentaire?.trim() || null,
			lotRef: e.lotRef?.trim() || null,
			saisieLe: ctx.instant,
			creePar: auteurId(ctx.contexte)
		})
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_anomalie',
		objetId: a.id,
		action: 'creation',
		apres: { ligne_ref: e.ligneRef, nature: e.nature, colis: e.colis, lot_ref: a.lotRef }
	});
	return a;
}

async function anomaliePourEcrire(ctx: ContexteAction, id: string) {
	const [a] = await ctx.ex.select().from(anomalie).where(eq(anomalie.id, id));
	if (!a) throw new Introuvable('anomalie de préparation');
	const [p] = await ctx.ex
		.select()
		.from(preparation)
		.where(eq(preparation.id, a.preparationId))
		.for('update');
	return { anomalie: a, preparation: p };
}

/** Retire une anomalie avant son envoi (F16-R21). */
export async function retirerAnomalie(ctx: ContexteAction, id: string) {
	const { anomalie: a, preparation: p } = await anomaliePourEcrire(ctx, id);
	exigerEnCours(p);
	if (a.etat !== 'a_envoyer') {
		throw new RegleNonRespectee(
			'une anomalie envoyée ne se retire plus : la coordination la traite'
		);
	}
	const [apres] = await ctx.ex
		.update(anomalie)
		.set({ etat: 'retiree' })
		.where(eq(anomalie.id, id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_anomalie',
		objetId: id,
		action: 'archivage',
		avant: { etat: a.etat },
		apres: { etat: 'retiree' }
	});
	return apres;
}

/** Envoie des anomalies en une seule requête à la coordination (F16-R16) ; rend la requête. */
async function envoyerAnomalies(
	ctx: ContexteAction,
	tournee: { nom: string; jour: string },
	aEnvoyer: (typeof anomalie.$inferSelect)[]
) {
	if (!aEnvoyer.length) return null;
	const { requete: brouillon } = await creerBrouillon(
		ctx.ex,
		ctx.contexte,
		ctx.appelant.droits,
		{
			type: TYPE_ANOMALIE,
			commentaire: `Préparation de ${tournee.nom} du ${tournee.jour}`,
			lignes: aEnvoyer.map((a) => ({ cible: a.id, quantite: a.colis }))
		},
		ctx.instant
	);
	const { requete: q, lignes } = await envoyer(
		ctx.ex,
		ctx.contexte,
		brouillon.id,
		brouillon.version,
		ctx.instant
	);
	for (const l of lignes) {
		await ctx.ex
			.update(anomalie)
			.set({ etat: 'envoyee', requeteId: q.id, ligneRequeteId: l.id })
			.where(eq(anomalie.id, l.cible));
	}
	return { requete_id: q.id, lignes: lignes.map((l) => ({ id: l.id, anomalie_id: l.cible })) };
}

/** « Envoyer maintenant » : un manque urgent part tout de suite, sans attendre la fin (F16-R16). */
export async function envoyerMaintenant(ctx: ContexteAction, id: string) {
	const { anomalie: a, preparation: p } = await anomaliePourEcrire(ctx, id);
	exigerEnCours(p);
	if (a.etat !== 'a_envoyer') throw new RegleNonRespectee('cette anomalie est déjà envoyée');
	const t = await lireTournee(ctx.ex, p.tourneeId, false);
	return envoyerAnomalies(ctx, t, [a]);
}

// Fin de préparation

/**
 * « Préparation terminée » (F16-R16, R20) : s'il reste des lignes non cochées (transit compris), la
 * confirmation est demandée ; ensuite toutes les anomalies non envoyées partent ensemble et la liste est figée.
 */
export async function terminer(ctx: ContexteAction, e: { tourneeId: string; confirmer: boolean }) {
	const { tournee: t, preparation: p } = await preparationPourEcrire(ctx, e.tourneeId);
	exigerEnCours(p);
	const { lignes, anomalies } = await lignesDeLaListe(ctx, e.tourneeId);
	const restent = nonCochees(lignes);
	if (restent && !e.confirmer) {
		throw new RegleNonRespectee(
			`${restent} ligne${restent > 1 ? 's ne sont pas cochées' : ' n’est pas cochée'} : confirmer pour terminer quand même`
		);
	}
	const envoi = await envoyerAnomalies(
		ctx,
		t,
		anomalies.filter((a) => a.etat === 'a_envoyer')
	);
	const [apres] = await ctx.ex
		.update(preparation)
		.set({
			etat: 'terminee',
			termineeLe: ctx.instant,
			termineePar: auteurId(ctx.contexte),
			modifieLe: ctx.instant,
			version: p.version + 1
		})
		.where(eq(preparation.id, p.id))
		.returning();
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_preparation',
		objetId: p.id,
		action: 'validation',
		avant: { etat: p.etat },
		apres: { etat: 'terminee', non_cochees: restent, requete_id: envoi?.requete_id ?? null }
	});
	return { preparation: apres, non_cochees: restent, envoi };
}

/** Rouvre une préparation terminée : de nouveau modifiable ; la coordination est prévenue (F16-R20). */
export async function rouvrir(ctx: ContexteAction, tourneeId: string) {
	const { tournee: t, preparation: p } = await preparationPourEcrire(ctx, tourneeId);
	if (p.etat !== 'terminee') throw new RegleNonRespectee('la préparation n’est pas terminée');
	const [apres] = await ctx.ex
		.update(preparation)
		.set({
			etat: 'en_cours',
			rouverteLe: ctx.instant,
			rouvertePar: auteurId(ctx.contexte),
			modifieLe: ctx.instant,
			version: p.version + 1
		})
		.where(eq(preparation.id, p.id))
		.returning();
	await ctx.ex.insert(alerte).values({
		type: 'preparation_rouverte',
		message: `La préparation de ${t.nom} du ${t.jour} a été rouverte : un nouvel envoi ne portera que ce qui a changé.`,
		objetType: 'logistique_preparation',
		objetId: p.id,
		details: { tournee: t.nom, jour: t.jour },
		destinataire: 'coordination',
		suppleant: 'bureau',
		creeeLe: ctx.instant
	});
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_preparation',
		objetId: p.id,
		action: 'modification',
		avant: { etat: 'terminee' },
		apres: { etat: 'en_cours', rouverte: true }
	});
	return apres;
}

/** « Recommencer » : efface les coches et les anomalies non envoyées, après une confirmation qui le dit. */
export async function recommencer(
	ctx: ContexteAction,
	e: { tourneeId: string; confirmer: boolean }
) {
	const { preparation: p } = await preparationPourEcrire(ctx, e.tourneeId);
	exigerEnCours(p);
	const coches = await ctx.ex.select().from(coche).where(eq(coche.preparationId, p.id));
	const aEffacer = await ctx.ex
		.select()
		.from(anomalie)
		.where(and(eq(anomalie.preparationId, p.id), eq(anomalie.etat, 'a_envoyer')));
	if (!e.confirmer) {
		throw new RegleNonRespectee(
			`confirmation demandée : ${coches.length} coche(s) et ${aEffacer.length} anomalie(s) non envoyée(s) seront effacées`
		);
	}
	await ctx.ex.delete(coche).where(eq(coche.preparationId, p.id));
	if (aEffacer.length) {
		await ctx.ex
			.update(anomalie)
			.set({ etat: 'retiree' })
			.where(
				inArray(
					anomalie.id,
					aEffacer.map((a) => a.id)
				)
			);
	}
	await tracer(ctx.ex, ctx.contexte, {
		objetType: 'logistique_preparation',
		objetId: p.id,
		action: 'modification',
		apres: {
			recommencee: true,
			coches_effacees: coches.length,
			anomalies_retirees: aEffacer.length
		}
	});
	return { coches_effacees: coches.length, anomalies_retirees: aEffacer.length };
}
