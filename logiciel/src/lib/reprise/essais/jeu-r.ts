// Jeu « R » des scénarios du lot 13 (scenarios/lot-13.md § 1, F23-T01) : fichiers de même structure que
// la copie de Zandoly, contenu entièrement inventé et engendré ici (jamais saisi à la main).
import { versCsv } from '../../metier/csv';
import { colonnesDe, LISTE_FERMEE, type NomFichier } from '../liste-fermee';

type Valeurs = Record<string, string>;
export type JeuBrut = Record<NomFichier, Valeurs[]>;

const deux = (n: number) => String(n).padStart(2, '0');
const trois = (n: number) => String(n).padStart(3, '0');
const quatre = (n: number) => String(n).padStart(4, '0');

export const FAMILLES_R = [
	'Racines R',
	'Feuilles R',
	'Courges R',
	'Choux R',
	'Fruits R',
	'Alliacées R'
];
export const UNITES_KG = [
	'Colis 1 kg',
	'Colis 2 kg',
	'Colis 3 kg',
	'Colis 4 kg',
	'Colis 5 kg',
	'Colis 6 kg',
	'Colis 7 kg',
	'Colis 8 kg',
	'Colis 10 kg'
];
export const FACTEURS_KG = [1, 2, 3, 4, 5, 6, 7, 8, 10];
export const UNITES_PIECE = [
	'Botte (x6)',
	'Botte (x10)',
	'Pièce (x8)',
	'Colis (x12)',
	'Botte (x12)',
	'Pièce (x6)',
	'Pièce (x10)',
	'Bouquet (x5)',
	'Bouquet (x10)'
];
export const FACTEURS_PIECE = [6, 10, 8, 12, 12, 6, 10, 5, 10];
export const DEBOUCHES_R = ['Magasin', 'Restauration collective', 'Transformation'];
const MOIS = ['mai', 'juin', 'juillet', 'août', 'septembre', 'octobre'];

export const refFerme = (i: number) => `FERMER${deux(i + 1)}`;
export const refPlanifiable = (i: number) => `Légume R${trois(i + 1)}`;
export const refArticle = (i: number) => `R${quatre(i + 1)}`;
export const refOffre = (i: number) => `OFR-${quatre(i + 1)}`;
const estAuKilo = (pp: number) => pp < 80;

