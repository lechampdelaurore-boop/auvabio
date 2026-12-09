// Personnes fictives des scénarios (jeu de base, docs/cahier-des-charges/scenarios/README.md),
// créées par le vrai parcours : invitation, mot de passe, second facteur.
import { randomBytes, randomUUID } from 'node:crypto';
import { attribuerRole, inviter, type NouveauRole } from '../../comptes/comptes';
import { chiffrer } from '../../securite/chiffrement';
import { empreinteMotDePasse } from '../../securite/mot-de-passe';
import { nouveauSecret } from '../../securite/second-facteur';
import { attributionRole, ferme, utilisateur } from '../schema';
import {
	connecter,
	confirmerSecondFacteur,
	preparerActivation,
	terminerActivation
} from '../../comptes/connexion';
import { codePourPas, pasDeTemps } from '../../securite/second-facteur';
import type { Base } from '../connexion';
import type { ContexteEcriture } from '../contexte';

export const CLE_ESSAI = randomBytes(32);
export const MOT_DE_PASSE = 'mot-de-passe-fictif-essai';

export interface PersonneFictive {
	id: string;
	adresse: string;
	secret: string;
	contexte: ContexteEcriture;
}

/** Adresse fictive unique (domaine réservé aux exemples, RFC 2606). */
export const adresseFictive = (prenom: string) =>
	`${prenom}.${randomUUID().slice(0, 8)}@exemple.invalid`;

export const codeMaintenant = (personne: PersonneFictive, instant = new Date(), decalage = 0) =>
	codePourPas(personne.secret, pasDeTemps(instant) + decalage);

async function activer(db: Base, jeton: string, adresse: string, id: string, instant: Date) {
	const { secret } = await preparerActivation(db, jeton, MOT_DE_PASSE, CLE_ESSAI, instant);
	// Le code d'activation utilise le pas précédent, pour laisser libre le pas courant aux connexions des tests.
	await terminerActivation(
		db,
		jeton,
		codePourPas(secret, pasDeTemps(instant) - 1),
		CLE_ESSAI,
		instant
	);
	return {
		id,
		adresse,
		secret,
		contexte: { auteur: { type: 'utilisateur' as const, id }, voie: 'ecran' as const }
	};
}

/**
 * Adam (administration) et Béatrice (bureau), écrits directement en base : la base de test partagée
 * a déjà des comptes, donc le vrai premier compte (creerPremierCompte) s'essaie sur une base jetable.
 */
/** Début des rôles de la direction fictive, antérieur à tout instant d'essai. */
const DEPUIS_TOUJOURS = '2020-01-01';

export async function direction(db: Base, instant = new Date()) {
	const creer = async (nom: string, roles: ('administration' | 'bureau')[]) => {
		const secret = nouveauSecret();
		const adresse = adresseFictive(nom.split(' ')[0].toLowerCase());
		const [cree] = await db
			.insert(utilisateur)
			.values({
				nomAffiche: nom,
				adresse,
				etat: 'actif',
				motDePasse: await empreinteMotDePasse(MOT_DE_PASSE),
				secondFacteurChiffre: chiffrer(secret, CLE_ESSAI),
				secondFacteurDernierPas: pasDeTemps(instant) - 2
			})
			.returning({ id: utilisateur.id });
		// Rôles tenus depuis longtemps : valables quel que soit l'instant choisi par l'essai (ex. lundi 7/12).
		for (const role of roles)
			await db
				.insert(attributionRole)
				.values({ utilisateurId: cree.id, role, du: DEPUIS_TOUJOURS });
		const id = cree.id;
		return {
			id,
			adresse,
			secret,
			contexte: { auteur: { type: 'utilisateur' as const, id }, voie: 'ecran' as const }
		};
	};
	return {
		adam: await creer('Adam Admin', ['administration']),
		beatrice: await creer('Béatrice Bureau', ['bureau'])
	};
}

export async function personneFictive(
	db: Base,
	invitePar: PersonneFictive,
	nom: string,
	role: NouveauRole,
	autresRoles: NouveauRole[] = [],
	instant = new Date()
) {
	const adresse = adresseFictive(nom.split(' ')[0].toLowerCase());
	const { utilisateurId, jeton } = await inviter(
		db,
		invitePar.contexte,
		{ nomAffiche: nom, adresse },
		role,
		instant
	);
	for (const autre of autresRoles)
		await attribuerRole(db, invitePar.contexte, utilisateurId, autre, instant);
	return activer(db, jeton, adresse, utilisateurId, instant);
}

/** Connexion complète ; renvoie le jeton de session. */
export async function seConnecter(db: Base, personne: PersonneFictive, instant = new Date()) {
	const premier = await connecter(db, personne.adresse, MOT_DE_PASSE, instant);
	if (premier.statut !== 'second_facteur') throw new Error(`connexion refusée : ${premier.statut}`);
	const second = await confirmerSecondFacteur(
		db,
		premier.jeton,
		codeMaintenant(personne, instant),
		CLE_ESSAI,
		instant
	);
	if (second.statut !== 'ouverte') throw new Error(`second facteur refusé : ${second.statut}`);
	return premier.jeton;
}

/** Ferme fictive écrite directement en base, au nom court unique (20 caractères au plus). */
export async function fermeFictive(db: Base, nom = 'Ferme fictive') {
	const [creee] = await db
		.insert(ferme)
		.values({ nom, nomCourt: `${nom.split(' ').at(-1)!.slice(0, 11)}-${randomUUID().slice(0, 8)}` })
		.returning({ id: ferme.id });
	return creee.id;
}
