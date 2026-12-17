// Empreinte du dossier (REP-04) et rapport de la reprise (REP-11). Le rapport contient les références et
// les noms lus dans la source : il s'écrit dans le dossier de la reprise, hors dépôt, jamais à la console.
import { createHash } from 'node:crypto';
import { FICHIERS_ANNEXES } from './liste-fermee';
import type { PlanReprise, Totaux } from './simulation';

/** Empreinte des fichiers d'entrée et du fichier de décisions (les rapports n'y entrent pas). */
export function empreinteDossier(fichiers: Map<string, string>): string {
	const h = createHash('sha256');
	const exclus = new Set<string>(FICHIERS_ANNEXES.filter((f) => f !== 'decisions.csv'));
	for (const nom of [...fichiers.keys()].filter((n) => !exclus.has(n)).sort()) {
		h.update(`${nom}\n${createHash('sha256').update(fichiers.get(nom)!).digest('hex')}\n`);
	}
	return h.digest('hex');
}

export type Verdict = 'cas sans décision' | 'écart nul ou expliqué' | 'écarts' | 'simulation';

export interface Ecart {
	controle: string;
	attendu: unknown;
	obtenu: unknown;
}

export interface Rapport {
	mode: 'simulation' | 'ecriture';
	empreinte: string;
	verdict: Verdict;
	bilans: PlanReprise['bilans'];
	attendus: Totaux;
	obtenus?: Totaux;
	ecarts: Ecart[];
	casOuverts: number;
	/** Parmi les cas ouverts, ceux qui attendent la décision sur un autre cas (leur fournisseur). */
	casEnAttente: number;
	casTranches: number;
	cas: PlanReprise['cas'];
	propositions: number;
	ignorees: PlanReprise['ignorees'];
	differences: { objet: string; ref: string; champ: string; avant: unknown; source: unknown }[];
	creations?: Record<string, number>;
}

/** Compare deux jeux de totaux, clé par clé ; rend la liste des écarts (vide : concordance). */
export function comparerTotaux(attendus: Totaux, obtenus: Totaux): Ecart[] {
	const ecarts: Ecart[] = [];
	const comparer = (nom: string, a: unknown, o: unknown) => {
		if (JSON.stringify(a) !== JSON.stringify(o))
			ecarts.push({ controle: nom, attendu: a, obtenu: o });
	};
	const parCle = (nom: string, a: Record<string, unknown>, o: Record<string, unknown>) => {
		for (const k of new Set([...Object.keys(a), ...Object.keys(o)]))
			comparer(`${nom} ${k}`, a[k], o[k]);
	};
	parCle('nombre', attendus.nombres, obtenus.nombres);
	parCle(
		'planifié',
		attendus.planificationParCampagneEtDebouche,
		obtenus.planificationParCampagneEtDebouche
	);
	parCle('offres', attendus.offresParEtat, obtenus.offresParEtat);
	parCle('quantité offerte le', attendus.quantiteOffresParDate, obtenus.quantiteOffresParDate);
	parCle('stocks', attendus.stocks, obtenus.stocks);
	parCle('ventes', attendus.ventesParMois, obtenus.ventesParMois);
	return ecarts;
}

export function rapportDeSimulation(plan: PlanReprise, empreinte: string): Rapport {
	const casOuverts = plan.cas.filter((c) => !c.decision).length;
	return {
		mode: 'simulation',
		empreinte,
		verdict: casOuverts ? 'cas sans décision' : 'simulation',
		bilans: plan.bilans,
		attendus: plan.totaux,
		ecarts: [],
		casOuverts,
		casEnAttente: plan.cas.filter((c) => !c.decision && c.attend).length,
		casTranches: plan.cas.length - casOuverts,
		cas: plan.cas,
		propositions: plan.propositions.length,
		ignorees: plan.ignorees,
		differences: []
	};
}

const millier = (n: number) => (n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 3 });

