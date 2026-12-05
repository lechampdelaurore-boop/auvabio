// Vigilance sur les assistants (F25-R19, F25-T06, T14 ; E3.5 ; D-067) : un accès de service qui se conduit de
// façon anormale est suspendu tout seul, et l'administration (puis le bureau, en suppléant) en est alertée.
// Les seuils sont des réglages « securite.vigilance », réservés au bureau et à l'administration.
import { and, count, eq, gt, inArray, isNotNull, lte, sql } from 'drizzle-orm';
import type { Base, Executant } from '../base/connexion';
import { SYSTEME } from '../base/contexte';
import { tracer } from '../base/historique';
import { lireReglage } from '../base/reglages';
import { accesService, alerte, cleDemande, journalAcces, proposition } from '../base/schema';

export interface Seuils {
	/** Actions qui retirent, annulent ou désactivent, faites ou proposées en une heure (au-delà : suspension). */
	retraits_par_heure: number;
	/** Refus (hors rôle, hors niveau, hors périmètre) en une heure. */
	refus_par_heure: number;
	/** Propositions refusées par des personnes en 24 heures. */
	propositions_refusees_par_jour: number;
	/** Heures habituelles des écritures, à Paris (« 06:00 » à « 21:00 ») ; absentes : pas de contrôle. */
	heures_habituelles: { de: string; a: string } | null;
}

/** Seuils proposés (F25-R19 : 20 suppressions en une heure) ; les autres sont des choix de départ, réglables. */
export const SEUILS_PAR_DEFAUT: Seuils = {
	retraits_par_heure: 20,
	refus_par_heure: 10,
	propositions_refusees_par_jour: 5,
	heures_habituelles: null
};

const HEURE = 3_600_000;
const FORME_HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function seuilsDeVigilance(ex: Executant, instant: Date): Promise<Seuils> {
	const v = (await lireReglage(ex, 'securite.vigilance', instant)) as Partial<Seuils> | undefined;
	const entier = (x: unknown, defaut: number) =>
		typeof x === 'number' && Number.isInteger(x) && x > 0 ? x : defaut;
	const heures = v?.heures_habituelles;
	return {
		retraits_par_heure: entier(v?.retraits_par_heure, SEUILS_PAR_DEFAUT.retraits_par_heure),
		refus_par_heure: entier(v?.refus_par_heure, SEUILS_PAR_DEFAUT.refus_par_heure),
		propositions_refusees_par_jour: entier(
			v?.propositions_refusees_par_jour,
			SEUILS_PAR_DEFAUT.propositions_refusees_par_jour
		),
		heures_habituelles:
			heures && FORME_HEURE.test(heures.de) && FORME_HEURE.test(heures.a) ? heures : null
	};
}

/**
 * Début de la fenêtre de comptage : la durée voulue avant l'instant, mais jamais avant le dernier changement
 * d'état de l'accès (une réactivation remet les compteurs à zéro).
 */
async function debutFenetre(ex: Executant, accesId: string, instant: Date, duree: number) {
	const [a] = await ex
		.select({ modifieLe: accesService.modifieLe })
		.from(accesService)
		.where(eq(accesService.id, accesId));
	const depuis = instant.getTime() - duree;
	return new Date(Math.max(depuis, a && a.modifieLe <= instant ? a.modifieLe.getTime() : depuis));
}