/** Le jeu R, table par table (valeurs en texte, comme dans la copie). */
export function jeuR(): JeuBrut {
	const j = Object.fromEntries(LISTE_FERMEE.map((t) => [t.fichier, []])) as unknown as JeuBrut;
	j['item-group'].push(
		{ name: 'Légumes', is_group: '1', parent_item_group: '' },
		{ name: 'Fruits', is_group: '1', parent_item_group: '' },
		...FAMILLES_R.map((f, i) => ({
			name: f,
			is_group: '0',
			parent_item_group: i === 4 ? 'Fruits' : 'Légumes'
		}))
	);
	j.warehouse.push(
		{
			name: 'Tous les entrepôts R',
			is_group: '1',
			warehouse_name: 'Tous les entrepôts R',
			parent_warehouse: '',
			disabled: '0'
		},
		{
			name: 'Plateforme R - A',
			is_group: '0',
			warehouse_name: 'Plateforme R',
			parent_warehouse: 'Tous les entrepôts R',
			disabled: '0'
		},
		{
			name: 'Ferme R - A',
			is_group: '0',
			warehouse_name: 'Ferme R',
			parent_warehouse: 'Tous les entrepôts R',
			disabled: '0'
		}
	);
	j['supplier-group'].push({ name: 'Producteur', parent_supplier_group: '', is_group: '0' });
	for (let i = 0; i < 30; i++) {
		j.supplier.push({
			name: refFerme(i),
			supplier_name: `Ferme d'essai ${deux(i + 1)}`,
			supplier_group: 'Producteur',
			disabled: '0',
			code: refFerme(i)
		});
	}
	for (let i = 0; i < 100; i++) {
		j['produit-planifiable'].push({
			name: refPlanifiable(i),
			label: refPlanifiable(i),
			famille: FAMILLES_R[i % 6],
			unite: estAuKilo(i) ? 'K' : 'U',
			type_selection: 'mois',
			disabled: i >= 90 ? '1' : '0'
		});
	}
	// 900 articles : 9 par produit planifiable, chacun sur une unité de vente différente.
	let lien = 0;
	for (let i = 0; i < 900; i++) {
		const pp = i % 100;
		const rang = Math.floor(i / 100);
		const kg = estAuKilo(pp);
		j.item.push({
			name: refArticle(i),
			item_name: `Article ${refArticle(i)}`,
			item_group: FAMILLES_R[pp % 6],
			stock_uom: kg ? 'K' : 'U',
			disabled: i >= 760 ? '1' : '0',
			unite: (kg ? UNITES_KG : UNITES_PIECE)[rang],
			facteur_conversion: String((kg ? FACTEURS_KG : FACTEURS_PIECE)[rang]),
			old_item_code: `ANC-${quatre(i + 1)}`
		});
		const article = refArticle(i);
		if (i >= 200 && i <= 204) continue; // R0201 à R0205 : rattachés à aucun produit planifiable
		const ajouterLien = (parent: string) =>
			j['produit-planifiable--multiselect-produit'].push({
				name: `MSP-${quatre(++lien)}`,
				produit: article,
				parent,
				parenttype: 'Produit Planifiable'
			});
		ajouterLien(refPlanifiable(pp));
		if (i >= 100 && i <= 102) ajouterLien(refPlanifiable((pp + 1) % 100)); // R0101 à R0103 : deux
	}
	j['production-campaign'].push(
		...[2024, 2025, 2026].map((a) => ({
			name: `${a}-${a + 1}`,
			start_year: String(a),
			end_year: String(a + 1)
		}))
	);
	let periode = 0;
	for (let k = 0; k < 2000; k++) {
		const pp = k % 100;
		const annee = 2024 + (k % 3);
		const ref = `PLA-${quatre(k + 1)}`;
		const semaine = k >= 1400;
		const nombre = semaine ? (k % 4) + 2 : (k % 6) + 1;
		let total = 0;
		for (let p = 0; p < nombre; p++) {
			const q = ((k * 7 + p * 13) % 50) + 1;
			const demi = (k + p) % 5 === 0;
			total += q * 2 + (demi ? 1 : 0);
			j['planification--quantites-planifiees'].push({
				name: `QP-${String(++periode).padStart(5, '0')}`,
				parent: ref,
				periode: semaine ? `S${deux(20 + p)}` : MOIS[p],
				quantite: demi ? `${q}.5` : String(q),
				date: semaine ? `${annee}-05-${deux(4 + p)}` : `${annee}-${deux(5 + p)}-01`,
				parenttype: 'Planification'
			});
		}
		j.planification.push({
			name: ref,
			campagne: `${annee}-${annee + 1}`,
			producteur: refFerme(k % 30),
			produit: refPlanifiable(pp),
			quantite_totale: total % 2 ? `${(total - 1) / 2}.5` : String(total / 2),
			unite: estAuKilo(pp) ? 'K' : 'U',
			type_selection: semaine ? 'semaine' : 'mois',
			debouche: DEBOUCHES_R[Math.max(0, (k % 4) - 1)]
		});
	}
	let ligne = 0;
	for (let o = 0; o < 300; o++) {
		const ref = refOffre(o);
		const jour = new Date(Date.UTC(2026, 4, 4 + (o % 40)));
		j.offre.push({
			name: ref,
			date_livraison: jour.toISOString().slice(0, 10),
			producteur: refFerme(o % 30),
			docstatus: o < 240 ? '1' : o < 270 ? '0' : '2',
			debouche: o === 6 || o === 149 ? '' : DEBOUCHES_R[o % 3],
			amended_from: ''
		});
		for (let l = 0; l < 5; l++) {
			const article = ((o * 5 + l) * 7) % 900;
			const it = j.item[article];
			j['offre--ligne-produit'].push({
				name: `LP-${String(++ligne).padStart(5, '0')}`,
				parent: ref,
				produit: it.name,
				quantite: String(((o + l) % 20) + 1),
				unite: it.unite,
				facteur: it.facteur_conversion,
				parenttype: 'Offre'
			});
		}
	}
	let sortie = 0;
	for (let s = 0; s < 10; s++) {
		const ref = `LC-R${deux(s + 1)}`;
		const initiale = s === 3 ? 900 : 1000 + s * 100;
		const nombre = s === 3 ? 0 : s === 9 ? 8 : 4;
		let somme = 0;
		for (let k = 0; k < nombre; k++) {
			const poids = 50 + k * 10;
			somme += poids;
			j['longue-conservation--commande-stock-long'].push({
				name: `CSL-${quatre(++sortie)}`,
				parent: ref,
				poids: String(poids),
				date: `2025-0${1 + k}-15`,
				parenttype: 'Longue Conservation'
			});
		}
		j['longue-conservation'].push({
			name: ref,
			producteur: refFerme(s),
			produit: refPlanifiable(s),
			quantite: String(initiale),
			quantite_restante: String(s === 3 ? 1200 : initiale - somme),
			campagne: '2024-2025',
			date: '2024-10-14',
			entrepot: s % 2 ? 'Ferme R - A' : 'Plateforme R - A'
		});
	}
	const types = ['en transit', 'en direct', 'expédition stock'];
	for (let v = 0; v < 3000; v++) {
		j.commande.push({
			name: `CMD-${quatre(v + 1)}`,
			date: `2026-${deux(5 + (v % 6))}-${deux(1 + (v % 28))}`,
			fournisseur: refFerme(v % 30),
			code_produit: refArticle((v * 11) % 900),
			quantite: String((v % 9) + 1),
			poids: `${(v % 9) + 1}.5`,
			montant: `${(v % 40) + 3}.${deux(v % 100)}`,
			type_livraison: types[v % 3]
		});
	}
	return j;
}

