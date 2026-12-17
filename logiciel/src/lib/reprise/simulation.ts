// Simulation de la reprise de Zandoly (REP-04 à REP-11, plan de reprise § 3) : à partir des fichiers
// lus et des décisions, dit ce qui serait repris, ce qui est ignoré sur décision, les cas à trancher,
// les propositions appliquées et les totaux attendus. Calcul pur : rien n'est lu ni écrit en base ici.
import { cleDecision, type Decision, type Decisions, type ObjetDecision } from './decisions';
import type { Ligne, Tables } from './lecture';

/** Ce que Le Cageot contient déjà (vide pour une base d'essai neuve). */
export interface Existant {
	familles: string[];
	debouches: { code: string; nom: string }[];
	zones: { site: string; nom: string }[];
	emballages: string[];
	fermes: { ref: string | null; nomCourt: string }[];
	planifiables: { ref: string | null; nom: string; actif: boolean }[];
	conditionnements: string[];
	produits: { ref: string | null }[];
	campagnes: number[];
}

export const EXISTANT_VIDE: Existant = {
	familles: [],
	debouches: [],
	zones: [],
	emballages: [],
	fermes: [],
	planifiables: [],
	conditionnements: [],
	produits: [],
	campagnes: []
};

export interface Cas {
	objet: ObjetDecision | 'ligne_offre' | 'periode';
	ref: string;
	motif: string;
	/** Décision qui tranche le cas (absente : cas encore à trancher). */
	decision?: string;
	/** Proposition faite pour le fichier de décisions proposées. */
	suggestion?: { decision: string; valeur: string };
	/** Cas qui se règle avec la décision sur un autre (le fournisseur de la ligne). */
	attend?: string;
}

export interface Proposition {
	objet: ObjetDecision;
	ref: string;
	decision: string;
	valeur: string;
	note: string;
}

export interface Bilan {
	lues: number;
	reprises: number;
	ignorees: number;
	cas: number;
}

export type Unite = 'kg' | 'piece';
/** « à préciser », « sans caisse » ou un code d'emballage. */
export type Caisse = string;

export interface PlanReprise {
	familles: { nom: string; existe: boolean }[];
	debouches: { libelle: string; code: string; nom: string; existe: boolean }[];
	zones: { entrepot: string; site: string; zone: string; existe: boolean }[];
	emballages: { code: string; nom: string; existe: boolean }[];
	fermes: { ref: string; nom: string; nomCourt: string; existe: boolean }[];
	planifiables: {
		ref: string;
		nom: string;
		famille: string;
		unite: Unite;
		actif: boolean;
		existe: boolean;
	}[];
	conditionnements: {
		nom: string;
		unitesParColis: number | null;
		poidsNetGrammes: number | null;
		existe: boolean;
	}[];
	produits: {
		ref: string;
		libelle: string;
		planifiable: string;
		conditionnement: string;
		uniteStock: Unite;
		poidsColisGrammes: number | null;
		caisse: Caisse;
		/** Code du débouché réservé ; vide : tous les débouchés permis. */
		debouche: string | null;
		actif: boolean;
		refAncienne: string | null;
		existe: boolean;
	}[];
	campagnes: { ref: string; annee: number; existe: boolean }[];
	planifications: {
		ref: string;
		annee: number;
		ferme: string;
		planifiable: string;
		debouche: string | null;
		unite: Unite;
		saisie: 'mois' | 'semaine';
		totalMilliemes: number;
		periodes: { ref: string; periode: string; date: string | null; quantiteMilliemes: number }[];
	}[];
	offres: {
		ref: string;
		ferme: string;
		date: string;
		debouche: string;
		etat: 'brouillon' | 'envoyee' | 'annulee';
		amende: string | null;
	}[];
	lignesOffre: {
		ref: string;
		offre: string;
		produit: string;
		produitRepris: boolean;
		quantiteMilliemes: number;
		unite: string | null;
		facteurMilliemes: number | null;
	}[];
	stocks: {
		ref: string;
		ferme: string;
		produit: string;
		annee: number | null;
		date: string | null;
		zone: string | null;
		initialeMilliemes: number;
		sortiesMilliemes: number;
		restanteMilliemes: number;
		nombreSorties: number;
		ecart: boolean;
		explication: string | null;
	}[];
	ventes: {
		ferme: string;
		produit: string;
		mois: string;
		type: string;
		lignes: number;
		quantiteMilliemes: number;
		poidsMilliemes: number;
		montantCentimes: number;
	}[];
	cas: Cas[];
	propositions: Proposition[];
	ignorees: { objet: string; ref: string; motif: string }[];
	bilans: Record<string, Bilan>;
	totaux: Totaux;
	/** Vrai s'il ne reste aucun cas sans décision. */
	sansCasOuvert: boolean;
}

export interface Totaux {
	nombres: Record<string, number>;
	planificationParCampagneEtDebouche: Record<string, number>;
	planificationsSommeDifferente: string[];
	offresParEtat: Record<string, number>;
	quantiteOffresParDate: Record<string, number>;
	stocks: { initiale: number; sorties: number; restante: number };
	ventesParMois: Record<
		string,
		{ lignes: number; quantite: number; poids: number; montant: number }
	>;
}

