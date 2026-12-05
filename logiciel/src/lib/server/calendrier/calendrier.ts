// Calendrier des ventes en réglages (lot 4 ; F03-R01 à R03, R07, R08, R11 ; E-22 ; D-064).
// Tournées types aux règles datées, jours fériés, dates de vente engendrées à l'avance, indisponibilités.
import { and, asc, desc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import {
	ajouterJours,
	estUnJour,
	instantDeParis,
	jourDeParis,
	jourDeSemaine,
	joursEntre,
	joursFeriesDeFrance
} from '../../metier/jours';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	dateVente,
	debouche,
	ferme,
	indisponibiliteFerme,
	jourFerie,
	REGLES_FERIE,
	secteur,
	site,
	tourneeRegle,
	tourneeRegleDebouche,
	tourneeRegleLivraison,
	tourneeType
} from '../base/schema';
import { fermesVisibles, peutVoirFerme, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';
import { fiche, sansDoublon } from '../referentiels/fiche';

type RegleFerie = (typeof REGLES_FERIE)[number];
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface RegleDemandee {
	valableDu: string;
	jourLivraison: number;
	limiteOffresJours: number;
	limiteOffresHeure: string;
	bonCommandeJours: number;
	bonCommandeHeure: string;
	debouches: string[];
	livraisons: {
		secteurId: string;
		jourRelatif: number;
		debut: string;
		fin: string;
		siteId: string;
	}[];
}

function verifierRegle(r: RegleDemandee) {
	if (!estUnJour(r.valableDu))
		throw new RegleNonRespectee('« valable du » : une date AAAA-MM-JJ est attendue');
	for (const [nom, h] of [
		['limite des offres', r.limiteOffresHeure],
		['bon de commande', r.bonCommandeHeure],
		...r.livraisons.flatMap((l) => [
			['début de livraison', l.debut],
			['fin de livraison', l.fin]
		])
	]) {
		if (!HEURE.test(h))
			throw new RegleNonRespectee(`${nom} : une heure HH:MM est attendue (« ${h} »)`);
	}
	if (r.debouches.length === 0)
		throw new RegleNonRespectee('une tournée sert au moins un débouché');
	if (new Set(r.debouches).size !== r.debouches.length) {
		throw new RegleNonRespectee('un débouché est donné deux fois');
	}
	if (new Set(r.livraisons.map((l) => l.secteurId)).size !== r.livraisons.length) {
		throw new RegleNonRespectee('un secteur est donné deux fois');
	}
}

const MESSAGES_REGLE = {
	doublons: {
		tournee_regle_unique: 'cette tournée a déjà une règle valable à partir de cette date',
		tournee_type_nom: 'une tournée porte déjà ce nom'
	},
	regles: {
		tournee_regle_ordre: 'le bon de commande doit partir après la limite des offres',
		tournee_regle_livraison_check: 'la fin de livraison doit suivre son début'
	}
};

async function ecrireRegle(
	tx: Executant,
	contexte: ContexteEcriture,
	tourneeId: string,
	r: RegleDemandee
) {
	const [regle] = await tx
		.insert(tourneeRegle)
		.values({
			tourneeId,
			valableDu: r.valableDu,
			jourLivraison: r.jourLivraison,
			limiteOffresJours: r.limiteOffresJours,
			limiteOffresHeure: r.limiteOffresHeure,
			bonCommandeJours: r.bonCommandeJours,
			bonCommandeHeure: r.bonCommandeHeure,
			creePar: auteurId(contexte)
		})
		.returning();
	await tx
		.insert(tourneeRegleDebouche)
		.values(r.debouches.map((deboucheId) => ({ regleId: regle.id, deboucheId })));
	if (r.livraisons.length) {
		await tx
			.insert(tourneeRegleLivraison)
			.values(r.livraisons.map((l) => ({ ...l, regleId: regle.id })));
	}
	await tracer(tx, contexte, {
		objetType: 'tournee_type',
		objetId: tourneeId,
		action: 'modification',
		apres: {
			regle_id: regle.id,
			valable_du: r.valableDu,
			jour_livraison: r.jourLivraison,
			limite_offres: `J-${r.limiteOffresJours} ${r.limiteOffresHeure}`,
			bon_commande: `J-${r.bonCommandeJours} ${r.bonCommandeHeure}`,
			debouches: r.debouches,
			livraisons: r.livraisons
		}
	});
	return regle;
}

const tournees = fiche(tourneeType, {
	type: 'tournee_type',
	libelle: 'tournée',
	doublons: { tournee_type_nom: 'une tournée porte déjà ce nom' },
	pourHistorique: (t) => ({ nom: t.nom, actif: t.actif })
});

/** Crée une tournée type et sa première règle (F03-R01). */
export async function creerTournee(
	ex: Executant,
	contexte: ContexteEcriture,
	nom: string,
	regle: RegleDemandee
) {
	verifierRegle(regle);
	return sansDoublon(ex, MESSAGES_REGLE, async (tx) => {
		const t = await tournees.creer(tx, contexte, { nom: nom.trim() });
		await ecrireRegle(tx, contexte, t.id, regle);
		return t;
	});
}

export const modifierTournee = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	version: number,
	changements: { nom?: string; actif?: boolean }
) =>
	tournees.modifier(ex, contexte, id, version, {
		nom: changements.nom?.trim(),
		actif: changements.actif
	});

