// Propositions à confirmer (F25-R12, R16, R21 ; D-065) : une personne autorisée confirme ou refuse, action par
// action, ce qu'un assistant a proposé. L'action confirmée s'exécute avec les droits de cette personne et reste
// tracée au nom de l'assistant, avec la personne qui a confirmé.
import { apresPropositionRefusee } from '../comptes/vigilance';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { ConflitDeVersion, Doublon, Introuvable, RegleNonRespectee } from '../base/objets';
import { accesService, ETATS_PROPOSITION, proposition, utilisateur } from '../base/schema';
import { Refus } from '../comptes/erreurs';
import type { Appelant, ContexteAction } from './action';
import { trouverAction } from './catalogue';
import { lireParametres, ParametresInvalides } from './parametres';

type Etat = (typeof ETATS_PROPOSITION)[number];
type Proposition = typeof proposition.$inferSelect;

/** L'état tel qu'il se lit à un instant : une proposition restée sans décision au-delà de 24 h a expiré. */
const etatA = (p: Proposition, instant: Date): Etat =>
	p.etat === 'proposee' && p.expireLe <= instant ? 'expiree' : p.etat;

/** Une personne ne décide que des propositions d'actions que ses rôles lui permettent de faire. */
function peutDecider(appelant: Appelant, p: Proposition) {
	const action = trouverAction(p.action);
	return !!action && action.roles.some((r) => appelant.droits.roles.includes(r));
}

/**
 * Propositions visibles : pour un assistant, les siennes ; pour une personne, celles qu'elle peut décider.
 * Chacune avec la description de l'action et le nom de l'assistant.
 */
export async function listerPropositions(
	ex: Executant,
	appelant: Appelant,
	filtre: { etat?: Etat; id?: string },
	instant = new Date()
) {
	const lignes = await ex
		.select({ p: proposition, assistant: accesService.nom })
		.from(proposition)
		.innerJoin(accesService, eq(accesService.id, proposition.accesId))
		.where(
			and(
				appelant.type === 'acces' ? eq(proposition.accesId, appelant.id) : undefined,
				filtre.id ? eq(proposition.id, filtre.id) : undefined,
				// « proposee » et « expiree » se distinguent à la lecture.
				filtre.etat
					? inArray(
							proposition.etat,
							filtre.etat === 'expiree' || filtre.etat === 'proposee'
								? ['proposee', 'expiree']
								: [filtre.etat]
						)
					: undefined
			)
		)
		.orderBy(desc(proposition.proposeeLe))
		.limit(500);
	return lignes
		.filter(({ p }) => appelant.type === 'acces' || peutDecider(appelant, p))
		.map(({ p, assistant }) => {
			const action = trouverAction(p.action);
			return {
				...p,
				etat: etatA(p, instant),
				assistant,
				description: action?.description ?? '',
				niveau: action?.niveau ?? null
			};
		})
		.filter((p) => !filtre.etat || p.etat === filtre.etat);
}

async function lirePourDecider(ex: Executant, appelant: Appelant, id: string, version: number) {
	const [p] = await ex.select().from(proposition).where(eq(proposition.id, id)).for('update');
	if (!p) throw new Introuvable('proposition');
	if (!peutDecider(appelant, p)) {
		throw new Refus(
			'vos rôles ne permettent pas de faire cette action : une autre personne doit décider'
		);
	}
	if (p.version !== version) throw new ConflitDeVersion(p);
	return p;
}

/** Marque une proposition comme décidée (confirmée, refusée ou à refaire), et le trace. */
async function decider(
	ex: Executant,
	contexte: ContexteEcriture,
	p: Proposition,
	changements: { etat: Etat; motif?: string | null; resultat?: unknown },
	par: string,
	instant: Date
) {
	const [apres] = await ex
		.update(proposition)
		.set({
			etat: changements.etat,
			motif: changements.motif ?? null,
			resultat: changements.resultat ?? null,
			decideeLe: instant,
			decideePar: par,
			version: p.version + 1
		})
		.where(eq(proposition.id, p.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'proposition',
		objetId: p.id,
		action: changements.etat === 'confirmee' ? 'validation' : 'refus',
		avant: { etat: p.etat },
		apres: { etat: apres.etat, motif: apres.motif }
	});
	return apres;
}

