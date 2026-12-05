// Ressources du serveur en marche, lues dans les variables de l'installation (jamais au dépôt).
const env = process.env;
import { creerBase } from './base/connexion';
import { lireCle } from './securite/chiffrement';

let base: ReturnType<typeof creerBase> | undefined;
let cle: Buffer | undefined;

export function baseDeDonnees() {
	if (!env.DATABASE_URL) throw new Error('DATABASE_URL manquante');
	base ??= creerBase(env.DATABASE_URL);
	return base.db;
}

export function cleDeChiffrement() {
	cle ??= lireCle(env.CLE_CHIFFREMENT);
	return cle;
}

/** Jeton d'installation, demandé pour créer le premier compte ; vide = création impossible. */
export function jetonInstallation() {
	return env.JETON_INSTALLATION ?? '';
}

export const TEMOIN_SESSION = 'cageot_session';
