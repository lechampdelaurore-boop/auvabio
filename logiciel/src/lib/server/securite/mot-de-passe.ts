// Empreinte des mots de passe (scrypt, sel aléatoire). Le mot de passe lui-même n'est jamais gardé.
import {
	randomBytes,
	scrypt as scryptRappel,
	timingSafeEqual,
	type ScryptOptions
} from 'node:crypto';

const scrypt = (motDePasse: string, sel: Buffer, longueur: number, options: ScryptOptions) =>
	new Promise<Buffer>((ok, ko) =>
		scryptRappel(motDePasse, sel, longueur, options, (erreur, cle) =>
			erreur ? ko(erreur) : ok(cle)
		)
	);

const PARAMETRES = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const LONGUEUR = 32;
export const LONGUEUR_MINIMALE = 12;
export const LONGUEUR_MAXIMALE = 200;

export class MotDePasseTropFaible extends Error {
	constructor() {
		super(`le mot de passe doit compter de ${LONGUEUR_MINIMALE} à ${LONGUEUR_MAXIMALE} caractères`);
		this.name = 'MotDePasseTropFaible';
	}
}

export function verifierForme(motDePasse: string) {
	const longueur = [...motDePasse].length;
	if (longueur < LONGUEUR_MINIMALE || longueur > LONGUEUR_MAXIMALE)
		throw new MotDePasseTropFaible();
}

export async function empreinteMotDePasse(motDePasse: string): Promise<string> {
	verifierForme(motDePasse);
	const sel = randomBytes(16);
	const cle = await scrypt(motDePasse.normalize('NFC'), sel, LONGUEUR, PARAMETRES);
	const { N, r, p } = PARAMETRES;
	return `scrypt$${N}$${r}$${p}$${sel.toString('base64')}$${cle.toString('base64')}`;
}

export async function motDePasseCorrect(motDePasse: string, empreinte: string): Promise<boolean> {
	const [nom, N, r, p, sel, cle] = empreinte.split('$');
	if (nom !== 'scrypt' || !sel || !cle) return false;
	const attendue = Buffer.from(cle, 'base64');
	const calculee = await scrypt(
		motDePasse.normalize('NFC'),
		Buffer.from(sel, 'base64'),
		attendue.length,
		{
			N: Number(N),
			r: Number(r),
			p: Number(p),
			maxmem: PARAMETRES.maxmem
		}
	);
	return timingSafeEqual(attendue, calculee);
}