/**
 * Confirme une proposition (F25-R12) : l'action est rejouée telle qu'elle a été proposée, avec les droits de la
 * personne qui confirme. Si les données ont changé depuis (conflit de version, doublon, règle) ou si l'accès de
 * l'assistant n'est plus actif, rien n'est appliqué : la proposition passe « à refaire » (F25, § 7).
 */
export async function confirmerProposition(ctx: ContexteAction, id: string, version: number) {
	const { ex, appelant, contexte, instant } = ctx;
	const p = await lirePourDecider(ex, appelant, id, version);
	const etat = etatA(p, instant);
	if (etat === 'expiree') {
		throw new RegleNonRespectee(
			'proposition expirée (24 h sans décision) : l’assistant doit la refaire'
		);
	}
	if (etat !== 'proposee')
		throw new RegleNonRespectee(`proposition déjà ${etat.replace('_', ' ')}`);
	const action = trouverAction(p.action);
	if (!action) throw new RegleNonRespectee('action disparue du catalogue');
	const [acces] = await ex
		.select({
			etat: accesService.etat,
			expireLe: accesService.expireLe,
			responsable: utilisateur.etat
		})
		.from(accesService)
		.innerJoin(utilisateur, eq(utilisateur.id, accesService.responsableId))
		.where(eq(accesService.id, p.accesId));
	// Un accès suspendu, révoqué, expiré ou dont la personne responsable est partie ne fait plus rien.
	if (
		!acces ||
		acces.etat !== 'actif' ||
		acces.expireLe <= instant ||
		acces.responsable !== 'actif'
	) {
		return decider(
			ex,
			contexte,
			p,
			{ etat: 'a_refaire', motif: 'l’accès de l’assistant n’est plus actif' },
			appelant.id,
			instant
		);
	}
	// Au nom de l'assistant, confirmé par la personne (F25-R21) ; chaque écriture garde les deux.
	const auNomDe: ContexteEcriture = {
		auteur: { type: 'acces', id: p.accesId },
		voie: 'assistant',
		confirmePar: appelant.id,
		cleDemande: `proposition:${p.id}`
	};
	let resultat: unknown;
	try {
		const parametres = lireParametres(action.parametres, p.parametres);
		// Point de reprise : un refus de l'action n'annule que l'action, pas la décision.
		resultat = await ex.transaction((tx) =>
			action.executer({ ...ctx, ex: tx, contexte: auNomDe, simulation: false }, parametres as never)
		);
	} catch (e) {
		if (
			e instanceof ConflitDeVersion ||
			e instanceof Doublon ||
			e instanceof Introuvable ||
			e instanceof RegleNonRespectee ||
			e instanceof ParametresInvalides
		) {
			return decider(
				ex,
				contexte,
				p,
				{ etat: 'a_refaire', motif: `les données ont changé : ${e.message}`.slice(0, 500) },
				appelant.id,
				instant
			);
		}
		throw e;
	}
	const gardee = JSON.parse(
		JSON.stringify((action.sansSecret ? action.sansSecret(resultat) : resultat) ?? null)
	) as unknown;
	return decider(ex, contexte, p, { etat: 'confirmee', resultat: gardee }, appelant.id, instant);
}

/** Refuse une proposition, avec un motif (F25-R12) : rien ne change (F25-T04). */
export async function refuserProposition(
	ctx: ContexteAction,
	id: string,
	version: number,
	motif: string
) {
	const { ex, appelant, contexte, instant } = ctx;
	const propre = motif.trim();
	if (!propre) throw new RegleNonRespectee('un motif est obligatoire');
	const p = await lirePourDecider(ex, appelant, id, version);
	const etat = etatA(p, instant);
	if (etat !== 'proposee')
		throw new RegleNonRespectee(`proposition déjà ${etat.replace('_', ' ')}`);
	const decidee = await decider(
		ex,
		contexte,
		p,
		{ etat: 'refusee', motif: propre },
		appelant.id,
		instant
	);
	// Vigilance (F25-R19) : trop de propositions refusées en 24 heures suspendent l'assistant.
	await apresPropositionRefusee(ex, p.accesId, instant);
	return decidee;
}
