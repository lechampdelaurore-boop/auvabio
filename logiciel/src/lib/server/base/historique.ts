import { and, asc, eq } from 'drizzle-orm';
import type { Executant } from './connexion';
import { auteurEnColonnes, type ContexteEcriture } from './contexte';
import { historique, type ActionHistorique } from './schema';

export interface Trace {
	objetType: string;
	objetId: string;
	action: ActionHistorique;
	avant?: unknown;
	apres?: unknown;
}

/** Écrit une ligne d'historique (M-04). À appeler dans la même transaction que l'écriture tracée. */
export async function tracer(ex: Executant, contexte: ContexteEcriture, trace: Trace) {
	await ex.insert(historique).values({
		objetType: trace.objetType,
		objetId: trace.objetId,
		action: trace.action,
		avant: trace.avant ?? null,
		apres: trace.apres ?? null,
		...auteurEnColonnes(contexte.auteur),
		confirmePar: contexte.confirmePar ?? null,
		voie: contexte.voie,
		cleDemande: contexte.cleDemande ?? null
	});
}

/** Historique d'un objet, du plus ancien au plus récent. */
export function lireHistorique(ex: Executant, objetType: string, objetId: string) {
	return ex
		.select()
		.from(historique)
		.where(and(eq(historique.objetType, objetType), eq(historique.objetId, objetId)))
		.orderBy(asc(historique.numero));
}
