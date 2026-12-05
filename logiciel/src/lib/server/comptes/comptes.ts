// Comptes et rôles : invitation, attribution, retrait des accès (F02-R05, R06, R08, R13 ; D-050).
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import {
	attributionRole,
	invitation,
	journalAcces,
	session,
	utilisateur,
	type Role
} from '../base/schema';
import { empreinteJeton, nouveauJeton } from '../securite/jetons';
import { dateDeParis, droitsDe, peutAttribuer, peutRetirerAcces, type Droits } from './droits';
import { Refus } from './erreurs';

export const DUREE_INVITATION_JOURS = 7;

export interface NouveauRole {
	role: Role;
	fermeId?: string;
	droitSaisieControle?: boolean;
	du?: string;
	au?: string;
}

async function droitsDeLAuteur(ex: Executant, contexte: ContexteEcriture, instant: Date) {
	if (contexte.auteur.type !== 'utilisateur') {
		throw new Refus('seule une personne connectée peut gérer les comptes');
	}
	const [auteur] = await ex
		.select({ etat: utilisateur.etat })
		.from(utilisateur)
		.where(eq(utilisateur.id, contexte.auteur.id));
	if (auteur?.etat !== 'actif') throw new Refus('compte de l’auteur inactif');
	return droitsDe(ex, contexte.auteur.id, instant);
}

function verifierRole(auteur: Droits, nouveau: NouveauRole) {
	if (!peutAttribuer(auteur, nouveau.role, nouveau.droitSaisieControle ?? false)) {
		throw new Refus(`droit insuffisant pour donner le rôle « ${nouveau.role} »`);
	}
	if ((nouveau.role === 'ferme') !== (nouveau.fermeId !== undefined)) {
		throw new Refus('le rôle « ferme » exige une ferme, et lui seul');
	}
}

async function ajouterRole(
	ex: Executant,
	contexte: ContexteEcriture,
	utilisateurId: string,
	nouveau: NouveauRole
) {
	const auteurId = contexte.auteur.type === 'utilisateur' ? contexte.auteur.id : null;
	const [ligne] = await ex
		.insert(attributionRole)
		.values({
			utilisateurId,
			role: nouveau.role,
			fermeId: nouveau.fermeId ?? null,
			droitSaisieControle: nouveau.droitSaisieControle ?? false,
			...(nouveau.du ? { du: nouveau.du } : {}),
			au: nouveau.au ?? null,
			creePar: auteurId
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'attribution_role',
		objetId: ligne.id,
		action: 'creation',
		apres: {
			utilisateur_id: utilisateurId,
			role: ligne.role,
			ferme_id: ligne.fermeId,
			droit_saisie_controle: ligne.droitSaisieControle,
			du: ligne.du,
			au: ligne.au
		}
	});
	await ex
		.insert(journalAcces)
		.values({ utilisateurId, action: 'changement_droit', resultat: `ajout ${ligne.role}` });
	return ligne.id;
}

/**
 * Invite une personne : compte « invité », un premier rôle, et un lien à usage unique valable 7 jours.
 * Renvoie le jeton du lien, à transmettre à la personne ; il n'est gardé nulle part en clair.
 */
export async function inviter(
	ex: Executant,
	contexte: ContexteEcriture,
	personne: { nomAffiche: string; adresse: string },
	premierRole: NouveauRole,
	instant = new Date()
) {
	const auteur = await droitsDeLAuteur(ex, contexte, instant);
	verifierRole(auteur, premierRole);
	return ex.transaction(async (tx) => {
		const auteurId = auteur.utilisateurId;
		const [cree] = await tx
			.insert(utilisateur)
			.values({
				nomAffiche: personne.nomAffiche.trim(),
				adresse: personne.adresse.trim().toLowerCase(),
				creePar: auteurId,
				modifiePar: auteurId
			})
			.returning({ id: utilisateur.id });
		await tracer(tx, contexte, {
			objetType: 'utilisateur',
			objetId: cree.id,
			action: 'creation',
			// L'adresse reste dans la fiche, pas dans l'historique (M-11).
			apres: { nom_affiche: personne.nomAffiche.trim(), etat: 'invite' }
		});
		await ajouterRole(tx, contexte, cree.id, premierRole);
		const jeton = nouveauJeton();
		await tx.insert(invitation).values({
			empreinte: empreinteJeton(jeton),
			utilisateurId: cree.id,
			expireLe: new Date(instant.getTime() + DUREE_INVITATION_JOURS * 86_400_000)
		});
		await tx
			.insert(journalAcces)
			.values({ utilisateurId: cree.id, action: 'invitation', resultat: 'envoyee' });
		return { utilisateurId: cree.id, jeton };
	});
}

