// Une clé physique imitée en logiciel, pour les essais (D-068) : elle répond comme une vraie clé FIDO2 (attestation
// « none », algorithme ES256), avec son propre compteur de signatures. Jamais utilisée hors des essais.
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';

type Cbor = number | string | Uint8Array | Map<number | string, Cbor>;

/** Encodage CBOR minimal (entiers, textes, octets, tables) : juste ce que demande une réponse de clé. */
function cbor(v: Cbor): Buffer {
	const tete = (majeur: number, n: number) => {
		if (n < 24) return Buffer.from([(majeur << 5) | n]);
		if (n < 256) return Buffer.from([(majeur << 5) | 24, n]);
		const b = Buffer.alloc(3);
		b[0] = (majeur << 5) | 25;
		b.writeUInt16BE(n, 1);
		return b;
	};
	if (typeof v === 'number') return v >= 0 ? tete(0, v) : tete(1, -1 - v);
	if (typeof v === 'string') {
		const o = Buffer.from(v, 'utf8');
		return Buffer.concat([tete(3, o.length), o]);
	}
	if (v instanceof Uint8Array) return Buffer.concat([tete(2, v.length), Buffer.from(v)]);
	const parties: Buffer[] = [tete(5, v.size)];
	for (const [k, val] of v) parties.push(cbor(k), cbor(val));
	return Buffer.concat(parties);
}

const sha256 = (d: Buffer | string) => createHash('sha256').update(d).digest();
const b64 = (d: Buffer | Uint8Array) => Buffer.from(d).toString('base64url');

export interface CleLogicielle {
	identifiant: string;
	compteur: number;
	/** Réponse à une demande d'enregistrement (options venues du serveur). */
	enregistrer: (
		options: { challenge: string; rp: { id?: string } },
		origine: string
	) => RegistrationResponseJSON;
	/** Réponse à une demande de connexion ; `compteur` force une valeur (essai de clé copiée). */
	signer: (
		options: { challenge: string; rpId?: string },
		origine: string,
		compteur?: number
	) => AuthenticationResponseJSON;
}

export function cleLogicielle(): CleLogicielle {
	const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
	const id = randomBytes(32);
	const jwk = publicKey.export({ format: 'jwk' });
	const cose = cbor(
		new Map<number, Cbor>([
			[1, 2],
			[3, -7],
			[-1, 1],
			[-2, Buffer.from(jwk.x!, 'base64url')],
			[-3, Buffer.from(jwk.y!, 'base64url')]
		])
	);
	const compteurEn = (n: number) => {
		const b = Buffer.alloc(4);
		b.writeUInt32BE(n);
		return b;
	};
	const cle: CleLogicielle = {
		identifiant: b64(id),
		compteur: 0,
		enregistrer(options, origine) {
			const donneesClient = Buffer.from(
				JSON.stringify({ type: 'webauthn.create', challenge: options.challenge, origin: origine })
			);
			const longueurId = Buffer.alloc(2);
			longueurId.writeUInt16BE(id.length);
			const authData = Buffer.concat([
				sha256(options.rp.id ?? ''),
				Buffer.from([0x45]), // présence, vérification de la personne, données de clé jointes
				compteurEn(0),
				Buffer.alloc(16), // AAGUID nul
				longueurId,
				id,
				cose
			]);
			const attestation = cbor(
				new Map<string, Cbor>([
					['fmt', 'none'],
					['attStmt', new Map()],
					['authData', authData]
				])
			);
			return {
				id: b64(id),
				rawId: b64(id),
				type: 'public-key',
				clientExtensionResults: {},
				response: {
					clientDataJSON: b64(donneesClient),
					attestationObject: b64(attestation),
					transports: ['usb' as const]
				}
			};
		},
		signer(options, origine, compteur) {
			cle.compteur = compteur ?? cle.compteur + 1;
			const donneesClient = Buffer.from(
				JSON.stringify({ type: 'webauthn.get', challenge: options.challenge, origin: origine })
			);
			const authData = Buffer.concat([
				sha256(options.rpId ?? ''),
				Buffer.from([0x05]),
				compteurEn(cle.compteur)
			]);
			const signature = sign(
				'sha256',
				Buffer.concat([authData, sha256(donneesClient)]),
				privateKey
			);
			return {
				id: b64(id),
				rawId: b64(id),
				type: 'public-key',
				clientExtensionResults: {},
				response: {
					clientDataJSON: b64(donneesClient),
					authenticatorData: b64(authData),
					signature: b64(signature)
				}
			};
		}
	};
	return cle;
}
