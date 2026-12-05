// Clé physique (F02-R04, E3.1, E6.3 ; D-068) : second facteur au standard WebAuthn, par une clé USB ou NFC.
// Toute personne peut en enregistrer ; le réglage « securite.cle_physique_roles » rend la clé obligatoire pour
// certains rôles (bureau, administration), dès que la personne en a enregistré une : le code de l'application
// d'authentification ne suffit plus. Tant qu'elle n'en a aucune, le code reste accepté (pas d'enfermement).
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse
} from '@simplewebauthn/server';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { and, eq, isNull } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import { clePhysique, journalAcces, session, utilisateur, type Role } from '../base/schema';
import { empreinteJeton } from '../securite/jetons';
import { estBloque, noterEchec, ouvrirSession } from './connexion';
import { aLeRole, droitsDe, type Droits } from './droits';
import { Refus } from './erreurs';

/** Le site qui demande la clé : son nom de domaine et son origine exacte (https://…). */
export interface Site {
	rpID: string;
	origine: string;
}

export const siteDe = (url: URL): Site => ({ rpID: url.hostname, origine: url.origin });

const DUREE_DEFI_MS = 5 * 60_000;

const enBase64Url = (octets: Uint8Array) => Buffer.from(octets).toString('base64url');
const depuisBase64Url = (texte: string) => new Uint8Array(Buffer.from(texte, 'base64url'));

/** Les clés en service d'une personne. */
export function clesDe(ex: Executant, utilisateurId: string) {
	return ex
		.select()
		.from(clePhysique)
		.where(and(eq(clePhysique.utilisateurId, utilisateurId), isNull(clePhysique.retireeLe)))
		.orderBy(clePhysique.ajouteeLe);
}

/** Rôles pour lesquels la clé physique est obligatoire (réglage du bureau ; aucun par défaut). */
export async function rolesAvecCle(ex: Executant, instant: Date): Promise<Role[]> {
	const v = await lireReglage(ex, 'securite.cle_physique_roles', instant);
	return Array.isArray(v) ? (v as Role[]) : [];
}

/** Vrai si la personne doit se connecter par sa clé : son rôle l'exige et elle en a au moins une. */
export async function cleExigee(ex: Executant, utilisateurId: string, instant: Date) {
	const roles = await rolesAvecCle(ex, instant);
	if (roles.length === 0) return false;
	const droits = await droitsDe(ex, utilisateurId, instant);
	if (!droits.roles.some((r) => roles.includes(r))) return false;
	return (await clesDe(ex, utilisateurId)).length > 0;
}

/** Vrai si le rôle de la personne exige une clé qu'elle n'a pas encore enregistrée (rappel à l'écran). */
export async function cleAttendue(ex: Executant, droits: Droits, instant: Date) {
	const roles = await rolesAvecCle(ex, instant);
	if (!droits.roles.some((r) => roles.includes(r))) return false;
	return (await clesDe(ex, droits.utilisateurId)).length === 0;
}

async function sessionEtape(
	ex: Executant,
	jeton: string,
	etape: 'ouverte' | 'second_facteur',
	instant: Date
) {
	const [ligne] = await ex
		.select()
		.from(session)
		.where(
			and(
				eq(session.empreinte, empreinteJeton(jeton)),
				eq(session.etape, etape),
				isNull(session.fermeeLe)
			)
		);
	if (!ligne || ligne.expireLe <= instant) return null;
	return ligne;
}

async function poserDefi(ex: Executant, jeton: string, defi: string, instant: Date) {
	await ex
		.update(session)
		.set({ defi, defiExpireLe: new Date(instant.getTime() + DUREE_DEFI_MS) })
		.where(eq(session.empreinte, empreinteJeton(jeton)));
}

/** Reprend le défi en cours et l'efface : il ne sert qu'une fois ; null s'il n'y en a pas ou s'il a expiré. */
async function prendreDefi(ex: Executant, jeton: string, instant: Date) {
	const condition = eq(session.empreinte, empreinteJeton(jeton));
	const [ligne] = await ex
		.select({ defi: session.defi, expire: session.defiExpireLe })
		.from(session)
		.where(condition)
		.for('update');
	await ex.update(session).set({ defi: null, defiExpireLe: null }).where(condition);
	if (!ligne?.defi || !ligne.expire || ligne.expire <= instant) return null;
	return ligne.defi;
}

