// Lecture et contrôle des fichiers d'entrée de la reprise (REP-01, REP-02) : un CSV par table de la
// liste fermée ; une colonne hors de la liste, une colonne obligatoire absente, un fichier inconnu ou
// manquant font refuser toute la reprise.
import { CsvInvalide, lireCsv } from '../metier/csv';
import { colonnesDe, FICHIERS_ANNEXES, LISTE_FERMEE, type NomFichier } from './liste-fermee';

export class RepriseRefusee extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RepriseRefusee';
	}
}

/** Une ligne lue : colonne → valeur (texte nettoyé de ses espaces ; une case vide est absente). */
export type Ligne = Record<string, string | undefined>;

export type Tables = Record<NomFichier, Ligne[]> & {
	/** Lignes écartées parce que leur fiche parente n'est pas du type attendu (tables partagées). */
	_autresParents: Partial<Record<NomFichier, number>>;
};

export function lireFichiers(fichiers: Map<string, string>): Tables {
	const attendus = new Set(LISTE_FERMEE.map((t) => `${t.fichier}.csv`));
	const annexes = new Set<string>(FICHIERS_ANNEXES);
	for (const nom of fichiers.keys()) {
		if (!attendus.has(nom) && !annexes.has(nom))
			throw new RepriseRefusee(`fichier inconnu : ${nom}`);
	}
	const tables = { _autresParents: {} } as Tables;
	for (const def of LISTE_FERMEE) {
		const nom = `${def.fichier}.csv`;
		const texte = fichiers.get(nom);
		if (texte === undefined) throw new RepriseRefusee(`fichier absent : ${nom}`);
		let brut: string[][];
		try {
			brut = lireCsv(texte);
		} catch (e) {
			if (e instanceof CsvInvalide) throw new RepriseRefusee(`${nom} : ${e.message}`);
			throw e;
		}
		const [entete, ...corps] = brut;
		if (!entete) throw new RepriseRefusee(`${nom} : fichier vide (il faut au moins l'en-tête)`);
		const noms = entete.map((n) => n.trim());
		const permises = new Set(colonnesDe(def));
		const horsListe = noms.filter((n) => !permises.has(n));
		if (horsListe.length) {
			throw new RepriseRefusee(
				`${nom} : colonne hors de la liste fermée : ${horsListe.join(', ')}`
			);
		}
		const absentes = def.obligatoires.filter((c) => !noms.includes(c));
		if (absentes.length) {
			throw new RepriseRefusee(`${nom} : colonne obligatoire absente : ${absentes.join(', ')}`);
		}
		const lignes: Ligne[] = [];
		let autres = 0;
		for (const valeurs of corps) {
			const ligne: Ligne = {};
			noms.forEach((n, j) => {
				const v = (valeurs[j] ?? '').trim();
				if (v !== '') ligne[n] = v;
			});
			const parent = 'parent' in def ? def.parent : undefined;
			if (parent && ligne.parenttype !== undefined && ligne.parenttype !== parent) {
				autres++;
				continue;
			}
			lignes.push(ligne);
		}
		tables[def.fichier] = lignes;
		if (autres) tables._autresParents[def.fichier] = autres;
	}
	return tables;
}
