// Stock par lot (F12-R01 à R04, R10, R15, R16 ; D-060). Le niveau d'un lot est la somme de ses mouvements,
// à n'importe quelle date ; un mouvement ne se modifie jamais (une erreur se corrige par un mouvement inverse).
import { and, asc, eq, inArray, lte, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { auteurEnColonnes, type ContexteEcriture } from '../base/contexte';
import { lireHistorique, tracer } from '../base/historique';
import { auteurId, ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import {
	chargePerte,
	compteurLot,
	conditionnement,
	ferme,
	lot,
	mouvementStock,
	produit,
	produitPlanifiable,
	zone,
	type ORIGINES_LOT,
	type TYPES_MOUVEMENT,
	type TYPES_STOCK
} from '../base/schema';
import { aLeRole, dateDeParis, fermesVisibles, type Droits } from '../comptes/droits';
import {
	ageDuLot,
	delaiDeRecuperation as delai,
	proposerCharge,
	regleApplicable,
	seuilAtteint,
	texteDeLaCharge,
	texteOutilDeVente,
	type Charge
} from '../../metier/regle-15-jours';

export type TypeMouvement = (typeof TYPES_MOUVEMENT)[number];
export type Lot = typeof lot.$inferSelect;

/** Prochain numéro de lot de l'année : « L-26-00001 » (E-23). */
async function prochainNumero(ex: Executant, annee: number) {
	const [{ dernier }] = await ex
		.insert(compteurLot)
		.values({ annee, dernier: 1 })
		.onConflictDoUpdate({
			target: compteurLot.annee,
			set: { dernier: sql`${compteurLot.dernier} + 1` }
		})
		.returning({ dernier: compteurLot.dernier });
	return `L-${String(annee % 100).padStart(2, '0')}-${String(dernier).padStart(5, '0')}`;
}

/** Niveau (colis) d'un ou de plusieurs lots à un instant : somme des mouvements qui ont pris effet (F12-R15). */
export async function niveaux(ex: Executant, lotIds: string[], a: Date) {
	if (lotIds.length === 0) return new Map<string, number>();
	const lignes = await ex
		.select({
			lotId: mouvementStock.lotId,
			niveau: sql<number>`coalesce(sum(${mouvementStock.quantite}), 0)::int`
		})
		.from(mouvementStock)
		.where(and(inArray(mouvementStock.lotId, lotIds), lte(mouvementStock.prendEffetLe, a)))
		.groupBy(mouvementStock.lotId);
	return new Map(lotIds.map((id) => [id, lignes.find((l) => l.lotId === id)?.niveau ?? 0]));
}

export async function niveauDuLot(ex: Executant, lotId: string, a: Date) {
	return (await niveaux(ex, [lotId], a)).get(lotId) ?? 0;
}

const jourLisible = (jour: string) =>
	new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

/** Ce que Le Cageot propose pour une perte du lot à cette date (D-081), ou rien si la règle ne s'applique pas. */
function propositionPour(l: Lot, prendEffetLe: Date) {
	if (!regleApplicable(l.typeStock)) return null;
	const sortieLe = dateDeParis(prendEffetLe);
	if (sortieLe < l.entreLe) {
		throw new RegleNonRespectee(`le lot ${l.numero} n’était pas encore entré à cette date`);
	}
	return { sortieLe, ...proposerCharge(l.entreLe, sortieLe) };
}

/**
 * Un mouvement de plus, tracé. Refusé s'il rendrait le niveau négatif à sa date ou après.
 * Une perte d'un lot de courte durée exige la confirmation de qui la porte (règle des 15 jours, D-081) :
 * « charge.retenue » confirme la proposition du Cageot, ou la change avec un motif.
 */
export async function enregistrerMouvement(
	ex: Executant,
	contexte: ContexteEcriture,
	demande: {
		lotId: string;
		type: TypeMouvement;
		quantite: number;
		poidsGrammes?: number;
		prendEffetLe: Date;
		motif?: string;
		ligneRequeteId?: string;
		zoneArriveeId?: string;
		charge?: { retenue?: Charge; motif?: string };
	},
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const [l] = await tx.select().from(lot).where(eq(lot.id, demande.lotId)).for('update');
		if (!l) throw new Introuvable('lot');
		if (demande.prendEffetLe.getTime() > instant.getTime() + 5 * 60_000) {
			throw new RegleNonRespectee('un mouvement ne peut pas prendre effet dans le futur');
		}
		const proposition = demande.type === 'perte' ? propositionPour(l, demande.prendEffetLe) : null;
		if (!proposition && demande.charge?.retenue) {
			throw new RegleNonRespectee(
				'la règle des 15 jours ne vaut que pour une perte d’un lot de courte durée'
			);
		}
		const retenue = demande.charge?.retenue;
		const motifCharge = demande.charge?.motif?.trim() || null;
		if (proposition && !retenue) {
			throw new RegleNonRespectee(
				`règle des 15 jours : le lot ${l.numero} est entré le ${jourLisible(l.entreLe)}, il a ${proposition.ageJours} jour${proposition.ageJours > 1 ? 's' : ''} ; Le Cageot propose : ${texteDeLaCharge(proposition.proposee, proposition.recuperableJusquAu)}. Confirmez qui porte la perte, ou changez avec un motif`
			);
		}
		if (proposition && retenue !== proposition.proposee && !motifCharge) {
			throw new RegleNonRespectee(
				'vous changez la proposition de la règle des 15 jours : donnez le motif du changement'
			);
		}
		if (motifCharge && motifCharge.length > 500) {
			throw new RegleNonRespectee('motif du changement trop long (500 caractères)');
		}
		if (demande.quantite < 0) {
			// Le niveau ne descend jamais sous zéro : ni à la date du mouvement, ni à aucun moment ensuite.
			const pires = await tx.execute<{ min: number | null }>(sql`
				select min(niveau)::int as min from (
					select sum(quantite) over (order by prend_effet_le, numero) as niveau, prend_effet_le
					from (
						select quantite, prend_effet_le, numero from mouvement_stock where lot_id = ${l.id}
						union all select ${demande.quantite}::int, ${demande.prendEffetLe.toISOString()}::timestamptz, 9223372036854775807
					) m
				) n where prend_effet_le >= ${demande.prendEffetLe.toISOString()}::timestamptz`);
			const min = pires[0]?.min ?? 0;
			if (min < 0) {
				throw new RegleNonRespectee(
					`le lot ${l.numero} n’a pas assez de colis à cette date (il en manquerait ${-min})`
				);
			}
		}
		const [m] = await tx
			.insert(mouvementStock)
			.values({
				lotId: l.id,
				type: demande.type,
				quantite: demande.quantite,
				poidsGrammes: demande.poidsGrammes ?? null,
				prendEffetLe: demande.prendEffetLe,
				motif: demande.motif?.trim() || null,
				ligneRequeteId: demande.ligneRequeteId ?? null,
				zoneDepartId: demande.type === 'transfert' ? l.zoneId : null,
				zoneArriveeId: demande.zoneArriveeId ?? null,
				...auteurEnColonnes(contexte.auteur)
			})
			.returning();
		if (demande.type === 'transfert') {
			await tx
				.update(lot)
				.set({
					zoneId: demande.zoneArriveeId,
					modifieLe: instant,
					modifiePar: auteurId(contexte),
					version: l.version + 1
				})
				.where(eq(lot.id, l.id));
		}
		await tracer(tx, contexte, {
			objetType: 'lot',
			objetId: l.id,
			action: 'modification',
			apres: {
				mouvement: m.type,
				quantite: m.quantite,
				prend_effet_le: m.prendEffetLe.toISOString(),
				motif: m.motif,
				...(m.type === 'transfert'
					? { zone_depart_id: m.zoneDepartId, zone_arrivee_id: m.zoneArriveeId }
					: {})
			}
		});
		if (!proposition || !retenue) return { ...m, charge: null };
		const change = retenue !== proposition.proposee;
		const [c] = await tx
			.insert(chargePerte)
			.values({
				mouvementId: m.id,
				lotId: l.id,
				fermeId: l.fermeId,
				entreLe: l.entreLe,
				sortieLe: proposition.sortieLe,
				ageJours: proposition.ageJours,
				proposee: proposition.proposee,
				retenue,
				motifChangement: change ? motifCharge : null,
				recuperableJusquAu: delai(retenue, proposition.sortieLe),
				confirmeeParType: contexte.auteur.type,
				confirmeePar: auteurId(contexte)
			})
			.returning();
		await tracer(tx, contexte, {
			objetType: 'lot',
			objetId: l.id,
			action: 'validation',
			apres: {
				regle_15_jours: {
					mouvement_id: m.id,
					age_jours: c.ageJours,
					proposee: c.proposee,
					retenue: c.retenue,
					...(change ? { motif_changement: c.motifChangement } : {}),
					recuperable_jusqu_au: c.recuperableJusquAu
				}
			}
		});
		return { ...m, charge: c };
	});
}