const heureDeParis = (instant: Date) =>
	new Intl.DateTimeFormat('fr-FR', {
		timeZone: 'Europe/Paris',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(instant);

/** Vrai si l'instant tombe dans les heures habituelles (une plage peut passer minuit). */
export function dansLesHeures(instant: Date, heures: { de: string; a: string }) {
	const h = heureDeParis(instant);
	return heures.de <= heures.a ? h >= heures.de && h < heures.a : h >= heures.de || h < heures.a;
}

/**
 * Suspend l'accès et alerte l'administration (suppléant : le bureau). Sans effet si l'accès n'est plus actif.
 * Renvoie vrai si l'accès vient d'être suspendu.
 */
export async function suspendreAutomatiquement(
	db: Executant,
	accesId: string,
	motif: { type: string; message: string; details?: Record<string, unknown> },
	instant: Date
): Promise<boolean> {
	return db.transaction(async (tx) => {
		const [acces] = await tx
			.select()
			.from(accesService)
			.where(eq(accesService.id, accesId))
			.for('update');
		if (acces?.etat !== 'actif') return false;
		await tx
			.update(accesService)
			.set({
				etat: 'suspendu',
				modifieLe: instant,
				modifiePar: null,
				version: sql`${accesService.version} + 1`
			})
			.where(eq(accesService.id, accesId));
		await tracer(tx, SYSTEME, {
			objetType: 'acces_service',
			objetId: accesId,
			action: 'modification',
			avant: { etat: 'actif' },
			apres: { etat: 'suspendu', motif: motif.message }
		});
		await tx.insert(journalAcces).values({
			utilisateurId: null,
			accesId,
			action: 'acces_service',
			resultat: `suspendu automatiquement : ${motif.type}`,
			instant
		});
		await tx.insert(alerte).values({
			type: 'assistant_suspendu',
			message: `Accès « ${acces.nom} » suspendu automatiquement : ${motif.message}`.slice(0, 500),
			objetType: 'acces_service',
			objetId: accesId,
			details: {
				motif: motif.type,
				assistant: acces.nom,
				role: acces.role,
				responsable_id: acces.responsableId,
				...motif.details
			},
			destinataire: 'administration',
			suppleant: 'bureau',
			creeeLe: instant
		});
		return true;
	});
}

/** Après un refus fait à un accès : une tentative d'export complet, ou trop de refus en une heure, le suspend. */
export async function apresRefus(db: Base, accesId: string, action: string, instant: Date) {
	if (action === 'export.complet') {
		await suspendreAutomatiquement(
			db,
			accesId,
			{
				type: 'export_massif',
				message: 'demande d’export de toutes les données',
				details: { action }
			},
			instant
		);
		return;
	}
	const seuils = await seuilsDeVigilance(db, instant);
	const [{ n }] = await db
		.select({ n: count() })
		.from(journalAcces)
		.where(
			and(
				eq(journalAcces.accesId, accesId),
				eq(journalAcces.action, 'refus_action'),
				gt(journalAcces.instant, await debutFenetre(db, accesId, instant, HEURE)),
				lte(journalAcces.instant, instant)
			)
		);
	if (n >= seuils.refus_par_heure) {
		await suspendreAutomatiquement(
			db,
			accesId,
			{
				type: 'refus_repetes',
				message: `${n} refus en une heure (seuil : ${seuils.refus_par_heure}), dernier sur « ${action} »`,
				details: { refus: n, seuil: seuils.refus_par_heure, action }
			},
			instant
		);
	}
}

/**
 * Avant une écriture (faite ou proposée) par un accès : hors des heures habituelles, ou un retrait de trop dans
 * l'heure, l'accès est suspendu et l'écriture refusée. Renvoie le motif du refus, ou null.
 */
export async function avantEcriture(
	db: Base,
	accesId: string,
	action: { nom: string; retrait?: boolean },
	retraits: readonly string[],
	instant: Date
): Promise<string | null> {
	const seuils = await seuilsDeVigilance(db, instant);
	if (seuils.heures_habituelles && !dansLesHeures(instant, seuils.heures_habituelles)) {
		const { de, a } = seuils.heures_habituelles;
		await suspendreAutomatiquement(
			db,
			accesId,
			{
				type: 'hors_heures',
				message: `écriture « ${action.nom} » à ${heureDeParis(instant)}, hors des heures habituelles (${de}-${a})`,
				details: { action: action.nom, heure: heureDeParis(instant), de, a }
			},
			instant
		);
		return 'écriture hors des heures habituelles : accès suspendu, l’administration est alertée';
	}
	if (!action.retrait) return null;
	const [{ n }] = await db
		.select({ n: count() })
		.from(cleDemande)
		.where(
			and(
				eq(cleDemande.auteurId, accesId),
				inArray(cleDemande.action, [...retraits]),
				isNotNull(cleDemande.statut),
				gt(cleDemande.instant, await debutFenetre(db, accesId, instant, HEURE)),
				lte(cleDemande.instant, instant)
			)
		);
	if (n >= seuils.retraits_par_heure) {
		await suspendreAutomatiquement(
			db,
			accesId,
			{
				type: 'serie_de_retraits',
				message: `${n + 1}e retrait, annulation ou désactivation en une heure (seuil : ${seuils.retraits_par_heure})`,
				details: { retraits: n + 1, seuil: seuils.retraits_par_heure, action: action.nom }
			},
			instant
		);
		return 'trop de retraits en une heure : accès suspendu, l’administration est alertée';
	}
	return null;
}

/** Après le refus d'une proposition par une personne (dans sa transaction) : trop de refus en 24 heures
 *  suspendent l'accès. */
export async function apresPropositionRefusee(db: Executant, accesId: string, instant: Date) {
	const seuils = await seuilsDeVigilance(db, instant);
	const [{ n }] = await db
		.select({ n: count() })
		.from(proposition)
		.where(
			and(
				eq(proposition.accesId, accesId),
				eq(proposition.etat, 'refusee'),
				gt(proposition.decideeLe, await debutFenetre(db, accesId, instant, 24 * HEURE)),
				lte(proposition.decideeLe, instant)
			)
		);
	if (n >= seuils.propositions_refusees_par_jour) {
		await suspendreAutomatiquement(
			db,
			accesId,
			{
				type: 'propositions_refusees',
				message: `${n} propositions refusées en 24 heures (seuil : ${seuils.propositions_refusees_par_jour})`,
				details: { refusees: n, seuil: seuils.propositions_refusees_par_jour }
			},
			instant
		);
	}
}