export function rapportEnTexte(r: Rapport): string {
	const l: string[] = [];
	l.push(
		`# Rapport de reprise de Zandoly (${r.mode === 'simulation' ? 'simulation' : 'écriture'})`,
		''
	);
	l.push(
		'Document privé : il contient des données réelles. Ne jamais le déposer dans le dépôt public.',
		''
	);
	l.push(`- Verdict : **${r.verdict}**`);
	l.push(`- Empreinte du dossier : \`${r.empreinte}\``);
	l.push(
		`- Cas à trancher : ${r.casOuverts} (dont ${r.casEnAttente} qui se règlent avec la décision sur leur fournisseur) ; cas tranchés : ${r.casTranches} ; propositions appliquées : ${r.propositions}`
	);
	if (r.creations)
		l.push(
			`- Créations : ${Object.entries(r.creations)
				.map(([k, v]) => `${k} ${v}`)
				.join(', ')}`
		);
	l.push(
		'',
		'## Bilan par objet',
		'',
		'| Objet | Lues | Reprises | Ignorées | Cas |',
		'|---|---|---|---|---|'
	);
	for (const [k, b] of Object.entries(r.bilans))
		l.push(`| ${k} | ${b.lues} | ${b.reprises} | ${b.ignorees} | ${b.cas} |`);
	l.push('', '## Totaux de contrôle', '', '| Contrôle | Attendu | Obtenu |', '|---|---|---|');
	const o = r.obtenus;
	for (const [k, v] of Object.entries(r.attendus.nombres))
		l.push(`| nombre ${k} | ${v} | ${o?.nombres[k] ?? '—'} |`);
	for (const [k, v] of Object.entries(r.attendus.planificationParCampagneEtDebouche)) {
		l.push(
			`| planifié ${k} | ${millier(v)} | ${o ? millier(o.planificationParCampagneEtDebouche[k] ?? 0) : '—'} |`
		);
	}
	for (const [k, v] of Object.entries(r.attendus.offresParEtat))
		l.push(`| offres ${k} | ${v} | ${o?.offresParEtat[k] ?? '—'} |`);
	const s = r.attendus.stocks;
	l.push(
		`| stocks : initiale, sorties, restante | ${millier(s.initiale)} ; ${millier(s.sorties)} ; ${millier(s.restante)} | ${o ? `${millier(o.stocks.initiale)} ; ${millier(o.stocks.sorties)} ; ${millier(o.stocks.restante)}` : '—'} |`
	);
	for (const [k, v] of Object.entries(r.attendus.ventesParMois)) {
		const ob = o?.ventesParMois[k];
		l.push(
			`| ventes ${k} : lignes, quantité, poids, montant | ${v.lignes} ; ${millier(v.quantite)} ; ${millier(v.poids)} ; ${(v.montant / 100).toFixed(2)} € | ${ob ? `${ob.lignes} ; ${millier(ob.quantite)} ; ${millier(ob.poids)} ; ${(ob.montant / 100).toFixed(2)} €` : '—'} |`
		);
	}
	l.push(
		`| quantités par date d'offre | ${Object.keys(r.attendus.quantiteOffresParDate).length} dates | ${o ? `${Object.keys(o.quantiteOffresParDate).length} dates` : '—'} |`
	);
	if (r.attendus.planificationsSommeDifferente.length) {
		l.push(
			'',
			`Planifications dont la somme des périodes diffère de la quantité totale : ${r.attendus.planificationsSommeDifferente.join(', ')}`
		);
	}
	if (r.ecarts.length) {
		l.push('', '## Écarts', '', '| Contrôle | Attendu | Obtenu |', '|---|---|---|');
		for (const e of r.ecarts)
			l.push(`| ${e.controle} | ${JSON.stringify(e.attendu)} | ${JSON.stringify(e.obtenu)} |`);
	}
	if (r.differences.length) {
		l.push(
			'',
			'## Différences avec la reprise précédente (non écrasées)',
			'',
			'| Objet | Référence | Champ | Dans Le Cageot | Dans la source |',
			'|---|---|---|---|---|'
		);
		for (const d of r.differences)
			l.push(`| ${d.objet} | ${d.ref} | ${d.champ} | ${String(d.avant)} | ${String(d.source)} |`);
	}
	l.push('', '## Cas', '', '| Objet | Référence | Motif | Décision |', '|---|---|---|---|');
	for (const c of r.cas.filter((x) => !x.attend))
		l.push(`| ${c.objet} | ${c.ref} | ${c.motif} | ${c.decision ?? '**à trancher**'} |`);
	const enAttente = new Map<string, number>();
	for (const c of r.cas.filter((x) => x.attend))
		enAttente.set(c.attend!, (enAttente.get(c.attend!) ?? 0) + 1);
	if (enAttente.size) {
		l.push(
			'',
			'## Lignes qui attendent la décision sur leur fournisseur',
			'',
			'| Fournisseur | Lignes |',
			'|---|---|'
		);
		for (const [f, n] of enAttente) l.push(`| ${f} | ${n} |`);
	}
	if (r.ignorees.length) {
		l.push('', '## Ignorées sur décision', '', '| Objet | Référence | Note |', '|---|---|---|');
		for (const i of r.ignorees) l.push(`| ${i.objet} | ${i.ref} | ${i.motif} |`);
	}
	return l.join('\n') + '\n';
}

/** Ce que la console montre : des nombres seulement (REP-11). */
export function resumeConsole(r: Rapport): string {
	return [
		`Verdict : ${r.verdict}`,
		`Empreinte : ${r.empreinte}`,
		`Cas à trancher : ${r.casOuverts} (dont ${r.casEnAttente} en attente de leur fournisseur) ; cas tranchés : ${r.casTranches} ; écarts : ${r.ecarts.length} ; différences : ${r.differences.length}`,
		...Object.entries(r.bilans).map(
			([k, b]) =>
				`  ${k} : ${b.lues} lues, ${b.reprises} reprises, ${b.ignorees} ignorées, ${b.cas} cas`
		)
	].join('\n');
}