/** Crée un lot et son mouvement d'entrée. La ferme d'origine est obligatoire et ne doit pas être sortie. */
export async function creerLot(
	ex: Executant,
	contexte: ContexteEcriture,
	demande: {
		produitId: string;
		fermeId: string;
		quantite: number;
		poidsGrammes?: number;
		typeStock?: (typeof TYPES_STOCK)[number];
		origine?: (typeof ORIGINES_LOT)[number];
		zoneId?: string;
		limiteLe?: string;
		campagne?: string;
		palox?: number;
		commentaire?: string;
		prendEffetLe?: Date;
		ligneRequeteId?: string;
	},
	instant = new Date()
) {
	if (!Number.isSafeInteger(demande.quantite) || demande.quantite <= 0) {
		throw new RegleNonRespectee('un lot entre avec au moins un colis');
	}
	return ex.transaction(async (tx) => {
		const [f] = await tx.select().from(ferme).where(eq(ferme.id, demande.fermeId));
		if (!f) throw new Introuvable('ferme');
		if (f.etat === 'sortie')
			throw new RegleNonRespectee(`la ${f.nom} est sortie : aucun lot ne peut entrer`);
		const [p] = await tx.select().from(produit).where(eq(produit.id, demande.produitId));
		if (!p) throw new Introuvable('produit');
		if (!p.actif) throw new RegleNonRespectee('produit désactivé : réactivez-le d’abord');
		const prendEffetLe = demande.prendEffetLe ?? instant;
		const jour = dateDeParis(prendEffetLe);
		const par = auteurId(contexte);
		const [cree] = await tx
			.insert(lot)
			.values({
				numero: await prochainNumero(tx, Number(jour.slice(0, 4))),
				produitId: p.id,
				fermeId: f.id,
				typeStock: demande.typeStock ?? 'courte_duree',
				entreLe: jour,
				limiteLe: demande.limiteLe ?? null,
				// Zone proposée par le produit (F01-R12) si rien n'est dit.
				zoneId: demande.zoneId ?? p.zoneDefautId,
				origine: demande.origine ?? 'saisie_directe',
				campagne: demande.campagne ?? null,
				palox: demande.palox ?? null,
				commentaire: demande.commentaire?.trim() || null,
				quantiteInitiale: demande.quantite,
				poidsInitialGrammes: demande.poidsGrammes ?? null,
				creePar: par,
				modifiePar: par
			})
			.returning();
		await tracer(tx, contexte, {
			objetType: 'lot',
			objetId: cree.id,
			action: 'creation',
			apres: {
				numero: cree.numero,
				produit_id: cree.produitId,
				ferme_id: cree.fermeId,
				type_stock: cree.typeStock,
				origine: cree.origine,
				zone_id: cree.zoneId,
				quantite_initiale: cree.quantiteInitiale,
				...(demande.ligneRequeteId ? { ligne_requete_id: demande.ligneRequeteId } : {})
			}
		});
		await tx.insert(mouvementStock).values({
			lotId: cree.id,
			type: 'entree',
			quantite: demande.quantite,
			poidsGrammes: demande.poidsGrammes ?? null,
			prendEffetLe,
			ligneRequeteId: demande.ligneRequeteId ?? null,
			...auteurEnColonnes(contexte.auteur)
		});
		return cree;
	});
}

