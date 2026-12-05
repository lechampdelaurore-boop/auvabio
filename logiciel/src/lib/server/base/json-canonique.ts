import { createHash } from 'node:crypto';

/** JSON aux clés triées : deux contenus égaux donnent toujours le même texte. */
export function jsonCanonique(valeur: unknown): string {
	if (valeur === null || typeof valeur !== 'object') {
		return JSON.stringify(valeur) ?? 'null';
	}
	if (Array.isArray(valeur)) {
		return `[${valeur.map((element) => jsonCanonique(element)).join(',')}]`;
	}
	const objet = valeur as Record<string, unknown>;
	const cles = Object.keys(objet)
		.filter((cle) => objet[cle] !== undefined)
		.sort();
	return `{${cles.map((cle) => `${JSON.stringify(cle)}:${jsonCanonique(objet[cle])}`).join(',')}}`;
}

export function empreinte(valeur: unknown): string {
	return createHash('sha256').update(jsonCanonique(valeur)).digest('hex');
}