/**
 * Change la règle d'une tournée à partir d'une date (F03-R11) : les dates de vente déjà engendrées gardent leur
 * règle, sauf choix exprès de les recalculer (seulement les dates encore ouvertes, à partir de cette date).
 */
export async function changerRegle(
	ex: Executant,
	contexte: ContexteEcriture,
	tourneeId: string,
	versionAttendue: number,
	regle: RegleDemandee,
	recalculerDatesOuvertes = false,
	instant = new Date()
) {
	verifierRegle(regle);
	return sansDoublon(ex, MESSAGES_REGLE, async (tx) => {
		const [t] = await tx
			.select()
			.from(tourneeType)
			.where(eq(tourneeType.id, tourneeId))
			.for('update');
		if (!t) throw new Introuvable('tournée');
		if (t.version !== versionAttendue) throw new ConflitDeVersion(t);
		await tx
			.update(tourneeType)
			.set({ version: t.version + 1, modifieLe: instant, modifiePar: auteurId(contexte) })
			.where(eq(tourneeType.id, tourneeId));
		const nouvelle = await ecrireRegle(tx, contexte, tourneeId, regle);
		let recalculees = 0;
		if (recalculerDatesOuvertes) {
			const ouvertes = await tx
				.select()
				.from(dateVente)
				.where(
					and(
						eq(dateVente.tourneeId, tourneeId),
						eq(dateVente.etat, 'ouverte'),
						gte(dateVente.jourPrevu, regle.valableDu)
					)
				);
			const feries = await lireFeries(tx);
			for (const d of ouvertes) {
				const heures = heuresLimites(d.jour, nouvelle, feries);
				await tx
					.update(dateVente)
					.set({
						regleId: nouvelle.id,
						...heures,
						version: d.version + 1,
						modifieLe: instant,
						modifiePar: auteurId(contexte)
					})
					.where(eq(dateVente.id, d.id));
				await tracer(tx, contexte, {
					objetType: 'date_vente',
					objetId: d.id,
					action: 'modification',
					avant: {
						limite_offres: d.limiteOffres.toISOString(),
						bon_commande: d.bonCommande.toISOString()
					},
					apres: {
						limite_offres: heures.limiteOffres.toISOString(),
						bon_commande: heures.bonCommande.toISOString()
					}
				});
				recalculees++;
			}
		}
		return { regle: nouvelle, recalculees };
	});
}

type Regle = typeof tourneeRegle.$inferSelect;

/** La règle en vigueur un jour donné : la plus récente dont « valable du » n'est pas après ce jour. */
function regleDuJour(regles: Regle[], jour: string) {
	return regles
		.filter((r) => r.valableDu <= jour)
		.sort((a, b) => b.valableDu.localeCompare(a.valableDu))[0];
}

async function lireFeries(ex: Executant) {
	const lignes = await ex.select().from(jourFerie);
	return new Map(lignes.map((f) => [f.jour, f.regle]));
}

/**
 * Ce que devient un jour qui tombe un jour férié (F03-R08), ou un dimanche quand on le déplace :
 * « avancer » au jour ouvré d'avant, « reculer » à celui d'après, « supprimer » : plus de date.
 */
export function deplacer(
	jour: string,
	feries: Map<string, RegleFerie>,
	pourUneHeureLimite = false
) {
	const regle = feries.get(jour);
	if (!regle) return jour;
	// Une heure limite ne se supprime pas : elle s'avance.
	const sens = regle === 'supprimer' ? (pourUneHeureLimite ? -1 : 0) : regle === 'avancer' ? -1 : 1;
	if (sens === 0) return null;
	let j = ajouterJours(jour, sens);
	for (let i = 0; i < 14 && (feries.has(j) || jourDeSemaine(j) === 7); i++)
		j = ajouterJours(j, sens);
	return j;
}

