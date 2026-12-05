// Appel d'une action de l'API depuis le téléphone, avec la session de la personne (D-063).
import { HorsLigne, type Appeler } from './envoi';

export const appeler: Appeler = async (nom, parametres, cle) => {
	let reponse: Response;
	try {
		reponse = await fetch(`/api/v1/actions/${nom}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'cle-demande': cle },
			body: JSON.stringify({ parametres }),
			credentials: 'same-origin'
		});
	} catch {
		throw new HorsLigne('pas de réseau');
	}
	let corps: Awaited<ReturnType<Appeler>>['corps'] = {};
	try {
		corps = (await reponse.json()) as typeof corps;
	} catch {
		// Réponse coupée en route : comme une coupure, on réessaiera.
		throw new HorsLigne('réponse incomplète');
	}
	return { statut: reponse.status, corps };
};

/** Lecture (sans clé de demande) ; null si hors ligne ou refusée. */
export async function lire<T>(nom: string, parametres: Record<string, unknown> = {}) {
	try {
		const r = await appeler(nom, parametres, crypto.randomUUID());
		return r.statut === 200 ? (r.corps.resultat as T) : { statut: r.statut };
	} catch {
		return null;
	}
}
