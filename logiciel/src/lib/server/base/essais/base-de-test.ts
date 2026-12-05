// Base PostgreSQL des tests : adresse dans DATABASE_URL_TEST (jamais une base réelle).
// Sans cette adresse, les tests de base sont sautés en local, et refusés si EXIGER_BASE=1 (contrôles automatiques).
import { creerBase } from '../connexion';

export const adresseTest = process.env.DATABASE_URL_TEST ?? '';
export const sansBase = adresseTest === '';

export function ouvrirBaseDeTest() {
	return creerBase(adresseTest, { connexionsMax: 4 });
}

/** Code d'erreur PostgreSQL d'une exception (ou de sa cause, quand Drizzle l'enveloppe). */
export function codeErreur(erreur: unknown): string | undefined {
	let courante: unknown = erreur;
	for (let i = 0; i < 3 && courante && typeof courante === 'object'; i++) {
		const { code, cause } = courante as { code?: unknown; cause?: unknown };
		if (typeof code === 'string') return code;
		courante = cause;
	}
	return undefined;
}
