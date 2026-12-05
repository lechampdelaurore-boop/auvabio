import { and, eq } from 'drizzle-orm';
import type { Base, Executant } from './connexion';
import { empreinte } from './json-canonique';
import { cleDemande } from './schema';

export class CleDejaUtilisee extends Error {
	constructor() {
		super('cette clé de demande a déjà servi pour une autre demande');
		this.name = 'CleDejaUtilisee';
	}
}

export interface Demande {
	auteurId: string;
	cle: string;
	action: string;
	contenu: unknown;
	/** Heure de la demande (par défaut, celle de la base) : sert à compter les demandes récentes (F25-R19). */
	instant?: Date;
}

export interface Resultat<R> {
	statut: number;
	reponse: R;
}

/**
 * Exécute une demande d'écriture une seule fois (M-10, F25-R06, E-30).
 * Une demande rejouée avec la même clé et le même contenu renvoie la réponse de la première, sans rien refaire.
 * La même clé avec un autre contenu est refusée. Si l'exécution échoue, rien n'est gardé et la demande peut être rejouée.
 */
export async function executerUneFois<R>(
	db: Base,
	demande: Demande,
	executer: (tx: Executant) => Promise<Resultat<R>>
): Promise<Resultat<R> & { rejouee: boolean }> {
	const signature = empreinte({ action: demande.action, contenu: demande.contenu });
	return db.transaction(async (tx) => {
		const inseree = await tx
			.insert(cleDemande)
			.values({
				auteurId: demande.auteurId,
				cle: demande.cle,
				action: demande.action,
				empreinte: signature,
				...(demande.instant ? { instant: demande.instant } : {})
			})
			.onConflictDoNothing()
			.returning({ cle: cleDemande.cle });
		const condition = and(
			eq(cleDemande.auteurId, demande.auteurId),
			eq(cleDemande.cle, demande.cle)
		);
		if (inseree.length === 0) {
			const [existante] = await tx.select().from(cleDemande).where(condition);
			if (!existante || existante.empreinte !== signature || existante.statut === null) {
				throw new CleDejaUtilisee();
			}
			return { statut: existante.statut, reponse: existante.reponse as R, rejouee: true };
		}
		const resultat = await executer(tx);
		await tx
			.update(cleDemande)
			.set({ statut: resultat.statut, reponse: resultat.reponse })
			.where(condition);
		return { ...resultat, rejouee: false };
	});
}