/** Change la zone d'un lot (F12-R10) : un mouvement de transfert, le niveau ne change pas. */
export async function transferer(
	ex: Executant,
	contexte: ContexteEcriture,
	lotId: string,
	versionAttendue: number,
	zoneArriveeId: string,
	instant = new Date()
) {
	const [l] = await ex.select().from(lot).where(eq(lot.id, lotId));
	if (!l) throw new Introuvable('lot');
	if (l.version !== versionAttendue) throw new ConflitDeVersion(l);
	if (l.zoneId === zoneArriveeId) throw new RegleNonRespectee('le lot est déjà dans cette zone');
	return enregistrerMouvement(
		ex,
		contexte,
		{ lotId, type: 'transfert', quantite: 0, prendEffetLe: instant, zoneArriveeId },
		instant
	);
}

/** Lots visibles, avec leur niveau à l'instant demandé (aujourd'hui compris) ; « masquer les vides » au choix (F12-R04). */
export async function listerLots(
	ex: Executant,
	droits: Droits,
	filtre: {
		a?: Date;
		masquerVides?: boolean;
		produitId?: string;
		fermeId?: string;
		zoneId?: string;
		numero?: string;
		id?: string;
	} = {}
) {
	const a = filtre.a ?? new Date();
	const visibles = fermesVisibles(droits);
	if (visibles !== 'toutes' && visibles.length === 0) return [];
	const lignes = await ex
		.select({
			id: lot.id,
			numero: lot.numero,
			produitId: lot.produitId,
			produit: produit.libelle,
			produitPlanifiable: produitPlanifiable.nom,
			poidsColisGrammes: produit.poidsColisGrammes,
			conditionnement: conditionnement.nom,
			fermeId: lot.fermeId,
			ferme: ferme.nomCourt,
			typeStock: lot.typeStock,
			entreLe: lot.entreLe,
			limiteLe: lot.limiteLe,
			zoneId: lot.zoneId,
			zone: zone.nom,
			origine: lot.origine,
			version: lot.version
		})
		.from(lot)
		.innerJoin(produit, eq(produit.id, lot.produitId))
		.innerJoin(produitPlanifiable, eq(produitPlanifiable.id, produit.produitPlanifiableId))
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.innerJoin(ferme, eq(ferme.id, lot.fermeId))
		.leftJoin(zone, eq(zone.id, lot.zoneId))
		.where(
			and(
				visibles === 'toutes' ? undefined : inArray(lot.fermeId, visibles),
				filtre.produitId ? eq(lot.produitId, filtre.produitId) : undefined,
				filtre.fermeId ? eq(lot.fermeId, filtre.fermeId) : undefined,
				filtre.zoneId ? eq(lot.zoneId, filtre.zoneId) : undefined,
				filtre.numero ? eq(lot.numero, filtre.numero.trim().toUpperCase()) : undefined,
				filtre.id ? eq(lot.id, filtre.id) : undefined,
				// Un lot créé après l'instant demandé n'existait pas encore.
				sql`exists (select 1 from mouvement_stock m where m.lot_id = ${lot.id} and m.prend_effet_le <= ${a.toISOString()}::timestamptz)`
			)
		)
		.orderBy(asc(lot.numero));
	const parLot = await niveaux(
		ex,
		lignes.map((l) => l.id),
		a
	);
	// Âge en jours des lots de courte durée (règle des 15 jours, F12-R06 ; D-108), null pour les autres.
	const jour = dateDeParis(a);
	return lignes
		.map((l) => {
			const ageJours = ageDuLot(l.typeStock, l.entreLe, jour);
			return { ...l, niveau: parLot.get(l.id) ?? 0, ageJours, seuilAge: seuilAtteint(ageJours) };
		})
		.filter((l) => !filtre.masquerVides || l.niveau !== 0);
}