/** Donne un rôle de plus à une personne existante (jamais de compte partagé : F02-R05). */
export async function attribuerRole(
	ex: Executant,
	contexte: ContexteEcriture,
	utilisateurId: string,
	nouveau: NouveauRole,
	instant = new Date()
) {
	const auteur = await droitsDeLAuteur(ex, contexte, instant);
	verifierRole(auteur, nouveau);
	return ex.transaction((tx) => ajouterRole(tx, contexte, utilisateurId, nouveau));
}

/**
 * Départ d'une personne (F02-R08, F02-T05) : plus aucune connexion, rôles clos, sessions fermées,
 * trace au journal des accès et à l'historique.
 */
export async function retirerAcces(
	ex: Executant,
	contexte: ContexteEcriture,
	utilisateurId: string,
	instant = new Date()
) {
	const auteur = await droitsDeLAuteur(ex, contexte, instant);
	if (!peutRetirerAcces(auteur, await droitsDe(ex, utilisateurId, instant))) {
		throw new Refus('droit insuffisant pour retirer ces accès');
	}
	if (auteur.utilisateurId === utilisateurId) throw new Refus('on ne retire pas ses propres accès');
	await ex.transaction(async (tx) => {
		const [avant] = await tx
			.select({ etat: utilisateur.etat, version: utilisateur.version })
			.from(utilisateur)
			.where(eq(utilisateur.id, utilisateurId))
			.for('update');
		if (!avant) throw new Refus('personne inconnue');
		if (avant.etat === 'retire') return;
		await tx
			.update(utilisateur)
			.set({
				etat: 'retire',
				modifieLe: instant,
				modifiePar: auteur.utilisateurId,
				version: sql`${utilisateur.version} + 1`
			})
			.where(eq(utilisateur.id, utilisateurId));
		await tx
			.update(attributionRole)
			.set({
				retireLe: instant,
				retirePar: auteur.utilisateurId,
				au: sql`greatest(${attributionRole.du}, ${dateDeParis(instant)}::date)`
			})
			.where(
				and(eq(attributionRole.utilisateurId, utilisateurId), isNull(attributionRole.retireLe))
			);
		await tx
			.update(session)
			.set({ fermeeLe: instant })
			.where(and(eq(session.utilisateurId, utilisateurId), isNull(session.fermeeLe)));
		await tx
			.update(invitation)
			.set({ utiliseeLe: instant })
			.where(and(eq(invitation.utilisateurId, utilisateurId), isNull(invitation.utiliseeLe)));
		await tracer(tx, contexte, {
			objetType: 'utilisateur',
			objetId: utilisateurId,
			action: 'archivage',
			avant: { etat: avant.etat },
			apres: { etat: 'retire' }
		});
		await tx
			.insert(journalAcces)
			.values({ utilisateurId, action: 'retrait_acces', resultat: 'fait' });
	});
}

/**
 * Premier compte d'une installation neuve : rôles « administration » et « bureau », par invitation.
 * Refusé dès qu'un compte existe. Lancé par la personne qui installe, jamais par Claude.
 */
export async function creerPremierCompte(
	ex: Executant,
	personne: { nomAffiche: string; adresse: string },
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		await tx.execute(sql`LOCK TABLE utilisateur IN EXCLUSIVE MODE`);
		const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(utilisateur);
		if (n > 0) throw new Refus('l’installation a déjà des comptes');
		const [cree] = await tx
			.insert(utilisateur)
			.values({
				nomAffiche: personne.nomAffiche.trim(),
				adresse: personne.adresse.trim().toLowerCase()
			})
			.returning({ id: utilisateur.id });
		const contexte: ContexteEcriture = { auteur: { type: 'systeme' }, voie: 'systeme' };
		await tracer(tx, contexte, {
			objetType: 'utilisateur',
			objetId: cree.id,
			action: 'creation',
			apres: { nom_affiche: personne.nomAffiche.trim(), etat: 'invite', premier_compte: true }
		});
		for (const role of ['administration', 'bureau'] as const) {
			await ajouterRole(tx, contexte, cree.id, { role });
		}
		const jeton = nouveauJeton();
		await tx.insert(invitation).values({
			empreinte: empreinteJeton(jeton),
			utilisateurId: cree.id,
			expireLe: new Date(instant.getTime() + DUREE_INVITATION_JOURS * 86_400_000)
		});
		await tx
			.insert(journalAcces)
			.values({ utilisateurId: cree.id, action: 'invitation', resultat: 'premier compte' });
		return { utilisateurId: cree.id, jeton };
	});
}