function heuresLimites(jour: string, regle: Regle, feries: Map<string, RegleFerie>) {
	const limite = deplacer(ajouterJours(jour, -regle.limiteOffresJours), feries, true) ?? jour;
	const bon = deplacer(ajouterJours(jour, -regle.bonCommandeJours), feries, true) ?? jour;
	return {
		limiteOffres: instantDeParis(limite, regle.limiteOffresHeure),
		bonCommande: instantDeParis(bon, regle.bonCommandeHeure)
	};
}

/** Nombre de semaines engendrées à l'avance (F03-R02) : réglage « calendrier.semaines_avance », 4 par défaut. */
export async function semainesAvance(ex: Executant, a = new Date()) {
	const v = await lireReglage(ex, 'calendrier.semaines_avance', a);
	return typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 26 ? v : 4;
}

/**
 * Engendre les dates de vente du lendemain jusqu'à N semaines (F03-R02), pour chaque tournée active et chaque
 * débouché de sa règle ; une date déjà là n'est jamais touchée (F03-R11).
 */
export async function genererDates(
	ex: Executant,
	contexte: ContexteEcriture,
	instant = new Date(),
	periode?: { du: string; au: string }
) {
	const aujourdhui = jourDeParis(instant);
	const du = periode?.du ?? ajouterJours(aujourdhui, 1);
	const au = periode?.au ?? ajouterJours(aujourdhui, (await semainesAvance(ex, instant)) * 7);
	if (!estUnJour(du) || !estUnJour(au) || au < du) throw new RegleNonRespectee('période invalide');
	if (joursEntre(du, au).length > 26 * 7) throw new RegleNonRespectee('six mois au plus à la fois');
	return ex.transaction(async (tx) => {
		const actives = await tx.select().from(tourneeType).where(eq(tourneeType.actif, true));
		const regles = actives.length
			? await tx
					.select()
					.from(tourneeRegle)
					.where(
						inArray(
							tourneeRegle.tourneeId,
							actives.map((t) => t.id)
						)
					)
			: [];
		const debouches = regles.length
			? await tx
					.select()
					.from(tourneeRegleDebouche)
					.where(
						inArray(
							tourneeRegleDebouche.regleId,
							regles.map((r) => r.id)
						)
					)
			: [];
		const feries = await lireFeries(tx);
		const par = auteurId(contexte);
		const creees: (typeof dateVente.$inferSelect)[] = [];
		for (const t of actives) {
			const siennes = regles.filter((r) => r.tourneeId === t.id);
			for (const prevu of joursEntre(du, au)) {
				const regle = regleDuJour(siennes, prevu);
				if (!regle || jourDeSemaine(prevu) !== regle.jourLivraison) continue;
				const jour = deplacer(prevu, feries);
				if (!jour) continue;
				const heures = heuresLimites(jour, regle, feries);
				for (const d of debouches.filter((x) => x.regleId === regle.id)) {
					const [cree] = await tx
						.insert(dateVente)
						.values({
							jour,
							jourPrevu: prevu,
							tourneeId: t.id,
							regleId: regle.id,
							deboucheId: d.deboucheId,
							...heures,
							creePar: par,
							modifiePar: par
						})
						.onConflictDoNothing()
						.returning();
					if (cree) creees.push(cree);
				}
			}
		}
		if (creees.length) {
			await tracer(tx, contexte, {
				objetType: 'date_vente',
				objetId: creees[0].id,
				action: 'creation',
				apres: { engendrees: creees.length, du, au, ids: creees.map((c) => c.id) }
			});
		}
		return { du, au, creees };
	});
}

/** Indisponibilités en cours d'une ferme ou de toutes, qui touchent la période. */
async function indisponibilites(ex: Executant, du: string, au: string, fermeIds?: string[]) {
	return ex
		.select()
		.from(indisponibiliteFerme)
		.where(
			and(
				isNull(indisponibiliteFerme.retireeLe),
				lte(indisponibiliteFerme.du, au),
				gte(indisponibiliteFerme.au, du),
				fermeIds ? inArray(indisponibiliteFerme.fermeId, fermeIds) : undefined
			)
		);
}

