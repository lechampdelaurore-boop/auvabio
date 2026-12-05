import { and, desc, eq, lte } from 'drizzle-orm';
import type { Executant } from './connexion';
import { auteurEnColonnes, type ContexteEcriture } from './contexte';
import { tracer } from './historique';
import { reglage } from './schema';

const FORME_CLE = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/;

export class CleDeReglageInvalide extends Error {
	constructor(cle: string) {
		super(`clé de réglage invalide : « ${cle} » (minuscules sans accent, chiffres, _ et points)`);
		this.name = 'CleDeReglageInvalide';
	}
}

/** Valeur d'un réglage en vigueur à un instant donné (maintenant par défaut), ou undefined. */
export async function lireReglage(ex: Executant, cle: string, a: Date = new Date()) {
	const [ligne] = await ex
		.select({ valeur: reglage.valeur })
		.from(reglage)
		.where(and(eq(reglage.cle, cle), lte(reglage.valableAPartirDe, a)))
		.orderBy(desc(reglage.valableAPartirDe), desc(reglage.creeLe))
		.limit(1);
	return ligne?.valeur;
}

/**
 * Change un réglage : ajoute une ligne datée, l'ancienne reste (F03-R11), et trace le changement.
 * À appeler dans une transaction.
 */
export async function changerReglage(
	ex: Executant,
	contexte: ContexteEcriture,
	cle: string,
	valeur: unknown,
	valableAPartirDe: Date = new Date()
) {
	if (!FORME_CLE.test(cle)) throw new CleDeReglageInvalide(cle);
	const avant = await lireReglage(ex, cle, valableAPartirDe);
	const [ligne] = await ex
		.insert(reglage)
		.values({ cle, valeur, valableAPartirDe, ...auteurEnColonnes(contexte.auteur) })
		.returning({ id: reglage.id });
	await tracer(ex, contexte, {
		objetType: 'reglage',
		objetId: ligne.id,
		action: avant === undefined ? 'creation' : 'modification',
		avant: avant === undefined ? null : { cle, valeur: avant },
		apres: { cle, valeur, valable_a_partir_de: valableAPartirDe.toISOString() }
	});
	return ligne.id;
}
