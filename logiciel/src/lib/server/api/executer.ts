// Exécution d'une action de l'API : droits, niveau, limites, paramètres, simulation, clé de demande, trace des refus.
import type { Base } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { CleDejaUtilisee, executerUneFois } from '../base/demandes';
import { journalAcces, proposition } from '../base/schema';
import { tracer } from '../base/historique';
import { Refus } from '../comptes/erreurs';
import { ConflitDeVersion, Doublon, Introuvable, RegleNonRespectee } from '../base/objets';
import type { Appelant, DefinitionAction } from './action';
import { ACTIONS_DE_RETRAIT, trouverAction } from './catalogue';
import { appelPermis, quotaDuJourAtteint } from './limites';
import { apresRefus, avantEcriture, suspendreAutomatiquement } from '../comptes/vigilance';
import { lireParametres, ParametresInvalides } from './parametres';
import type { LimitesAppels } from '../base/schema';

export interface Demande {
	parametres?: unknown;
	simulation?: boolean;
	cleDemande?: string;
	/** Pourquoi un assistant propose l'action (F25-R12) : gardé comme une donnée, jamais comme une consigne. */
	raison?: string;
}

export interface Reponse {
	statut: number;
	corps: Record<string, unknown>;
}

const erreur = (statut: number, code: string, message: string): Reponse => ({
	statut,
	corps: { erreur: { code, message } }
});

class FinDeSimulation extends Error {
	constructor(readonly resultat: unknown) {
		super('simulation');
	}
}

/** Une proposition non confirmée dans ce délai expire (F25, § 7). */
export const DUREE_PROPOSITION_MS = 24 * 3_600_000;

/** Une action de niveau 3 demandée par un assistant devient une proposition à confirmer (F25-R12, R27). */
export const devientProposition = (action: DefinitionAction, appelant: Appelant) =>
	appelant.type === 'acces' && action.ecriture && action.niveau === 3;

async function tracerRefus(
	db: Base,
	appelant: Appelant,
	action: string,
	motif: string,
	instant: Date,
	vigilance = true
) {
	await db.insert(journalAcces).values({
		utilisateurId: appelant.type === 'utilisateur' ? appelant.id : null,
		accesId: appelant.type === 'acces' ? appelant.id : null,
		action: 'refus_action',
		resultat: `${action} : ${motif}`.slice(0, 300),
		instant
	});
	// Vigilance (F25-R19) : un assistant refusé trop souvent, ou qui demande tout exporter, est suspendu.
	if (vigilance && appelant.type === 'acces') await apresRefus(db, appelant.id, action, instant);
}

function verifierDroit(action: DefinitionAction, appelant: Appelant): string | null {
	if (!action.roles.some((role) => appelant.droits.roles.includes(role))) {
		return 'rôle sans droit sur cette action';
	}
	if (appelant.type === 'acces') {
		if (action.personnesSeulement) {
			return 'action réservée à une personne : un assistant ne confirme ni ne refuse (F25-R16)';
		}
		if (action.niveau === 4)
			return 'action à fort enjeu : à faire par une personne, dans l’écran (F25-R13)';
		if (action.niveau > appelant.niveau)
			return `niveau ${action.niveau} exigé, accès de niveau ${appelant.niveau}`;
	}
	return null;
}

