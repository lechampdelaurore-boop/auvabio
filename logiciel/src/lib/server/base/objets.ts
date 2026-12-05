// Outils communs aux fiches modifiables (M-02, M-03) : version attendue, conflits, différences pour l'historique.
import type { ContexteEcriture } from './contexte';

/** La fiche a changé depuis qu'on l'a ouverte : rien n'est écrasé, on montre la version actuelle (S0-10). */
export class ConflitDeVersion extends Error {
	constructor(readonly actuelle: unknown) {
		super('la fiche a été modifiée entre-temps : voici sa version actuelle');
		this.name = 'ConflitDeVersion';
	}
}

export class Introuvable extends Error {
	constructor(quoi: string) {
		super(`${quoi} introuvable`);
		this.name = 'Introuvable';
	}
}

/** Refus pour cause de doublon, avec un message clair et, si possible, la fiche existante (F01-T01). */
export class Doublon extends Error {
	constructor(
		message: string,
		readonly existant?: unknown
	) {
		super(message);
		this.name = 'Doublon';
	}
}

/** Une règle propre à l'objet n'est pas respectée (ex. : produit au kilo sans poids par colis). */
export class RegleNonRespectee extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RegleNonRespectee';
	}
}

export function exigerVersion<T extends { version: number }>(fiche: T, attendue: number) {
	if (fiche.version !== attendue) throw new ConflitDeVersion(fiche);
}

/** Identifiant de l'auteur à inscrire dans « créé par » / « modifié par ». */
export const auteurId = (contexte: ContexteEcriture) =>
	contexte.auteur.type === 'systeme' ? null : contexte.auteur.id;

/** Champs changés, avec leur valeur avant et après, pour une ligne d'historique lisible. */
export function differences(avant: Record<string, unknown>, changements: Record<string, unknown>) {
	const anciens: Record<string, unknown> = {};
	const nouveaux: Record<string, unknown> = {};
	for (const [cle, valeur] of Object.entries(changements)) {
		if (valeur === undefined || avant[cle] === valeur) continue;
		anciens[cle] = avant[cle] ?? null;
		nouveaux[cle] = valeur;
	}
	return { anciens, nouveaux, vide: Object.keys(nouveaux).length === 0 };
}

/** Code d'erreur PostgreSQL et nom de la contrainte en cause, quand Drizzle enveloppe l'erreur. */
export function erreurBase(erreur: unknown): { code?: string; contrainte?: string } {
	let courante: unknown = erreur;
	for (let i = 0; i < 3 && courante && typeof courante === 'object'; i++) {
		const { code, constraint_name, cause } = courante as {
			code?: unknown;
			constraint_name?: unknown;
			cause?: unknown;
		};
		if (typeof code === 'string') {
			return {
				code,
				contrainte: typeof constraint_name === 'string' ? constraint_name : undefined
			};
		}
		courante = cause;
	}
	return {};
}
