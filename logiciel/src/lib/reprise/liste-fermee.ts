// Liste fermée des tables et colonnes lues dans la copie de Zandoly (modèle des données § 19.2, REP-01 ;
// plan de reprise, principe 7). Rien d'autre n'est lu : aucune adresse électronique, aucun téléphone,
// aucune adresse postale, aucun mot de passe, aucune clé.

export interface TableReprise {
	/** Nom du fichier d'entrée, sans « .csv » (REP-02). */
	fichier: string;
	/** Nom de la table dans la sauvegarde de Zandoly. */
	table: string;
	obligatoires: readonly string[];
	facultatives: readonly string[];
	/** Pour une table de lignes partagée : le type de fiche parente retenu (les autres lignes sont écartées). */
	parent?: string;
}

export const LISTE_FERMEE = [
	{
		fichier: 'item-group',
		table: 'tabItem Group',
		obligatoires: ['name', 'is_group'],
		facultatives: ['parent_item_group']
	},
	{
		fichier: 'warehouse',
		table: 'tabWarehouse',
		obligatoires: ['name', 'is_group'],
		facultatives: ['warehouse_name', 'parent_warehouse', 'disabled']
	},
	{
		fichier: 'supplier-group',
		table: 'tabSupplier Group',
		obligatoires: ['name'],
		facultatives: ['parent_supplier_group', 'is_group']
	},
	{
		fichier: 'supplier',
		table: 'tabSupplier',
		obligatoires: ['name', 'supplier_name', 'supplier_group'],
		facultatives: ['disabled', 'code']
	},
	{
		fichier: 'produit-planifiable',
		table: 'tabProduit Planifiable',
		obligatoires: ['name', 'label', 'famille', 'unite'],
		facultatives: ['type_selection', 'disabled']
	},
	{
		fichier: 'produit-planifiable--multiselect-produit',
		table: 'tabMultiSelect Produit',
		obligatoires: ['name', 'produit', 'parent'],
		facultatives: ['parenttype'],
		parent: 'Produit Planifiable'
	},
	{
		fichier: 'item',
		table: 'tabItem',
		obligatoires: [
			'name',
			'item_name',
			'item_group',
			'stock_uom',
			'disabled',
			'unite',
			'facteur_conversion'
		],
		facultatives: ['old_item_code']
	},
	{
		fichier: 'production-campaign',
		table: 'tabProduction Campaign',
		obligatoires: ['name', 'start_year'],
		facultatives: ['end_year']
	},
	{
		fichier: 'planification',
		table: 'tabPlanification',
		obligatoires: ['name', 'campagne', 'producteur', 'produit', 'quantite_totale', 'unite'],
		facultatives: ['type_selection', 'debouche']
	},
	{
		fichier: 'planification--quantites-planifiees',
		table: 'tabQuantites Planifiees',
		obligatoires: ['name', 'parent', 'periode', 'quantite'],
		facultatives: ['date', 'parenttype'],
		parent: 'Planification'
	},
	{
		fichier: 'offre',
		table: 'tabOffre',
		obligatoires: ['name', 'date_livraison', 'producteur', 'docstatus'],
		facultatives: ['debouche', 'amended_from']
	},
	{
		fichier: 'offre--ligne-produit',
		table: 'tabLigne Produit',
		obligatoires: ['name', 'parent', 'produit', 'quantite'],
		facultatives: ['unite', 'facteur', 'parenttype'],
		parent: 'Offre'
	},
	{
		fichier: 'longue-conservation',
		table: 'tabLongue Conservation',
		obligatoires: ['name', 'producteur', 'produit', 'quantite', 'quantite_restante'],
		facultatives: ['campagne', 'date', 'entrepot']
	},
	{
		fichier: 'longue-conservation--commande-stock-long',
		table: 'tabCommande Stock Long',
		obligatoires: ['name', 'parent', 'poids'],
		facultatives: ['date', 'parenttype'],
		parent: 'Longue Conservation'
	},
	{
		fichier: 'commande',
		table: 'tabCommande',
		obligatoires: ['name', 'date', 'fournisseur', 'code_produit'],
		facultatives: ['quantite', 'poids', 'montant', 'type_livraison']
	}
] as const satisfies readonly TableReprise[];

export type NomFichier = (typeof LISTE_FERMEE)[number]['fichier'];

/** Fichiers du dossier de reprise qui ne sont pas des entrées (REP-07, REP-11). */
export const FICHIERS_ANNEXES = [
	'decisions.csv',
	'decisions-proposees.csv',
	'rapport-reprise.md',
	'rapport-reprise.json'
] as const;

export const colonnesDe = (t: TableReprise) => [...t.obligatoires, ...t.facultatives];