/**
 * Dates de vente de la période, avec leurs heures limites, l'ouverture aux offres à l'instant donné (F03-R03) et
 * la livraison des fermes par secteur (E-22). Une ferme ne voit que la livraison de son secteur et son
 * indisponibilité ; la coordination voit tous les secteurs.
 */
export async function listerDates(
	ex: Executant,
	droits: Droits,
	filtre: { du: string; au: string; tourneeId?: string; deboucheId?: string },
	instant = new Date()
) {
	if (!estUnJour(filtre.du) || !estUnJour(filtre.au))
		throw new RegleNonRespectee('période invalide');
	const dates = await ex
		.select({
			date: dateVente,
			tournee: tourneeType.nom,
			debouche: debouche.nom
		})
		.from(dateVente)
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.where(
			and(
				gte(dateVente.jour, filtre.du),
				lte(dateVente.jour, filtre.au),
				filtre.tourneeId ? eq(dateVente.tourneeId, filtre.tourneeId) : undefined,
				filtre.deboucheId ? eq(dateVente.deboucheId, filtre.deboucheId) : undefined
			)
		)
		.orderBy(asc(dateVente.jour), asc(tourneeType.nom), asc(debouche.nom));
	const regleIds = [...new Set(dates.map((d) => d.date.regleId))];
	const livraisons = regleIds.length
		? await ex
				.select({
					regleId: tourneeRegleLivraison.regleId,
					secteurId: tourneeRegleLivraison.secteurId,
					secteur: secteur.nom,
					jourRelatif: tourneeRegleLivraison.jourRelatif,
					debut: tourneeRegleLivraison.debut,
					fin: tourneeRegleLivraison.fin,
					site: site.nom
				})
				.from(tourneeRegleLivraison)
				.innerJoin(secteur, eq(secteur.id, tourneeRegleLivraison.secteurId))
				.innerJoin(site, eq(site.id, tourneeRegleLivraison.siteId))
				.where(inArray(tourneeRegleLivraison.regleId, regleIds))
		: [];
	const visibles = fermesVisibles(droits);
	const mesFermes =
		visibles === 'toutes'
			? null
			: await ex
					.select({ id: ferme.id, secteurId: ferme.secteurId })
					.from(ferme)
					.where(
						inArray(ferme.id, visibles.length ? visibles : ['00000000-0000-0000-0000-000000000000'])
					);
	const mesSecteurs = mesFermes ? new Set(mesFermes.map((f) => f.secteurId)) : null;
	const absences = mesFermes
		? await indisponibilites(
				ex,
				filtre.du,
				filtre.au,
				mesFermes.map((f) => f.id)
			)
		: [];
	return dates.map(({ date, tournee, debouche: nomDebouche }) => ({
		...date,
		tournee,
		debouche: nomDebouche,
		offresOuvertes: date.etat === 'ouverte' && instant < date.limiteOffres,
		livraisons: livraisons
			.filter((l) => l.regleId === date.regleId && (!mesSecteurs || mesSecteurs.has(l.secteurId)))
			.map((l) => ({
				secteurId: l.secteurId,
				secteur: l.secteur,
				jour: ajouterJours(date.jour, l.jourRelatif),
				debut: l.debut.slice(0, 5),
				fin: l.fin.slice(0, 5),
				site: l.site
			})),
		...(mesFermes
			? { indisponible: absences.some((a) => a.du <= date.jour && a.au >= date.jour) }
			: {})
	}));
}

/** Fermes actives et disponibles pour une date de vente (F03-R07, S4-04). */
export async function fermesDisponibles(ex: Executant, dateVenteId: string) {
	const [d] = await ex.select().from(dateVente).where(eq(dateVente.id, dateVenteId));
	if (!d) throw new Introuvable('date de vente');
	const actives = await ex
		.select({ id: ferme.id, nom: ferme.nomCourt })
		.from(ferme)
		.where(eq(ferme.etat, 'active'))
		.orderBy(asc(ferme.nomCourt));
	const absentes = new Set((await indisponibilites(ex, d.jour, d.jour)).map((a) => a.fermeId));
	return {
		disponibles: actives.filter((f) => !absentes.has(f.id)),
		indisponibles: actives.filter((f) => absentes.has(f.id))
	};
}