/** Enregistrement, temps 1 : les options que le navigateur passe à la clé (session ouverte). */
export async function preparerEnregistrement(
	ex: Executant,
	jeton: string,
	site: Site,
	instant = new Date()
) {
	const s = await sessionEtape(ex, jeton, 'ouverte', instant);
	if (!s) throw new Refus('session expirée : reconnectez-vous');
	const [personne] = await ex.select().from(utilisateur).where(eq(utilisateur.id, s.utilisateurId));
	const deja = await clesDe(ex, personne.id);
	const options = await generateRegistrationOptions({
		rpName: 'Le Cageot',
		rpID: site.rpID,
		userName: personne.nomAffiche,
		userDisplayName: personne.nomAffiche,
		userID: new Uint8Array(Buffer.from(personne.id.replace(/-/g, ''), 'hex')),
		attestationType: 'none',
		excludeCredentials: deja.map((c) => ({ id: c.identifiant, transports: c.transports })),
		authenticatorSelection: { residentKey: 'discouraged', userVerification: 'preferred' },
		preferredAuthenticatorType: 'securityKey'
	});
	await poserDefi(ex, jeton, options.challenge, instant);
	return options;
}

/** Enregistrement, temps 2 : la réponse de la clé est vérifiée ; seule la clé publique est gardée. */
export async function terminerEnregistrement(
	ex: Executant,
	jeton: string,
	demande: { nom: string; reponse: RegistrationResponseJSON },
	site: Site,
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const s = await sessionEtape(tx, jeton, 'ouverte', instant);
		if (!s) throw new Refus('session expirée : reconnectez-vous');
		const nom = demande.nom.trim().slice(0, 80);
		if (!nom) throw new RegleNonRespectee('donnez un nom à la clé (par exemple « clé bleue »)');
		const defi = await prendreDefi(tx, jeton, instant);
		if (!defi) throw new RegleNonRespectee('délai dépassé : recommencez l’ajout de la clé');
		let verification;
		try {
			verification = await verifyRegistrationResponse({
				response: demande.reponse,
				expectedChallenge: defi,
				expectedOrigin: site.origine,
				expectedRPID: site.rpID,
				requireUserVerification: false
			});
		} catch {
			throw new RegleNonRespectee('la clé n’a pas pu être vérifiée : recommencez');
		}
		if (!verification.verified) throw new RegleNonRespectee('la clé n’a pas pu être vérifiée');
		const { credential } = verification.registrationInfo;
		const [ajoutee] = await tx
			.insert(clePhysique)
			.values({
				utilisateurId: s.utilisateurId,
				nom,
				identifiant: credential.id,
				clePublique: enBase64Url(credential.publicKey),
				compteur: credential.counter,
				transports: credential.transports ?? [],
				ajouteeLe: instant
			})
			.returning();
		const contexte: ContexteEcriture = {
			auteur: { type: 'utilisateur', id: s.utilisateurId },
			voie: 'ecran'
		};
		await tracer(tx, contexte, {
			objetType: 'cle_physique',
			objetId: ajoutee.id,
			action: 'creation',
			apres: { nom, utilisateur_id: s.utilisateurId }
		});
		await tx.insert(journalAcces).values({
			utilisateurId: s.utilisateurId,
			action: 'cle_physique',
			resultat: `ajoutée : ${nom}`,
			instant
		});
		return { id: ajoutee.id, nom: ajoutee.nom };
	});
}

/** Connexion, temps 2 par la clé : options pour le navigateur ; null si la personne n'a pas de clé. */
export async function preparerConnexionParCle(
	ex: Executant,
	jeton: string,
	site: Site,
	instant = new Date()
) {
	const s = await sessionEtape(ex, jeton, 'second_facteur', instant);
	if (!s) return null;
	const cles = await clesDe(ex, s.utilisateurId);
	if (cles.length === 0) return null;
	const options = await generateAuthenticationOptions({
		rpID: site.rpID,
		allowCredentials: cles.map((c) => ({ id: c.identifiant, transports: c.transports })),
		userVerification: 'preferred'
	});
	await poserDefi(ex, jeton, options.challenge, instant);
	return options;
}

