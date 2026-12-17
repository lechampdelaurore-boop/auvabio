// Offres des fermes (lot 5.2 ; F05 ; modèle des données § 11, OFF-01 à OFF-12 ; D-120).
// Une offre = une ferme × une date de vente (donc un débouché) ; colis entiers ; aucun prix (E-04).
// Les attributions, le reste d'une ligne et le site marchand sont dans l'outil de vente (D-077) : jamais devinés.
import { and, asc, desc, eq, inArray, isNull, lt, lte, gte, ne } from 'drizzle-orm';
import { ajouterJours, instantDeParis, jourDeParis } from '../../metier/jours';
import {
	lignesValides,
	lireVraisemblance,
	MOTIFS_CHANGEMENT,
	quantiteInhabituelle,
	totauxOffre,
	type LigneDemandee
} from '../../metier/offres';
import { montantOffre } from '../../metier/prix';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	alerte,
	dateVente,
	debouche,
	emballage,
	ferme,
	indisponibiliteFerme,
	ligneOffre,
	ligneRequete,
	offre,
	produit,
	requete,
	site,
	tourneeRegleLivraison,
	tourneeType
} from '../base/schema';
import { fermerAlertesDe } from '../comptes/alertes';
import { aLeRole, peutVoirFerme, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';
import { prixPourLivraison } from '../prix/prix';
import { creerBrouillon, envoyer } from '../requetes/requetes';
import { enregistrerTypeRequete } from '../requetes/types';

type Offre = typeof offre.$inferSelect;
type DateVente = typeof dateVente.$inferSelect;
type FicheFerme = typeof ferme.$inferSelect;

// ——— Date de vente, rappel du calendrier, livraison de la ferme (OFF-02) ———

async function chargerDate(ex: Executant, dateVenteId: string) {
	const [d] = await ex
		.select({ date: dateVente, tournee: tourneeType.nom, debouche: debouche.nom })
		.from(dateVente)
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.where(eq(dateVente.id, dateVenteId));
	if (!d) throw new Introuvable('date de vente');
	return d;
}

async function chargerFerme(ex: Executant, fermeId: string) {
	const [f] = await ex.select().from(ferme).where(eq(ferme.id, fermeId));
	if (!f) throw new Introuvable('ferme');
	return f;
}

/** Livraison de la ferme à la plateforme pour cette date de vente, d'après son secteur (E-22, E-38). */
async function livraisonDeLaFerme(ex: Executant, d: DateVente, f: FicheFerme) {
	if (!f.secteurId) return null;
	const [l] = await ex
		.select({
			jourRelatif: tourneeRegleLivraison.jourRelatif,
			debut: tourneeRegleLivraison.debut,
			fin: tourneeRegleLivraison.fin,
			site: site.nom
		})
		.from(tourneeRegleLivraison)
		.innerJoin(site, eq(site.id, tourneeRegleLivraison.siteId))
		.where(
			and(
				eq(tourneeRegleLivraison.regleId, d.regleId),
				eq(tourneeRegleLivraison.secteurId, f.secteurId)
			)
		);
	if (!l) return null;
	return {
		jour: ajouterJours(d.jour, l.jourRelatif),
		debut: l.debut.slice(0, 5),
		fin: l.fin.slice(0, 5),
		site: l.site
	};
}

/** Jour où la ferme livre la plateforme ; à défaut de réglage pour son secteur, le jour de livraison des clients. */
const jourPlateforme = (d: DateVente, livraison: { jour: string } | null) =>
	livraison?.jour ?? d.jour;

async function indisponible(ex: Executant, fermeId: string, jour: string) {
	const [i] = await ex
		.select({ id: indisponibiliteFerme.id, motif: indisponibiliteFerme.motif })
		.from(indisponibiliteFerme)
		.where(
			and(
				eq(indisponibiliteFerme.fermeId, fermeId),
				isNull(indisponibiliteFerme.retireeLe),
				lte(indisponibiliteFerme.du, jour),
				gte(indisponibiliteFerme.au, jour)
			)
		);
	return i ?? null;
}

const date_passee = (d: DateVente, instant: Date) => jourDeParis(instant) > d.jour;

/**
 * Pourquoi la ferme ne peut pas (ou plus) écrire son offre elle-même, ou null si elle le peut (OFF-04, OFF-08).
 * L'ordre des raisons va de la plus durable à la plus passagère.
 */
async function raisonFermee(
	ex: Executant,
	d: DateVente,
	f: FicheFerme,
	livraison: { jour: string } | null,
	instant: Date
) {
	if (f.etat === 'suspendue') return 'votre ferme est suspendue : elle ne peut pas faire d’offre';
	if (f.etat !== 'active') return 'votre ferme est sortie de l’association';
	if (d.etat === 'annulee') return `livraison annulée : ${d.motif ?? 'sans motif'}`;
	if (d.etat === 'fermee') return `livraison fermée : ${d.motif ?? 'sans motif'}`;
	const absence = await indisponible(ex, f.id, jourPlateforme(d, livraison));
	if (absence) {
		return `votre ferme est déclarée indisponible ce jour-là${absence.motif ? ` (${absence.motif})` : ''}`;
	}
	// Après la livraison aux clients, puis après la fin des changements, « Changer ma disponibilité » ne sert plus.
	if (date_passee(d, instant)) return 'cette livraison est passée';
	if (instant >= (await finDesChangements(ex, d, instant))) {
		return instant >= d.bonCommande
			? 'le bon de commande est parti : appelez la coordination'
			: 'c’est le jour de la livraison : appelez la coordination';
	}
	if (instant >= d.limiteOffres) {
		return 'l’heure limite est passée : utilisez « Changer ma disponibilité »';
	}
	return null;
}

/**
 * Jusqu'à quand une ferme peut demander un changement de disponibilité (OFF-09) : le bon de commande au départ
 * (réglage « offres.changement.jusqua » = « bon_commande »), ou le début du jour de livraison (« livraison »).
 */
async function finDesChangements(ex: Executant, d: DateVente, instant: Date) {
	const jusqua = await lireReglage(ex, 'offres.changement.jusqua', instant);
	return jusqua === 'livraison' ? instantDeParis(d.jour, '00:00') : d.bonCommande;
}

// ——— Droits ———

/** La ferme visée : celle passée en paramètre (si l'appelant peut la voir), sinon l'unique ferme de l'appelant. */
export function fermeVisee(droits: Droits, fermeId: string | undefined) {
	if (fermeId) {
		if (!peutVoirFerme(droits, fermeId)) throw new Refus('cette ferme n’est pas la vôtre');
		return fermeId;
	}
	if (droits.fermes.length === 1) return droits.fermes[0];
	throw new RegleNonRespectee('précisez la ferme (« ferme_id »)');
}

/** Seules les personnes de la ferme écrivent son offre elle-même (F02-R02). */
function exigerMembre(droits: Droits, fermeId: string) {
	if (!droits.fermes.includes(fermeId)) throw new Refus('cette ferme n’est pas la vôtre');
}

// ——— Lecture d'une offre ———

async function lignesDe(ex: Executant, offreIds: string[]) {
	if (offreIds.length === 0) return [];
	return ex
		.select({
			id: ligneOffre.id,
			offreId: ligneOffre.offreId,
			produitId: ligneOffre.produitId,
			produit: produit.libelle,
			quantite: ligneOffre.quantite,
			moyenneReference: ligneOffre.moyenneReference,
			refusMotif: ligneOffre.refusMotif,
			refuseeLe: ligneOffre.refuseeLe,
			version: ligneOffre.version,
			poidsColisGrammes: produit.poidsColisGrammes,
			caisse: emballage.code,
			caisseAPreciser: produit.caisseAPreciser
		})
		.from(ligneOffre)
		.innerJoin(produit, eq(produit.id, ligneOffre.produitId))
		.leftJoin(emballage, eq(emballage.id, produit.emballageId))
		.where(inArray(ligneOffre.offreId, offreIds))
		.orderBy(asc(produit.libelle));
}

type LigneLue = Awaited<ReturnType<typeof lignesDe>>[number];

function vueLignes(lignes: LigneLue[]) {
	return {
		lignes: lignes.map((l) => ({
			id: l.id,
			produit_id: l.produitId,
			produit: l.produit,
			quantite: l.quantite,
			caisse: l.caisse ?? (l.caisseAPreciser ? 'à préciser' : null),
			inhabituelle: l.moyenneReference !== null,
			moyenne_reference: l.moyenneReference,
			refusee: l.refuseeLe !== null,
			refus_motif: l.refusMotif,
			version: l.version
		})),
		totaux: totauxOffre(lignes.map((l) => ({ ...l, refusee: l.refuseeLe !== null })))
	};
}

/** Offres passées de la ferme (envoyées ou validées), les plus récentes d'abord, avant le jour donné. */
async function offresPassees(
	ex: Executant,
	fermeId: string,
	avantLe: string,
	nombre: number,
	filtre?: { tourneeId: string; deboucheId: string }
) {
	return ex
		.select({ id: offre.id, jour: dateVente.jour })
		.from(offre)
		.innerJoin(dateVente, eq(dateVente.id, offre.dateVenteId))
		.where(
			and(
				eq(offre.fermeId, fermeId),
				ne(offre.etat, 'brouillon'),
				lt(dateVente.jour, avantLe),
				filtre ? eq(dateVente.tourneeId, filtre.tourneeId) : undefined,
				filtre ? eq(dateVente.deboucheId, filtre.deboucheId) : undefined
			)
		)
		.orderBy(desc(dateVente.jour))
		.limit(nombre);
}

async function reglageVraisemblance(ex: Executant, instant: Date) {
	return lireVraisemblance(await lireReglage(ex, 'offres.vraisemblance', instant));
}

/** Produits permis pour la date de vente : actifs, et réservés à aucun débouché ou à celui-ci (F05-R09). */
const permis = (p: { actif: boolean; deboucheId: string | null }, d: DateVente) =>
	p.actif && (p.deboucheId === null || p.deboucheId === d.deboucheId);

/** Produits habituels : ceux des offres récentes de la ferme pour le même débouché (OFF-12). */
async function produitsHabituels(ex: Executant, f: FicheFerme, d: DateVente, instant: Date) {
	const r = await reglageVraisemblance(ex, instant);
	const passees = (await offresPassees(ex, f.id, d.jour, r.offresRegardees * 3)).map((o) => o.id);
	if (passees.length === 0) return [];
	const lignes = await ex
		.select({
			produitId: ligneOffre.produitId,
			libelle: produit.libelle,
			actif: produit.actif,
			deboucheId: produit.deboucheId,
			jour: dateVente.jour,
			dateDebouche: dateVente.deboucheId
		})
		.from(ligneOffre)
		.innerJoin(offre, eq(offre.id, ligneOffre.offreId))
		.innerJoin(dateVente, eq(dateVente.id, offre.dateVenteId))
		.innerJoin(produit, eq(produit.id, ligneOffre.produitId))
		.where(inArray(ligneOffre.offreId, passees));
	// Les offres du même débouché d'abord ; au plus le nombre d'offres regardées.
	const memes = [
		...new Set(lignes.filter((l) => l.dateDebouche === d.deboucheId).map((l) => l.jour))
	]
		.sort()
		.reverse()
		.slice(0, r.offresRegardees);
	const vus = new Map<string, string>();
	for (const l of lignes)
		if (l.dateDebouche === d.deboucheId && memes.includes(l.jour) && permis(l, d))
			vus.set(l.produitId, l.libelle);
	return [...vus]
		.map(([id, libelle]) => ({ produit_id: id, produit: libelle }))
		.sort((a, b) => a.produit.localeCompare(b.produit));
}

function rappel(
	d: Awaited<ReturnType<typeof chargerDate>>,
	livraison: Awaited<ReturnType<typeof livraisonDeLaFerme>>
) {
	return {
		date_vente_id: d.date.id,
		livraison_clients: d.date.jour,
		tournee: d.tournee,
		debouche: d.debouche,
		debouche_id: d.date.deboucheId,
		etat_date: d.date.etat,
		motif_date: d.date.motif,
		limite_offres: d.date.limiteOffres,
		bon_commande: d.date.bonCommande,
		// Le jour que la ferme connaît : celui où elle livre la plateforme (E-38).
		livraison_ferme: livraison,
		jour_plateforme: jourPlateforme(d.date, livraison)
	};
}

function vueOffre(o: Offre | undefined, lignes: LigneLue[]) {
	if (!o) return null;
	return {
		id: o.id,
		ferme_id: o.fermeId,
		etat: o.etat,
		mot: o.mot,
		envoyee_le: o.envoyeeLe,
		validee_le: o.valideeLe,
		version: o.version,
		...vueLignes(lignes)
	};
}

/**
 * Prix en vigueur pour la livraison (lot 7, MER-11) des produits actifs permis pour son débouché, par produit :
 * la ferme les voit pour information, jamais pour les changer (E-04).
 */
async function prixDeLaLivraison(ex: Executant, d: DateVente) {
	const permisIds = (
		await ex
			.select({ id: produit.id, actif: produit.actif, deboucheId: produit.deboucheId })
			.from(produit)
			.where(eq(produit.actif, true))
	)
		.filter((p) => permis(p, d))
		.map((p) => p.id);
	const lus = await prixPourLivraison(ex, permisIds, d.deboucheId, d.jour);
	const prix: Record<
		string,
		{ unite: string; centimes: number; prix_colis_centimes: number | null }
	> = {};
	for (const [id, v] of lus)
		prix[id] = { unite: v.unite, centimes: v.centimes, prix_colis_centimes: v.prixColis };
	return prix;
}

/** L'offre d'une ferme pour une date de vente, avec le rappel du calendrier et ce qu'elle peut faire. */
export async function lireOffre(
	ex: Executant,
	droits: Droits,
	p: { dateVenteId: string; fermeId?: string },
	instant: Date
) {
	const fermeId = fermeVisee(droits, p.fermeId);
	const d = await chargerDate(ex, p.dateVenteId);
	const f = await chargerFerme(ex, fermeId);
	const livraison = await livraisonDeLaFerme(ex, d.date, f);
	const [o] = await ex
		.select()
		.from(offre)
		.where(and(eq(offre.fermeId, fermeId), eq(offre.dateVenteId, d.date.id)));
	const lignes = o ? await lignesDe(ex, [o.id]) : [];
	const fermee = await raisonFermee(ex, d.date, f, livraison, instant);
	const prix = await prixDeLaLivraison(ex, d.date);
	const vue = vueOffre(o, lignes);
	return {
		ferme: { id: f.id, nom_court: f.nomCourt },
		rappel: rappel(d, livraison),
		offre: vue && {
			...vue,
			// Pour information (MER-11, E-35) : prix de vente client HT, commission incluse.
			montant: montantOffre(
				vue.lignes.map((l) => ({
					quantite: l.quantite,
					prixColis: prix[l.produit_id]?.prix_colis_centimes ?? null,
					refusee: l.refusee
				}))
			)
		},
		prix,
		modifiable: fermee === null,
		raison: fermee,
		close: date_passee(d.date, instant),
		produits_habituels: await produitsHabituels(ex, f, d.date, instant),
		// Changement de disponibilité (OFF-09) : possible après l'heure limite, jusqu'à la fin des changements.
		changement_possible:
			fermee !== null &&
			fermee.startsWith('l’heure limite est passée') &&
			lignes.length > 0 &&
			o?.etat !== 'brouillon',
		changements: await changementsDe(
			ex,
			lignes.map((l) => l.id)
		),
		// Ce que Le Cageot ne connaît pas encore (OFF-10).
		attributions: 'pas encore lues dans l’outil de vente'
	};
}

/** Les livraisons ouvertes d'une ferme : par jour où elle livre la plateforme, avec l'état de son offre (E-21). */
export async function livraisonsOuvertes(
	ex: Executant,
	droits: Droits,
	p: { fermeId?: string },
	instant: Date
) {
	const fermeId = fermeVisee(droits, p.fermeId);
	const f = await chargerFerme(ex, fermeId);
	const dates = await ex
		.select({ date: dateVente, tournee: tourneeType.nom, debouche: debouche.nom })
		.from(dateVente)
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.where(and(eq(dateVente.etat, 'ouverte'), gte(dateVente.limiteOffres, instant)))
		.orderBy(asc(dateVente.jour), asc(tourneeType.nom), asc(debouche.nom));
	const offres = dates.length
		? await ex
				.select()
				.from(offre)
				.where(
					and(
						eq(offre.fermeId, fermeId),
						inArray(
							offre.dateVenteId,
							dates.map((d) => d.date.id)
						)
					)
				)
		: [];
	const resultat = [];
	for (const d of dates) {
		const livraison = await livraisonDeLaFerme(ex, d.date, f);
		const o = offres.find((x) => x.dateVenteId === d.date.id);
		resultat.push({
			...rappel(d, livraison),
			offre: o ? { id: o.id, etat: o.etat, version: o.version } : null,
			indisponible: (await indisponible(ex, f.id, jourPlateforme(d.date, livraison))) !== null
		});
	}
	return resultat.sort((a, b) =>
		a.jour_plateforme === b.jour_plateforme
			? a.livraison_clients.localeCompare(b.livraison_clients)
			: a.jour_plateforme.localeCompare(b.jour_plateforme)
	);
}

// ——— Écriture par la ferme (OFF-04, OFF-07, OFF-08) ———

/** Produits des lignes, vérifiés : existants, actifs, permis pour le débouché (F05-R09). */
async function verifierProduits(ex: Executant, d: DateVente, lignes: LigneDemandee[]) {
	if (lignes.length === 0) return;
	const fiches = await ex
		.select({
			id: produit.id,
			libelle: produit.libelle,
			actif: produit.actif,
			deboucheId: produit.deboucheId
		})
		.from(produit)
		.where(
			inArray(
				produit.id,
				lignes.map((l) => l.produitId)
			)
		);
	const [nomDebouche] = await ex
		.select({ nom: debouche.nom })
		.from(debouche)
		.where(eq(debouche.id, d.deboucheId));
	for (const l of lignes) {
		const p = fiches.find((x) => x.id === l.produitId);
		if (!p) throw new Introuvable('produit');
		if (!p.actif) throw new RegleNonRespectee(`« ${p.libelle} » n’est plus proposé`);
		if (!permis(p, d)) {
			throw new RegleNonRespectee(
				`« ${p.libelle} » n’est pas proposé pour le débouché ${nomDebouche?.nom.toLowerCase() ?? ''}`.trim()
			);
		}
	}
}

/** Quantités inhabituelles des lignes (OFF-07) : moyenne de référence par produit, ou absente. */
async function inhabituelles(
	ex: Executant,
	fermeId: string,
	d: DateVente,
	lignes: LigneDemandee[],
	instant: Date
) {
	const r = await reglageVraisemblance(ex, instant);
	const passees = (await offresPassees(ex, fermeId, d.jour, r.offresRegardees)).map((o) => o.id);
	const historique = passees.length
		? await ex
				.select({ produitId: ligneOffre.produitId, quantite: ligneOffre.quantite })
				.from(ligneOffre)
				.where(inArray(ligneOffre.offreId, passees))
		: [];
	const moyennes = new Map<string, number>();
	for (const l of lignes) {
		const m = quantiteInhabituelle(
			l.quantite,
			historique.filter((h) => h.produitId === l.produitId).map((h) => h.quantite),
			r
		);
		if (m !== null) moyennes.set(l.produitId, m);
	}
	return moyennes;
}

type Changements = { ajoutees: number; modifiees: number; retirees: number };

/** Remplace les lignes d'une offre par celles demandées ; garde l'historique et les refus de la coordination. */
async function remplacerLignes(
	ex: Executant,
	contexte: ContexteEcriture,
	offreId: string,
	demandees: LigneDemandee[],
	moyennes: Map<string, number> | null,
	instant: Date
): Promise<Changements> {
	const actuelles = await ex.select().from(ligneOffre).where(eq(ligneOffre.offreId, offreId));
	const auteur = auteurId(contexte);
	const c: Changements = { ajoutees: 0, modifiees: 0, retirees: 0 };
	for (const a of actuelles) {
		if (demandees.some((l) => l.produitId === a.produitId)) continue;
		await ex.delete(ligneOffre).where(eq(ligneOffre.id, a.id));
		c.retirees++;
	}
	for (const l of demandees) {
		const a = actuelles.find((x) => x.produitId === l.produitId);
		// Sans contrôle (correction de la coordination), une moyenne déjà notée reste si la quantité ne change pas.
		const moyenne = moyennes
			? (moyennes.get(l.produitId) ?? null)
			: a && a.quantite === l.quantite
				? a.moyenneReference
				: null;
		if (!a) {
			await ex.insert(ligneOffre).values({
				offreId,
				produitId: l.produitId,
				quantite: l.quantite,
				moyenneReference: moyenne,
				creePar: auteur,
				modifiePar: auteur,
				creeLe: instant,
				modifieLe: instant
			});
			c.ajoutees++;
		} else if (a.quantite !== l.quantite || a.moyenneReference !== moyenne) {
			await ex
				.update(ligneOffre)
				.set({
					quantite: l.quantite,
					moyenneReference: moyenne,
					version: a.version + 1,
					modifieLe: instant,
					modifiePar: auteur
				})
				.where(eq(ligneOffre.id, a.id));
			if (a.quantite !== l.quantite) c.modifiees++;
		}
	}
	return c;
}

const resume = (lignes: { produitId: string; quantite: number }[]) =>
	Object.fromEntries(lignes.map((l) => [l.produitId, l.quantite]));

export interface EcritureOffre {
	dateVenteId: string;
	fermeId?: string;
	/** Version de l'offre ouverte à l'écran ; absente pour une offre pas encore créée. */
	version?: number;
	lignes: LigneDemandee[];
	mot?: string | null;
	/** Envoyer (brouillon → envoyée). Une offre déjà envoyée ou validée repasse « envoyée » à toute modification. */
	envoyer: boolean;
	/** La ferme confirme les quantités inhabituelles signalées. */
	confirmer: boolean;
}

/**
 * Écrit l'offre de la ferme (OFF-04) : brouillon, envoi, ou nouvelle version d'une offre envoyée ou validée,
 * qui redevient « envoyée », donc à valider (E-44). Une quantité inhabituelle demande une confirmation (OFF-07) :
 * sans elle, rien n'est enregistré et la réponse dit quelles lignes confirmer.
 */
export async function ecrireOffre(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: EcritureOffre,
	instant: Date
) {
	const fermeId = fermeVisee(droits, p.fermeId);
	exigerMembre(droits, fermeId);
	const { lignes, erreur } = lignesValides(p.lignes);
	if (erreur) throw new RegleNonRespectee(erreur);
	const mot = p.mot?.trim() ? p.mot.trim() : null;
	if (mot && mot.length > 500) throw new RegleNonRespectee('le mot tient en 500 caractères');
	const d = await chargerDate(ex, p.dateVenteId);
	const f = await chargerFerme(ex, fermeId);
	const livraison = await livraisonDeLaFerme(ex, d.date, f);
	const fermee = await raisonFermee(ex, d.date, f, livraison, instant);
	if (fermee) throw new RegleNonRespectee(fermee);
	await verifierProduits(ex, d.date, lignes);

	const [avant] = await ex
		.select()
		.from(offre)
		.where(and(eq(offre.fermeId, fermeId), eq(offre.dateVenteId, d.date.id)))
		.for('update');
	if (avant && avant.version !== p.version) throw new ConflitDeVersion(avant);
	if (!avant && p.version !== undefined && p.version !== 0) {
		throw new ConflitDeVersion(null);
	}
	const etat: Offre['etat'] =
		p.envoyer || (avant && avant.etat !== 'brouillon') ? 'envoyee' : 'brouillon';
	if (etat === 'envoyee' && lignes.length === 0)
		throw new RegleNonRespectee('ajoutez au moins un produit');

	let moyennes: Map<string, number> | null = null;
	if (etat === 'envoyee') {
		moyennes = await inhabituelles(ex, fermeId, d.date, lignes, instant);
		// Une quantité déjà confirmée telle quelle n'est pas redemandée.
		const dejaConfirmees = avant
			? (await ex.select().from(ligneOffre).where(eq(ligneOffre.offreId, avant.id))).filter(
					(l) => l.moyenneReference !== null
				)
			: [];
		const aConfirmer = lignes.filter(
			(l) =>
				moyennes!.has(l.produitId) &&
				!dejaConfirmees.some((c) => c.produitId === l.produitId && c.quantite === l.quantite)
		);
		if (aConfirmer.length > 0 && !p.confirmer) {
			const noms = await ex
				.select({ id: produit.id, libelle: produit.libelle })
				.from(produit)
				.where(
					inArray(
						produit.id,
						aConfirmer.map((l) => l.produitId)
					)
				);
			return {
				enregistree: false as const,
				a_confirmer: aConfirmer.map((l) => {
					const nom = noms.find((n) => n.id === l.produitId)?.libelle ?? '';
					const m = moyennes!.get(l.produitId)!;
					return {
						produit_id: l.produitId,
						produit: nom,
						quantite: l.quantite,
						moyenne_reference: m,
						message: `${nom} : ${l.quantite} colis, d’habitude ${m}. Êtes-vous sûr ?`
					};
				})
			};
		}
	}

	const auteur = auteurId(contexte);
	const lignesAvant = avant
		? await ex.select().from(ligneOffre).where(eq(ligneOffre.offreId, avant.id))
		: [];
	let fiche: Offre;
	if (!avant) {
		[fiche] = await ex
			.insert(offre)
			.values({
				fermeId,
				dateVenteId: d.date.id,
				etat,
				mot,
				envoyeeLe: etat === 'envoyee' ? instant : null,
				envoyeePar: etat === 'envoyee' ? auteur : null,
				creePar: auteur,
				modifiePar: auteur,
				creeLe: instant,
				modifieLe: instant
			})
			.returning();
	} else {
		[fiche] = await ex
			.update(offre)
			.set({
				etat,
				mot,
				...(etat === 'envoyee' ? { envoyeeLe: instant, envoyeePar: auteur } : {}),
				valideeLe: null,
				valideePar: null,
				version: avant.version + 1,
				modifieLe: instant,
				modifiePar: auteur
			})
			.where(eq(offre.id, avant.id))
			.returning();
	}
	const changements = await remplacerLignes(ex, contexte, fiche.id, lignes, moyennes, instant);
	await tracer(ex, contexte, {
		objetType: 'offre',
		objetId: fiche.id,
		action: avant ? 'modification' : 'creation',
		avant: avant ? { etat: avant.etat, mot: avant.mot, lignes: resume(lignesAvant) } : undefined,
		apres: { etat, mot, lignes: resume(lignes), ...changements }
	});
	return { enregistree: true as const, ...(await lireOffre(ex, droits, p, instant)) };
}

/** « Reprendre ma dernière offre » (F05-R06, OFF-12) : recopie en brouillon, rien n'est envoyé. */
export async function reprendreDerniere(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { dateVenteId: string; fermeId?: string },
	instant: Date
) {
	const fermeId = fermeVisee(droits, p.fermeId);
	exigerMembre(droits, fermeId);
	const d = await chargerDate(ex, p.dateVenteId);
	const f = await chargerFerme(ex, fermeId);
	const fermee = await raisonFermee(
		ex,
		d.date,
		f,
		await livraisonDeLaFerme(ex, d.date, f),
		instant
	);
	if (fermee) throw new RegleNonRespectee(fermee);
	const [o] = await ex
		.select()
		.from(offre)
		.where(and(eq(offre.fermeId, fermeId), eq(offre.dateVenteId, d.date.id)));
	if (o && (await ex.select().from(ligneOffre).where(eq(ligneOffre.offreId, o.id))).length > 0)
		throw new RegleNonRespectee('votre offre a déjà des produits : modifiez-les directement');
	const [derniere] = await offresPassees(ex, fermeId, d.date.jour, 1, {
		tourneeId: d.date.tourneeId,
		deboucheId: d.date.deboucheId
	});
	if (!derniere)
		throw new RegleNonRespectee('aucune offre précédente pour cette tournée et ce débouché');
	const anciennes = await ex
		.select({
			produitId: ligneOffre.produitId,
			quantite: ligneOffre.quantite,
			libelle: produit.libelle,
			actif: produit.actif,
			deboucheId: produit.deboucheId
		})
		.from(ligneOffre)
		.innerJoin(produit, eq(produit.id, ligneOffre.produitId))
		.where(eq(ligneOffre.offreId, derniere.id));
	const gardees = anciennes.filter((l) => permis(l, d.date));
	const omis = anciennes
		.filter((l) => !permis(l, d.date))
		.map((l) => ({
			produit_id: l.produitId,
			produit: l.libelle,
			raison: l.actif ? 'n’est pas proposé pour ce débouché' : 'n’est plus proposé'
		}));
	const auteur = auteurId(contexte);
	let fiche = o;
	if (!fiche) {
		[fiche] = await ex
			.insert(offre)
			.values({
				fermeId,
				dateVenteId: d.date.id,
				etat: 'brouillon',
				creePar: auteur,
				modifiePar: auteur,
				creeLe: instant,
				modifieLe: instant
			})
			.returning();
	} else {
		[fiche] = await ex
			.update(offre)
			.set({ version: fiche.version + 1, modifieLe: instant, modifiePar: auteur })
			.where(eq(offre.id, fiche.id))
			.returning();
	}
	await remplacerLignes(
		ex,
		contexte,
		fiche.id,
		gardees.map((l) => ({ produitId: l.produitId, quantite: l.quantite })),
		new Map(),
		instant
	);
	await tracer(ex, contexte, {
		objetType: 'offre',
		objetId: fiche.id,
		action: o ? 'modification' : 'creation',
		apres: {
			etat: fiche.etat,
			reprise_de: derniere.id,
			lignes: resume(gardees),
			omis: omis.map((x) => x.produit_id)
		}
	});
	return { ...(await lireOffre(ex, droits, p, instant)), reprise_du: derniere.jour, omis };
}

// ——— Coordination (OFF-05, OFF-06) ———

/** Offres reçues pour une date de vente : une ligne par ferme, fermes sans offre, fermes indisponibles. */
export async function offresRecues(ex: Executant, dateVenteId: string, instant: Date) {
	const d = await chargerDate(ex, dateVenteId);
	const fermes = await ex.select().from(ferme).where(eq(ferme.etat, 'active'));
	// Ordre alphabétique français : « Écureuils » entre « Dolmen » et « Genêt ».
	fermes.sort((a, b) => a.nomCourt.localeCompare(b.nomCourt, 'fr'));
	const offres = await ex.select().from(offre).where(eq(offre.dateVenteId, dateVenteId));
	const lignes = await lignesDe(
		ex,
		offres.map((o) => o.id)
	);
	const recues = [];
	const sansOffre = [];
	const indisponibles = [];
	for (const f of fermes) {
		const o = offres.find((x) => x.fermeId === f.id);
		const livraison = await livraisonDeLaFerme(ex, d.date, f);
		if (o && o.etat !== 'brouillon') {
			const sesLignes = lignes.filter((l) => l.offreId === o.id);
			const vue = vueLignes(sesLignes);
			recues.push({
				offre_id: o.id,
				version: o.version,
				ferme: { id: f.id, nom_court: f.nomCourt },
				etat: o.etat,
				envoyee_le: o.envoyeeLe,
				nombre_lignes: sesLignes.length,
				alertes: vue.lignes
					.filter((l) => l.inhabituelle)
					.map((l) => `${l.produit} : ${l.quantite} colis, d’habitude ${l.moyenne_reference}`),
				lignes_refusees: vue.lignes.filter((l) => l.refusee).length,
				mot: o.mot,
				jour_plateforme: jourPlateforme(d.date, livraison),
				...vue
			});
			continue;
		}
		const absence = await indisponible(ex, f.id, jourPlateforme(d.date, livraison));
		if (absence) {
			indisponibles.push({ ferme: { id: f.id, nom_court: f.nomCourt }, motif: absence.motif });
		} else {
			sansOffre.push({
				ferme: { id: f.id, nom_court: f.nomCourt },
				brouillon_non_envoye: o?.etat === 'brouillon'
			});
		}
	}
	return {
		rappel: rappel(d, null),
		offres_ouvertes: d.date.etat === 'ouverte' && instant < d.date.limiteOffres,
		recues,
		a_valider: recues.filter((r) => r.etat === 'envoyee').length,
		sans_offre: sansOffre,
		indisponibles,
		attributions: 'pas encore lues dans l’outil de vente'
	};
}

/**
 * Mots des fermes (OFF-11, F05-T12) pour les livraisons aux clients d'une période : ce que « ma journée » montre à
 * la coordination, avec le nom court de la ferme. Les brouillons jamais envoyés n'y figurent pas.
 */
export async function motsDesFermes(ex: Executant, du: string, au: string) {
	const lus = await ex
		.select({
			offreId: offre.id,
			dateVenteId: offre.dateVenteId,
			mot: offre.mot,
			etat: offre.etat,
			fermeId: ferme.id,
			nomCourt: ferme.nomCourt,
			jour: dateVente.jour,
			tournee: tourneeType.nom,
			debouche: debouche.nom
		})
		.from(offre)
		.innerJoin(dateVente, eq(dateVente.id, offre.dateVenteId))
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.innerJoin(ferme, eq(ferme.id, offre.fermeId))
		.where(
			and(
				gte(dateVente.jour, du),
				lte(dateVente.jour, au),
				ne(dateVente.etat, 'annulee'),
				ne(offre.etat, 'brouillon')
			)
		)
		.orderBy(asc(dateVente.jour), asc(ferme.nomCourt));
	return lus
		.filter((l) => l.mot && l.mot.trim())
		.map((l) => ({
			offre_id: l.offreId,
			date_vente_id: l.dateVenteId,
			livraison: l.jour,
			tournee: l.tournee,
			debouche: l.debouche,
			ferme: { id: l.fermeId, nom_court: l.nomCourt },
			etat: l.etat,
			mot: l.mot
		}));
}

async function offrePourCoordination(ex: Executant, offreId: string, version?: number) {
	const [o] = await ex.select().from(offre).where(eq(offre.id, offreId)).for('update');
	if (!o) throw new Introuvable('offre');
	if (version !== undefined && o.version !== version) throw new ConflitDeVersion(o);
	return o;
}

async function prevenirFerme(
	ex: Executant,
	o: Offre,
	type: string,
	objet: { type: string; id: string },
	message: string,
	details: Record<string, unknown>,
	instant: Date
) {
	await ex.insert(alerte).values({
		type,
		message: message.slice(0, 500),
		objetType: objet.type,
		objetId: objet.id,
		details,
		destinataire: 'ferme',
		fermeId: o.fermeId,
		creeeLe: instant
	});
}

/** Valide une offre envoyée (OFF-06) : la version vue à l'écran est exigée, pour ne pas valider l'inconnu. */
export async function validerOffre(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { offreId: string; version: number },
	instant: Date
) {
	const o = await offrePourCoordination(ex, p.offreId, p.version);
	if (o.etat !== 'envoyee') {
		throw new RegleNonRespectee(
			o.etat === 'validee' ? 'cette offre est déjà validée' : 'cette offre n’a pas été envoyée'
		);
	}
	const [apres] = await ex
		.update(offre)
		.set({
			etat: 'validee',
			valideeLe: instant,
			valideePar: auteurId(contexte),
			version: o.version + 1,
			modifieLe: instant,
			modifiePar: auteurId(contexte)
		})
		.where(eq(offre.id, o.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'offre',
		objetId: o.id,
		action: 'validation',
		avant: { etat: o.etat },
		apres: { etat: 'validee' }
	});
	return { id: apres.id, etat: apres.etat, version: apres.version };
}

/** Valide d'un geste toutes les offres envoyées sans alerte d'une date de vente (F05-R17). */
export async function validerSansAlerte(
	ex: Executant,
	contexte: ContexteEcriture,
	dateVenteId: string,
	instant: Date
) {
	await chargerDate(ex, dateVenteId);
	const envoyees = await ex
		.select()
		.from(offre)
		.where(and(eq(offre.dateVenteId, dateVenteId), eq(offre.etat, 'envoyee')));
	const lignes = await lignesDe(
		ex,
		envoyees.map((o) => o.id)
	);
	const noms = await ex.select({ id: ferme.id, nom: ferme.nomCourt }).from(ferme);
	const validees: string[] = [];
	const laissees: { offre_id: string; ferme: string; raison: string }[] = [];
	for (const o of envoyees) {
		const alertes = lignes.filter((l) => l.offreId === o.id && l.moyenneReference !== null);
		const nom = noms.find((n) => n.id === o.fermeId)?.nom ?? '';
		if (alertes.length > 0) {
			laissees.push({ offre_id: o.id, ferme: nom, raison: 'quantité inhabituelle à regarder' });
			continue;
		}
		await validerOffre(ex, contexte, { offreId: o.id, version: o.version }, instant);
		validees.push(nom);
	}
	return { validees, laissees };
}

async function ligneEtOffre(ex: Executant, ligneId: string, version: number) {
	const [l] = await ex.select().from(ligneOffre).where(eq(ligneOffre.id, ligneId)).for('update');
	if (!l) throw new Introuvable('ligne d’offre');
	if (l.version !== version) throw new ConflitDeVersion(l);
	const o = await offrePourCoordination(ex, l.offreId);
	const [nom] = await ex
		.select({ libelle: produit.libelle })
		.from(produit)
		.where(eq(produit.id, l.produitId));
	return { l, o, libelle: nom?.libelle ?? '' };
}

/** Refuse une ligne avec un motif (F05-R04) ; la ferme le voit et reçoit une alerte. */
export async function refuserLigne(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { ligneId: string; version: number; motif: string },
	instant: Date
) {
	const motif = p.motif.trim();
	if (!motif) throw new RegleNonRespectee('un motif est obligatoire');
	const { l, o, libelle } = await ligneEtOffre(ex, p.ligneId, p.version);
	if (o.etat === 'brouillon') throw new RegleNonRespectee('cette offre n’a pas été envoyée');
	if (l.refuseeLe) throw new RegleNonRespectee('cette ligne est déjà refusée');
	const [apres] = await ex
		.update(ligneOffre)
		.set({
			refusMotif: motif,
			refuseeLe: instant,
			refuseePar: auteurId(contexte),
			version: l.version + 1,
			modifieLe: instant,
			modifiePar: auteurId(contexte)
		})
		.where(eq(ligneOffre.id, l.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'ligne_offre',
		objetId: l.id,
		action: 'refus',
		avant: { refusee: false },
		apres: { refusee: true, motif }
	});
	await prevenirFerme(
		ex,
		o,
		'offre_ligne_refusee',
		{ type: 'ligne_offre', id: l.id },
		`Ligne refusée par la coordination : ${libelle} (${l.quantite} colis). Motif : ${motif}`,
		{ offre_id: o.id, produit: libelle, quantite: l.quantite, motif },
		instant
	);
	return { id: apres.id, refusee: true, refus_motif: apres.refusMotif, version: apres.version };
}

/** Revient sur le refus d'une ligne : elle compte de nouveau ; l'alerte de la ferme se ferme. */
export async function retablirLigne(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { ligneId: string; version: number },
	instant: Date
) {
	const { l } = await ligneEtOffre(ex, p.ligneId, p.version);
	if (!l.refuseeLe) throw new RegleNonRespectee('cette ligne n’est pas refusée');
	const [apres] = await ex
		.update(ligneOffre)
		.set({
			refusMotif: null,
			refuseeLe: null,
			refuseePar: null,
			version: l.version + 1,
			modifieLe: instant,
			modifiePar: auteurId(contexte)
		})
		.where(eq(ligneOffre.id, l.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'ligne_offre',
		objetId: l.id,
		action: 'modification',
		avant: { refusee: true, motif: l.refusMotif },
		apres: { refusee: false }
	});
	const par = auteurId(contexte);
	if (par)
		await fermerAlertesDe(
			ex,
			contexte,
			{ type: 'ligne_offre', id: l.id },
			'ligne rétablie par la coordination',
			par,
			instant
		);
	return { id: apres.id, refusee: false, version: apres.version };
}

/**
 * Correction par la coordination, avec un motif (F05-R03, OFF-05) : à tout moment jusqu'au jour de livraison,
 * sauf sur une livraison annulée. L'état de l'offre ne change pas ; la ferme est prévenue.
 */
export async function corrigerOffre(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { offreId: string; version: number; lignes: LigneDemandee[]; motif: string },
	instant: Date
) {
	if (!aLeRole(droits, 'coordination')) throw new Refus('réservé à la coordination');
	const motif = p.motif.trim();
	if (!motif) throw new RegleNonRespectee('un motif est obligatoire');
	const { lignes, erreur } = lignesValides(p.lignes);
	if (erreur) throw new RegleNonRespectee(erreur);
	const o = await offrePourCoordination(ex, p.offreId, p.version);
	const d = await chargerDate(ex, o.dateVenteId);
	if (d.date.etat === 'annulee') throw new RegleNonRespectee('cette livraison est annulée');
	if (date_passee(d.date, instant)) throw new RegleNonRespectee('cette livraison est passée');
	if (o.etat !== 'brouillon' && lignes.length === 0)
		throw new RegleNonRespectee(
			'une offre envoyée garde au moins un produit : refusez plutôt ses lignes'
		);
	await verifierProduits(ex, d.date, lignes);
	const lignesAvant = await ex.select().from(ligneOffre).where(eq(ligneOffre.offreId, o.id));
	const [apres] = await ex
		.update(offre)
		.set({ version: o.version + 1, modifieLe: instant, modifiePar: auteurId(contexte) })
		.where(eq(offre.id, o.id))
		.returning();
	const changements = await remplacerLignes(ex, contexte, o.id, lignes, null, instant);
	await tracer(ex, contexte, {
		objetType: 'offre',
		objetId: o.id,
		action: 'modification',
		avant: { lignes: resume(lignesAvant) },
		apres: { lignes: resume(lignes), motif, par: 'coordination', ...changements }
	});
	await prevenirFerme(
		ex,
		o,
		'offre_corrigee',
		{ type: 'offre', id: o.id },
		`Votre offre du ${d.date.jour} a été modifiée par la coordination. Motif : ${motif}`,
		{ offre_id: o.id, motif, ...changements },
		instant
	);
	return { id: apres.id, etat: apres.etat, version: apres.version, ...changements };
}

/** Une offre lue par son identifiant (coordination, ou la ferme elle-même). */
export async function lireOffreParId(
	ex: Executant,
	droits: Droits,
	offreId: string,
	instant: Date
) {
	const [o] = await ex.select().from(offre).where(eq(offre.id, offreId));
	if (!o) throw new Introuvable('offre');
	if (!peutVoirFerme(droits, o.fermeId)) throw new Refus('cette ferme n’est pas la vôtre');
	return lireOffre(ex, droits, { dateVenteId: o.dateVenteId, fermeId: o.fermeId }, instant);
}

// ——— Changement de disponibilité (lot 5.5 ; OFF-09, OFF-10 ; F05-R18 à R22) ———

export const CHANGEMENT_DISPONIBILITE = 'changement_disponibilite';
export { MOTIFS_CHANGEMENT };
const A_REPORTER = 'À reporter dans l’outil de vente';

async function ligneVisee(ex: Executant, ligneId: string) {
	const [l] = await ex
		.select({ ligne: ligneOffre, offre, produit: produit.libelle })
		.from(ligneOffre)
		.innerJoin(offre, eq(offre.id, ligneOffre.offreId))
		.innerJoin(produit, eq(produit.id, ligneOffre.produitId))
		.where(eq(ligneOffre.id, ligneId));
	return l;
}

// La cible d'une ligne de requête est la ligne d'offre ; sa valeur officielle, la quantité de cette ligne.
// Jamais validée en un geste « sans écart » : un changement a toujours un écart (Q-050).
enregistrerTypeRequete({
	code: CHANGEMENT_DISPONIBILITE,
	libelle: 'Changement de disponibilité',
	reglageParDefaut: {
		saisissent: ['ferme'],
		controlent: ['coordination'],
		seuilEcart: 0,
		delaiAlerteHeures: 2
	},
	async verifierCible(ex, cible) {
		if (!(await ligneVisee(ex, cible))) throw new RegleNonRespectee('ligne d’offre inconnue');
	},
	async theorique(ex, cible) {
		const l = await ligneVisee(ex, cible);
		return l ? l.ligne.quantite : null;
	},
	async appliquer(ex, contexte, ligne, _saisieLe, q) {
		const l = await ligneVisee(ex, ligne.cible);
		if (!l) throw new RegleNonRespectee('ligne d’offre disparue : la requête est à refaire');
		const quantite = ligne.quantite ?? 0;
		const [o] = await ex.select().from(offre).where(eq(offre.id, l.offre.id)).for('update');
		await ex
			.update(offre)
			.set({ version: o.version + 1, modifieLe: new Date(), modifiePar: auteurId(contexte) })
			.where(eq(offre.id, o.id));
		if (quantite === 0) {
			await ex.delete(ligneOffre).where(eq(ligneOffre.id, l.ligne.id));
		} else {
			await ex
				.update(ligneOffre)
				.set({ quantite, version: l.ligne.version + 1 })
				.where(eq(ligneOffre.id, l.ligne.id));
		}
		await tracer(ex, contexte, {
			objetType: 'offre',
			objetId: o.id,
			action: 'modification',
			avant: { produit: l.produit, quantite: l.ligne.quantite },
			apres: {
				produit: l.produit,
				quantite,
				par: 'changement de disponibilité',
				requete_id: q.id,
				a_reporter: A_REPORTER
			}
		});
	},
	async decrireCibles(ex, cibles) {
		const vues = new Map<string, string>();
		for (const c of cibles) {
			const l = await ligneVisee(ex, c);
			if (!l) continue;
			const d = await chargerDate(ex, l.offre.dateVenteId);
			const f = await chargerFerme(ex, l.offre.fermeId);
			vues.set(
				c,
				`${f.nomCourt} · ${l.produit} · ${d.debouche}, livraison du ${d.date.jour.split('-').reverse().join('/')} · ${A_REPORTER}`
			);
		}
		return vues;
	}
});

/** Les demandes de changement d'une offre, les plus récentes d'abord : ce que la ferme et la coordination voient. */
async function changementsDe(ex: Executant, ligneIds: string[]) {
	if (ligneIds.length === 0) return [];
	const lus = await ex
		.select({ ligne: ligneRequete, requete })
		.from(ligneRequete)
		.innerJoin(requete, eq(requete.id, ligneRequete.requeteId))
		.where(and(eq(requete.type, CHANGEMENT_DISPONIBILITE), inArray(ligneRequete.cible, ligneIds)))
		.orderBy(desc(requete.saisieLe));
	return lus.map(({ ligne, requete: q }) => ({
		requete_id: q.id,
		ligne_offre_id: ligne.cible,
		avant: ligne.theorique,
		demandee: ligne.quantite,
		etat: ligne.etat,
		commentaire: q.commentaire,
		commentaire_controle: ligne.commentaireControle,
		saisie_le: q.saisieLe,
		a_reporter: ligne.etat === 'validee' ? A_REPORTER : null
	}));
}

/**
 * Demande de changement de disponibilité (OFF-09) : après l'heure limite et jusqu'à la fin des changements, sur
 * un produit de l'offre envoyée. Une requête part en contrôle ; l'offre ne change qu'à sa validation.
 */
export async function changerDisponibilite(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: {
		dateVenteId: string;
		fermeId?: string;
		produitId: string;
		quantite: number;
		motif: string;
		commentaire?: string;
	},
	instant: Date
) {
	const fermeId = fermeVisee(droits, p.fermeId);
	exigerMembre(droits, fermeId);
	if (!(MOTIFS_CHANGEMENT as readonly string[]).includes(p.motif)) {
		throw new RegleNonRespectee(`motif : ${MOTIFS_CHANGEMENT.join(', ')}`);
	}
	if (!Number.isInteger(p.quantite) || p.quantite < 0 || p.quantite > 9999) {
		throw new RegleNonRespectee('la nouvelle quantité est un nombre entier de colis, de 0 à 9 999');
	}
	const d = await chargerDate(ex, p.dateVenteId);
	const f = await chargerFerme(ex, fermeId);
	const livraison = await livraisonDeLaFerme(ex, d.date, f);
	const raison = await raisonFermee(ex, d.date, f, livraison, instant);
	if (raison === null) {
		throw new RegleNonRespectee(
			'avant l’heure limite, modifiez votre offre vous-même dans « Mon offre »'
		);
	}
	if (!raison.startsWith('l’heure limite est passée')) throw new RegleNonRespectee(raison);
	const [o] = await ex
		.select()
		.from(offre)
		.where(and(eq(offre.fermeId, fermeId), eq(offre.dateVenteId, d.date.id)));
	if (!o || o.etat === 'brouillon') {
		throw new RegleNonRespectee(
			'aucune offre envoyée pour cette livraison : appelez la coordination'
		);
	}
	const lignes = await lignesDe(ex, [o.id]);
	const l = lignes.find((x) => x.produitId === p.produitId);
	if (!l)
		throw new RegleNonRespectee('ce produit n’est pas dans votre offre : appelez la coordination');
	if (l.quantite === p.quantite) throw new RegleNonRespectee('la quantité est la même qu’avant');
	if (p.quantite === 0 && lignes.filter((x) => x.refuseeLe === null).length <= 1) {
		throw new RegleNonRespectee('pour retirer toute votre offre, appelez la coordination');
	}
	const commentaire = [`Motif : ${p.motif}`, p.commentaire?.trim()].filter(Boolean).join(' — ');
	const { requete: q } = await creerBrouillon(
		ex,
		contexte,
		droits,
		{
			type: CHANGEMENT_DISPONIBILITE,
			fermeId,
			saisieLe: instant,
			commentaire,
			lignes: [{ cible: l.id, quantite: p.quantite }]
		},
		instant
	);
	const envoyee = await envoyer(ex, contexte, q.id, q.version, instant);
	const ecart = p.quantite - l.quantite;
	return {
		requete_id: envoyee.requete.id,
		etat: envoyee.requete.etat,
		produit: l.produit,
		avant: l.quantite,
		demandee: p.quantite,
		// L'impact sur les commandes n'est pas deviné (OFF-10).
		impact: `${ecart < 0 ? 'baisse' : 'hausse'} de ${Math.abs(ecart)} colis ; commandes prises : pas encore lues dans l’outil de vente`
	};
}
