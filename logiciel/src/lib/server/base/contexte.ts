// Qui écrit, par quelle voie (M-04) : porté par chaque écriture jusqu'à l'historique.

export type Auteur =
	{ type: 'utilisateur'; id: string } | { type: 'acces'; id: string } | { type: 'systeme' };

export interface ContexteEcriture {
	auteur: Auteur;
	voie: 'ecran' | 'api' | 'assistant' | 'systeme';
	/** Personne qui a confirmé l'action, quand un assistant agit pour elle (F25). */
	confirmePar?: string;
	/** Clé unique de la demande (M-10), si la demande en a une. */
	cleDemande?: string;
}

/** Contexte des opérations lancées par le logiciel lui-même (migrations, reprise, tâches planifiées). */
export const SYSTEME: ContexteEcriture = { auteur: { type: 'systeme' }, voie: 'systeme' };

export function auteurEnColonnes(auteur: Auteur): {
	auteurType: Auteur['type'];
	auteurId: string | null;
} {
	return { auteurType: auteur.type, auteurId: auteur.type === 'systeme' ? null : auteur.id };
}
