// Réglages datés du lot 14 (LOG-06, F15-R17) : une capacité, une réserve, un coefficient changé vaut à partir
// de sa date ; une tournée se calcule avec les réglages de son jour, sans réécrire le passé (F15-T11).

/** Jour local « AAAA-MM-JJ ». */
export type Jour = string;

const FORME_JOUR = /^(\d{4})-(\d{2})-(\d{2})$/;

export function estJour(texte: string): texte is Jour {
	const m = FORME_JOUR.exec(texte);
	if (!m) return false;
	const date = new Date(`${texte}T12:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === texte;
}

export interface LigneDatee {
	/** À partir de quel jour la ligne vaut. */
	valableDu: Jour;
	/** Ordre d'écriture, pour départager deux lignes du même jour (la dernière l'emporte). */
	ordre: number;
}

/** La ligne en vigueur un jour donné : la plus récente qui vaut déjà ; undefined s'il n'y en a pas. */
export function enVigueur<T extends LigneDatee>(lignes: readonly T[], jour: Jour): T | undefined {
	let retenue: T | undefined;
	for (const ligne of lignes) {
		if (ligne.valableDu > jour) continue;
		if (
			!retenue ||
			ligne.valableDu > retenue.valableDu ||
			(ligne.valableDu === retenue.valableDu && ligne.ordre > retenue.ordre)
		) {
			retenue = ligne;
		}
	}
	return retenue;
}

/** Jour et mois d'une période qui revient chaque année (« du 1er novembre au 31 mars »). */
export interface JourDuMois {
	mois: number;
	jour: number;
}

export function estJourDuMois(j: JourDuMois) {
	if (!Number.isInteger(j.mois) || !Number.isInteger(j.jour) || j.mois < 1 || j.mois > 12)
		return false;
	// Année bissextile de référence : le 29 février est permis.
	const date = new Date(Date.UTC(2028, j.mois - 1, j.jour));
	return date.getUTCMonth() === j.mois - 1 && date.getUTCDate() === j.jour;
}

const cle = (j: JourDuMois) => j.mois * 100 + j.jour;

/** Vrai si le jour tombe dans la période, bornes comprises ; une période peut passer le 31 décembre. */
export function dansLaPeriode(jour: Jour, du: JourDuMois, au: JourDuMois) {
	const [, mois, j] = jour.split('-').map(Number);
	const c = cle({ mois, jour: j });
	return cle(du) <= cle(au) ? c >= cle(du) && c <= cle(au) : c >= cle(du) || c <= cle(au);
}