/** Ferme (ou annule) une date de vente, avec un motif (F03-R08, F03-T03) ; la rouvrir reste possible. */
export async function changerEtatDate(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	etat: (typeof dateVente.$inferSelect)['etat'],
	motif: string | undefined,
	instant = new Date()
) {
	const propre = motif?.trim() || null;
	if (etat !== 'ouverte' && !propre) throw new RegleNonRespectee('un motif est obligatoire');
	return ex.transaction(async (tx) => {
		const [d] = await tx.select().from(dateVente).where(eq(dateVente.id, id)).for('update');
		if (!d) throw new Introuvable('date de vente');
		if (d.version !== versionAttendue) throw new ConflitDeVersion(d);
		if (d.etat === etat) return { date: d, aPrevenir: { fermes: [], clients: [] } };
		const [apres] = await tx
			.update(dateVente)
			.set({
				etat,
				motif: etat === 'ouverte' ? null : propre,
				version: d.version + 1,
				modifieLe: instant,
				modifiePar: auteurId(contexte)
			})
			.where(eq(dateVente.id, id))
			.returning();
		await tracer(tx, contexte, {
			objetType: 'date_vente',
			objetId: id,
			action: etat === 'ouverte' ? 'desarchivage' : 'archivage',
			avant: { etat: d.etat },
			apres: { etat, motif: apres.motif }
		});
		// Fermes qui avaient une offre et clients qui avaient commandé (F03-T03) : les offres et les commandes
		// arrivent aux lots suivants ; la liste est donc vide pour l'instant.
		return { date: apres, aPrevenir: { fermes: [] as string[], clients: [] as string[] } };
	});
}

/** Jours fériés (F03-R08) : la règle est choisie par le bureau ; la coordination les saisit aussi. */
export async function ecrireJourFerie(
	ex: Executant,
	contexte: ContexteEcriture,
	jour: string,
	nom: string,
	regle: RegleFerie,
	instant = new Date()
) {
	if (!estUnJour(jour)) throw new RegleNonRespectee('une date AAAA-MM-JJ est attendue');
	return ex.transaction(async (tx) => {
		const [avant] = await tx.select().from(jourFerie).where(eq(jourFerie.jour, jour)).for('update');
		const par = auteurId(contexte);
		const [apres] = avant
			? await tx
					.update(jourFerie)
					.set({
						nom: nom.trim(),
						regle,
						version: avant.version + 1,
						modifieLe: instant,
						modifiePar: par
					})
					.where(eq(jourFerie.jour, jour))
					.returning()
			: await tx
					.insert(jourFerie)
					.values({ jour, nom: nom.trim(), regle, creePar: par, modifiePar: par })
					.returning();
		await tracer(tx, contexte, {
			objetType: 'jour_ferie',
			// L'historique désigne un objet par un identifiant : le jour férié n'en a pas, on en dérive un stable.
			objetId: (
				await tx.execute<{ id: string }>(sql`select md5(${'jour_ferie:' + jour})::uuid as id`)
			)[0].id,
			action: avant ? 'modification' : 'creation',
			avant: avant ? { jour, nom: avant.nom, regle: avant.regle } : undefined,
			apres: { jour, nom: apres.nom, regle: apres.regle }
		});
		return apres;
	});
}

/**
 * Inscrit les jours fériés légaux d'une année avec la règle choisie ; un jour déjà réglé n'est pas touché
 * (le bureau a pu en décider autrement).
 */
export async function remplirJoursFeries(
	ex: Executant,
	contexte: ContexteEcriture,
	annee: number,
	regle: RegleFerie,
	instant = new Date()
) {
	const deja = new Set(
		(await listerJoursFeries(ex, `${annee}-01-01`, `${annee}-12-31`)).map((f) => f.jour)
	);
	const ajoutes = [];
	for (const f of joursFeriesDeFrance(annee).filter((x) => !deja.has(x.jour))) {
		ajoutes.push(await ecrireJourFerie(ex, contexte, f.jour, f.nom, regle, instant));
	}
	return { ajoutes, dejaRegles: deja.size };
}

export const listerJoursFeries = (ex: Executant, du?: string, au?: string) =>
	ex
		.select()
		.from(jourFerie)
		.where(and(du ? gte(jourFerie.jour, du) : undefined, au ? lte(jourFerie.jour, au) : undefined))
		.orderBy(asc(jourFerie.jour));