/** Les fichiers CSV du jeu, tels que l'extraction les écrit. */
export function fichiersDuJeu(jeu: JeuBrut): Map<string, string> {
	const fichiers = new Map<string, string>();
	for (const def of LISTE_FERMEE) {
		const colonnes = colonnesDe(def);
		fichiers.set(
			`${def.fichier}.csv`,
			versCsv(
				colonnes,
				jeu[def.fichier].map((v) => colonnes.map((c) => v[c] ?? ''))
			)
		);
	}
	return fichiers;
}

const sql = (v: string) =>
	v === ''
		? 'NULL'
		: /^-?\d+(\.\d+)?$/.test(v)
			? v
			: `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;

/**
 * Une petite sauvegarde fictive au format de celle de Zandoly : les tables de la liste fermée avec une
 * colonne de plus (email_id) qui ne doit jamais sortir, et une table de mots de passe qui ne doit pas être lue.
 */
export function sauvegardeFictive(jeu: JeuBrut): string {
	const lignes = ['-- Sauvegarde fictive pour les essais du lot 13', ''];
	lignes.push(
		'CREATE TABLE `__Auth` (',
		'  `name` varchar(140) NOT NULL,',
		'  `password` text NOT NULL',
		') ENGINE=InnoDB;'
	);
	lignes.push(
		'INSERT INTO `__Auth` VALUES',
		"('compte-r','secret-fictif-a-ne-jamais-lire'),",
		"('compte-s','secret;fictif');"
	);
	for (const def of LISTE_FERMEE) {
		const colonnes = ['email_id', ...colonnesDe(def)];
		lignes.push(`CREATE TABLE \`${def.table}\` (`);
		colonnes.forEach((c) => lignes.push(`  \`${c}\` varchar(140) DEFAULT NULL,`));
		lignes.push('  PRIMARY KEY (`name`)', ') ENGINE=InnoDB;');
		const rangees = jeu[def.fichier];
		if (!rangees.length) continue;
		lignes.push(`INSERT INTO \`${def.table}\` VALUES`);
		rangees.forEach((v, i) =>
			lignes.push(
				`(${colonnes.map((c) => (c === 'email_id' ? "'personne@exemple.invalid'" : sql(v[c] ?? ''))).join(',')})${i === rangees.length - 1 ? ';' : ','}`
			)
		);
	}
	return lignes.join('\n');
}

/** Décisions du scénario S13-08 (fichier decisions.csv). */
export const DECISIONS_S13_08 = [
	'objet;ref_zandoly;decision;valeur;note',
	'produit;R0101;rattacher;Légume R001;premier produit planifiable',
	'produit;R0102;rattacher;Légume R002;premier produit planifiable',
	'produit;R0103;rattacher;Légume R003;premier produit planifiable',
	...[0, 1, 2, 3, 4].map(
		(i) => `produit;R020${i + 1};rattacher;Légume R00${i + 1};produit planifiable d'origine`
	),
	'offre;OFR-0007;debouche;Magasin;',
	'offre;OFR-0150;debouche;Magasin;',
	'stock_long;LC-R04;explique;sortie non saisie;'
].join('\n');
