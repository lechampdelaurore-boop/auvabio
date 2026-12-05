/**
 * Quantités du Cageot (modèle des données, règle M-05).
 *
 * Les colis sont des nombres entiers ; les poids sont en grammes entiers.
 * Jamais de nombre à virgule flottante dans les calculs.
 * Ce dossier « metier » ne dépend ni des écrans ni de l'hébergeur
 * (cahier des charges, fiche principale § 2.4).
 */

export class QuantiteInvalide extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'QuantiteInvalide';
	}
}

function verifierEntier(valeur: number, nom: string, minimum: number): void {
	if (!Number.isSafeInteger(valeur) || valeur < minimum) {
		throw new QuantiteInvalide(`${nom} doit être un nombre entier supérieur ou égal à ${minimum}.`);
	}
}

/** Écrit un poids en grammes en kilogrammes, à la française (« 3 kg », « 2,5 kg »). */
export function formaterKilos(grammes: number): string {
	verifierEntier(grammes, 'Le poids', 0);
	const entiers = Math.floor(grammes / 1000);
	const reste = grammes % 1000;
	if (reste === 0) return `${entiers} kg`;
	const decimales = String(reste).padStart(3, '0').replace(/0+$/, '');
	return `${entiers},${decimales} kg`;
}

/**
 * Affiche un poids en colis entiers et en reste (F01-T04, scénario S1-03) :
 * 23 000 g d'un produit à 10 000 g par colis → « 2 colis + 3 kg ».
 */
export function formaterQuantite(grammes: number, poidsParColisGrammes: number): string {
	verifierEntier(grammes, 'Le poids', 0);
	verifierEntier(poidsParColisGrammes, 'Le poids par colis', 1);
	const colis = Math.floor(grammes / poidsParColisGrammes);
	const reste = grammes % poidsParColisGrammes;
	const texteColis = `${colis} colis`;
	if (reste === 0) return texteColis;
	if (colis === 0) return formaterKilos(reste);
	return `${texteColis} + ${formaterKilos(reste)}`;
}

/** Lit un poids écrit en kilos (« 4,8 », « 10 », « 0.25 ») en grammes entiers, sans nombre à virgule flottante. */
export function lireKilos(texte: string): number {
	const propre = texte.trim().replace(/\s/g, '');
	const forme = /^(\d{1,6})(?:[.,](\d{1,3}))?$/.exec(propre);
	if (!forme) throw new QuantiteInvalide(`« ${texte} » n’est pas un poids en kilos (ex. : 4,8).`);
	return Number(forme[1]) * 1000 + Number((forme[2] ?? '').padEnd(3, '0'));
}
