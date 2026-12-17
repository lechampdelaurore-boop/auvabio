// Mercuriale (lot 7.2 ; F06 ; modèle des données § 12, MER-01 à MER-12 ; D-121).
// Calculée à chaque ouverture : disponible = offert (offres envoyées ou validées, lignes non refusées) + stock
// vendable. Les commandes des clients sont dans l'outil de vente (D-077) : rien n'en est retranché tant qu'elles
// ne sont pas lues par l'API d'OTF (D-092). « Publier » fige une version numérotée, jamais modifiée.
import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm';
import { ajouterJours, jourDeParis } from '../../metier/jours';
import { ecartFort, formaterEuros, LIBELLES_UNITE, montantSaisi } from '../../metier/prix';
import { versCsv } from '../../metier/csv';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	conditionnement,
	dateVente,
	debouche,
	ligneMercuriale,
	ligneOffre,
	lot,
	mercuriale,
	mouvementStock,
	offre,
	produit,
	tourneeType,
	utilisateur
} from '../base/schema';
import { prixPourLivraison } from '../prix/prix';

/** Jours de date limite à partir desquels un lot est dit « DLC proche » après la livraison (MER-03). */
export const DLC_PROCHE_DEPART = 3;

/** Les commandes des clients ne sont pas encore lues (MER-04). */
export const COMMANDES_NON_LUES = 'commandes prises : pas encore lues dans l’outil de vente';

async function chargerDate(ex: Executant, dateVenteId: string) {
	const [d] = await ex
		.select({
			date: dateVente,
			tournee: tourneeType.nom,
			debouche: debouche.nom
		})
		.from(dateVente)
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.where(eq(dateVente.id, dateVenteId));
	if (!d) throw new Introuvable('date de vente');
	return d;
}
type DateChargee = Awaited<ReturnType<typeof chargerDate>>;

async function joursDlcProche(ex: Executant, instant: Date) {
	const v = await lireReglage(ex, 'mercuriale.dlc_proche_jours', instant);
	return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 60 ? v : DLC_PROCHE_DEPART;
}

/** Pourquoi la mercuriale ne peut pas être publiée, ou null (MER-09). */
function raisonNonPubliable(d: DateChargee, instant: Date) {
	if (d.date.etat === 'annulee') return `livraison annulée : ${d.date.motif ?? 'sans motif'}`;
	if (jourDeParis(instant) > d.date.jour) return 'cette livraison est passée';
	return null;
}

/** Dernière version publiée d'une date de vente, avec ses lignes, ou null. */
async function derniereVersion(ex: Executant, dateVenteId: string, numero?: number) {
	const [m] = await ex
		.select({ mercuriale, par: utilisateur.nomAffiche })
		.from(mercuriale)
		.leftJoin(utilisateur, eq(utilisateur.id, mercuriale.publieePar))
		.where(
			and(
				eq(mercuriale.dateVenteId, dateVenteId),
				numero === undefined ? undefined : eq(mercuriale.numero, numero)
			)
		)
		.orderBy(desc(mercuriale.numero))
		.limit(1);
	if (!m) return null;
	const lignes = await ex
		.select({
			ligne: ligneMercuriale,
			produit: produit.libelle,
			conditionnement: conditionnement.nom
		})
		.from(ligneMercuriale)
		.innerJoin(produit, eq(produit.id, ligneMercuriale.produitId))
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.where(eq(ligneMercuriale.mercurialeId, m.mercuriale.id));
	lignes.sort((a, b) => a.produit.localeCompare(b.produit, 'fr'));
	return { ...m.mercuriale, par: m.par, lignes };
}

/** Offert par produit (MER-02) : lignes non refusées des offres envoyées ou validées ; à valider = envoyées. */
async function offertParProduit(ex: Executant, dateVenteId: string) {
	const lignes = await ex
		.select({ produitId: ligneOffre.produitId, quantite: ligneOffre.quantite, etat: offre.etat })
		.from(ligneOffre)
		.innerJoin(offre, eq(offre.id, ligneOffre.offreId))
		.where(
			and(
				eq(offre.dateVenteId, dateVenteId),
				inArray(offre.etat, ['envoyee', 'validee']),
				isNull(ligneOffre.refusMotif)
			)
		);
	const m = new Map<string, { offert: number; aValider: number }>();
	for (const l of lignes) {
		const t = m.get(l.produitId) ?? { offert: 0, aValider: 0 };
		t.offert += l.quantite;
		if (l.etat === 'envoyee') t.aValider += l.quantite;
		m.set(l.produitId, t);
	}
	return m;
}