export async function executerAction(
	db: Base,
	appelant: Appelant & { limites?: LimitesAppels },
	nom: string,
	demande: Demande,
	instant = new Date()
): Promise<Reponse> {
	const action = trouverAction(nom);
	if (!action) return erreur(404, 'action_inconnue', `action inconnue : ${nom}`);

	if (
		appelant.type === 'acces' &&
		!appelPermis(
			appelant.id,
			appelant.limites ?? { par_seconde: 5, par_minute: 100, par_jour: 2000 },
			instant.getTime()
		)
	) {
		const limites = appelant.limites ?? { par_seconde: 5, par_minute: 100, par_jour: 2000 };
		if (quotaDuJourAtteint(appelant.id, limites, instant.getTime())) {
			// Volume inhabituel (F25-R19) : le quota du jour atteint suspend l'accès.
			await suspendreAutomatiquement(
				db,
				appelant.id,
				{
					type: 'volume_inhabituel',
					message: `quota du jour atteint (${limites.par_jour} appels)`,
					details: { par_jour: limites.par_jour }
				},
				instant
			);
		}
		return erreur(429, 'trop_d_appels', 'limite d’appels atteinte : réessayer plus tard');
	}

	const motif = verifierDroit(action, appelant);
	if (motif) {
		await tracerRefus(db, appelant, nom, motif, instant);
		return erreur(403, 'refus', motif);
	}

	let parametres;
	try {
		parametres = lireParametres(action.parametres, demande.parametres);
	} catch (e) {
		if (e instanceof ParametresInvalides) return erreur(400, 'parametres_invalides', e.message);
		throw e;
	}

	const simulation = action.ecriture && demande.simulation === true;
	const contexte: ContexteEcriture = {
		auteur: { type: appelant.type, id: appelant.id },
		voie: appelant.type === 'acces' ? 'assistant' : 'ecran',
		cleDemande: demande.cleDemande
	};

	try {
		if (!action.ecriture) {
			const resultat = await action.executer(
				{ ex: db, base: db, appelant, contexte, instant, simulation: false },
				parametres
			);
			return { statut: 200, corps: { resultat } };
		}
		const simuler = async () => {
			// Tout se fait dans une transaction annulée à la fin : rien n'est enregistré (F25-R25).
			try {
				await db.transaction(async (tx) => {
					const resultat = await action.executer(
						{ ex: tx, base: db, appelant, contexte, instant, simulation: true },
						parametres
					);
					throw new FinDeSimulation(resultat);
				});
			} catch (e) {
				if (e instanceof FinDeSimulation) {
					return action.sansSecret ? action.sansSecret(e.resultat) : e.resultat;
				}
				throw e;
			}
		};
		if (simulation) return { statut: 200, corps: { simulation: true, resultat: await simuler() } };
		const cle = demande.cleDemande ?? '';
		if (cle.length < 8 || cle.length > 200) {
			return erreur(
				400,
				'cle_demande_manquante',
				'toute écriture exige un en-tête « cle-demande » de 8 à 200 caractères (M-10)'
			);
		}
		if (appelant.type === 'acces') {
			// Vigilance (F25-R19) : hors des heures habituelles, ou un retrait de trop dans l'heure.
			const arret = await avantEcriture(db, appelant.id, action, ACTIONS_DE_RETRAIT, instant);
			if (arret) {
				await tracerRefus(db, appelant, nom, arret, instant, false);
				return erreur(403, 'acces_suspendu', arret);
			}
		}
		if (devientProposition(action, appelant)) {
			// L'assistant n'exécute pas : il propose, avec l'effet tiré de la simulation (F25-R12, R25).
			const effet = JSON.parse(JSON.stringify((await simuler()) ?? null)) as unknown;
			const raison = demande.raison?.trim().slice(0, 1000) || null;
			const fait = await executerUneFois(
				db,
				{ auteurId: appelant.id, cle, action: nom, contenu: { parametres, raison }, instant },
				async (tx) => {
					const [cree] = await tx
						.insert(proposition)
						.values({
							accesId: appelant.id,
							action: nom,
							parametres: JSON.parse(JSON.stringify(parametres)) as unknown,
							raison,
							simulation: effet,
							proposeeLe: instant,
							expireLe: new Date(instant.getTime() + DUREE_PROPOSITION_MS)
						})
						.returning();
					await tracer(tx, contexte, {
						objetType: 'proposition',
						objetId: cree.id,
						action: 'creation',
						apres: { action: nom, parametres: cree.parametres, raison }
					});
					return {
						statut: 202,
						reponse: JSON.parse(
							JSON.stringify({
								proposition: {
									id: cree.id,
									action: nom,
									etat: cree.etat,
									expire_le: cree.expireLe
								},
								message:
									'Proposition enregistrée : une personne autorisée doit la confirmer dans l’écran « Propositions à confirmer ».',
								effet_attendu: effet
							})
						) as unknown
					};
				}
			);
			return {
				statut: fait.statut,
				corps: {
					...(fait.reponse as Record<string, unknown>),
					...(fait.rejouee ? { rejouee: true } : {})
				}
			};
		}
		let reponseComplete: unknown;
		const fait = await executerUneFois(
			db,
			{ auteurId: appelant.id, cle, action: nom, contenu: parametres, instant },
			async (tx) => {
				reponseComplete = await action.executer(
					{ ex: tx, base: db, appelant, contexte, instant, simulation: false },
					parametres
				);
				// Seule la réponse sans secret est gardée pour un rejeu.
				return {
					statut: 200,
					reponse: action.sansSecret ? action.sansSecret(reponseComplete) : reponseComplete
				};
			}
		);
		return {
			statut: fait.statut,
			corps: fait.rejouee
				? { resultat: fait.reponse, rejouee: true }
				: { resultat: reponseComplete }
		};
	} catch (e) {
		const reponse = await traduireErreur(db, appelant, nom, e, instant);
		if (reponse) return reponse;
		throw e;
	}
}

/** Traduit un refus métier en réponse claire ; null pour une erreur imprévue. */
export async function traduireErreur(
	db: Base,
	appelant: Appelant,
	nom: string,
	e: unknown,
	instant = new Date()
): Promise<Reponse | null> {
	if (e instanceof Refus) {
		await tracerRefus(db, appelant, nom, e.message, instant);
		return erreur(403, 'refus', e.message);
	}
	if (e instanceof CleDejaUtilisee) return erreur(409, 'cle_deja_utilisee', e.message);
	if (e instanceof ConflitDeVersion) {
		return {
			statut: 409,
			corps: { erreur: { code: 'conflit', message: e.message, actuelle: e.actuelle } }
		};
	}
	if (e instanceof Doublon) {
		return {
			statut: 409,
			corps: { erreur: { code: 'doublon', message: e.message, existant: e.existant ?? null } }
		};
	}
	if (e instanceof Introuvable) return erreur(404, 'introuvable', e.message);
	if (e instanceof RegleNonRespectee) return erreur(422, 'regle', e.message);
	return null;
}