export class NombreIllisible extends Error {}

/** Nombre décimal écrit en texte → entier en 10^-decimales, sans virgule flottante (M-05). */
export function versEntier(texte: string | undefined, decimales: number): number {
	if (texte === undefined || texte === '') return 0;
	const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(texte.trim());
	if (!m || (m[2] === '' && (m[3] ?? '') === '')) throw new NombreIllisible(texte);
	const fraction = (m[3] ?? '').padEnd(decimales + 1, '0');
	let valeur = Number(m[2] || '0') * 10 ** decimales + Number(fraction.slice(0, decimales) || '0');
	if (Number(fraction[decimales]) >= 5) valeur += 1;
	if (!Number.isSafeInteger(valeur)) throw new NombreIllisible(texte);
	return m[1] === '-' ? -valeur : valeur;
}

function entierOuRien(texte: string | undefined, decimales: number) {
	try {
		return versEntier(texte, decimales);
	} catch {
		return null;
	}
}

const cle = (t: string) => t.trim().toLowerCase();

/** Suffixes de libellé qui réservent un produit à un débouché (Q-005) : mot cherché dans le nom du débouché. */
const SUFFIXES_DEBOUCHE: [suffixe: string, motDuDebouche: string][] = [
	['RHD', 'restauration'],
	['TRANSFO', 'transformation']
];

/** Débouché proposé d'après un suffixe du libellé, s'il existe un seul débouché qui convient. */
export function deboucheDuSuffixe(libelle: string, debouches: { code: string; nom: string }[]) {
	const mots = libelle.toUpperCase().split(/[^A-Z0-9]+/);
	for (const [suffixe, mot] of SUFFIXES_DEBOUCHE) {
		if (!mots.includes(suffixe)) continue;
		const trouves = debouches.filter((d) => cle(d.nom).includes(mot));
		return trouves.length === 1 ? { suffixe, code: trouves[0].code } : null;
	}
	return null;
}

/** Code de débouché tiré d'un libellé : minuscules sans accent, « _ » entre les mots, 30 au plus. */
export function codeDebouche(libelle: string) {
	return (
		libelle
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_+|_+$/g, '')
			.slice(0, 30)
			.replace(/_+$/, '') || 'debouche'
	);
}

/** Nom court proposé (E-29) : le nom, 20 caractères au plus, sans doublon (casse ignorée). */
export function nomCourtPropose(nom: string, pris: Set<string>) {
	const base = nom.replace(/\s+/g, ' ').trim();
	let propose = base.slice(0, 20).trim();
	for (let n = 2; pris.has(cle(propose)); n++) {
		propose = `${base.slice(0, 20 - String(n).length - 1).trim()} ${n}`;
	}
	pris.add(cle(propose));
	return propose;
}

const NOMS_EMBALLAGES: Record<string, string> = {
	PB: 'petite basse',
	PH: 'petite haute',
	GB: 'grande basse',
	GH: 'grande haute'
};
export const A_PRECISER = 'à préciser';
export const SANS_CAISSE = 'sans caisse';

const ETATS_OFFRE = { '0': 'brouillon', '1': 'envoyee', '2': 'annulee' } as const;