/**
 * Stock vendable par produit (MER-03) : lots au niveau positif à l'instant du calcul, sauf le transit et les lots
 * dont la date limite tombe avant le jour de livraison ; « DLC proche » si elle tombe dans les jours qui suivent.
 */
async function stockParProduit(ex: Executant, jour: string, dlcProche: number, instant: Date) {
	const niveau = sql<number>`coalesce(sum(${mouvementStock.quantite}), 0)::int`;
	const lots = await ex
		.select({ produitId: lot.produitId, limiteLe: lot.limiteLe, niveau })
		.from(lot)
		.innerJoin(mouvementStock, eq(mouvementStock.lotId, lot.id))
		.where(
			and(
				ne(lot.typeStock, 'transit'),
				or(isNull(lot.limiteLe), gte(lot.limiteLe, jour)),
				lte(mouvementStock.prendEffetLe, instant)
			)
		)
		.groupBy(lot.id)
		.having(sql`coalesce(sum(${mouvementStock.quantite}), 0) > 0`);
	const limiteProche = ajouterJours(jour, dlcProche);
	const m = new Map<string, { stock: number; dlcProche: boolean }>();
	for (const l of lots) {
		const t = m.get(l.produitId) ?? { stock: 0, dlcProche: false };
		t.stock += l.niveau;
		if (l.limiteLe !== null && l.limiteLe <= limiteProche) t.dlcProche = true;
		m.set(l.produitId, t);
	}
	return m;
}

/** Vue courte d'une date de vente. */
const vueDate = (d: DateChargee) => ({
	id: d.date.id,
	jour: d.date.jour,
	tournee: d.tournee,
	debouche_id: d.date.deboucheId,
	debouche: d.debouche,
	etat: d.date.etat,
	motif: d.date.motif,
	limite_offres: d.date.limiteOffres,
	bon_commande: d.date.bonCommande
});

const vueVersion = (v: NonNullable<Awaited<ReturnType<typeof derniereVersion>>>) => ({
	id: v.id,
	numero: v.numero,
	publiee_le: v.publieeLe,
	publiee_par: v.par,
	nombre_lignes: v.lignes.length
});

/** « mercuriale.calculer » : la mercuriale d'une date de vente, telle qu'elle serait publiée maintenant. */
export async function calculerMercuriale(ex: Executant, dateVenteId: string, instant: Date) {
	const d = await chargerDate(ex, dateVenteId);
	const dlcProche = await joursDlcProche(ex, instant);
	const [offert, stock, derniere] = await Promise.all([
		offertParProduit(ex, dateVenteId),
		stockParProduit(ex, d.date.jour, dlcProche, instant),
		derniereVersion(ex, dateVenteId)
	]);
	const candidats = [...new Set([...offert.keys(), ...stock.keys()])];
	// Produits actifs permis pour ce débouché (MER-01).
	const produits =
		candidats.length === 0
			? []
			: await ex
					.select({
						id: produit.id,
						libelle: produit.libelle,
						conditionnement: conditionnement.nom
					})
					.from(produit)
					.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
					.where(
						and(
							inArray(produit.id, candidats),
							eq(produit.actif, true),
							or(isNull(produit.deboucheId), eq(produit.deboucheId, d.date.deboucheId))
						)
					);
	produits.sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr'));
	const prix = await prixPourLivraison(
		ex,
		produits.map((p) => p.id),
		d.date.deboucheId,
		d.date.jour
	);
	const avant = new Map((derniere?.lignes ?? []).map((l) => [l.ligne.produitId, l.ligne]));

	const lignes = produits.map((p) => {
		const o = offert.get(p.id) ?? { offert: 0, aValider: 0 };
		const s = stock.get(p.id) ?? { stock: 0, dlcProche: false };
		const px = prix.get(p.id) ?? null;
		const disponible = o.offert + s.stock;
		const prec = avant.get(p.id);
		const prixColis = px?.prixColis ?? null;
		const changements: string[] = [];
		if (derniere && !prec) changements.push('nouveau');
		if (prec && prec.disponible !== disponible)
			changements.push(`${prec.disponible} → ${disponible}`);
		if (prec && prixColis !== null && prec.prixColisCentimes !== prixColis)
			changements.push(`${formaterEuros(prec.prixColisCentimes)} → ${formaterEuros(prixColis)}`);
		return {
			produit_id: p.id,
			produit: p.libelle,
			conditionnement: p.conditionnement,
			offert: o.offert,
			a_valider: o.aValider,
			stock: s.stock,
			disponible,
			unite: px?.unite ?? null,
			prix_unite_centimes: px?.centimes ?? null,
			prix_colis_centimes: prixColis,
			prix_source: px?.source ?? null,
			dlc_proche: s.dlcProche,
			prix_manquant: prixColis === null,
			changements,
			ecart_fort: prec !== undefined && ecartFort(prec.disponible, disponible),
			disponible_avant: prec?.disponible ?? null
		};
	});
	const presents = new Set(lignes.map((l) => l.produit_id));
	const retires = (derniere?.lignes ?? [])
		.filter((l) => !presents.has(l.ligne.produitId))
		.map((l) => ({
			produit_id: l.ligne.produitId,
			produit: l.produit,
			conditionnement: l.conditionnement,
			disponible_avant: l.ligne.disponible
		}));
	const aValider = lignes.reduce((t, l) => t + l.a_valider, 0);
	const raison = raisonNonPubliable(d, instant);
	return {
		date: vueDate(d),
		derniere_version: derniere ? vueVersion(derniere) : null,
		lignes,
		retires,
		alertes: {
			colis_a_valider: aValider,
			prix_manquants: lignes.filter((l) => l.prix_manquant).map((l) => l.produit),
			dlc_proches: lignes.filter((l) => l.dlc_proche).map((l) => l.produit),
			ecarts_forts: lignes.filter((l) => l.ecart_fort).map((l) => l.produit)
		},
		nombre_changements: lignes.filter((l) => l.changements.length > 0).length + retires.length,
		publiable: raison === null,
		raison_non_publiable: raison,
		commandes: COMMANDES_NON_LUES,
		stock_commun: 'stock commun à tous les débouchés du jour',
		dlc_proche_jours: dlcProche
	};
}