/** Niveau total par produit à un instant, en colis et en grammes (S3-01). */
export async function niveauParProduit(ex: Executant, droits: Droits, a = new Date()) {
	const lots = await listerLots(ex, droits, { a });
	const totaux = new Map<
		string,
		{ produitId: string; produit: string; colis: number; grammes: number | null }
	>();
	for (const l of lots) {
		const t = totaux.get(l.produitId) ?? {
			produitId: l.produitId,
			produit: l.produit,
			colis: 0,
			grammes: 0
		};
		t.colis += l.niveau;
		t.grammes =
			l.poidsColisGrammes === null || t.grammes === null
				? null
				: t.grammes + l.niveau * l.poidsColisGrammes;
		totaux.set(l.produitId, t);
	}
	return [...totaux.values()];
}

/** Traçabilité d'un lot (F12-R16) : sa fiche, ses mouvements et son historique, du plus ancien au plus récent. */
export async function tracerLot(ex: Executant, droits: Droits, numeroOuId: string, a = new Date()) {
	const cle = numeroOuId.trim();
	const parNumero = /^L-/i.test(cle);
	if (!parNumero && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cle)) {
		throw new Introuvable('lot');
	}
	const [l] = await listerLots(ex, droits, { a, ...(parNumero ? { numero: cle } : { id: cle }) });
	if (!l) throw new Introuvable('lot');
	const mouvements = await ex
		.select()
		.from(mouvementStock)
		.where(eq(mouvementStock.lotId, l.id))
		.orderBy(asc(mouvementStock.prendEffetLe), asc(mouvementStock.numero));
	return {
		lot: l,
		mouvements,
		charges: await chargesDuLot(ex, droits, l.id),
		historique: await lireHistorique(ex, 'lot', l.id)
	};
}

