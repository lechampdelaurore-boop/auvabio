// Chiffrement des secrets gardés en base (second facteur) : AES-256-GCM.
// La clé (32 octets en base64) est fournie par l'installation (variable CLE_CHIFFREMENT), jamais écrite au dépôt.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export function lireCle(base64: string | undefined): Buffer {
	const cle = Buffer.from(base64 ?? '', 'base64');
	if (cle.length !== 32)
		throw new Error('CLE_CHIFFREMENT absente ou invalide (32 octets en base64 attendus)');
	return cle;
}

export function chiffrer(texte: string, cle: Buffer): string {
	const iv = randomBytes(12);
	const chiffreur = createCipheriv('aes-256-gcm', cle, iv);
	const contenu = Buffer.concat([chiffreur.update(texte, 'utf8'), chiffreur.final()]);
	return ['v1', iv, chiffreur.getAuthTag(), contenu]
		.map((p) => (typeof p === 'string' ? p : p.toString('base64')))
		.join('.');
}

export function dechiffrer(paquet: string, cle: Buffer): string {
	const [version, iv, etiquette, contenu] = paquet.split('.');
	if (version !== 'v1' || !iv || !etiquette || contenu === undefined)
		throw new Error('secret chiffré illisible');
	const dechiffreur = createDecipheriv('aes-256-gcm', cle, Buffer.from(iv, 'base64'));
	dechiffreur.setAuthTag(Buffer.from(etiquette, 'base64'));
	return Buffer.concat([
		dechiffreur.update(Buffer.from(contenu, 'base64')),
		dechiffreur.final()
	]).toString('utf8');
}
