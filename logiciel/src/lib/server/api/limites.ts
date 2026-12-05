// Limites d'appels par accès de service (F25-R18), comptées dans la mémoire du serveur.
// Suffisant pour un seul serveur ; à revoir si l'on en fait tourner plusieurs.
import type { LimitesAppels } from '../base/schema';

const appels = new Map<string, number[]>();
const JOUR = 86_400_000;

/** Enregistre un appel ; renvoie false si une limite est atteinte (l'appel n'est alors pas compté). */
export function appelPermis(cle: string, limites: LimitesAppels, maintenant = Date.now()): boolean {
	const recents = (appels.get(cle) ?? []).filter((t) => maintenant - t < JOUR);
	const depuis = (duree: number) => recents.filter((t) => maintenant - t < duree).length;
	if (
		depuis(1000) >= limites.par_seconde ||
		depuis(60_000) >= limites.par_minute ||
		recents.length >= limites.par_jour
	) {
		appels.set(cle, recents);
		return false;
	}
	recents.push(maintenant);
	appels.set(cle, recents);
	return true;
}

/** Vrai si le quota du jour est atteint (volume inhabituel, F25-R19), et non une simple rafale. */
export function quotaDuJourAtteint(cle: string, limites: LimitesAppels, maintenant = Date.now()) {
	return (appels.get(cle) ?? []).filter((t) => maintenant - t < JOUR).length >= limites.par_jour;
}

export function oublierAppels() {
	appels.clear();
}