/**
 * Qui porte chaque perte du lot (D-081). La ferme voit la charge retenue et son délai pour récupérer ;
 * le motif d'un changement et la personne qui a confirmé restent à la coordination, au bureau et à l'administration.
 */
export async function chargesDuLot(ex: Executant, droits: Droits, lotId: string) {
	const lignes = await ex
		.select()
		.from(chargePerte)
		.where(eq(chargePerte.lotId, lotId))
		.orderBy(asc(chargePerte.sortieLe), asc(chargePerte.creeLe));
	const commun = aLeRole(droits, 'coordination', 'bureau', 'administration');
	return lignes.map((c) => ({
		...c,
		...(commun ? {} : { motifChangement: null, confirmeeParType: null, confirmeePar: null }),
		texte: texteDeLaCharge(c.retenue, c.recuperableJusquAu),
		outilDeVente: texteOutilDeVente(c.retenue)
	}));
}

/** Ce que Le Cageot proposerait pour une perte du lot à l'instant voulu (D-081), sans rien écrire. */
export async function proposerChargeDuLot(
	ex: Executant,
	droits: Droits,
	numeroOuId: string,
	le: Date
) {
	const { lot: l } = await tracerLot(ex, droits, numeroOuId, le);
	const base = {
		lot_id: l.id,
		numero: l.numero,
		type_stock: l.typeStock,
		entre_le: l.entreLe,
		sortie_le: dateDeParis(le)
	};
	if (!regleApplicable(l.typeStock)) {
		return {
			...base,
			applicable: false as const,
			texte:
				l.typeStock === 'depot_vente'
					? 'dépôt-vente : la règle des 15 jours ne s’applique pas ; règles propres au dépôt-vente à définir (Q-009)'
					: l.typeStock === 'achat_revente'
						? 'achat-revente : le lot appartient déjà à l’association ; la règle des 15 jours ne s’applique pas'
						: 'la règle des 15 jours ne vaut que pour les lots de courte durée'
		};
	}
	const p = proposerCharge(l.entreLe, base.sortie_le);
	return {
		...base,
		applicable: true as const,
		age_jours: p.ageJours,
		proposee: p.proposee,
		recuperable_jusqu_au: p.recuperableJusquAu,
		texte: texteDeLaCharge(p.proposee, p.recuperableJusquAu),
		outil_de_vente: texteOutilDeVente(p.proposee)
	};
}
