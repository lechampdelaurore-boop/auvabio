import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { chiffrer, dechiffrer, lireCle } from './chiffrement';
import { empreinteMotDePasse, MotDePasseTropFaible, motDePasseCorrect } from './mot-de-passe';
import {
	adresseDeConfiguration,
	base32,
	codePourPas,
	depuisBase32,
	nouveauSecret,
	pasDeTemps,
	verifierCode
} from './second-facteur';

describe('mot de passe', () => {
	it('reconnaît le bon mot de passe et seulement lui, sans le garder en clair', async () => {
		const empreinte = await empreinteMotDePasse('cageot-essai-fictif-1');
		expect(empreinte).not.toContain('cageot-essai-fictif-1');
		expect(await motDePasseCorrect('cageot-essai-fictif-1', empreinte)).toBe(true);
		expect(await motDePasseCorrect('cageot-essai-fictif-2', empreinte)).toBe(false);
		expect(await empreinteMotDePasse('cageot-essai-fictif-1')).not.toBe(empreinte);
	});

	it('refuse un mot de passe trop court', async () => {
		await expect(empreinteMotDePasse('court')).rejects.toBeInstanceOf(MotDePasseTropFaible);
	});

	it('refuse une empreinte mal formée', async () => {
		expect(await motDePasseCorrect('nimporte', 'md5$abc')).toBe(false);
	});
});

describe('second facteur (RFC 6238)', () => {
	// Vecteur officiel de la RFC 6238, annexe B : secret ASCII « 12345678901234567890 », SHA-1.
	const secretRfc = base32(Buffer.from('12345678901234567890'));

	it('donne les codes de référence de la RFC', () => {
		expect(codePourPas(secretRfc, pasDeTemps(new Date(59_000)), 8)).toBe('94287082');
		expect(codePourPas(secretRfc, pasDeTemps(new Date(1_111_111_109_000)), 8)).toBe('07081804');
		expect(codePourPas(secretRfc, pasDeTemps(new Date(20_000_000_000_000)), 8)).toBe('65353130');
	});

	it('convertit le base32 dans les deux sens', () => {
		const octets = randomBytes(20);
		expect(depuisBase32(base32(octets)).equals(octets)).toBe(true);
		expect(nouveauSecret()).toMatch(/^[A-Z2-7]{32}$/);
	});

	it("accepte un pas d'écart, refuse au-delà et refuse un code déjà utilisé", () => {
		const secret = nouveauSecret();
		const maintenant = new Date('2026-12-04T09:20:00Z');
		const pas = pasDeTemps(maintenant);
		expect(verifierCode(secret, codePourPas(secret, pas), maintenant, null)).toBe(pas);
		expect(verifierCode(secret, codePourPas(secret, pas - 1), maintenant, null)).toBe(pas - 1);
		expect(verifierCode(secret, codePourPas(secret, pas + 2), maintenant, null)).toBeNull();
		expect(verifierCode(secret, codePourPas(secret, pas), maintenant, pas)).toBeNull();
		expect(verifierCode(secret, 'abcdef', maintenant, null)).toBeNull();
	});

	it("prépare l'adresse à scanner", () => {
		expect(adresseDeConfiguration('ABC', 'compte')).toBe(
			'otpauth://totp/Le%20Cageot%3Acompte?secret=ABC&issuer=Le%20Cageot&algorithm=SHA1&digits=6&period=30'
		);
	});
});

describe('chiffrement des secrets', () => {
	const cle = randomBytes(32);

	it('rend le texte avec la bonne clé, échoue avec une autre ou si le paquet est altéré', () => {
		const paquet = chiffrer('SECRETFICTIF', cle);
		expect(paquet).not.toContain('SECRETFICTIF');
		expect(dechiffrer(paquet, cle)).toBe('SECRETFICTIF');
		expect(() => dechiffrer(paquet, randomBytes(32))).toThrow();
		const altere = paquet.slice(0, -2) + (paquet.endsWith('A') ? 'BB' : 'AA');
		expect(() => dechiffrer(altere, cle)).toThrow();
	});

	it('refuse une clé absente ou de mauvaise taille', () => {
		expect(() => lireCle(undefined)).toThrow(/CLE_CHIFFREMENT/);
		expect(() => lireCle(randomBytes(16).toString('base64'))).toThrow(/CLE_CHIFFREMENT/);
		expect(lireCle(cle.toString('base64')).equals(cle)).toBe(true);
	});
});
