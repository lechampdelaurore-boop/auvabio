// Accès de service d'un assistant ou d'un programme (F25-R10, R11, R13, R17, R18 ; D-052).
// Le secret n'est montré qu'une fois, à la personne qui crée l'accès ; seule son empreinte est gardée.
import { and, eq, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import {
	accesService,
	journalAcces,
	utilisateur,
	type LimitesAppels,
	type Role
} from '../base/schema';
import { empreinteJeton, nouveauJeton } from '../securite/jetons';
import { fermerAlertesDe } from './alertes';
import { aLeRole, droitsDe, peutAttribuer, type Droits } from './droits';
import { Refus } from './erreurs';

export const DUREE_ACCES_JOURS = 90;
export const PREFIXE_SECRET = 'cageot_';
export const LIMITES_PAR_DEFAUT: LimitesAppels = {
	par_seconde: 5,
	par_minute: 100,
	par_jour: 2000
};

async function exigerGestionnaire(ex: Executant, contexte: ContexteEcriture, instant: Date) {
	if (contexte.auteur.type !== 'utilisateur')
		throw new Refus('seule une personne gère les accès de service');
	const droits = await droitsDe(ex, contexte.auteur.id, instant);
	if (!aLeRole(droits, 'bureau', 'administration')) {
		throw new Refus('seuls le bureau et l’administration gèrent les accès de service');
	}
	return droits;
}

export async function creerAccesService(
	ex: Executant,
	contexte: ContexteEcriture,
	demande: { nom: string; role: Role; fermeId?: string; niveau?: number },
	instant = new Date()
) {
	const auteur = await exigerGestionnaire(ex, contexte, instant);
	// Un accès ne reçoit jamais un rôle que son créateur ne pourrait pas donner à une personne (F02-R06).
	if (!peutAttribuer(auteur, demande.role, false)) {
		throw new Refus(`droit insuffisant pour un accès au rôle « ${demande.role} »`);
	}
	if ((demande.role === 'ferme') !== (demande.fermeId !== undefined)) {
		throw new Refus('le rôle « ferme » exige une ferme, et lui seul');
	}
	const niveau = demande.niveau ?? 1;
	if (niveau < 1 || niveau > 3) throw new Refus('niveau 1, 2 ou 3 seulement ; jamais « engager »');
	const secret = PREFIXE_SECRET + nouveauJeton();
	const [cree] = await ex
		.insert(accesService)
		.values({
			nom: demande.nom.trim(),
			responsableId: auteur.utilisateurId,
			role: demande.role,
			fermeId: demande.fermeId ?? null,
			niveau,
			limites: LIMITES_PAR_DEFAUT,
			empreinteSecret: empreinteJeton(secret),
			expireLe: new Date(instant.getTime() + DUREE_ACCES_JOURS * 86_400_000),
			creePar: auteur.utilisateurId,
			modifiePar: auteur.utilisateurId
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'acces_service',
		objetId: cree.id,
		action: 'creation',
		apres: {
			nom: cree.nom,
			role: cree.role,
			ferme_id: cree.fermeId,
			niveau: cree.niveau,
			expire_le: cree.expireLe
		}
	});
	await ex.insert(journalAcces).values({
		utilisateurId: auteur.utilisateurId,
		accesId: cree.id,
		action: 'acces_service',
		resultat: 'cree'
	});
	return { id: cree.id, secret, expireLe: cree.expireLe };
}

export async function changerEtatAccesService(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	etat: 'actif' | 'suspendu' | 'revoque',
	instant = new Date()
) {
	const auteur = await exigerGestionnaire(ex, contexte, instant);
	const [avant] = await ex.select().from(accesService).where(eq(accesService.id, id)).for('update');
	if (!avant) throw new Refus('accès inconnu');
	if (avant.etat === 'revoque')
		throw new Refus('un accès révoqué ne se rouvre pas : en créer un autre');
	await ex
		.update(accesService)
		.set({
			etat,
			modifieLe: instant,
			modifiePar: auteur.utilisateurId,
			version: sql`${accesService.version} + 1`
		})
		.where(eq(accesService.id, id));
	await tracer(ex, contexte, {
		objetType: 'acces_service',
		objetId: id,
		action: etat === 'revoque' ? 'archivage' : 'modification',
		avant: { etat: avant.etat },
		apres: { etat }
	});
	await ex.insert(journalAcces).values({
		utilisateurId: auteur.utilisateurId,
		accesId: id,
		action: 'acces_service',
		resultat: etat
	});
	// Réactiver ou révoquer règle à la source l'alerte d'une suspension automatique (F24-R02, D-067).
	if (etat !== 'suspendu') {
		await fermerAlertesDe(
			ex,
			contexte,
			{ type: 'acces_service', id },
			etat === 'actif' ? 'accès réactivé' : 'accès révoqué',
			auteur.utilisateurId,
			instant
		);
	}
}

/** Les accès de service, pour le bureau et l'administration : jamais leur secret ni son empreinte. */
export async function listerAccesService(ex: Executant) {
	return ex
		.select({
			id: accesService.id,
			nom: accesService.nom,
			role: accesService.role,
			fermeId: accesService.fermeId,
			niveau: accesService.niveau,
			etat: accesService.etat,
			expireLe: accesService.expireLe,
			dernierAppel: accesService.dernierAppel,
			responsable: utilisateur.nomAffiche,
			version: accesService.version
		})
		.from(accesService)
		.innerJoin(utilisateur, eq(utilisateur.id, accesService.responsableId))
		.orderBy(accesService.nom);
}

export interface AccesAuthentifie {
	id: string;
	nom: string;
	niveau: number;
	responsableId: string;
	limites: LimitesAppels;
	droits: Droits;
}

/** Accès valable pour un secret : actif, non expiré, et dont la personne responsable est encore active (F25-R10). */
export async function authentifierAcces(
	ex: Executant,
	secret: string,
	instant = new Date()
): Promise<AccesAuthentifie | null> {
	if (!secret.startsWith(PREFIXE_SECRET)) return null;
	const [ligne] = await ex
		.select({ acces: accesService, etatResponsable: utilisateur.etat })
		.from(accesService)
		.innerJoin(utilisateur, eq(utilisateur.id, accesService.responsableId))
		.where(
			and(eq(accesService.empreinteSecret, empreinteJeton(secret)), eq(accesService.etat, 'actif'))
		);
	if (!ligne || ligne.etatResponsable !== 'actif' || ligne.acces.expireLe <= instant) return null;
	const { acces } = ligne;
	await ex.update(accesService).set({ dernierAppel: instant }).where(eq(accesService.id, acces.id));
	return {
		id: acces.id,
		nom: acces.nom,
		niveau: acces.niveau,
		responsableId: acces.responsableId,
		limites: acces.limites,
		droits: {
			utilisateurId: acces.id,
			roles: [acces.role],
			fermes: acces.fermeId ? [acces.fermeId] : [],
			saisieControle: false
		}
	};
}