export function simuler(
	tables: Tables,
	decisions: Decisions,
	existant: Existant = EXISTANT_VIDE
): PlanReprise {
	const cas: Cas[] = [];
	const propositions: Proposition[] = [];
	const ignorees: PlanReprise['ignorees'] = [];
	const bilans: Record<string, Bilan> = {};
	const utilisees = new Set<string>();

	const decision = (objet: ObjetDecision, ref: string, quoi: string): Decision | undefined => {
		const d = decisions.get(cleDecision(objet, ref))?.get(quoi);
		if (d) utilisees.add(`${cleDecision(objet, ref)}|${quoi}`);
		return d;
	};
	const bilan = (nom: string, lues: number) =>
		(bilans[nom] = { lues, reprises: 0, ignorees: 0, cas: 0 });
	/** Ignorer sur décision : rend vrai si la ligne est ignorée. */
	const ignorer = (b: Bilan, objet: ObjetDecision, ref: string) => {
		const d = decision(objet, ref, 'ignorer');
		if (!d) return false;
		ignorees.push({ objet, ref, motif: d.note || 'ignoré sur décision' });
		b.ignorees++;
		return true;
	};
	const ajouterCas = (b: Bilan | null, c: Cas) => {
		cas.push(c);
		if (b) b.cas++;
	};
	const milliemes = (
		v: string | undefined,
		b: Bilan,
		objet: Cas['objet'],
		ref: string,
		quoi: string
	) => {
		try {
			return versEntier(v, 3);
		} catch {
			ajouterCas(b, { objet, ref, motif: `${quoi} illisible : « ${v} »` });
			return null;
		}
	};

	// 1. Familles : groupes de produits qui ne sont pas des groupes parents (REP-08).
	const famillesExistantes = new Set(existant.familles.map(cle));
	const groupesParents = new Set(
		tables['item-group'].filter((g) => g.is_group === '1').map((g) => g.name!)
	);
	const familles = tables['item-group']
		.filter((g) => g.is_group !== '1')
		.map((g) => ({ nom: g.name!, existe: famillesExistantes.has(cle(g.name!)) }));
	const nomsFamilles = new Set(familles.map((f) => f.nom));
	bilans.familles = {
		lues: tables['item-group'].length,
		reprises: familles.length,
		ignorees: groupesParents.size,
		cas: 0
	};

	// 2. Débouchés : retrouvés par leur nom ou leur code, sinon créés (REP-08).
	const libellesDebouches = new Map<string, number>();
	const compter = (l: string | undefined) => {
		if (l) libellesDebouches.set(l, (libellesDebouches.get(l) ?? 0) + 1);
	};
	tables.planification.forEach((p) => compter(p.debouche));
	tables.offre.forEach((o) => compter(o.debouche));
	const debouches: PlanReprise['debouches'] = [];
	const codesPris = new Set(existant.debouches.map((d) => d.code));
	for (const libelle of [...libellesDebouches.keys()].sort()) {
		const choisi = decision('debouche', libelle, 'code')?.valeur;
		const trouve = existant.debouches.find(
			(d) =>
				(choisi && d.code === choisi) ||
				(!choisi && (cle(d.nom) === cle(libelle) || d.code === cle(libelle)))
		);
		if (trouve) {
			debouches.push({ libelle, code: trouve.code, nom: trouve.nom, existe: true });
			continue;
		}
		let code = choisi ?? codeDebouche(libelle);
		if (!choisi)
			for (let n = 2; codesPris.has(code); n++) code = `${codeDebouche(libelle).slice(0, 27)}_${n}`;
		codesPris.add(code);
		debouches.push({ libelle, code, nom: libelle, existe: false });
		propositions.push({
			objet: 'debouche',
			ref: libelle,
			decision: 'code',
			valeur: code,
			note: 'débouché créé avec ce code'
		});
	}
	const codeDuDebouche = new Map(debouches.map((d) => [d.libelle, d.code]));
	const libelleFrequent = [...libellesDebouches.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

	// 3. Entrepôts → zones (REP-08) ; les groupes d'entrepôts ne sont pas repris.
	const zones: PlanReprise['zones'] = [];
	const bZones = bilan('entrepots', tables.warehouse.length);
	for (const w of tables.warehouse) {
		const ref = w.name!;
		if (w.is_group === '1') {
			bZones.ignorees++;
			continue;
		}
		if (ignorer(bZones, 'entrepot', ref)) continue;
		const choisie = decision('entrepot', ref, 'zone')?.valeur;
		let site = (w.warehouse_name ?? ref).trim();
		let nomZone = 'Entrepôt';
		if (choisie) {
			const [s, z] = choisie.split('/').map((x) => x.trim());
			if (!s || !z) {
				ajouterCas(bZones, {
					objet: 'entrepot',
					ref,
					motif: `zone « ${choisie} » : écrire « Site / Zone »`
				});
				continue;
			}
			site = s;
			nomZone = z;
		} else {
			propositions.push({
				objet: 'entrepot',
				ref,
				decision: 'zone',
				valeur: `${site} / ${nomZone}`,
				note: 'site et zone proposés'
			});
		}
		const existe = existant.zones.some(
			(z) => cle(z.site) === cle(site) && cle(z.nom) === cle(nomZone)
		);
		zones.push({ entrepot: ref, site, zone: nomZone, existe });
		bZones.reprises++;
	}
	const zoneDe = new Map(zones.map((z) => [z.entrepot, `${z.site} / ${z.zone}`]));

	// 4. Fermes : fournisseurs du groupe « Producteur », les autres sur décision (REP-06).
	const fermes: PlanReprise['fermes'] = [];
	const bFermes = bilan('fermes', tables.supplier.length);
	const nomsCourtsPris = new Set(existant.fermes.map((f) => cle(f.nomCourt)));
	const refsFermesExistantes = new Set(existant.fermes.map((f) => f.ref));
	for (const s of tables.supplier) {
		const ref = s.name!;
		if (ignorer(bFermes, 'fournisseur', ref)) continue;
		const choix = decision('fournisseur', ref, 'ferme');
		if (s.supplier_group !== 'Producteur' && !choix) {
			ajouterCas(bFermes, {
				objet: 'fournisseur',
				ref,
				motif: `fournisseur qui n'est pas une ferme (groupe « ${s.supplier_group} »)`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			continue;
		}
		if (s.supplier_group !== 'Producteur') {
			cas.push({
				objet: 'fournisseur',
				ref,
				motif: `groupe « ${s.supplier_group} »`,
				decision: 'ferme'
			});
		}
		const existe = refsFermesExistantes.has(ref);
		let nomCourt = choix?.valeur ?? '';
		if (nomCourt) nomsCourtsPris.add(cle(nomCourt));
		else if (!existe) {
			nomCourt = nomCourtPropose(s.supplier_name!, nomsCourtsPris);
			propositions.push({
				objet: 'fournisseur',
				ref,
				decision: 'ferme',
				valeur: nomCourt,
				note: 'nom court proposé'
			});
		}
		fermes.push({ ref, nom: s.supplier_name!.trim(), nomCourt, existe });
		bFermes.reprises++;
	}
	const fermesReprises = new Set(fermes.map((f) => f.ref));
	const fournisseursEnCas = new Set(
		cas.filter((c) => c.objet === 'fournisseur' && !c.decision).map((c) => c.ref)
	);
	const fournisseursIgnores = new Set(
		ignorees.filter((i) => i.objet === 'fournisseur').map((i) => i.ref)
	);
	/**
	 * Une ligne d'un fournisseur ignoré est ignorée avec lui ; celle d'un fournisseur encore à trancher
	 * attend sa décision. Rend vrai si la ligne est réglée ainsi.
	 */
	const selonFournisseur = (
		b: Bilan,
		objet: ObjetDecision,
		ref: string,
		fournisseur: string | undefined
	) => {
		if (fournisseur && fournisseursIgnores.has(fournisseur)) {
			ignorees.push({ objet, ref, motif: `fournisseur ignoré « ${fournisseur} »` });
			b.ignorees++;
			return true;
		}
		if (fournisseur && fournisseursEnCas.has(fournisseur)) {
			ajouterCas(b, {
				objet,
				ref,
				motif: `attend la décision sur le fournisseur « ${fournisseur} »`,
				attend: fournisseur
			});
			return true;
		}
		return false;
	};

	// 5. Produits planifiables.
	const planifiables: PlanReprise['planifiables'] = [];
	const bPlanifiables = bilan('produits_planifiables', tables['produit-planifiable'].length);
	const refsPlanifiablesExistants = new Set(existant.planifiables.map((p) => p.ref));
	for (const p of tables['produit-planifiable']) {
		const ref = p.name!;
		const unite = p.unite === 'K' ? 'kg' : p.unite === 'U' ? 'piece' : null;
		if (!unite) {
			ajouterCas(bPlanifiables, {
				objet: 'produit',
				ref,
				motif: `produit planifiable : unité inconnue « ${p.unite} »`
			});
			continue;
		}
		if (!nomsFamilles.has(p.famille!)) {
			ajouterCas(bPlanifiables, {
				objet: 'produit',
				ref,
				motif: `produit planifiable : famille inconnue ou groupe parent « ${p.famille} »`
			});
			continue;
		}
		planifiables.push({
			ref,
			nom: (p.label ?? ref).trim(),
			famille: p.famille!,
			unite,
			actif: p.disabled !== '1',
			existe: refsPlanifiablesExistants.has(ref)
		});
		bPlanifiables.reprises++;
	}
	const planifiablesRepris = new Set(planifiables.map((p) => p.ref));

	// 6. Produits et conditionnements (REP-09).
	const liens = new Map<string, string[]>();
	for (const l of tables['produit-planifiable--multiselect-produit']) {
		const liste = liens.get(l.produit!) ?? [];
		if (!liste.includes(l.parent!)) liste.push(l.parent!);
		liens.set(l.produit!, liste);
	}
	const conditionnements = new Map<string, PlanReprise['conditionnements'][number]>();
	const conditionnementsExistants = new Set(existant.conditionnements.map(cle));
	const produits: PlanReprise['produits'] = [];
	const bProduits = bilan('produits', tables.item.length);
	const refsProduitsExistants = new Set(existant.produits.map((p) => p.ref));
	const combinaisons = new Map<string, string>();
	for (const it of tables.item) {
		const ref = it.name!;
		if (ignorer(bProduits, 'produit', ref)) continue;
		const rattache = decision('produit', ref, 'rattacher');
		const lies = liens.get(ref) ?? [];
		let planifiable: string;
		if (rattache) {
			if (lies.length !== 1) {
				cas.push({
					objet: 'produit',
					ref,
					motif: lies.length
						? `rattaché à ${lies.length} produits planifiables`
						: 'rattaché à aucun produit planifiable',
					decision: 'rattacher'
				});
			}
			planifiable = rattache.valeur;
		} else if (lies.length === 1) {
			planifiable = lies[0];
		} else {
			ajouterCas(bProduits, {
				objet: 'produit',
				ref,
				motif: lies.length
					? `rattaché à ${lies.length} produits planifiables (${lies.join(', ')})`
					: 'rattaché à aucun produit planifiable',
				suggestion: { decision: 'rattacher', valeur: lies[0] ?? '' }
			});
			continue;
		}
		if (!planifiablesRepris.has(planifiable)) {
			ajouterCas(bProduits, {
				objet: 'produit',
				ref,
				motif: `produit planifiable non repris : « ${planifiable} »`,
				suggestion: { decision: 'rattacher', valeur: '' }
			});
			continue;
		}
		const uniteStock = it.stock_uom === 'K' ? 'kg' : it.stock_uom === 'U' ? 'piece' : null;
		const nomConditionnement = it.unite?.trim();
		const facteur = entierOuRien(it.facteur_conversion, 3);
		if (!uniteStock || !nomConditionnement || !facteur || facteur <= 0) {
			ajouterCas(bProduits, {
				objet: 'produit',
				ref,
				motif: !uniteStock
					? `unité de stock inconnue « ${it.stock_uom} »`
					: !nomConditionnement
						? 'unité de vente absente'
						: `facteur de l'unité de vente illisible « ${it.facteur_conversion} »`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			continue;
		}
		const actif = it.disabled !== '1';
		const libelle = (it.item_name ?? ref).trim();
		// Débouché réservé : choisi au fichier de décisions (vide = tous), sinon proposé d'après le
		// suffixe RHD ou TRANSFO du libellé (sens confirmé, Q-005).
		const deboucheChoisi = decision('produit', ref, 'debouche');
		let deboucheReserve: string | null = null;
		if (deboucheChoisi) {
			if (deboucheChoisi.valeur) {
				const d = debouches.find(
					(x) => x.code === deboucheChoisi.valeur || cle(x.nom) === cle(deboucheChoisi.valeur)
				);
				if (!d) {
					ajouterCas(bProduits, {
						objet: 'produit',
						ref,
						motif: `débouché réservé inconnu « ${deboucheChoisi.valeur} »`,
						suggestion: { decision: 'debouche', valeur: '' }
					});
					continue;
				}
				deboucheReserve = d.code;
			}
		} else {
			const propose = deboucheDuSuffixe(libelle, debouches);
			if (propose) {
				deboucheReserve = propose.code;
				propositions.push({
					objet: 'produit',
					ref,
					decision: 'debouche',
					valeur: propose.code,
					note: `débouché réservé d'après le suffixe « ${propose.suffixe} » du libellé`
				});
			}
		}
		// Pas deux produits actifs pour le même produit planifiable, conditionnement, débouché et libellé
		// (F01-T01, D-134) : les variantes (calibre, variété, conversion) sont des produits distincts.
		const combinaison = `${planifiable}|${cle(nomConditionnement)}|${deboucheReserve ?? ''}|${cle(libelle)}`;
		if (actif && combinaisons.has(combinaison)) {
			ajouterCas(bProduits, {
				objet: 'produit',
				ref,
				motif: `même combinaison que ${combinaisons.get(combinaison)} (produit planifiable « ${planifiable} », « ${nomConditionnement} », libellé « ${libelle} »)`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			continue;
		}
		if (actif) combinaisons.set(combinaison, ref);
		// Au kilo, le facteur est le poids d'un colis en kg ; à la pièce, le nombre d'unités par colis.
		const poids = uniteStock === 'kg' ? facteur : null;
		const unites = uniteStock === 'piece' && facteur % 1000 === 0 ? facteur / 1000 : null;
		const c = conditionnements.get(cle(nomConditionnement));
		if (!c) {
			conditionnements.set(cle(nomConditionnement), {
				nom: nomConditionnement,
				unitesParColis: unites,
				poidsNetGrammes: poids,
				existe: conditionnementsExistants.has(cle(nomConditionnement))
			});
		} else {
			// Un même conditionnement lu avec deux valeurs différentes ne garde que ce qui concorde.
			if (c.unitesParColis !== unites) c.unitesParColis = null;
			if (c.poidsNetGrammes !== poids) c.poidsNetGrammes = null;
		}
		const caisseChoisie = decision('produit', ref, 'caisse')?.valeur;
		produits.push({
			ref,
			libelle,
			planifiable,
			conditionnement: c?.nom ?? nomConditionnement,
			uniteStock,
			poidsColisGrammes: poids,
			caisse: caisseChoisie ?? A_PRECISER,
			debouche: deboucheReserve,
			actif,
			refAncienne: it.old_item_code ?? null,
			existe: refsProduitsExistants.has(ref)
		});
		bProduits.reprises++;
	}
	const produitsRepris = new Set(produits.map((p) => p.ref));
	const emballagesExistants = new Set(existant.emballages);
	const codesCaisses = new Set(['PB', 'PH', 'GB', 'GH']);
	for (const p of produits) {
		if (p.caisse !== A_PRECISER && p.caisse !== SANS_CAISSE) codesCaisses.add(p.caisse);
	}
	const emballages = [...codesCaisses].map((code) => ({
		code,
		nom: NOMS_EMBALLAGES[code] ?? code,
		existe: emballagesExistants.has(code)
	}));
	const aPreciser = produits.filter((p) => p.caisse === A_PRECISER && !p.existe).length;
	if (aPreciser) {
		propositions.push({
			objet: 'produit',
			ref: '*',
			decision: 'caisse',
			valeur: A_PRECISER,
			note: `caisse à préciser pour ${aPreciser} produits sans décision « caisse »`
		});
	}

	// 7. Campagnes.
	const campagnesExistantes = new Set(existant.campagnes);
	const bCampagnes = bilan('campagnes', tables['production-campaign'].length);
	const campagnes: PlanReprise['campagnes'] = [];
	for (const c of tables['production-campaign']) {
		const annee = Number(c.start_year);
		if (!Number.isInteger(annee) || annee < 2000 || annee > 2200) {
			ajouterCas(bCampagnes, {
				objet: 'planification',
				ref: c.name!,
				motif: `campagne : année illisible « ${c.start_year} »`
			});
			continue;
		}
		campagnes.push({ ref: c.name!, annee, existe: campagnesExistantes.has(annee) });
		bCampagnes.reprises++;
	}
	const anneeDe = new Map(campagnes.map((c) => [c.ref, c.annee]));

	// 8. Planifications reprises en lecture, avec leurs périodes.
	const periodesDe = new Map<string, Ligne[]>();
	for (const q of tables['planification--quantites-planifiees']) {
		const liste = periodesDe.get(q.parent!) ?? [];
		liste.push(q);
		periodesDe.set(q.parent!, liste);
	}
	const planifications: PlanReprise['planifications'] = [];
	const bPlanifications = bilan('planifications', tables.planification.length);
	const bPeriodes = bilan('periodes', tables['planification--quantites-planifiees'].length);
	const sommeDifferente: string[] = [];
	for (const p of tables.planification) {
		const ref = p.name!;
		if (
			ignorer(bPlanifications, 'planification', ref) ||
			selonFournisseur(bPlanifications, 'planification', ref, p.producteur)
		) {
			bPeriodes.ignorees += periodesDe.get(ref)?.length ?? 0;
			continue;
		}
		const annee = anneeDe.get(p.campagne!);
		const unite = p.unite === 'K' ? 'kg' : p.unite === 'U' ? 'piece' : null;
		const manque =
			annee === undefined
				? `campagne inconnue « ${p.campagne} »`
				: !fermesReprises.has(p.producteur!)
					? `ferme non reprise « ${p.producteur} »`
					: !planifiablesRepris.has(p.produit!)
						? `produit planifiable non repris « ${p.produit} »`
						: !unite
							? `unité inconnue « ${p.unite} »`
							: p.debouche && !codeDuDebouche.has(p.debouche)
								? `débouché inconnu « ${p.debouche} »`
								: null;
		if (manque) {
			ajouterCas(bPlanifications, {
				objet: 'planification',
				ref,
				motif: manque,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			bPeriodes.ignorees += periodesDe.get(ref)?.length ?? 0;
			continue;
		}
		const total = milliemes(
			p.quantite_totale,
			bPlanifications,
			'planification',
			ref,
			'quantité totale'
		);
		if (total === null) continue;
		const periodes: PlanReprise['planifications'][number]['periodes'] = [];
		let somme = 0;
		for (const q of periodesDe.get(ref) ?? []) {
			const quantite = milliemes(q.quantite, bPeriodes, 'periode', q.name!, 'quantité');
			if (quantite === null) continue;
			periodes.push({
				ref: q.name!,
				periode: q.periode!,
				date: q.date?.slice(0, 10) ?? null,
				quantiteMilliemes: quantite
			});
			somme += quantite;
			bPeriodes.reprises++;
		}
		if (somme !== total) sommeDifferente.push(ref);
		planifications.push({
			ref,
			annee: annee!,
			ferme: p.producteur!,
			planifiable: p.produit!,
			debouche: p.debouche ? codeDuDebouche.get(p.debouche)! : null,
			unite: unite!,
			saisie: p.type_selection === 'semaine' ? 'semaine' : 'mois',
			totalMilliemes: total,
			periodes
		});
		bPlanifications.reprises++;
	}
	const refsPlanifications = new Set(tables.planification.map((p) => p.name));
	bPeriodes.ignorees += tables['planification--quantites-planifiees'].filter(
		(q) => !refsPlanifications.has(q.parent)
	).length;

	// 9. Offres reprises en lecture, avec leurs lignes (sans prix).
	const offres: PlanReprise['offres'] = [];
	const bOffres = bilan('offres', tables.offre.length);
	for (const o of tables.offre) {
		const ref = o.name!;
		if (ignorer(bOffres, 'offre', ref) || selonFournisseur(bOffres, 'offre', ref, o.producteur))
			continue;
		const etat = ETATS_OFFRE[o.docstatus as keyof typeof ETATS_OFFRE];
		if (!etat) {
			ajouterCas(bOffres, {
				objet: 'offre',
				ref,
				motif: `état inconnu « ${o.docstatus} »`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			continue;
		}
		if (!fermesReprises.has(o.producteur!)) {
			ajouterCas(bOffres, {
				objet: 'offre',
				ref,
				motif: `ferme non reprise « ${o.producteur} »`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			continue;
		}
		let debouche = o.debouche ? codeDuDebouche.get(o.debouche) : undefined;
		const choisi = decision('offre', ref, 'debouche');
		if (!o.debouche) {
			if (!choisi) {
				ajouterCas(bOffres, {
					objet: 'offre',
					ref,
					motif: 'offre sans débouché',
					suggestion: { decision: 'debouche', valeur: libelleFrequent ?? '' }
				});
				continue;
			}
			debouche =
				codeDuDebouche.get(choisi.valeur) ??
				debouches.find((d) => d.code === choisi.valeur || cle(d.nom) === cle(choisi.valeur))?.code;
			cas.push({ objet: 'offre', ref, motif: 'offre sans débouché', decision: 'debouche' });
			if (!debouche) {
				ajouterCas(bOffres, {
					objet: 'offre',
					ref,
					motif: `débouché décidé inconnu « ${choisi.valeur} »`
				});
				continue;
			}
		}
		offres.push({
			ref,
			ferme: o.producteur!,
			date: o.date_livraison!.slice(0, 10),
			debouche: debouche!,
			etat,
			amende: o.amended_from ?? null
		});
		bOffres.reprises++;
	}
	const offresReprises = new Set(offres.map((o) => o.ref));
	const offresLues = new Set(tables.offre.map((o) => o.name));
	const lignesOffre: PlanReprise['lignesOffre'] = [];
	const bLignes = bilan('lignes_offre', tables['offre--ligne-produit'].length);
	for (const l of tables['offre--ligne-produit']) {
		const ref = l.name!;
		if (!offresLues.has(l.parent)) {
			ajouterCas(bLignes, { objet: 'ligne_offre', ref, motif: `ligne sans offre « ${l.parent} »` });
			continue;
		}
		if (!offresReprises.has(l.parent!)) {
			bLignes.ignorees++;
			continue;
		}
		const quantite = milliemes(l.quantite, bLignes, 'ligne_offre', ref, 'quantité');
		if (quantite === null) continue;
		const facteur = l.facteur ? entierOuRien(l.facteur, 3) : null;
		lignesOffre.push({
			ref,
			offre: l.parent!,
			produit: l.produit!,
			produitRepris: produitsRepris.has(l.produit!),
			quantiteMilliemes: quantite,
			unite: l.unite ?? null,
			facteurMilliemes: facteur
		});
		bLignes.reprises++;
	}

	// 10. Stocks de longue conservation : historique seulement (principe 4).
	const sortiesDe = new Map<string, Ligne[]>();
	for (const s of tables['longue-conservation--commande-stock-long']) {
		const liste = sortiesDe.get(s.parent!) ?? [];
		liste.push(s);
		sortiesDe.set(s.parent!, liste);
	}
	const stocks: PlanReprise['stocks'] = [];
	const bStocks = bilan('stocks_longue_conservation', tables['longue-conservation'].length);
	const bSorties = bilan(
		'sorties_longue_conservation',
		tables['longue-conservation--commande-stock-long'].length
	);
	for (const s of tables['longue-conservation']) {
		const ref = s.name!;
		const sorties = sortiesDe.get(ref) ?? [];
		if (
			ignorer(bStocks, 'stock_long', ref) ||
			selonFournisseur(bStocks, 'stock_long', ref, s.producteur)
		) {
			bSorties.ignorees += sorties.length;
			continue;
		}
		if (!fermesReprises.has(s.producteur!)) {
			ajouterCas(bStocks, {
				objet: 'stock_long',
				ref,
				motif: `ferme non reprise « ${s.producteur} »`,
				suggestion: { decision: 'ignorer', valeur: '' }
			});
			bSorties.ignorees += sorties.length;
			continue;
		}
		const initiale = milliemes(s.quantite, bStocks, 'stock_long', ref, 'quantité');
		const restante = milliemes(
			s.quantite_restante,
			bStocks,
			'stock_long',
			ref,
			'quantité restante'
		);
		if (initiale === null || restante === null) continue;
		let somme = 0;
		for (const so of sorties) {
			const poids = milliemes(so.poids, bSorties, 'stock_long', so.name!, 'poids de sortie');
			if (poids === null) continue;
			somme += poids;
			bSorties.reprises++;
		}
		const ecart = initiale - somme !== restante;
		const explique = decision('stock_long', ref, 'explique');
		if (ecart) {
			const motif = 'quantité initiale moins sorties ≠ quantité restante';
			if (explique) cas.push({ objet: 'stock_long', ref, motif, decision: 'explique' });
			else
				ajouterCas(null, {
					objet: 'stock_long',
					ref,
					motif,
					suggestion: { decision: 'explique', valeur: '' }
				});
			bStocks.cas += explique ? 0 : 1;
		}
		stocks.push({
			ref,
			ferme: s.producteur!,
			produit: s.produit!,
			annee: s.campagne ? (anneeDe.get(s.campagne) ?? null) : null,
			date: s.date?.slice(0, 10) ?? null,
			zone: s.entrepot ? (zoneDe.get(s.entrepot) ?? null) : null,
			initialeMilliemes: initiale,
			sortiesMilliemes: somme,
			restanteMilliemes: restante,
			nombreSorties: sorties.length,
			ecart,
			explication: explique?.valeur ?? null
		});
		bStocks.reprises++;
	}
	const refsStocks = new Set(tables['longue-conservation'].map((s) => s.name));
	bSorties.ignorees += tables['longue-conservation--commande-stock-long'].filter(
		(s) => !refsStocks.has(s.parent)
	).length;

	// 11. Ventes : totaux par ferme, produit, mois et type de livraison (F23-R06).
	const ventesParCle = new Map<string, PlanReprise['ventes'][number]>();
	const bVentes = bilan('ventes', tables.commande.length);
	for (const v of tables.commande) {
		const mois = (v.date ?? '').slice(0, 7);
		if (!/^\d{4}-\d{2}$/.test(mois)) {
			ajouterCas(bVentes, {
				objet: 'ligne_offre',
				ref: v.name!,
				motif: `vente : date illisible « ${v.date} »`
			});
			continue;
		}
		let quantite: number, poids: number, montant: number;
		try {
			quantite = versEntier(v.quantite, 3);
			poids = versEntier(v.poids, 3);
			montant = versEntier(v.montant, 2);
		} catch (e) {
			ajouterCas(bVentes, {
				objet: 'ligne_offre',
				ref: v.name!,
				motif: `vente : nombre illisible « ${e instanceof NombreIllisible ? e.message : ''} »`
			});
			continue;
		}
		const type = v.type_livraison ?? '';
		const k = `${v.fournisseur}|${v.code_produit}|${mois}|${type}`;
		const t = ventesParCle.get(k) ?? {
			ferme: v.fournisseur!,
			produit: v.code_produit!,
			mois,
			type,
			lignes: 0,
			quantiteMilliemes: 0,
			poidsMilliemes: 0,
			montantCentimes: 0
		};
		t.lignes++;
		t.quantiteMilliemes += quantite;
		t.poidsMilliemes += poids;
		t.montantCentimes += montant;
		ventesParCle.set(k, t);
		bVentes.reprises++;
	}
	const ventes = [...ventesParCle.values()];

	// Décisions sans objet : signalées, pour qu'une faute de référence ne passe pas inaperçue.
	for (const [k, parDecision] of decisions) {
		for (const d of parDecision.values()) {
			if (!utilisees.has(`${k}|${d.decision}`)) {
				cas.push({
					objet: d.objet,
					ref: d.ref,
					motif: `décision « ${d.decision} » sans objet : référence inconnue ou cas déjà réglé`
				});
			}
		}
	}

	const totaux = calculerTotaux({ planifications, offres, lignesOffre, stocks, ventes });
	totaux.planificationsSommeDifferente = sommeDifferente;
	Object.assign(totaux.nombres, {
		familles: familles.length,
		debouches: debouches.length,
		zones: zones.length,
		emballages: emballages.length,
		fermes: fermes.length,
		produits_planifiables: planifiables.length,
		produits_planifiables_inactifs: planifiables.filter((p) => !p.actif).length,
		conditionnements: conditionnements.size,
		produits: produits.length,
		produits_inactifs: produits.filter((p) => !p.actif).length,
		campagnes: campagnes.length
	});

	return {
		familles,
		debouches,
		zones,
		emballages,
		fermes,
		planifiables,
		conditionnements: [...conditionnements.values()],
		produits,
		campagnes,
		planifications,
		offres,
		lignesOffre,
		stocks,
		ventes,
		cas,
		propositions,
		ignorees,
		bilans,
		totaux,
		sansCasOuvert: cas.every((c) => c.decision)
	};
}

/** Totaux de contrôle (REP-11), calculés de la même façon sur le plan et sur ce qui est relu en base. */
export function calculerTotaux(
	d: Pick<PlanReprise, 'planifications' | 'offres' | 'lignesOffre' | 'stocks' | 'ventes'>
): Totaux {
	const t: Totaux = {
		nombres: {
			planifications: d.planifications.length,
			periodes: d.planifications.reduce((s, p) => s + p.periodes.length, 0),
			offres: d.offres.length,
			lignes_offre: d.lignesOffre.length,
			stocks_longue_conservation: d.stocks.length,
			sorties_longue_conservation: d.stocks.reduce((s, x) => s + x.nombreSorties, 0),
			ventes_lignes: d.ventes.reduce((s, v) => s + v.lignes, 0)
		},
		planificationParCampagneEtDebouche: {},
		planificationsSommeDifferente: [],
		offresParEtat: {},
		quantiteOffresParDate: {},
		stocks: { initiale: 0, sorties: 0, restante: 0 },
		ventesParMois: {}
	};
	const ajouter = (r: Record<string, number>, k: string, v: number) => (r[k] = (r[k] ?? 0) + v);
	for (const p of d.planifications)
		ajouter(
			t.planificationParCampagneEtDebouche,
			`${p.annee}|${p.debouche ?? ''}`,
			p.totalMilliemes
		);
	const dateDe = new Map<string, string>();
	for (const o of d.offres) {
		ajouter(t.offresParEtat, o.etat, 1);
		dateDe.set(o.ref, o.date);
	}
	for (const l of d.lignesOffre)
		ajouter(t.quantiteOffresParDate, dateDe.get(l.offre) ?? '?', l.quantiteMilliemes);
	for (const s of d.stocks) {
		t.stocks.initiale += s.initialeMilliemes;
		t.stocks.sorties += s.sortiesMilliemes;
		t.stocks.restante += s.restanteMilliemes;
	}
	for (const v of d.ventes) {
		const m = (t.ventesParMois[v.mois] ??= { lignes: 0, quantite: 0, poids: 0, montant: 0 });
		m.lignes += v.lignes;
		m.quantite += v.quantiteMilliemes;
		m.poids += v.poidsMilliemes;
		m.montant += v.montantCentimes;
	}
	return t;
}

/** Fichier de décisions proposées (REP-07) : chaque cas, puis chaque proposition. */
export function decisionsProposees(plan: PlanReprise): Decision[] {
	const lignes: Decision[] = [];
	for (const c of plan.cas) {
		if (c.objet === 'ligne_offre' || c.objet === 'periode' || c.attend) continue;
		lignes.push({
			objet: c.objet,
			ref: c.ref,
			decision: c.decision ?? c.suggestion?.decision ?? '',
			valeur: c.suggestion?.valeur ?? '',
			note: `${c.decision ? 'tranché' : 'À TRANCHER'} : ${c.motif}`
		});
	}
	for (const p of plan.propositions) lignes.push({ ...p, note: `proposition : ${p.note}` });
	return lignes;
}
