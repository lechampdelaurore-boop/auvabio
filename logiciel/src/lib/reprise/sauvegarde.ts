// Lecture du fichier de sauvegarde de Zandoly sans le remonter (REP-03, plan de reprise § 2.1) :
// seules les tables de la liste fermée sont décodées, et seules leurs colonnes de la liste sont gardées.
// Les autres tables (comptes, mots de passe, sessions, jetons…) sont sautées sans être décodées.
import { colonnesDe, LISTE_FERMEE } from './liste-fermee';

export class SauvegardeIllisible extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SauvegardeIllisible';
	}
}

export interface TableExtraite {
	fichier: string;
	entete: string[];
	lignes: string[][];
}

const PAR_TABLE = new Map<string, (typeof LISTE_FERMEE)[number]>(
	LISTE_FERMEE.map((t) => [t.table, t])
);

const ECHAPPEMENTS: Record<string, string> = {
	'0': '\0',
	b: '\b',
	n: '\n',
	r: '\r',
	t: '\t',
	Z: '\x1a'
};

/**
 * Lit les n-uplets « (v, v, …) » d'un morceau d'instruction INSERT. Rend les n-uplets complets et dit
 * si l'instruction est finie (« ; » hors d'une chaîne). Une chaîne ne s'étend jamais sur deux lignes
 * dans une sauvegarde (les retours à la ligne y sont écrits « \n »).
 */
export function lireNUplets(texte: string): { nUplets: (string | null)[][]; fini: boolean } {
	const nUplets: (string | null)[][] = [];
	let i = 0;
	const n = texte.length;
	while (i < n) {
		const c = texte[i];
		if (c === ';') return { nUplets, fini: true };
		if (c !== '(') {
			i++;
			continue;
		}
		i++;
		const valeurs: (string | null)[] = [];
		for (;;) {
			while (i < n && texte[i] === ' ') i++;
			if (i >= n) throw new SauvegardeIllisible('n-uplet coupé en fin de ligne');
			if (texte[i] === "'") {
				i++;
				let v = '';
				for (;;) {
					if (i >= n) throw new SauvegardeIllisible('chaîne coupée en fin de ligne');
					const d = texte[i];
					if (d === '\\') {
						const e = texte[i + 1];
						v += ECHAPPEMENTS[e] ?? e;
						i += 2;
					} else if (d === "'") {
						if (texte[i + 1] === "'") {
							v += "'";
							i += 2;
						} else {
							i++;
							break;
						}
					} else {
						v += d;
						i++;
					}
				}
				valeurs.push(v);
			} else {
				let fin = i;
				while (fin < n && texte[fin] !== ',' && texte[fin] !== ')') fin++;
				const brut = texte.slice(i, fin).trim();
				valeurs.push(brut === 'NULL' ? null : brut);
				i = fin;
			}
			while (i < n && texte[i] === ' ') i++;
			if (texte[i] === ',') {
				i++;
				continue;
			}
			if (texte[i] === ')') {
				i++;
				break;
			}
			throw new SauvegardeIllisible('n-uplet mal formé');
		}
		nUplets.push(valeurs);
	}
	return { nUplets, fini: false };
}

const DEBUT_CREATION = /^CREATE TABLE `([^`]+)` \($/;
const COLONNE = /^\s+`([^`]+)`\s/;
const DEBUT_INSERTION = /^INSERT INTO `([^`]+)` VALUES\s?(.*)$/;

/**
 * Parcourt la sauvegarde ligne par ligne et rend, pour chaque table de la liste fermée, ses lignes
 * réduites aux colonnes de la liste (dans l'ordre de la liste ; NULL devient une case vide).
 */
export async function extraireSauvegarde(
	lignes: AsyncIterable<string> | Iterable<string>
): Promise<{ tables: TableExtraite[]; tablesSautees: number }> {
	const colonnesParTable = new Map<string, string[]>();
	const sorties = new Map<string, TableExtraite & { positions: number[] }>();
	const sautees = new Set<string>();
	let creation: { table: string; colonnes: string[] } | null = null;
	let insertion: { table: string; garder: boolean } | null = null;

	const garder = (table: string, nUplets: (string | null)[][]) => {
		const sortie = sorties.get(table)!;
		const largeur = colonnesParTable.get(table)!.length;
		for (const u of nUplets) {
			if (u.length !== largeur) {
				throw new SauvegardeIllisible(`${table} : ${u.length} valeurs pour ${largeur} colonnes`);
			}
			sortie.lignes.push(sortie.positions.map((p) => u[p] ?? ''));
		}
	};

	for await (const ligne of lignes) {
		if (insertion) {
			if (insertion.garder) {
				const { nUplets, fini } = lireNUplets(ligne);
				garder(insertion.table, nUplets);
				if (fini) insertion = null;
			} else if (ligne.trimEnd().endsWith(');')) {
				insertion = null;
			}
			continue;
		}
		if (creation) {
			const col = COLONNE.exec(ligne);
			if (col) creation.colonnes.push(col[1]);
			else if (ligne.startsWith(')')) {
				colonnesParTable.set(creation.table, creation.colonnes);
				creation = null;
			}
			continue;
		}
		const debutCreation = DEBUT_CREATION.exec(ligne);
		if (debutCreation) {
			creation = { table: debutCreation[1], colonnes: [] };
			continue;
		}
		const debutInsertion = DEBUT_INSERTION.exec(ligne);
		if (!debutInsertion) continue;
		const table = debutInsertion[1];
		const def = PAR_TABLE.get(table);
		if (!def) {
			sautees.add(table);
			insertion = { table, garder: false };
			if (debutInsertion[2].trimEnd().endsWith(');')) insertion = null;
			continue;
		}
		if (!sorties.has(table)) {
			const colonnes = colonnesParTable.get(table);
			if (!colonnes) throw new SauvegardeIllisible(`${table} : structure de la table absente`);
			const manquantes = def.obligatoires.filter((c) => !colonnes.includes(c));
			if (manquantes.length) {
				throw new SauvegardeIllisible(
					`${table} : colonnes obligatoires absentes : ${manquantes.join(', ')}`
				);
			}
			const gardees = colonnesDe(def).filter((c) => colonnes.includes(c));
			sorties.set(table, {
				fichier: def.fichier,
				entete: gardees,
				lignes: [],
				positions: gardees.map((c) => colonnes.indexOf(c))
			});
		}
		insertion = { table, garder: true };
		const { nUplets, fini } = lireNUplets(debutInsertion[2]);
		garder(table, nUplets);
		if (fini) insertion = null;
	}
	if (creation || insertion) throw new SauvegardeIllisible('sauvegarde tronquée');

	// Une table de la liste sans aucune ligne donne quand même son fichier, avec son en-tête.
	for (const def of LISTE_FERMEE) {
		if (sorties.has(def.table)) continue;
		const colonnes = colonnesParTable.get(def.table);
		if (!colonnes) throw new SauvegardeIllisible(`${def.table} : table absente de la sauvegarde`);
		sorties.set(def.table, {
			fichier: def.fichier,
			entete: colonnesDe(def).filter((c) => colonnes.includes(c)),
			lignes: [],
			positions: []
		});
	}
	return {
		tables: LISTE_FERMEE.map((d) => {
			const { fichier, entete, lignes: l } = sorties.get(d.table)!;
			return { fichier, entete, lignes: l };
		}),
		tablesSautees: sautees.size
	};
}
