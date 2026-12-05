// Exécution d'une action de l'API : droits, niveau, limites, paramètres, simulation, clé de demande, trace des refus.
import type { Base } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { CleDejaUtilisee, executerUneFois } from '../base/demandes';
import { journalAcces } from '../base/schema';
import { Refus } from '../comptes/erreurs';
import { ConflitDeVersion, Doublon, Introuvable, RegleNonRespectee } from '../base/objets';
import type { Appelant, DefinitionAction } from './action';
import { trouverAction } from './catalogue';
import { appelPermis } from './limites';
import { lireParametres, ParametresInvalides } from './parametres';
import type { LimitesAppels } from '../base/schema';

export interface Demande {
	parametres?: unknown;
	simulation?: boolean;
	cleDemande?: string;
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

/** Niveau maximal qu'un accès de service peut atteindre tant que les propositions à confirmer (F25-R12) n'existent pas. */
export const NIVEAU_MAX_SANS_CONFIRMATION = 2;

async function tracerRefus(db: Base, appelant: Appelant, action: string, motif: string) {
	await db.insert(journalAcces).values({
		utilisateurId: appelant.type === 'utilisateur' ? appelant.id : null,
		accesId: appelant.type === 'acces' ? appelant.id : null,
		action: 'refus_action',
		resultat: `${action} : ${motif}`.slice(0, 300)
	});
}

function verifierDroit(action: DefinitionAction, appelant: Appelant): string | null {
	if (!action.roles.some((role) => appelant.droits.roles.includes(role))) {
		return 'rôle sans droit sur cette action';
	}
	if (appelant.type === 'acces') {
		if (action.niveau === 4)
			return 'action à fort enjeu : à faire par une personne, dans l’écran (F25-R13)';
		if (action.niveau > appelant.niveau)
			return `niveau ${action.niveau} exigé, accès de niveau ${appelant.niveau}`;
		if (action.niveau > NIVEAU_MAX_SANS_CONFIRMATION) {
			return 'action à faire confirmer par une personne : propositions pas encore disponibles (F25-R12)';
		}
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
		return erreur(429, 'trop_d_appels', 'limite d’appels atteinte : réessayer plus tard');
	}

	const motif = verifierDroit(action, appelant);
	if (motif) {
		await tracerRefus(db, appelant, nom, motif);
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
		if (simulation) {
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
					const resultat = action.sansSecret ? action.sansSecret(e.resultat) : e.resultat;
					return { statut: 200, corps: { simulation: true, resultat } };
				}
				throw e;
			}
		}
		const cle = demande.cleDemande ?? '';
		if (cle.length < 8 || cle.length > 200) {
			return erreur(
				400,
				'cle_demande_manquante',
				'toute écriture exige un en-tête « cle-demande » de 8 à 200 caractères (M-10)'
			);
		}
		let reponseComplete: unknown;
		const fait = await executerUneFois(
			db,
			{ auteurId: appelant.id, cle, action: nom, contenu: parametres },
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
		if (e instanceof Refus) {
			await tracerRefus(db, appelant, nom, e.message);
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
		throw e;
	}
}