/** Tournées types, avec toutes leurs règles (la plus récente d'abord), débouchés et livraisons. */
export async function listerTournees(ex: Executant) {
	const liste = await ex.select().from(tourneeType).orderBy(asc(tourneeType.nom));
	const regles = await ex.select().from(tourneeRegle).orderBy(desc(tourneeRegle.valableDu));
	const debouches = await ex
		.select({ regleId: tourneeRegleDebouche.regleId, id: debouche.id, nom: debouche.nom })
		.from(tourneeRegleDebouche)
		.innerJoin(debouche, eq(debouche.id, tourneeRegleDebouche.deboucheId));
	const livraisons = await ex
		.select({
			regleId: tourneeRegleLivraison.regleId,
			secteurId: tourneeRegleLivraison.secteurId,
			secteur: secteur.nom,
			jourRelatif: tourneeRegleLivraison.jourRelatif,
			debut: tourneeRegleLivraison.debut,
			fin: tourneeRegleLivraison.fin,
			siteId: tourneeRegleLivraison.siteId
		})
		.from(tourneeRegleLivraison)
		.innerJoin(secteur, eq(secteur.id, tourneeRegleLivraison.secteurId));
	return liste.map((t) => ({
		...t,
		regles: regles
			.filter((r) => r.tourneeId === t.id)
			.map((r) => ({
				...r,
				limiteOffresHeure: r.limiteOffresHeure.slice(0, 5),
				bonCommandeHeure: r.bonCommandeHeure.slice(0, 5),
				debouches: debouches
					.filter((d) => d.regleId === r.id)
					.map((d) => ({ id: d.id, nom: d.nom })),
				livraisons: livraisons
					.filter((l) => l.regleId === r.id)
					.map((l) => ({
						...l,
						debut: l.debut.slice(0, 5),
						fin: l.fin.slice(0, 5),
						regleId: undefined
					}))
			}))
	}));
}

const indispos = fiche(indisponibiliteFerme, {
	type: 'indisponibilite_ferme',
	libelle: 'indisponibilité',
	doublons: {},
	pourHistorique: (i) => ({
		ferme_id: i.fermeId,
		du: i.du,
		au: i.au,
		motif: i.motif,
		retiree_le: i.retireeLe
	})
});

/** Une ferme se déclare indisponible (F03-R07) : la sienne seulement ; la coordination pour toute ferme. */
export async function declarerIndisponibilite(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	demande: { fermeId: string; du: string; au: string; motif?: string }
) {
	if (!droits.roles.includes('coordination') && !peutVoirFerme(droits, demande.fermeId)) {
		throw new Refus('une ferme ne se déclare indisponible que pour elle-même');
	}
	if (!estUnJour(demande.du) || !estUnJour(demande.au) || demande.au < demande.du) {
		throw new RegleNonRespectee('période invalide : « du » puis « au », AAAA-MM-JJ');
	}
	const [f] = await ex.select().from(ferme).where(eq(ferme.id, demande.fermeId));
	if (!f) throw new Introuvable('ferme');
	return indispos.creer(ex, contexte, {
		fermeId: demande.fermeId,
		du: demande.du,
		au: demande.au,
		motif: demande.motif?.trim() || null
	});
}

export async function retirerIndisponibilite(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	id: string,
	version: number,
	instant = new Date()
) {
	const i = await indispos.lire(ex, id);
	if (!droits.roles.includes('coordination') && !peutVoirFerme(droits, i.fermeId)) {
		throw new Refus('indisponibilité d’une autre ferme');
	}
	if (i.retireeLe) throw new RegleNonRespectee('déjà retirée');
	return indispos.modifier(
		ex,
		contexte,
		id,
		version,
		{ retireeLe: instant },
		{ action: 'archivage' }
	);
}

export async function listerIndisponibilites(ex: Executant, droits: Droits, fermeId?: string) {
	const visibles = fermesVisibles(droits);
	if (visibles !== 'toutes' && visibles.length === 0) return [];
	const lignes = await ex
		.select({ indisponibilite: indisponibiliteFerme, ferme: ferme.nomCourt })
		.from(indisponibiliteFerme)
		.innerJoin(ferme, eq(ferme.id, indisponibiliteFerme.fermeId))
		.where(
			and(
				isNull(indisponibiliteFerme.retireeLe),
				visibles === 'toutes' ? undefined : inArray(indisponibiliteFerme.fermeId, visibles),
				fermeId ? eq(indisponibiliteFerme.fermeId, fermeId) : undefined
			)
		)
		.orderBy(asc(indisponibiliteFerme.du));
	return lignes.map((l) => ({ ...l.indisponibilite, ferme: l.ferme }));
}
