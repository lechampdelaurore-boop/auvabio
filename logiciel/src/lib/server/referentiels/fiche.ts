// Création et modification communes à toutes les fiches de référentiel (M-02, M-03, M-04 ; D-054, D-055) :
// version attendue, refus des doublons avec la fiche existante, historique avant / après.
import { eq } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import type { ActionHistorique } from '../base/schema';
import {
	auteurId,
	differences,
	Doublon,
	erreurBase,
	exigerVersion,
	Introuvable,
	RegleNonRespectee
} from '../base/objets';

interface Suivi {
	id: string;
	version: number;
}

/** Une table de référentiel : identifiant, champs de suivi et numéro de version (M-01, M-02). */
export type TableFiche = PgTable & {
	id: PgColumn;
	version: PgColumn;
	modifieLe: PgColumn;
	modifiePar: PgColumn;
	creePar: PgColumn;
};

export interface DescriptionFiche<L extends Suivi> {
	/** Nom de l'objet dans l'historique (« produit », « famille »…). */
	type: string;
	/** Nom lisible, pour « … introuvable ». */
	libelle: string;
	/** Message clair pour chaque contrainte d'unicité de la base. */
	doublons: Record<string, string>;
	/** Message clair pour chaque règle vérifiée par la base (contraintes CHECK nommées). */
	regles?: Record<string, string>;
	/** Retrouve la fiche déjà existante en cas de doublon, pour la montrer (F01-T01). */
	existant?: (
		ex: Executant,
		contrainte: string,
		valeurs: Record<string, unknown>
	) => Promise<unknown>;
	/** Ce que l'historique retient de la fiche. */
	pourHistorique: (fiche: L) => Record<string, unknown>;
}

/**
 * Exécute une écriture et traduit les refus de la base en messages clairs : doublon (avec la fiche existante
 * si on la trouve), règle non respectée, lien vers une fiche qui n'existe pas.
 */
export async function sansDoublon<T>(
	ex: Executant,
	messages: { doublons: Record<string, string>; regles?: Record<string, string> },
	ecrire: (tx: Executant) => Promise<T>,
	existant?: (contrainte: string) => Promise<unknown>
): Promise<T> {
	try {
		// Point de reprise : un refus n'annule pas la transaction qui englobe l'écriture.
		return await ex.transaction((tx) => ecrire(tx));
	} catch (e) {
		const { code, contrainte } = erreurBase(e);
		if (code === '23505' && contrainte && messages.doublons[contrainte]) {
			throw new Doublon(
				messages.doublons[contrainte],
				existant ? await existant(contrainte) : undefined
			);
		}
		if (code === '23514' && contrainte && messages.regles?.[contrainte]) {
			throw new RegleNonRespectee(messages.regles[contrainte]);
		}
		if (code === '23503') throw new RegleNonRespectee('une fiche désignée n’existe pas');
		throw e;
	}
}

/** Fonctions de création et de modification d'une fiche, toutes tracées à l'historique. */
export function fiche<T extends TableFiche>(
	table: T,
	description: DescriptionFiche<T['$inferSelect'] & Suivi>
) {
	type Ligne = T['$inferSelect'] & Suivi;
	type Valeurs = Partial<T['$inferInsert']>;
	const colonneId = table.id;
	// Drizzle ne sait pas lire une table générique : la lecture passe par son type de base.
	const tableLue = table as PgTable;
	const trouverExistant = (ex: Executant, valeurs: Record<string, unknown>) =>
		description.existant
			? (contrainte: string) => description.existant!(ex, contrainte, valeurs)
			: undefined;

	async function creer(
		ex: Executant,
		contexte: ContexteEcriture,
		valeurs: Valeurs
	): Promise<Ligne> {
		return sansDoublon(
			ex,
			description,
			async (tx) => {
				const par = auteurId(contexte);
				const lignes = (await tx
					.insert(table)
					.values({ ...valeurs, creePar: par, modifiePar: par } as T['$inferInsert'])
					.returning()) as Ligne[];
				const cree = lignes[0];
				await tracer(tx, contexte, {
					objetType: description.type,
					objetId: cree.id,
					action: 'creation',
					apres: description.pourHistorique(cree)
				});
				return cree;
			},
			trouverExistant(ex, valeurs)
		);
	}

	async function lire(ex: Executant, id: string): Promise<Ligne> {
		const [ligne] = (await ex.select().from(tableLue).where(eq(colonneId, id))) as Ligne[];
		if (!ligne) throw new Introuvable(description.libelle);
		return ligne;
	}

	/**
	 * Modifie la fiche si elle n'a pas changé depuis la version lue (M-02) ; rien n'est écrit si rien ne change.
	 * `verifier` reçoit la fiche avant et après, dans la transaction, pour les règles propres à l'objet.
	 */
	async function modifier(
		ex: Executant,
		contexte: ContexteEcriture,
		id: string,
		versionAttendue: number,
		changements: Valeurs,
		options: {
			action?: ActionHistorique;
			verifier?: (tx: Executant, avant: Ligne, apres: Ligne) => Promise<void> | void;
		} = {}
	): Promise<Ligne> {
		const propres = Object.fromEntries(
			Object.entries(changements).filter(([, v]) => v !== undefined)
		) as Valeurs;
		return sansDoublon(
			ex,
			description,
			async (tx) => {
				const [avant] = (await tx
					.select()
					.from(tableLue)
					.where(eq(colonneId, id))
					.for('update')) as Ligne[];
				if (!avant) throw new Introuvable(description.libelle);
				exigerVersion(avant, versionAttendue);
				if (differences(avant, propres).vide) return avant;
				const lignes = (await tx
					.update(table)
					.set({
						...propres,
						modifieLe: new Date(),
						modifiePar: auteurId(contexte),
						version: avant.version + 1
					})
					.where(eq(colonneId, id))
					.returning()) as Ligne[];
				const apres = lignes[0];
				await options.verifier?.(tx, avant, apres);
				const d = differences(description.pourHistorique(avant), description.pourHistorique(apres));
				await tracer(tx, contexte, {
					objetType: description.type,
					objetId: id,
					action: options.action ?? 'modification',
					avant: d.anciens,
					apres: d.nouveaux
				});
				return apres;
			},
			trouverExistant(ex, { ...propres, id })
		);
	}

	return { creer, lire, modifier };
}

/** Texte nettoyé ; un texte vide devient « rien » (pour les références facultatives). */
export const texteOuRien = (v: string | null | undefined) =>
	v === undefined ? undefined : v?.trim() || null;