/**
 * « mercuriale.publier » (MER-06, MER-08, MER-09) : nouvelle version figée. La personne donne la dernière version
 * qu'elle a vue (0 si aucune) ; si une autre a été publiée entre-temps, conflit. Un disponible plus de trois fois
 * plus haut ou plus bas que dans la version précédente demande une confirmation. Les produits sans prix ne sont pas
 * publiés.
 */
export async function publierMercuriale(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { dateVenteId: string; versionVue: number; confirmerEcarts?: boolean },
	instant: Date
) {
	// Verrou sur la date de vente : deux publications de la même date passent l'une après l'autre.
	const [verrou] = await ex
		.select({ id: dateVente.id })
		.from(dateVente)
		.where(eq(dateVente.id, p.dateVenteId))
		.for('update');
	if (!verrou) throw new Introuvable('date de vente');
	const calcul = await calculerMercuriale(ex, p.dateVenteId, instant);
	if (!calcul.publiable) throw new RegleNonRespectee(calcul.raison_non_publiable!);
	const numeroActuel = calcul.derniere_version?.numero ?? 0;
	if (numeroActuel !== p.versionVue) {
		const conflit = new ConflitDeVersion({ derniere_version: calcul.derniere_version });
		conflit.message =
			numeroActuel === 0
				? 'aucune version n’a encore été publiée : rechargez la mercuriale'
				: `la version ${numeroActuel} a été publiée entre-temps par ${calcul.derniere_version?.publiee_par ?? 'une autre personne'} : rechargez la mercuriale`;
		throw conflit;
	}
	const aPublier = calcul.lignes.filter((l) => !l.prix_manquant && l.disponible > 0);
	if (aPublier.length === 0) {
		throw new RegleNonRespectee(
			calcul.lignes.length === 0
				? 'rien à publier : aucune offre ni aucun stock pour cette livraison'
				: 'rien à publier : aucun produit n’a de prix'
		);
	}
	const ecarts = aPublier.filter((l) => l.ecart_fort);
	if (ecarts.length > 0 && !p.confirmerEcarts) {
		return {
			publiee: false as const,
			a_confirmer: ecarts.map((l) => ({
				produit_id: l.produit_id,
				produit: l.produit,
				disponible_avant: l.disponible_avant,
				disponible: l.disponible,
				message: `${l.produit} : ${l.disponible_avant} → ${l.disponible} colis. Est-ce bien juste ?`
			}))
		};
	}
	const auteur = auteurId(contexte);
	const [m] = await ex
		.insert(mercuriale)
		.values({
			dateVenteId: p.dateVenteId,
			numero: numeroActuel + 1,
			publieeLe: instant,
			publieePar: auteur
		})
		.returning();
	await ex.insert(ligneMercuriale).values(
		aPublier.map((l) => ({
			mercurialeId: m.id,
			produitId: l.produit_id,
			offert: l.offert,
			aValider: l.a_valider,
			stock: l.stock,
			disponible: l.disponible,
			unite: l.unite!,
			prixUniteCentimes: l.prix_unite_centimes!,
			prixColisCentimes: l.prix_colis_centimes!
		}))
	);
	await tracer(ex, contexte, {
		objetType: 'mercuriale',
		objetId: m.id,
		action: 'creation',
		apres: {
			date_vente_id: p.dateVenteId,
			numero: m.numero,
			lignes: aPublier.length,
			non_publies_sans_prix: calcul.alertes.prix_manquants
		}
	});
	return {
		publiee: true as const,
		...(await lireMercurialePubliee(ex, p.dateVenteId, m.numero))
	};
}

