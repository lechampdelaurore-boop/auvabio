// Cibles d'une ligne de relevé de stock (D-061) : un lot existant par son numéro, ou un lot non prévu.
import { RegleNonRespectee } from '../base/objets';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const NOUVEAU = new RegExp(`^nouveau:(${UUID})(?::(${UUID}))?$`, 'i');
const NUMERO = /^L-\d{2}-\d{5,}$/i;

export type Cible =
	| { genre: 'lot'; numero: string }
	| { genre: 'nouveau'; produitId: string; fermeId: string | null };

export function lireCible(cible: string): Cible {
	const c = cible.trim();
	if (NUMERO.test(c)) return { genre: 'lot', numero: c.toUpperCase() };
	const m = NOUVEAU.exec(c);
	if (m)
		return {
			genre: 'nouveau',
			produitId: m[1].toLowerCase(),
			fermeId: m[2]?.toLowerCase() ?? null
		};
	throw new RegleNonRespectee(
		`« ${c.slice(0, 40)} » : un numéro de lot (L-26-00001) ou un lot non prévu (nouveau:<produit>) est attendu`
	);
}