/** Connexion, temps 2 par la clé : la signature de la clé ouvre la session. */
export async function confirmerParCle(
	ex: Executant,
	jeton: string,
	reponse: AuthenticationResponseJSON,
	site: Site,
	instant = new Date()
): Promise<{ statut: 'ouverte' } | { statut: 'refus' } | { statut: 'bloque' }> {
	return ex.transaction(async (tx) => {
		const s = await sessionEtape(tx, jeton, 'second_facteur', instant);
		if (!s) return { statut: 'refus' as const };
		const [personne] = await tx
			.select()
			.from(utilisateur)
			.where(eq(utilisateur.id, s.utilisateurId))
			.for('update');
		if (await estBloque(tx, personne.id, instant)) return { statut: 'bloque' as const };
		const defi = await prendreDefi(tx, jeton, instant);
		const [cle] = await tx
			.select()
			.from(clePhysique)
			.where(
				and(
					eq(clePhysique.identifiant, reponse.id),
					eq(clePhysique.utilisateurId, personne.id),
					isNull(clePhysique.retireeLe)
				)
			)
			.for('update');
		let nouveauCompteur: number | null = null;
		if (defi && cle && personne.etat === 'actif') {
			try {
				const v = await verifyAuthenticationResponse({
					response: reponse,
					expectedChallenge: defi,
					expectedOrigin: site.origine,
					expectedRPID: site.rpID,
					credential: {
						id: cle.identifiant,
						publicKey: depuisBase64Url(cle.clePublique),
						counter: cle.compteur,
						transports: cle.transports
					},
					requireUserVerification: false
				});
				if (v.verified) nouveauCompteur = v.authenticationInfo.newCounter;
			} catch {
				nouveauCompteur = null;
			}
		}
		if (nouveauCompteur === null || !cle) {
			await noterEchec(tx, personne.id, 'clé physique');
			return { statut: 'refus' as const };
		}
		await tx
			.update(clePhysique)
			.set({ compteur: nouveauCompteur, derniereUtilisation: instant })
			.where(eq(clePhysique.id, cle.id));
		await ouvrirSession(tx, jeton, personne.id, instant, 'ouverte (clé physique)');
		return { statut: 'ouverte' as const };
	});
}

/**
 * Retire une clé (perdue, cassée, remplacée). La personne retire les siennes ; le bureau et l'administration
 * retirent celle de n'importe qui (clé perdue : la personne se reconnecte alors par son code).
 */
export async function retirerCle(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	id: string,
	instant: Date
) {
	const [cle] = await ex.select().from(clePhysique).where(eq(clePhysique.id, id)).for('update');
	if (!cle || cle.retireeLe) throw new Introuvable('clé physique');
	if (cle.utilisateurId !== droits.utilisateurId && !aLeRole(droits, 'bureau', 'administration')) {
		throw new Refus('seuls la personne elle-même, le bureau et l’administration retirent une clé');
	}
	await ex
		.update(clePhysique)
		.set({ retireeLe: instant, retireePar: droits.utilisateurId })
		.where(eq(clePhysique.id, id));
	await tracer(ex, contexte, {
		objetType: 'cle_physique',
		objetId: id,
		action: 'archivage',
		avant: { nom: cle.nom },
		apres: { retiree_le: instant.toISOString() }
	});
	await ex.insert(journalAcces).values({
		utilisateurId: cle.utilisateurId,
		action: 'cle_physique',
		resultat: `retirée : ${cle.nom}`,
		instant
	});
	return { id, nom: cle.nom, retiree_le: instant };
}

/** Pour l'écran du second facteur : la personne a-t-elle une clé, et le code lui est-il encore permis ? */
export async function etatSecondFacteur(ex: Executant, jeton: string, instant = new Date()) {
	const s = await sessionEtape(ex, jeton, 'second_facteur', instant);
	if (!s) return null;
	const cles = await clesDe(ex, s.utilisateurId);
	return { cles: cles.length, exigee: await cleExigee(ex, s.utilisateurId, instant) };
}
