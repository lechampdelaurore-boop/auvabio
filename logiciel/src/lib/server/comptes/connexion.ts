// Connexion en deux temps (mot de passe, puis second facteur : F02-R04), sessions et activation par invitation.
import { and, count, eq, gt, isNull, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { invitation, journalAcces, session, utilisateur } from '../base/schema';
import { chiffrer, dechiffrer } from '../securite/chiffrement';
import { empreinteJeton, nouveauJeton } from '../securite/jetons';
import { empreinteMotDePasse, motDePasseCorrect } from '../securite/mot-de-passe';
import { adresseDeConfiguration, nouveauSecret, verifierCode } from '../securite/second-facteur';
import { cleExigee } from './cle-physique';
import { droitsDe, type Droits } from './droits';
import { Refus } from './erreurs';

/** Réglages de sécurité (D-050). */
export const SECURITE = {
	dureeEtapeSecondFacteurMinutes: 10,
	dureeSessionJours: 30,
	inactiviteMaxJours: 7,
	echecsAvantBlocage: 5,
	fenetreBlocageMinutes: 15
} as const;

const MINUTE = 60_000;
const JOUR = 86_400_000;

// Empreinte d'un mot de passe fictif : une adresse inconnue coûte le même temps qu'une connue.
let empreinteLeurre: Promise<string> | undefined;

export type ResultatConnexion =
	{ statut: 'second_facteur'; jeton: string } | { statut: 'refus' } | { statut: 'bloque' };

export async function noterEchec(ex: Executant, utilisateurId: string | null, resultat: string) {
	await ex.insert(journalAcces).values({ utilisateurId, action: 'echec_connexion', resultat });
}

export async function estBloque(ex: Executant, utilisateurId: string, instant: Date) {
	const depuis = new Date(instant.getTime() - SECURITE.fenetreBlocageMinutes * MINUTE);
	const [ligne] = await ex
		.select({ n: count() })
		.from(journalAcces)
		.where(
			and(
				eq(journalAcces.utilisateurId, utilisateurId),
				eq(journalAcces.action, 'echec_connexion'),
				gt(journalAcces.instant, depuis)
			)
		);
	return ligne.n >= SECURITE.echecsAvantBlocage;
}

/** Premier temps : adresse et mot de passe. Ouvre une étape courte qui attend le second facteur. */
export async function connecter(
	ex: Executant,
	adresse: string,
	motDePasse: string,
	instant = new Date()
): Promise<ResultatConnexion> {
	const [personne] = await ex
		.select()
		.from(utilisateur)
		.where(eq(utilisateur.adresse, adresse.trim().toLowerCase()));
	if (!personne?.motDePasse) {
		empreinteLeurre ??= empreinteMotDePasse('leurre-sans-valeur-0000');
		await motDePasseCorrect(motDePasse, await empreinteLeurre);
		await noterEchec(ex, personne?.id ?? null, 'compte inconnu ou sans mot de passe');
		return { statut: 'refus' };
	}
	if (await estBloque(ex, personne.id, instant)) {
		await noterEchec(ex, personne.id, 'bloque');
		return { statut: 'bloque' };
	}
	const correct = await motDePasseCorrect(motDePasse, personne.motDePasse);
	if (!correct || personne.etat !== 'actif') {
		await noterEchec(ex, personne.id, correct ? `compte ${personne.etat}` : 'mot de passe');
		return { statut: 'refus' };
	}
	const jeton = nouveauJeton();
	await ex.insert(session).values({
		empreinte: empreinteJeton(jeton),
		utilisateurId: personne.id,
		etape: 'second_facteur',
		creeLe: instant,
		derniereActivite: instant,
		expireLe: new Date(instant.getTime() + SECURITE.dureeEtapeSecondFacteurMinutes * MINUTE)
	});
	return { statut: 'second_facteur', jeton };
}

/** Second temps : le code de l'application d'authentification ouvre la session. */
export async function confirmerSecondFacteur(
	ex: Executant,
	jeton: string,
	code: string,
	cle: Buffer,
	instant = new Date()
): Promise<
	{ statut: 'ouverte' } | { statut: 'refus' } | { statut: 'bloque' } | { statut: 'cle_exigee' }
> {
	return ex.transaction(async (tx) => {
		const [etape] = await tx
			.select({ utilisateurId: session.utilisateurId, expireLe: session.expireLe })
			.from(session)
			.where(
				and(
					eq(session.empreinte, empreinteJeton(jeton)),
					eq(session.etape, 'second_facteur'),
					isNull(session.fermeeLe)
				)
			);
		if (!etape || etape.expireLe <= instant) return { statut: 'refus' as const };
		const [personne] = await tx
			.select()
			.from(utilisateur)
			.where(eq(utilisateur.id, etape.utilisateurId))
			.for('update');
		if (await estBloque(tx, personne.id, instant)) return { statut: 'bloque' as const };
		const pas =
			personne.etat === 'actif' && personne.secondFacteurChiffre
				? verifierCode(
						dechiffrer(personne.secondFacteurChiffre, cle),
						code,
						instant,
						personne.secondFacteurDernierPas
					)
				: null;
		if (pas === null) {
			await noterEchec(tx, personne.id, 'second facteur');
			return { statut: 'refus' as const };
		}
		// Une personne dont le rôle exige la clé physique, et qui en a une, ne se connecte plus par le code (D-068).
		if (await cleExigee(tx, personne.id, instant)) {
			await noterEchec(tx, personne.id, 'code refusé : clé physique exigée');
			return { statut: 'cle_exigee' as const };
		}
		await tx
			.update(utilisateur)
			.set({ secondFacteurDernierPas: pas })
			.where(eq(utilisateur.id, personne.id));
		await ouvrirSession(tx, jeton, personne.id, instant, 'ouverte');
		return { statut: 'ouverte' as const };
	});
}

/** Ouvre la session en attente de second facteur, une fois celui-ci prouvé (code ou clé physique). */
export async function ouvrirSession(
	tx: Executant,
	jeton: string,
	utilisateurId: string,
	instant: Date,
	resultat: string
) {
	await tx
		.update(utilisateur)
		.set({ dernierAcces: instant })
		.where(eq(utilisateur.id, utilisateurId));
	await tx
		.update(session)
		.set({
			etape: 'ouverte',
			derniereActivite: instant,
			expireLe: new Date(instant.getTime() + SECURITE.dureeSessionJours * JOUR),
			defi: null,
			defiExpireLe: null
		})
		.where(eq(session.empreinte, empreinteJeton(jeton)));
	await tx.insert(journalAcces).values({ utilisateurId, action: 'connexion', resultat });
}

export interface SessionOuverte {
	utilisateur: { id: string; nomAffiche: string };
	droits: Droits;
}

/** Session valable d'un jeton, avec les droits du moment ; null sinon (expirée, fermée, compte retiré…). */
export async function lireSession(
	ex: Executant,
	jeton: string,
	instant = new Date()
): Promise<SessionOuverte | null> {
	const empreinte = empreinteJeton(jeton);
	const [ligne] = await ex
		.select({
			utilisateurId: session.utilisateurId,
			expireLe: session.expireLe,
			derniereActivite: session.derniereActivite,
			nomAffiche: utilisateur.nomAffiche,
			etat: utilisateur.etat
		})
		.from(session)
		.innerJoin(utilisateur, eq(utilisateur.id, session.utilisateurId))
		.where(
			and(eq(session.empreinte, empreinte), eq(session.etape, 'ouverte'), isNull(session.fermeeLe))
		);
	if (!ligne || ligne.etat !== 'actif' || ligne.expireLe <= instant) return null;
	if (instant.getTime() - ligne.derniereActivite.getTime() > SECURITE.inactiviteMaxJours * JOUR) {
		return null;
	}
	if (instant.getTime() - ligne.derniereActivite.getTime() > MINUTE) {
		await ex
			.update(session)
			.set({ derniereActivite: instant })
			.where(eq(session.empreinte, empreinte));
	}
	return {
		utilisateur: { id: ligne.utilisateurId, nomAffiche: ligne.nomAffiche },
		droits: await droitsDe(ex, ligne.utilisateurId, instant)
	};
}

export async function deconnecter(ex: Executant, jeton: string, instant = new Date()) {
	const fermees = await ex
		.update(session)
		.set({ fermeeLe: instant })
		.where(and(eq(session.empreinte, empreinteJeton(jeton)), isNull(session.fermeeLe)))
		.returning({ utilisateurId: session.utilisateurId });
	for (const { utilisateurId } of fermees) {
		await ex
			.insert(journalAcces)
			.values({ utilisateurId, action: 'deconnexion', resultat: 'fermee' });
	}
}

async function invitationValable(ex: Executant, jeton: string, instant: Date) {
	const [ligne] = await ex
		.select({
			utilisateurId: invitation.utilisateurId,
			expireLe: invitation.expireLe,
			etat: utilisateur.etat
		})
		.from(invitation)
		.innerJoin(utilisateur, eq(utilisateur.id, invitation.utilisateurId))
		.where(and(eq(invitation.empreinte, empreinteJeton(jeton)), isNull(invitation.utiliseeLe)));
	if (!ligne || ligne.expireLe <= instant || ligne.etat !== 'invite') {
		throw new Refus('invitation inconnue, déjà utilisée ou expirée');
	}
	return ligne.utilisateurId;
}

/**
 * Activation, temps 1 : la personne choisit son mot de passe ; un secret de second facteur est préparé
 * et lui est montré une seule fois, pour son application d'authentification.
 */
export async function preparerActivation(
	ex: Executant,
	jeton: string,
	motDePasse: string,
	cle: Buffer,
	instant = new Date()
) {
	const utilisateurId = await invitationValable(ex, jeton, instant);
	const secret = nouveauSecret();
	await ex
		.update(utilisateur)
		.set({
			motDePasse: await empreinteMotDePasse(motDePasse),
			secondFacteurChiffre: chiffrer(secret, cle),
			secondFacteurDernierPas: null,
			modifieLe: instant
		})
		.where(eq(utilisateur.id, utilisateurId));
	return { secret, adresse: adresseDeConfiguration(secret, 'compte') };
}

/** Activation, temps 2 : un premier code juste prouve que l'application est prête ; le compte devient actif. */
export async function terminerActivation(
	ex: Executant,
	jeton: string,
	code: string,
	cle: Buffer,
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const utilisateurId = await invitationValable(tx, jeton, instant);
		const [personne] = await tx.select().from(utilisateur).where(eq(utilisateur.id, utilisateurId));
		if (!personne.motDePasse || !personne.secondFacteurChiffre) {
			throw new Refus('choisir d’abord un mot de passe');
		}
		const pas = verifierCode(dechiffrer(personne.secondFacteurChiffre, cle), code, instant, null);
		if (pas === null) throw new Refus('code incorrect');
		await tx
			.update(utilisateur)
			.set({
				etat: 'actif',
				secondFacteurDernierPas: pas,
				modifieLe: instant,
				version: sql`${utilisateur.version} + 1`
			})
			.where(eq(utilisateur.id, utilisateurId));
		await tx
			.update(invitation)
			.set({ utiliseeLe: instant })
			.where(eq(invitation.empreinte, empreinteJeton(jeton)));
		await tx
			.insert(journalAcces)
			.values({ utilisateurId, action: 'activation', resultat: 'faite' });
		return utilisateurId;
	});
}
