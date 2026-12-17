// Prix communs (lot 7.2 ; F19 restreinte par E-04 ; modèle des données § 12, PRX-01 à PRX-05 ; D-121).
// Le « prix de vente client HT, commission incluse » est décidé par le groupe prix et saisi par la coordination ;
// la ferme le lit, ne le change jamais. Ni prix payé à la ferme, ni marge, ni remise : c'est l'outil de vente (D-077).
// Une saisie ne se modifie jamais : un nouveau prix remplace l'ancien à partir de son jour (PRX-04).
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { jourDeParis } from '../../metier/jours';
import {
	CENTIMES_MAX,
	ecartFort,
	phrasePrix,
	prixDuColis,
	prixEnVigueur,
	saisieAVenir,
	saisieEnVigueur,
	uniteProposee,
	unitesPermises,
	UNITES_PRIX,
	type Colisage,
	type UnitePrix
} from '../../metier/prix';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, Introuvable, RegleNonRespectee } from '../base/objets';
import { conditionnement, debouche, prix, produit, utilisateur } from '../base/schema';

type LignePrix = typeof prix.$inferSelect;

/** Produits avec ce qu'il faut pour le prix du colis. */
async function produitsAvecColisage(ex: Executant, ids?: string[]) {
	if (ids && ids.length === 0) return [];
	return ex
		.select({
			id: produit.id,
			libelle: produit.libelle,
			actif: produit.actif,
			deboucheId: produit.deboucheId,
			conditionnement: conditionnement.nom,
			uniteStock: produit.uniteStock,
			poidsColisGrammes: produit.poidsColisGrammes,
			unitesParColis: conditionnement.unitesParColis
		})
		.from(produit)
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.where(ids ? inArray(produit.id, ids) : undefined);
}
type ProduitColisage = Awaited<ReturnType<typeof produitsAvecColisage>>[number];

const colisage = (p: ProduitColisage): Colisage => ({
	uniteStock: p.uniteStock,
	poidsColisGrammes: p.poidsColisGrammes,
	unitesParColis: p.unitesParColis
});

/** Toutes les saisies de prix des produits donnés (de tous si absent), rangées par produit. */
export async function saisiesDe(ex: Executant, produitIds?: string[]) {
	const parProduit = new Map<string, LignePrix[]>();
	if (produitIds && produitIds.length === 0) return parProduit;
	const lignes = await ex
		.select()
		.from(prix)
		.where(produitIds ? inArray(prix.produitId, produitIds) : undefined)
		.orderBy(asc(prix.valableDu), asc(prix.saisiLe));
	for (const l of lignes) {
		const liste = parProduit.get(l.produitId) ?? [];
		liste.push(l);
		parProduit.set(l.produitId, liste);
	}
	return parProduit;
}

/** Vue d'un prix en vigueur : unité, prix de l'unité, prix du colis, d'où il vient. */
function vuePrix(
	s: { unite: UnitePrix; centimes: number; valableDu: string; source?: 'debouche' | 'commun' },
	p: ProduitColisage
) {
	return {
		unite: s.unite,
		centimes: s.centimes,
		prix_colis_centimes: prixDuColis(s.centimes, s.unite, colisage(p)),
		valable_du: s.valableDu,
		...(s.source ? { source: s.source } : {})
	};
}

/**
 * Prix en vigueur, pour un débouché et un jour de livraison, des produits donnés (PRX-03, PRX-04) :
 * ce que lisent la mercuriale et l'offre de la ferme.
 */
export async function prixPourLivraison(
	ex: Executant,
	produitIds: string[],
	deboucheId: string,
	jour: string
) {
	const [produits, saisies] = await Promise.all([
		produitsAvecColisage(ex, produitIds),
		saisiesDe(ex, produitIds)
	]);
	const resultat = new Map<
		string,
		{ unite: UnitePrix; centimes: number; prixColis: number | null; source: 'debouche' | 'commun' }
	>();
	for (const p of produits) {
		const v = prixEnVigueur(saisies.get(p.id) ?? [], deboucheId, jour);
		if (v)
			resultat.set(p.id, {
				unite: v.unite,
				centimes: v.centimes,
				prixColis: prixDuColis(v.centimes, v.unite, colisage(p)),
				source: v.source
			});
	}
	return resultat;
}

/** Les débouchés actifs, pour le choix du prix particulier. */
const debouchesActifs = (ex: Executant) =>
	ex
		.select({ id: debouche.id, code: debouche.code, nom: debouche.nom })
		.from(debouche)
		.where(eq(debouche.actif, true))
		.orderBy(asc(debouche.ordre), asc(debouche.nom));

/**
 * « prix.lire » : produits actifs avec, pour le jour donné (aujourd'hui par défaut), le prix commun et, si un
 * débouché est choisi, son prix particulier ; le prix en vigueur, l'unité proposée, le prochain prix à venir.
 */
