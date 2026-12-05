import { createHash, randomBytes } from 'node:crypto';

/** Jeton aléatoire à remettre à la personne (témoin de session, lien d'invitation). */
export function nouveauJeton(): string {
	return randomBytes(32).toString('base64url');
}

/** Seule l'empreinte d'un jeton est gardée en base : une copie de la base ne permet pas de se connecter. */
export function empreinteJeton(jeton: string): string {
	return createHash('sha256').update(jeton).digest('hex');
}
