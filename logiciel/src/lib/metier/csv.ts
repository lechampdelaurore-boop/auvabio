/**
 * Lecture d'un tableau CSV tel qu'un tableur français l'enregistre : séparateur « ; » (ou « , »),
 * guillemets doubles pour un champ qui contient un séparateur ou un retour à la ligne, BOM éventuel.
 */

export class CsvInvalide extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CsvInvalide';
	}
}

/** Toutes les lignes, champ par champ, lignes vides ignorées. */
export function lireCsv(texte: string): string[][] {
	const source = texte.replace(/^\uFEFF/, '');
	const premiereLigne = source.split(/\r?\n/, 1)[0] ?? '';
	const separateur = premiereLigne.includes(';') ? ';' : ',';
	const lignes: string[][] = [];
	let ligne: string[] = [];
	let champ = '';
	let entreGuillemets = false;
	for (let i = 0; i < source.length; i++) {
		const c = source[i];
		if (entreGuillemets) {
			if (c === '"' && source[i + 1] === '"') {
				champ += '"';
				i++;
			} else if (c === '"') {
				entreGuillemets = false;
			} else {
				champ += c;
			}
		} else if (c === '"' && champ === '') {
			entreGuillemets = true;
		} else if (c === separateur) {
			ligne.push(champ);
			champ = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && source[i + 1] === '\n') i++;
			ligne.push(champ);
			if (ligne.some((v) => v.trim() !== '')) lignes.push(ligne);
			ligne = [];
			champ = '';
		} else {
			champ += c;
		}
	}
	if (entreGuillemets) throw new CsvInvalide('guillemet ouvert jamais fermé');
	ligne.push(champ);
	if (ligne.some((v) => v.trim() !== '')) lignes.push(ligne);
	return lignes;
}

/**
 * Lignes lues comme des fiches, d'après la ligne d'en-tête. Refuse une colonne inconnue (pour ne rien
 * perdre en silence) et exige les colonnes obligatoires. Chaque fiche garde son numéro de ligne dans le fichier.
 */
export function lireTableau<C extends string>(
	texte: string,
	colonnes: { obligatoires: readonly C[]; facultatives: readonly C[] }
): { numero: number; valeurs: Partial<Record<C, string>> }[] {
	const [entete, ...corps] = lireCsv(texte);
	if (!entete) throw new CsvInvalide('fichier vide');
	const noms = entete.map((n) => n.trim().toLowerCase());
	const connues = new Set<string>([...colonnes.obligatoires, ...colonnes.facultatives]);
	const inconnues = noms.filter((n) => !connues.has(n));
	if (inconnues.length) throw new CsvInvalide(`colonnes inconnues : ${inconnues.join(', ')}`);
	const manquantes = colonnes.obligatoires.filter((n) => !noms.includes(n));
	if (manquantes.length) throw new CsvInvalide(`colonnes manquantes : ${manquantes.join(', ')}`);
	return corps.map((ligne, i) => ({
		numero: i + 2,
		valeurs: Object.fromEntries(
			noms.map((nom, j) => [nom, (ligne[j] ?? '').trim()]).filter(([, v]) => v !== '')
		) as Partial<Record<C, string>>
	}));
}

/** Un champ entre guillemets s'il contient un séparateur, un guillemet ou un retour à la ligne. */
const champCsv = (v: string) => (/[;"\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);

/**
 * Écriture d'un tableau CSV qu'un tableur français ouvre tel quel : séparateur « ; », fins de ligne CRLF,
 * BOM en tête pour les accents. Relu par lireCsv à l'identique.
 */
export function versCsv(entete: string[], lignes: string[][]): string {
	return '\uFEFF' + [entete, ...lignes].map((l) => l.map(champCsv).join(';')).join('\r\n') + '\r\n';
}
