// Étiquettes de lot (lot 11 ; D-130, modèle des données § 18) : contenu de chaque étiquette et code-barres
// Code 128 du numéro. L'impression elle-même se fait par le navigateur ; rien n'est écrit en base.
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	conditionnement,
	emballage,
	ferme,
	lot,
	produit,
	zone,
	type TYPES_STOCK
} from '../base/schema';
import { fermesVisibles, type Droits } from '../comptes/droits';
import { code128 } from '../../metier/code128';
import { niveaux } from './stock';

/** Au plus 200 étiquettes à la fois (ETQ-04). */
export const ETIQUETTES_MAX = 200;
export const FORMATS_ETIQUETTE = ['a4', 'rouleau'] as const;
export type FormatEtiquette = (typeof FORMATS_ETIQUETTE)[number];
export const REGLAGE_FORMAT = 'stock.etiquettes.format';

export interface Etiquette {
	numero: string;
	produit: string;
	conditionnement: string;
	/** Code de la caisse (« PH »), « à préciser », ou null pour un produit sans caisse (ETQ-01). */
	caisse: string | null;
	ferme: string;
	entreLe: string;
	dlc: string | null;
	zone: string | null;
	typeStock: (typeof TYPES_STOCK)[number];
	niveau: number;
	/** Modules du code-barres, sans marge : « 1 » barre, « 0 » espace (ETQ-03). */
	codeBarres: string;
}

/** Format d'impression en vigueur (ETQ-06) ; « a4 » si le réglage manque ou ne se comprend pas. */
export async function formatDesEtiquettes(ex: Executant, a: Date): Promise<FormatEtiquette> {
	const valeur = await lireReglage(ex, REGLAGE_FORMAT, a);
	return (FORMATS_ETIQUETTE as readonly unknown[]).includes(valeur)
		? (valeur as FormatEtiquette)
		: 'a4';
}

/**
 * Étiquettes des lots demandés par leur numéro (un lot vide compris, ETQ-02), ou à défaut de tous les lots
 * non vides, d'un type au besoin (ETQ-04), rangées par numéro.
 */
export async function etiquettesDesLots(
	ex: Executant,
	droits: Droits,
	demande: { numeros?: string[]; typeStock?: (typeof TYPES_STOCK)[number] },
	a = new Date()
): Promise<{ format: FormatEtiquette; etiquettes: Etiquette[] }> {
	const numeros = demande.numeros
		? [...new Set(demande.numeros.map((n) => n.trim().toUpperCase()).filter(Boolean))]
		: undefined;
	if (numeros && numeros.length === 0) throw new RegleNonRespectee('aucun numéro de lot');
	if (numeros && numeros.length > ETIQUETTES_MAX) {
		throw new RegleNonRespectee(`au plus ${ETIQUETTES_MAX} étiquettes à la fois`);
	}
	const visibles = fermesVisibles(droits);
	const lignes =
		visibles !== 'toutes' && visibles.length === 0
			? []
			: await ex
					.select({
						id: lot.id,
						numero: lot.numero,
						produit: produit.libelle,
						conditionnement: conditionnement.nom,
						emballage: emballage.code,
						caisseAPreciser: produit.caisseAPreciser,
						ferme: ferme.nom,
						entreLe: lot.entreLe,
						dlc: lot.limiteLe,
						zone: zone.nom,
						typeStock: lot.typeStock
					})
					.from(lot)
					.innerJoin(produit, eq(produit.id, lot.produitId))
					.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
					.leftJoin(emballage, eq(emballage.id, produit.emballageId))
					.innerJoin(ferme, eq(ferme.id, lot.fermeId))
					.leftJoin(zone, eq(zone.id, lot.zoneId))
					.where(
						and(
							visibles === 'toutes' ? undefined : inArray(lot.fermeId, visibles),
							numeros ? inArray(lot.numero, numeros) : undefined,
							demande.typeStock ? eq(lot.typeStock, demande.typeStock) : undefined,
							numeros
								? // Un lot entré après l'instant demandé n'existait pas encore.
									sql`exists (select 1 from mouvement_stock m where m.lot_id = ${lot.id} and m.prend_effet_le <= ${a.toISOString()}::timestamptz)`
								: // Sans numéro : les lots non vides seulement, triés en base (ETQ-04).
									sql`(select coalesce(sum(m.quantite), 0) from mouvement_stock m where m.lot_id = ${lot.id} and m.prend_effet_le <= ${a.toISOString()}::timestamptz) > 0`
						)
					)
					.orderBy(asc(lot.numero));
	if (numeros) {
		const trouves = new Set(lignes.map((l) => l.numero));
		const manquants = numeros.filter((n) => !trouves.has(n));
		if (manquants.length) {
			throw new RegleNonRespectee(`lot introuvable : ${manquants.slice(0, 5).join(', ')}`);
		}
	}
	const parLot = await niveaux(
		ex,
		lignes.map((l) => l.id),
		a
	);
	const retenues = lignes
		.map((l) => ({ ...l, niveau: parLot.get(l.id) ?? 0 }))
		.filter((l) => numeros || l.niveau > 0);
	if (retenues.length > ETIQUETTES_MAX) {
		throw new RegleNonRespectee(
			`au plus ${ETIQUETTES_MAX} étiquettes à la fois (${retenues.length} lots) : choisissez un type`
		);
	}
	return {
		format: await formatDesEtiquettes(ex, a),
		etiquettes: retenues.map((l) => ({
			numero: l.numero,
			produit: l.produit,
			conditionnement: l.conditionnement,
			caisse: l.emballage ?? (l.caisseAPreciser ? 'à préciser' : null),
			ferme: l.ferme,
			entreLe: l.entreLe,
			dlc: l.dlc,
			zone: l.zone,
			typeStock: l.typeStock,
			niveau: l.niveau,
			codeBarres: code128(l.numero)
		}))
	};
}