/** Tableau prêt à recopier dans l'outil de vente (MER-10) : aucun nom de ferme. */
const ENTETE_TABLEAU = [
	'Produit',
	'Conditionnement',
	'Disponible (colis)',
	'Prix HT de l’unité',
	'Unité',
	'Prix HT du colis'
];

/** « mercuriale.lire_publiee » : une version publiée (la dernière par défaut), avec le tableau prêt à recopier. */
export async function lireMercurialePubliee(ex: Executant, dateVenteId: string, numero?: number) {
	const d = await chargerDate(ex, dateVenteId);
	const v = await derniereVersion(ex, dateVenteId, numero);
	if (!v)
		throw new Introuvable(numero ? `version ${numero} de la mercuriale` : 'mercuriale publiée');
	const lignes = v.lignes.map((l) => ({
		produit_id: l.ligne.produitId,
		produit: l.produit,
		conditionnement: l.conditionnement,
		offert: l.ligne.offert,
		a_valider: l.ligne.aValider,
		stock: l.ligne.stock,
		disponible: l.ligne.disponible,
		unite: l.ligne.unite,
		prix_unite_centimes: l.ligne.prixUniteCentimes,
		prix_colis_centimes: l.ligne.prixColisCentimes
	}));
	const rangs = lignes.map((l) => [
		l.produit,
		l.conditionnement,
		String(l.disponible),
		montantSaisi(l.prix_unite_centimes),
		LIBELLES_UNITE[l.unite],
		montantSaisi(l.prix_colis_centimes)
	]);
	return {
		date: vueDate(d),
		version: vueVersion(v),
		lignes,
		tableau: [ENTETE_TABLEAU, ...rangs].map((r) => r.join('\t')).join('\n'),
		csv: versCsv(ENTETE_TABLEAU, rangs)
	};
}

/**
 * « mercuriale.dates » : les dates de vente des deux semaines à venir (aujourd'hui compris), avec la dernière
 * version publiée de chacune.
 */
export async function datesMercuriale(ex: Executant, instant: Date, jours = 14) {
	const du = jourDeParis(instant);
	const au = ajouterJours(du, jours);
	const dates = await ex
		.select({
			id: dateVente.id,
			jour: dateVente.jour,
			etat: dateVente.etat,
			motif: dateVente.motif,
			limiteOffres: dateVente.limiteOffres,
			tournee: tourneeType.nom,
			debouche: debouche.nom,
			deboucheOrdre: debouche.ordre
		})
		.from(dateVente)
		.innerJoin(tourneeType, eq(tourneeType.id, dateVente.tourneeId))
		.innerJoin(debouche, eq(debouche.id, dateVente.deboucheId))
		.where(and(gte(dateVente.jour, du), lte(dateVente.jour, au)))
		.orderBy(asc(dateVente.jour), asc(tourneeType.nom), asc(debouche.ordre));
	const versions =
		dates.length === 0
			? []
			: await ex
					.select({
						dateVenteId: mercuriale.dateVenteId,
						numero: mercuriale.numero,
						publieeLe: mercuriale.publieeLe
					})
					.from(mercuriale)
					.where(
						inArray(
							mercuriale.dateVenteId,
							dates.map((x) => x.id)
						)
					);
	return dates.map((x) => {
		const derniere = versions
			.filter((v) => v.dateVenteId === x.id)
			.sort((a, b) => b.numero - a.numero)[0];
		return {
			date_vente_id: x.id,
			jour: x.jour,
			tournee: x.tournee,
			debouche: x.debouche,
			etat: x.etat,
			motif: x.motif,
			limite_offres: x.limiteOffres,
			derniere_version: derniere
				? { numero: derniere.numero, publiee_le: derniere.publieeLe }
				: null
		};
	});
}