export async function lirePrix(
	ex: Executant,
	p: { jour?: string; deboucheId?: string; recherche?: string },
	instant: Date
) {
	const jour = p.jour ?? jourDeParis(instant);
	const debouches = await debouchesActifs(ex);
	if (p.deboucheId && !debouches.some((d) => d.id === p.deboucheId)) {
		throw new Introuvable('débouché');
	}
	const mots = (p.recherche ?? '')
		.toLocaleLowerCase('fr')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.split(/\s+/)
		.filter(Boolean);
	const sansAccent = (t: string) =>
		t
			.toLocaleLowerCase('fr')
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '');
	const produits = (await produitsAvecColisage(ex))
		.filter((x) => x.actif)
		// Un produit réservé à un autre débouché n'a pas de prix particulier pour celui-ci.
		.filter((x) => !p.deboucheId || x.deboucheId === null || x.deboucheId === p.deboucheId)
		.filter((x) => mots.every((m) => sansAccent(`${x.libelle} ${x.conditionnement}`).includes(m)))
		.sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr'));
	const saisies = await saisiesDe(ex);
	let derniereMaj: Date | null = null;
	for (const liste of saisies.values())
		for (const s of liste) if (!derniereMaj || s.saisiLe > derniereMaj) derniereMaj = s.saisiLe;

	const vue = (s: LignePrix | null, x: ProduitColisage) =>
		s
			? s.centimes === null
				? { retire: true as const, valable_du: s.valableDu, unite: s.unite }
				: { retire: false as const, ...vuePrix({ ...s, centimes: s.centimes }, x) }
			: null;
	return {
		jour,
		debouche_id: p.deboucheId ?? null,
		debouches,
		derniere_mise_a_jour: derniereMaj,
		produits: produits.map((x) => {
			const s = saisies.get(x.id) ?? [];
			const enVigueur = prixEnVigueur(s, p.deboucheId ?? null, jour);
			return {
				produit_id: x.id,
				produit: x.libelle,
				conditionnement: x.conditionnement,
				debouche_reserve_id: x.deboucheId,
				unite_stock: x.uniteStock,
				poids_colis_grammes: x.poidsColisGrammes,
				unites_par_colis: x.unitesParColis,
				unites_permises: unitesPermises(colisage(x)),
				unite_proposee: uniteProposee(colisage(x)),
				commun: vue(saisieEnVigueur(s, null, jour), x),
				commun_a_venir: vue(saisieAVenir(s, null, jour), x),
				particulier: p.deboucheId ? vue(saisieEnVigueur(s, p.deboucheId, jour), x) : null,
				particulier_a_venir: p.deboucheId ? vue(saisieAVenir(s, p.deboucheId, jour), x) : null,
				en_vigueur: enVigueur ? vuePrix(enVigueur, x) : null
			};
		})
	};
}

/** « prix.historique » : toutes les saisies d'un produit, de la plus récente à la plus ancienne. */
export async function historiquePrix(ex: Executant, produitId: string) {
	const [p] = await produitsAvecColisage(ex, [produitId]);
	if (!p) throw new Introuvable('produit');
	const lignes = await ex
		.select({
			prix,
			debouche: debouche.nom,
			saisiPar: utilisateur.nomAffiche
		})
		.from(prix)
		.leftJoin(debouche, eq(debouche.id, prix.deboucheId))
		.leftJoin(utilisateur, eq(utilisateur.id, prix.saisiPar))
		.where(eq(prix.produitId, produitId))
		.orderBy(desc(prix.saisiLe), desc(prix.valableDu));
	return {
		produit_id: p.id,
		produit: p.libelle,
		conditionnement: p.conditionnement,
		saisies: lignes.map((l) => ({
			id: l.prix.id,
			debouche_id: l.prix.deboucheId,
			debouche: l.debouche ?? 'tous les débouchés',
			unite: l.prix.unite,
			centimes: l.prix.centimes,
			prix_colis_centimes:
				l.prix.centimes === null ? null : prixDuColis(l.prix.centimes, l.prix.unite, colisage(p)),
			valable_du: l.prix.valableDu,
			saisi_le: l.prix.saisiLe,
			saisi_par: l.saisiPar
		}))
	};
}

export interface SaisieDemandee {
	produitId: string;
	deboucheId: string | null;
	unite: UnitePrix;
	/** Null = retirer le prix à partir de ce jour. */
	centimes: number | null;
	/** Aujourd'hui si absent. */
	valableDu?: string;
}

/**
 * « prix.fixer » (PRX-01 à PRX-05) : une ou plusieurs saisies, tout ou rien. Un écart de plus du triple avec le
 * prix précédent du même produit (même débouché), comparé au colis, demande une confirmation : sans elle, rien
 * n'est écrit et la réponse liste les prix à confirmer.
 */
