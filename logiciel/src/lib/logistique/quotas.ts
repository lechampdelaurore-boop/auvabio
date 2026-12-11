// Compteur d'appels à l'API de l'outil de vente (F21-R05, F21-R06 ; règle 5 du projet ; D-024, D-105, D-107).
// Jamais plus de 8 appels par seconde ni 30 par minute ; budget du jour (100 avec l'offre Gestion) partagé en
// parts ; arrêt à 90 % du budget, avec une alerte. Un appel refusé ATTEND (seconde, minute) ou S'ARRÊTE
// (budget), jamais ne passe. Ce module ne fait que décider ; l'horloge et le journal sont donnés de l'extérieur.

export const NATURES_APPEL = ['commandes', 'referentiels'] as const;
export type NatureAppel = (typeof NATURES_APPEL)[number];

export interface LimitesAppels {
	parSeconde: number;
	parMinute: number;
	parJour: number;
	/** Arrêt à ce pourcentage du budget du jour (90). */
	arretPourcent: number;
	/** Part réservée à chaque nature, en pourcentage du budget ; le reste est la réserve commune. */
	parts: Record<NatureAppel, number>;
}

/** Offre la plus petite d'OTF (Gestion), tant qu'aucune réponse écrite ne dit autre chose (D-105). */
export const LIMITES_DE_DEPART: LimitesAppels = {
	parSeconde: 8,
	parMinute: 30,
	parJour: 100,
	arretPourcent: 90,
	parts: { commandes: 60, referentiels: 20 }
};

export class LimitesInvalides extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'LimitesInvalides';
	}
}

export function verifierLimites(l: LimitesAppels) {
	const entier = (v: number, min: number, max: number) =>
		Number.isInteger(v) && v >= min && v <= max;
	if (!entier(l.parSeconde, 1, 8))
		throw new LimitesInvalides('par seconde : de 1 à 8 (règle du projet)');
	if (!entier(l.parMinute, 1, 10_000))
		throw new LimitesInvalides('par minute : nombre entier positif');
	if (!entier(l.parJour, 1, 1_000_000))
		throw new LimitesInvalides('par jour : nombre entier positif');
	if (!entier(l.arretPourcent, 1, 100)) throw new LimitesInvalides('arrêt : de 1 à 100 %');
	const parts = NATURES_APPEL.map((n) => l.parts[n]);
	if (!parts.every((p) => entier(p, 0, 100)) || parts.reduce((a, b) => a + b, 0) > 100) {
		throw new LimitesInvalides('parts : des pourcentages dont la somme ne dépasse pas 100');
	}
}

/** Ce que le journal sait des appels passés. */
export interface EtatAppels {
	/** Instants (ms) des appels des 60 dernières secondes. */
	derniereMinute: number[];
	/** Appels du jour, par nature. */
	duJour: Record<NatureAppel, number>;
}

export type Decision =
	| { permis: true }
	| { permis: false; attendreMs: number; raison: 'seconde' | 'minute' }
	| { permis: false; arret: true; raison: 'budget_du_jour' | 'part_epuisee' };

/** Nombre d'appels permis dans la journée avant l'arrêt (90 sur 100). */
export const plafondDuJour = (l: LimitesAppels) => Math.floor((l.parJour * l.arretPourcent) / 100);

/** Part d'une nature : sa part propre plus la réserve commune, sans dépasser le plafond du jour. */
export function plafondDeLaNature(l: LimitesAppels, nature: NatureAppel) {
	const reserve = 100 - NATURES_APPEL.reduce((a, n) => a + l.parts[n], 0);
	return Math.min(plafondDuJour(l), Math.floor((l.parJour * (l.parts[nature] + reserve)) / 100));
}

/** Décide si un appel peut partir maintenant, s'il doit attendre (combien), ou si la journée est finie. */
export function decider(
	l: LimitesAppels,
	etat: EtatAppels,
	nature: NatureAppel,
	maintenant: number
): Decision {
	const total = NATURES_APPEL.reduce((a, n) => a + etat.duJour[n], 0);
	if (total >= plafondDuJour(l)) return { permis: false, arret: true, raison: 'budget_du_jour' };
	// La réserve commune est partagée : une nature ne peut pas prendre ce qui reste aux autres sur leur part.
	const autres = NATURES_APPEL.filter((n) => n !== nature);
	const prisSurLaReserve = autres.reduce(
		(a, n) => a + Math.max(0, etat.duJour[n] - Math.floor((l.parJour * l.parts[n]) / 100)),
		0
	);
	if (etat.duJour[nature] + prisSurLaReserve >= plafondDeLaNature(l, nature)) {
		return { permis: false, arret: true, raison: 'part_epuisee' };
	}
	const minute = etat.derniereMinute.filter((t) => t > maintenant - 60_000).sort((a, b) => a - b);
	if (minute.length >= l.parMinute) {
		return {
			permis: false,
			attendreMs: minute[minute.length - l.parMinute] + 60_000 - maintenant + 1,
			raison: 'minute'
		};
	}
	const seconde = minute.filter((t) => t > maintenant - 1_000);
	if (seconde.length >= l.parSeconde) {
		return {
			permis: false,
			attendreMs: seconde[seconde.length - l.parSeconde] + 1_000 - maintenant + 1,
			raison: 'seconde'
		};
	}
	return { permis: true };
}
