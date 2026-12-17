// Fichier de décisions de la reprise (REP-07) : la coordination y tranche chaque cas et peut changer
// une proposition. Un objet ou une décision inconnus, une valeur manquante, une décision en double font
// refuser la reprise : une faute de frappe ne doit jamais passer pour un choix.
import { CsvInvalide, lireCsv, versCsv } from '../metier/csv';
import { RepriseRefusee } from './lecture';

export const DECISIONS_PERMISES = {
	fournisseur: { ferme: 'facultative', ignorer: 'aucune' },
	produit: {
		rattacher: 'obligatoire',
		ignorer: 'aucune',
		caisse: 'obligatoire',
		debouche: 'facultative'
	},
	offre: { debouche: 'obligatoire', ignorer: 'aucune' },
	planification: { ignorer: 'aucune' },
	stock_long: { explique: 'obligatoire', ignorer: 'aucune' },
	entrepot: { zone: 'obligatoire', ignorer: 'aucune' },
	debouche: { code: 'obligatoire' }
} as const satisfies Record<string, Record<string, 'obligatoire' | 'facultative' | 'aucune'>>;

export type ObjetDecision = keyof typeof DECISIONS_PERMISES;

export interface Decision {
	objet: ObjetDecision;
	ref: string;
	decision: string;
	valeur: string;
	note: string;
}

export const ENTETE_DECISIONS = ['objet', 'ref_zandoly', 'decision', 'valeur', 'note'];

/** Décisions indexées par « objet|référence » puis par décision. */
export type Decisions = Map<string, Map<string, Decision>>;

export const cleDecision = (objet: ObjetDecision, ref: string) => `${objet}|${ref}`;

export function lireDecisions(texte: string | undefined): Decisions {
	const decisions: Decisions = new Map();
	if (texte === undefined) return decisions;
	let lignes: string[][];
	try {
		lignes = lireCsv(texte);
	} catch (e) {
		if (e instanceof CsvInvalide) throw new RepriseRefusee(`decisions.csv : ${e.message}`);
		throw e;
	}
	const [entete, ...corps] = lignes;
	const noms = (entete ?? []).map((n) => n.trim());
	if (ENTETE_DECISIONS.some((c, i) => noms[i] !== c) || noms.length !== ENTETE_DECISIONS.length) {
		throw new RepriseRefusee(`decisions.csv : en-tête attendu « ${ENTETE_DECISIONS.join(';')} »`);
	}
	corps.forEach((l, i) => {
		const [objet, ref, decision, valeur, note] = ENTETE_DECISIONS.map((_, j) =>
			(l[j] ?? '').trim()
		);
		const ou = `decisions.csv, ligne ${i + 2}`;
		if (!(objet in DECISIONS_PERMISES))
			throw new RepriseRefusee(`${ou} : objet inconnu « ${objet} »`);
		const permises: Record<string, string> = DECISIONS_PERMISES[objet as ObjetDecision];
		if (!ref) throw new RepriseRefusee(`${ou} : référence Zandoly absente`);
		if (!(decision in permises)) {
			throw new RepriseRefusee(
				`${ou} : décision « ${decision} » inconnue pour ${objet} (permises : ${Object.keys(permises).join(', ')})`
			);
		}
		if (permises[decision] === 'obligatoire' && !valeur) {
			throw new RepriseRefusee(`${ou} : valeur obligatoire pour « ${decision} »`);
		}
		const cle = cleDecision(objet as ObjetDecision, ref);
		const parDecision = decisions.get(cle) ?? new Map<string, Decision>();
		if (parDecision.has(decision)) {
			throw new RepriseRefusee(`${ou} : décision « ${decision} » déjà donnée pour ${objet} ${ref}`);
		}
		if (parDecision.size && (decision === 'ignorer' || parDecision.has('ignorer'))) {
			throw new RepriseRefusee(
				`${ou} : « ignorer » ne va avec aucune autre décision (${objet} ${ref})`
			);
		}
		parDecision.set(decision, { objet: objet as ObjetDecision, ref, decision, valeur, note });
		decisions.set(cle, parDecision);
	});
	return decisions;
}

export const decisionsVersCsv = (lignes: Decision[]) =>
	versCsv(
		ENTETE_DECISIONS,
		lignes.map((d) => [d.objet, d.ref, d.decision, d.valeur, d.note])
	);
