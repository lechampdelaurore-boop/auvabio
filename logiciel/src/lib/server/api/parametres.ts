// Paramètres des actions : décrits une fois, servent à la fois à vérifier les demandes et à documenter le catalogue (F25-R02).

const FORME_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Commun {
	description: string;
	obligatoire?: boolean;
}
export type Champ =
	| (Commun & { type: 'texte'; longueurMax?: number })
	| (Commun & { type: 'uuid' })
	| (Commun & { type: 'entier'; min?: number; max?: number })
	| (Commun & { type: 'booleen' })
	| (Commun & { type: 'instant' })
	| (Commun & { type: 'json' })
	| (Commun & { type: 'liste'; valeurs: readonly string[] });

export type Schema = Record<string, Champ>;

type ValeurDe<C extends Champ> = C extends { type: 'texte' | 'uuid' }
	? string
	: C extends { type: 'entier' }
		? number
		: C extends { type: 'booleen' }
			? boolean
			: C extends { type: 'instant' }
				? Date
				: C extends { type: 'liste'; valeurs: readonly (infer V)[] }
					? V
					: unknown;

export type Parametres<S extends Schema> = {
	[K in keyof S]: S[K] extends { obligatoire: true } ? ValeurDe<S[K]> : ValeurDe<S[K]> | undefined;
};

export class ParametresInvalides extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ParametresInvalides';
	}
}

function lireChamp(nom: string, champ: Champ, valeur: unknown): unknown {
	const refus = (attendu: string) => new ParametresInvalides(`« ${nom} » : ${attendu} attendu`);
	switch (champ.type) {
		case 'texte': {
			if (typeof valeur !== 'string' || valeur.trim() === '') throw refus('un texte non vide');
			if (valeur.length > (champ.longueurMax ?? 500))
				throw refus(`un texte de ${champ.longueurMax ?? 500} caractères au plus`);
			return valeur;
		}
		case 'uuid':
			if (typeof valeur !== 'string' || !FORME_UUID.test(valeur))
				throw refus('un identifiant (UUID)');
			return valeur.toLowerCase();
		case 'entier':
			if (typeof valeur !== 'number' || !Number.isSafeInteger(valeur))
				throw refus('un nombre entier');
			if (
				(champ.min !== undefined && valeur < champ.min) ||
				(champ.max !== undefined && valeur > champ.max)
			) {
				throw refus(`un entier entre ${champ.min ?? '…'} et ${champ.max ?? '…'}`);
			}
			return valeur;
		case 'booleen':
			if (typeof valeur !== 'boolean') throw refus('vrai ou faux');
			return valeur;
		case 'instant': {
			const date = typeof valeur === 'string' ? new Date(valeur) : null;
			if (!date || Number.isNaN(date.getTime())) throw refus('une date et heure ISO 8601');
			return date;
		}
		case 'liste':
			if (typeof valeur !== 'string' || !champ.valeurs.includes(valeur)) {
				throw refus(`une valeur parmi ${champ.valeurs.join(', ')}`);
			}
			return valeur;
		case 'json':
			return valeur;
	}
}

export function lireParametres<S extends Schema>(schema: S, entree: unknown): Parametres<S> {
	if (
		entree !== undefined &&
		(entree === null || typeof entree !== 'object' || Array.isArray(entree))
	) {
		throw new ParametresInvalides('« parametres » doit être un objet');
	}
	const brut = (entree ?? {}) as Record<string, unknown>;
	const inconnus = Object.keys(brut).filter((cle) => !(cle in schema));
	if (inconnus.length) throw new ParametresInvalides(`paramètre inconnu : ${inconnus.join(', ')}`);
	const sortie: Record<string, unknown> = {};
	for (const [nom, champ] of Object.entries(schema)) {
		if (brut[nom] === undefined || brut[nom] === null) {
			if (champ.obligatoire) throw new ParametresInvalides(`« ${nom} » est obligatoire`);
			continue;
		}
		sortie[nom] = lireChamp(nom, champ, brut[nom]);
	}
	return sortie as Parametres<S>;
}