export async function fixerPrix(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { saisies: SaisieDemandee[]; confirmer?: boolean },
	instant: Date
) {
	if (p.saisies.length === 0) throw new RegleNonRespectee('aucun prix à enregistrer');
	if (p.saisies.length > 1000) throw new RegleNonRespectee('1 000 prix au plus à la fois');
	const aujourdhui = jourDeParis(instant);
	const vues = new Set<string>();
	for (const s of p.saisies) {
		const cle = `${s.produitId}|${s.deboucheId ?? ''}`;
		if (vues.has(cle))
			throw new RegleNonRespectee('un même produit est saisi deux fois pour le même débouché');
		vues.add(cle);
		if (!UNITES_PRIX.includes(s.unite)) throw new RegleNonRespectee(`unité inconnue : ${s.unite}`);
		if (
			s.centimes !== null &&
			(!Number.isSafeInteger(s.centimes) || s.centimes < 1 || s.centimes > CENTIMES_MAX)
		)
			throw new RegleNonRespectee('un prix va de 0,01 € à 10 000 € par unité');
		if (s.valableDu !== undefined && s.valableDu < aujourdhui)
			throw new RegleNonRespectee('un prix ne peut pas valoir pour un jour passé');
	}
	const produitIds = [...new Set(p.saisies.map((s) => s.produitId))];
	const produits = new Map((await produitsAvecColisage(ex, produitIds)).map((x) => [x.id, x]));
	const debouches = new Set((await debouchesActifs(ex)).map((d) => d.id));
	for (const s of p.saisies) {
		const x = produits.get(s.produitId);
		if (!x) throw new Introuvable('produit');
		if (!x.actif) throw new RegleNonRespectee(`${x.libelle} : produit désactivé`);
		if (s.deboucheId !== null) {
			if (!debouches.has(s.deboucheId)) throw new Introuvable('débouché');
			if (x.deboucheId !== null && x.deboucheId !== s.deboucheId)
				throw new RegleNonRespectee(`${x.libelle} est réservé à un autre débouché`);
		}
		if (!unitesPermises(colisage(x)).includes(s.unite)) {
			throw new RegleNonRespectee(
				s.unite === 'kg'
					? `${x.libelle} : pas de poids par colis, le prix au kilo est impossible`
					: `${x.libelle} : nombre de pièces par colis inconnu, le prix à la pièce est impossible`
			);
		}
	}

	const saisies = await saisiesDe(ex, produitIds);
	const aConfirmer = [];
	for (const s of p.saisies) {
		if (s.centimes === null) continue;
		const x = produits.get(s.produitId)!;
		const jour = s.valableDu ?? aujourdhui;
		const avant = saisieEnVigueur(saisies.get(s.produitId) ?? [], s.deboucheId, jour);
		if (!avant || avant.centimes === null) continue;
		const colisAvant = prixDuColis(avant.centimes, avant.unite, colisage(x));
		const colisApres = prixDuColis(s.centimes, s.unite, colisage(x));
		if (colisAvant !== null && colisApres !== null && ecartFort(colisAvant, colisApres)) {
			aConfirmer.push({
				produit_id: x.id,
				produit: x.libelle,
				avant_centimes: avant.centimes,
				avant_unite: avant.unite,
				centimes: s.centimes,
				unite: s.unite,
				message: `${x.libelle} : ${phrasePrix(s.centimes, s.unite)}, avant ${phrasePrix(avant.centimes, avant.unite)}. Est-ce bien le prix décidé ?`
			});
		}
	}
	if (aConfirmer.length > 0 && !p.confirmer) {
		return { enregistre: false as const, a_confirmer: aConfirmer };
	}

	const auteur = auteurId(contexte);
	const ecrites = await ex
		.insert(prix)
		.values(
			p.saisies.map((s) => ({
				produitId: s.produitId,
				deboucheId: s.deboucheId,
				unite: s.unite,
				centimes: s.centimes,
				valableDu: s.valableDu ?? aujourdhui,
				saisiLe: instant,
				saisiPar: auteur
			}))
		)
		.returning();
	for (const e of ecrites) {
		await tracer(ex, contexte, {
			objetType: 'prix',
			objetId: e.id,
			action: 'creation',
			apres: {
				produit_id: e.produitId,
				debouche_id: e.deboucheId,
				unite: e.unite,
				centimes: e.centimes,
				valable_du: e.valableDu
			}
		});
	}
	return {
		enregistre: true as const,
		saisies: ecrites.map((e) => ({
			id: e.id,
			produit_id: e.produitId,
			debouche_id: e.deboucheId,
			unite: e.unite,
			centimes: e.centimes,
			prix_colis_centimes:
				e.centimes === null
					? null
					: prixDuColis(e.centimes, e.unite, colisage(produits.get(e.produitId)!)),
			valable_du: e.valableDu
		}))
	};
}
