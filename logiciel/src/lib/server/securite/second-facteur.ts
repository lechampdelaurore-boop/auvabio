// Second facteur par code à usage unique (TOTP, RFC 6238 : SHA-1, 6 chiffres, 30 secondes),
// compatible avec les applications d'authentification courantes. Aucune dépendance extérieure.
import { createHmac, randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PERIODE = 30;
const CHIFFRES = 6;

export function base32(octets: Buffer): string {
	let bits = 0;
	let valeur = 0;
	let sortie = '';
	for (const octet of octets) {
		valeur = (valeur << 8) | octet;
		bits += 8;
		while (bits >= 5) {
			sortie += ALPHABET[(valeur >>> (bits - 5)) & 31];
			bits -= 5;
		}
	}
	if (bits > 0) sortie += ALPHABET[(valeur << (5 - bits)) & 31];
	return sortie;
}

export function depuisBase32(texte: string): Buffer {
	const propre = texte.toUpperCase().replace(/[\s=]/g, '');
	let bits = 0;
	let valeur = 0;
	const octets: number[] = [];
	for (const lettre of propre) {
		const index = ALPHABET.indexOf(lettre);
		if (index < 0) throw new Error('secret base32 invalide');
		valeur = (valeur << 5) | index;
		bits += 5;
		if (bits >= 8) {
			octets.push((valeur >>> (bits - 8)) & 255);
			bits -= 8;
		}
	}
	return Buffer.from(octets);
}

export function nouveauSecret(): string {
	return base32(randomBytes(20));
}

export function pasDeTemps(instant: Date): number {
	return Math.floor(instant.getTime() / 1000 / PERIODE);
}

export function codePourPas(secret: string, pas: number, chiffres = CHIFFRES): string {
	const compteur = Buffer.alloc(8);
	compteur.writeBigUInt64BE(BigInt(pas));
	const hmac = createHmac('sha1', depuisBase32(secret)).update(compteur).digest();
	const decalage = hmac[hmac.length - 1] & 15;
	const nombre = (hmac.readUInt32BE(decalage) & 0x7fffffff) % 10 ** chiffres;
	return String(nombre).padStart(chiffres, '0');
}

/**
 * Pas de temps du code s'il est valable (tolérance d'un pas avant ou après, pour une horloge un peu décalée),
 * et strictement postérieur au dernier pas accepté (un code ne sert qu'une fois). Sinon null.
 */
export function verifierCode(
	secret: string,
	code: string,
	instant: Date,
	dernierPasAccepte: number | null
): number | null {
	const saisi = code.replace(/\s/g, '');
	if (!/^\d{6}$/.test(saisi)) return null;
	const pas = pasDeTemps(instant);
	for (const candidat of [pas - 1, pas, pas + 1]) {
		if (dernierPasAccepte !== null && candidat <= dernierPasAccepte) continue;
		if (codePourPas(secret, candidat) === saisi) return candidat;
	}
	return null;
}

/** Adresse à scanner par l'application d'authentification (le nom du compte reste générique). */
export function adresseDeConfiguration(secret: string, compte: string): string {
	const libelle = encodeURIComponent(`Le Cageot:${compte}`);
	return `otpauth://totp/${libelle}?secret=${secret}&issuer=${encodeURIComponent('Le Cageot')}&algorithm=SHA1&digits=${CHIFFRES}&period=${PERIODE}`;
}
