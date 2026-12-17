// Tables du socle, en miroir exact des migrations SQL de logiciel/migrations/.
// Les migrations SQL font foi ; les tests sur une vraie base vérifient que les deux concordent.
import {
	bigint,
	boolean,
	customType,
	date,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	smallint,
	text,
	time,
	timestamp,
	uuid
} from 'drizzle-orm/pg-core';

const instant = (nom: string) => timestamp(nom, { withTimezone: true, mode: 'date' });

export const historique = pgTable('historique', {
	id: uuid('id').primaryKey().defaultRandom(),
	/** Ordre exact d'écriture, attribué par la base. */
	numero: bigint('numero', { mode: 'number' }).generatedAlwaysAsIdentity().unique(),
	objetType: text('objet_type').notNull(),
	objetId: uuid('objet_id').notNull(),
	action: text('action', {
		enum: ['creation', 'modification', 'archivage', 'desarchivage', 'validation', 'refus']
	}).notNull(),
	avant: jsonb('avant'),
	apres: jsonb('apres'),
	auteurType: text('auteur_type', { enum: ['utilisateur', 'acces', 'systeme'] }).notNull(),
	auteurId: uuid('auteur_id'),
	confirmePar: uuid('confirme_par'),
	voie: text('voie', { enum: ['ecran', 'api', 'assistant', 'systeme'] }).notNull(),
	cleDemande: text('cle_demande'),
	instant: instant('instant').notNull().defaultNow()
});

export const reglage = pgTable('reglage', {
	id: uuid('id').primaryKey().defaultRandom(),
	cle: text('cle').notNull(),
	valeur: jsonb('valeur').notNull(),
	valableAPartirDe: instant('valable_a_partir_de').notNull().defaultNow(),
	auteurType: text('auteur_type', { enum: ['utilisateur', 'acces', 'systeme'] }).notNull(),
	auteurId: uuid('auteur_id'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

export const cleDemande = pgTable(
	'cle_demande',
	{
		auteurId: uuid('auteur_id').notNull(),
		cle: text('cle').notNull(),
		action: text('action').notNull(),
		empreinte: text('empreinte').notNull(),
		statut: integer('statut'),
		reponse: jsonb('reponse'),
		instant: instant('instant').notNull().defaultNow()
	},
	(table) => [primaryKey({ columns: [table.auteurId, table.cle] })]
);

export type ActionHistorique = (typeof historique.$inferInsert)['action'];

// Lot 0.3 : comptes, rôles, sessions, journal des accès (migrations/0002_comptes_roles.sql).

export const ROLES = ['ferme', 'coordination', 'batiment', 'bureau', 'administration'] as const;
export type Role = (typeof ROLES)[number];

export const utilisateur = pgTable('utilisateur', {
	id: uuid('id').primaryKey().defaultRandom(),
	nomAffiche: text('nom_affiche').notNull(),
	adresse: text('adresse').notNull(),
	motDePasse: text('mot_de_passe'),
	secondFacteurChiffre: text('second_facteur_chiffre'),
	secondFacteurDernierPas: bigint('second_facteur_dernier_pas', { mode: 'number' }),
	etat: text('etat', { enum: ['invite', 'actif', 'suspendu', 'retire'] })
		.notNull()
		.default('invite'),
	dernierAcces: instant('dernier_acces'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const attributionRole = pgTable('attribution_role', {
	id: uuid('id').primaryKey().defaultRandom(),
	utilisateurId: uuid('utilisateur_id')
		.notNull()
		.references(() => utilisateur.id),
	role: text('role', { enum: ROLES }).notNull(),
	fermeId: uuid('ferme_id'),
	droitSaisieControle: boolean('droit_saisie_controle').notNull().default(false),
	du: date('du', { mode: 'string' }).notNull().defaultNow(),
	au: date('au', { mode: 'string' }),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	retireLe: instant('retire_le'),
	retirePar: uuid('retire_par')
});

export const invitation = pgTable('invitation', {
	empreinte: text('empreinte').primaryKey(),
	utilisateurId: uuid('utilisateur_id')
		.notNull()
		.references(() => utilisateur.id),
	expireLe: instant('expire_le').notNull(),
	utiliseeLe: instant('utilisee_le'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

export const session = pgTable('session', {
	empreinte: text('empreinte').primaryKey(),
	utilisateurId: uuid('utilisateur_id')
		.notNull()
		.references(() => utilisateur.id),
	etape: text('etape', { enum: ['second_facteur', 'ouverte'] }).notNull(),
	creeLe: instant('cree_le').notNull().defaultNow(),
	expireLe: instant('expire_le').notNull(),
	derniereActivite: instant('derniere_activite').notNull().defaultNow(),
	fermeeLe: instant('fermee_le'),
	/** Défi à usage unique d'une cérémonie de clé physique en cours (D-068). */
	defi: text('defi'),
	defiExpireLe: instant('defi_expire_le')
});

// Lot 0.4 : accès de service (migrations/0003_acces_service.sql).

export interface LimitesAppels {
	par_seconde: number;
	par_minute: number;
	par_jour: number;
}

export const accesService = pgTable('acces_service', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	responsableId: uuid('responsable_id')
		.notNull()
		.references(() => utilisateur.id),
	role: text('role', { enum: ROLES }).notNull(),
	fermeId: uuid('ferme_id'),
	niveau: integer('niveau').notNull().default(1),
	limites: jsonb('limites').$type<LimitesAppels>().notNull(),
	empreinteSecret: text('empreinte_secret').notNull().unique(),
	etat: text('etat', { enum: ['actif', 'suspendu', 'revoque'] })
		.notNull()
		.default('actif'),
	expireLe: instant('expire_le').notNull(),
	dernierAppel: instant('dernier_appel'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par').references(() => utilisateur.id),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const journalAcces = pgTable('journal_acces', {
	id: uuid('id').primaryKey().defaultRandom(),
	numero: bigint('numero', { mode: 'number' }).generatedAlwaysAsIdentity().unique(),
	utilisateurId: uuid('utilisateur_id').references(() => utilisateur.id),
	accesId: uuid('acces_id').references(() => accesService.id),
	action: text('action', {
		enum: [
			'connexion',
			'echec_connexion',
			'deconnexion',
			'invitation',
			'activation',
			'changement_droit',
			'retrait_acces',
			'export',
			'refus_action',
			'acces_service',
			'cle_physique'
		]
	}).notNull(),
	resultat: text('resultat').notNull(),
	instant: instant('instant').notNull().defaultNow()
});

// Lot 1.1 : secteurs et fermes (migrations/0004_fermes_secteurs.sql).

const suivi = () => ({
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const secteur = pgTable('secteur', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const ETATS_FERME = ['active', 'suspendue', 'sortie'] as const;

export const ferme = pgTable('ferme', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	nomCourt: text('nom_court').notNull(),
	etat: text('etat', { enum: ETATS_FERME }).notNull().default('active'),
	secteurId: uuid('secteur_id').references(() => secteur.id),
	nomMasqueClients: boolean('nom_masque_clients').notNull().default(false),
	refZandoly: text('ref_zandoly'),
	refSocleo: text('ref_socleo'),
	refOtf: text('ref_otf'),
	...suivi(),
	/** Lot 10 bis.2 (migrations/0028) : minimum de livraison en colis ; vide : aucun (ENT-12, Q-058). */
	minimumLivraisonColis: integer('minimum_livraison_colis')
});

// Lot 1.2 : produits et ce qui les décrit (migrations/0005_produits.sql).

export const famille = pgTable('famille', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	ordre: integer('ordre').notNull().default(0),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const debouche = pgTable('debouche', {
	id: uuid('id').primaryKey().defaultRandom(),
	code: text('code').notNull(),
	nom: text('nom').notNull(),
	ordre: integer('ordre').notNull().default(0),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const emballage = pgTable('emballage', {
	id: uuid('id').primaryKey().defaultRandom(),
	code: text('code').notNull(),
	nom: text('nom').notNull(),
	contenance: text('contenance'),
	consigneCentimes: integer('consigne_centimes'),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const conditionnement = pgTable('conditionnement', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	unitesParColis: integer('unites_par_colis'),
	poidsNetGrammes: integer('poids_net_grammes'),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const UNITES_PLANIFICATION = ['colis', 'kg', 'piece'] as const;

export const produitPlanifiable = pgTable('produit_planifiable', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	familleId: uuid('famille_id')
		.notNull()
		.references(() => famille.id),
	unitePlanification: text('unite_planification', { enum: UNITES_PLANIFICATION })
		.notNull()
		.default('colis'),
	actif: boolean('actif').notNull().default(true),
	refZandoly: text('ref_zandoly'),
	...suivi(),
	/** Lot 6.2 (migrations/0027) : conditionnement qui donne l'équivalent en colis (PLA-02). */
	conditionnementReferenceId: uuid('conditionnement_reference_id').references(
		() => conditionnement.id
	)
});

export const ROLES_SITE = ['principale', 'secondaire', 'rendez_vous'] as const;

// Lot 1.3 : sites et zones (migrations/0006_sites_zones.sql).
export const site = pgTable('site', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	role: text('role', { enum: ROLES_SITE }).notNull().default('principale'),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const zone = pgTable('zone', {
	id: uuid('id').primaryKey().defaultRandom(),
	siteId: uuid('site_id')
		.notNull()
		.references(() => site.id),
	nom: text('nom').notNull(),
	ordreReleve: integer('ordre_releve').notNull().default(0),
	actif: boolean('actif').notNull().default(true),
	...suivi()
});

export const UNITES_STOCK = ['kg', 'piece'] as const;

export const produit = pgTable('produit', {
	id: uuid('id').primaryKey().defaultRandom(),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	conditionnementId: uuid('conditionnement_id')
		.notNull()
		.references(() => conditionnement.id),
	deboucheId: uuid('debouche_id').references(() => debouche.id),
	libelle: text('libelle').notNull(),
	uniteStock: text('unite_stock', { enum: UNITES_STOCK }).notNull().default('kg'),
	poidsColisGrammes: integer('poids_colis_grammes'),
	emballageId: uuid('emballage_id').references(() => emballage.id),
	caisseAPreciser: boolean('caisse_a_preciser').notNull().default(false),
	conservationJours: integer('conservation_jours'),
	zoneDefautId: uuid('zone_defaut_id').references(() => zone.id),
	gereParLot: boolean('gere_par_lot').notNull().default(true),
	actif: boolean('actif').notNull().default(true),
	refZandoly: text('ref_zandoly'),
	refSocleo: text('ref_socleo'),
	refOtf: text('ref_otf'),
	...suivi()
});

// Lot 2 : circuit des requêtes (migrations/0007_requetes.sql).

export const ETATS_REQUETE = [
	'brouillon',
	'envoyee',
	'validee_en_partie',
	'renvoyee',
	'validee',
	'annulee'
] as const;
export const ETATS_LIGNE = ['en_attente', 'validee', 'renvoyee', 'a_refaire'] as const;

export const requete = pgTable('requete', {
	id: uuid('id').primaryKey().defaultRandom(),
	type: text('type').notNull(),
	etat: text('etat', { enum: ETATS_REQUETE }).notNull().default('brouillon'),
	auteurType: text('auteur_type', { enum: ['utilisateur', 'acces'] }).notNull(),
	auteurId: uuid('auteur_id').notNull(),
	fermeId: uuid('ferme_id').references(() => ferme.id),
	zoneId: uuid('zone_id').references(() => zone.id),
	saisieLe: instant('saisie_le').notNull(),
	recueLe: instant('recue_le').notNull().defaultNow(),
	envoyeeLe: instant('envoyee_le'),
	cleAppareil: text('cle_appareil'),
	commentaire: text('commentaire'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	version: integer('version').notNull().default(1)
});

export const ligneRequete = pgTable('ligne_requete', {
	id: uuid('id').primaryKey().defaultRandom(),
	requeteId: uuid('requete_id')
		.notNull()
		.references(() => requete.id),
	numero: integer('numero').notNull(),
	cible: text('cible').notNull(),
	quantite: integer('quantite'),
	poidsGrammes: integer('poids_grammes'),
	nonTrouve: boolean('non_trouve').notNull().default(false),
	saisieLe: instant('saisie_le').notNull(),
	theorique: integer('theorique'),
	etat: text('etat', { enum: ETATS_LIGNE }).notNull().default('en_attente'),
	commentaireControle: text('commentaire_controle'),
	controleeParType: text('controlee_par_type', { enum: ['utilisateur', 'acces'] }),
	controleePar: uuid('controlee_par'),
	controleeLe: instant('controlee_le'),
	version: integer('version').notNull().default(1),
	/** Précision de la personne qui contrôle (migrations/0009), lue par le type de la requête. */
	complement: jsonb('complement').$type<Record<string, unknown>>()
});

// Lot 3.1 : stock par lot et mouvements (migrations/0008_stock.sql).

export const TYPES_STOCK = [
	'courte_duree',
	'longue_conservation',
	'achat_revente',
	// Produits transformés de fermes adhérentes, vendus pour leur compte (D-080, migrations/0016).
	'depot_vente',
	'transit'
] as const;
export const ORIGINES_LOT = [
	'reception',
	'trouve_au_releve',
	'reprise_zandoly',
	'declaration_longue_conservation',
	'saisie_directe'
] as const;
export const TYPES_MOUVEMENT = [
	'entree',
	'sortie',
	'transfert',
	'recalage',
	'perte',
	'retour_ferme',
	'correction'
] as const;

export const compteurLot = pgTable('compteur_lot', {
	annee: integer('annee').primaryKey(),
	dernier: integer('dernier').notNull()
});

export const lot = pgTable('lot', {
	id: uuid('id').primaryKey().defaultRandom(),
	numero: text('numero').notNull(),
	produitId: uuid('produit_id')
		.notNull()
		.references(() => produit.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	typeStock: text('type_stock', { enum: TYPES_STOCK }).notNull().default('courte_duree'),
	entreLe: date('entre_le', { mode: 'string' }).notNull(),
	limiteLe: date('limite_le', { mode: 'string' }),
	zoneId: uuid('zone_id').references(() => zone.id),
	origine: text('origine', { enum: ORIGINES_LOT }).notNull().default('saisie_directe'),
	campagne: text('campagne'),
	palox: integer('palox'),
	commentaire: text('commentaire'),
	quantiteInitiale: integer('quantite_initiale').notNull(),
	poidsInitialGrammes: integer('poids_initial_grammes'),
	...suivi()
});

export const mouvementStock = pgTable('mouvement_stock', {
	id: uuid('id').primaryKey().defaultRandom(),
	numero: bigint('numero', { mode: 'number' }).generatedAlwaysAsIdentity().unique(),
	lotId: uuid('lot_id')
		.notNull()
		.references(() => lot.id),
	type: text('type', { enum: TYPES_MOUVEMENT }).notNull(),
	quantite: integer('quantite').notNull(),
	poidsGrammes: integer('poids_grammes'),
	prendEffetLe: instant('prend_effet_le').notNull(),
	motif: text('motif'),
	ligneRequeteId: uuid('ligne_requete_id').references(() => ligneRequete.id),
	zoneDepartId: uuid('zone_depart_id').references(() => zone.id),
	zoneArriveeId: uuid('zone_arrivee_id').references(() => zone.id),
	auteurType: text('auteur_type', { enum: ['utilisateur', 'acces', 'systeme'] }).notNull(),
	auteurId: uuid('auteur_id'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

// Lot 3.2b : photos et justificatifs de perte (migrations/0010_photos_justificatifs.sql).

const octets = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

export const TYPES_PHOTO = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const photo = pgTable('photo', {
	id: uuid('id').primaryKey().defaultRandom(),
	ligneRequeteId: uuid('ligne_requete_id').references(() => ligneRequete.id),
	lotId: uuid('lot_id').references(() => lot.id),
	typeMime: text('type_mime', { enum: TYPES_PHOTO }).notNull(),
	octets: octets('octets').notNull(),
	empreinte: text('empreinte').notNull(),
	priseLe: instant('prise_le').notNull(),
	cleAppareil: text('cle_appareil').unique(),
	auteurType: text('auteur_type', { enum: ['utilisateur', 'acces', 'systeme'] }).notNull(),
	auteurId: uuid('auteur_id'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

export const ETATS_JUSTIFICATIF = ['brouillon', 'relu', 'envoye'] as const;

export const justificatifPerte = pgTable('justificatif_perte', {
	id: uuid('id').primaryKey().defaultRandom(),
	mouvementId: uuid('mouvement_id')
		.notNull()
		.unique()
		.references(() => mouvementStock.id),
	lotId: uuid('lot_id')
		.notNull()
		.references(() => lot.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	texte: text('texte').notNull(),
	etat: text('etat', { enum: ETATS_JUSTIFICATIF }).notNull().default('brouillon'),
	reluPar: uuid('relu_par'),
	reluLe: instant('relu_le'),
	envoyePar: uuid('envoye_par'),
	envoyeLe: instant('envoye_le'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

// Règle des 15 jours / 7 jours (migrations/0017_regle_15_jours.sql, D-081) : qui porte une perte d'un lot
// de courte durée, proposé par Le Cageot puis confirmé ou changé par la coordination.

export const CHARGES_PERTE = ['ferme', 'association'] as const;

export const chargePerte = pgTable('charge_perte', {
	id: uuid('id').primaryKey().defaultRandom(),
	mouvementId: uuid('mouvement_id')
		.notNull()
		.unique()
		.references(() => mouvementStock.id),
	lotId: uuid('lot_id')
		.notNull()
		.references(() => lot.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	entreLe: date('entre_le', { mode: 'string' }).notNull(),
	sortieLe: date('sortie_le', { mode: 'string' }).notNull(),
	ageJours: integer('age_jours').notNull(),
	proposee: text('proposee', { enum: CHARGES_PERTE }).notNull(),
	retenue: text('retenue', { enum: CHARGES_PERTE }).notNull(),
	motifChangement: text('motif_changement'),
	recuperableJusquAu: date('recuperable_jusqu_au', { mode: 'string' }),
	confirmeeParType: text('confirmee_par_type', {
		enum: ['utilisateur', 'acces', 'systeme']
	}).notNull(),
	confirmeePar: uuid('confirmee_par'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

// Lot 4 : calendrier des ventes en réglages (migrations/0011_calendrier.sql).

export const tourneeType = pgTable('tournee_type', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	actif: boolean('actif').notNull().default(true),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const tourneeRegle = pgTable('tournee_regle', {
	id: uuid('id').primaryKey().defaultRandom(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeType.id),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	jourLivraison: smallint('jour_livraison').notNull(),
	limiteOffresJours: smallint('limite_offres_jours').notNull(),
	limiteOffresHeure: time('limite_offres_heure').notNull(),
	bonCommandeJours: smallint('bon_commande_jours').notNull(),
	bonCommandeHeure: time('bon_commande_heure').notNull(),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par')
});

export const tourneeRegleDebouche = pgTable(
	'tournee_regle_debouche',
	{
		regleId: uuid('regle_id')
			.notNull()
			.references(() => tourneeRegle.id),
		deboucheId: uuid('debouche_id')
			.notNull()
			.references(() => debouche.id)
	},
	(t) => [primaryKey({ columns: [t.regleId, t.deboucheId] })]
);

export const tourneeRegleLivraison = pgTable(
	'tournee_regle_livraison',
	{
		regleId: uuid('regle_id')
			.notNull()
			.references(() => tourneeRegle.id),
		secteurId: uuid('secteur_id')
			.notNull()
			.references(() => secteur.id),
		jourRelatif: smallint('jour_relatif').notNull(),
		debut: time('debut').notNull(),
		fin: time('fin').notNull(),
		siteId: uuid('site_id')
			.notNull()
			.references(() => site.id)
	},
	(t) => [primaryKey({ columns: [t.regleId, t.secteurId] })]
);

export const REGLES_FERIE = ['avancer', 'reculer', 'supprimer'] as const;

export const jourFerie = pgTable('jour_ferie', {
	jour: date('jour', { mode: 'string' }).primaryKey(),
	nom: text('nom').notNull(),
	regle: text('regle', { enum: REGLES_FERIE }).notNull(),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const ETATS_DATE_VENTE = ['ouverte', 'fermee', 'annulee'] as const;

export const dateVente = pgTable('date_vente', {
	id: uuid('id').primaryKey().defaultRandom(),
	jour: date('jour', { mode: 'string' }).notNull(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeType.id),
	regleId: uuid('regle_id')
		.notNull()
		.references(() => tourneeRegle.id),
	deboucheId: uuid('debouche_id')
		.notNull()
		.references(() => debouche.id),
	jourPrevu: date('jour_prevu', { mode: 'string' }).notNull(),
	limiteOffres: instant('limite_offres').notNull(),
	bonCommande: instant('bon_commande').notNull(),
	etat: text('etat', { enum: ETATS_DATE_VENTE }).notNull().default('ouverte'),
	motif: text('motif'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const indisponibiliteFerme = pgTable('indisponibilite_ferme', {
	id: uuid('id').primaryKey().defaultRandom(),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	du: date('du', { mode: 'string' }).notNull(),
	au: date('au', { mode: 'string' }).notNull(),
	motif: text('motif'),
	retireeLe: instant('retiree_le'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const ETATS_PROPOSITION = [
	'proposee',
	'confirmee',
	'refusee',
	'expiree',
	'a_refaire'
] as const;

/** Proposition d'action d'un assistant, à confirmer par une personne (F25-R12 ; D-065). */
export const proposition = pgTable('proposition', {
	id: uuid('id').primaryKey().defaultRandom(),
	accesId: uuid('acces_id')
		.notNull()
		.references(() => accesService.id),
	action: text('action').notNull(),
	parametres: jsonb('parametres').notNull(),
	raison: text('raison'),
	simulation: jsonb('simulation'),
	etat: text('etat', { enum: ETATS_PROPOSITION }).notNull().default('proposee'),
	proposeeLe: instant('proposee_le').notNull(),
	expireLe: instant('expire_le').notNull(),
	decideeLe: instant('decidee_le'),
	decideePar: uuid('decidee_par').references(() => utilisateur.id),
	motif: text('motif'),
	resultat: jsonb('resultat'),
	version: integer('version').notNull().default(1)
});

export const ETATS_ALERTE = ['ouverte', 'traitee', 'classee'] as const;

/** Alerte pour un rôle, avec suppléant ; réglée à la source, jamais effacée (F24-R01, R02 ; D-067). */
export const alerte = pgTable('alerte', {
	id: uuid('id').primaryKey().defaultRandom(),
	type: text('type').notNull(),
	message: text('message').notNull(),
	objetType: text('objet_type').notNull(),
	objetId: uuid('objet_id').notNull(),
	details: jsonb('details').notNull().default({}),
	destinataire: text('destinataire', { enum: ROLES }).notNull(),
	suppleant: text('suppleant', { enum: ROLES }),
	etat: text('etat', { enum: ETATS_ALERTE }).notNull().default('ouverte'),
	creeeLe: instant('creee_le').notNull(),
	fermeeLe: instant('fermee_le'),
	fermeePar: uuid('fermee_par').references(() => utilisateur.id),
	motif: text('motif'),
	version: integer('version').notNull().default(1),
	/** Ferme concernée, quand l'alerte est destinée aux fermes : elle seule la voit (D-108). */
	fermeId: uuid('ferme_id').references(() => ferme.id)
});

/** Clé physique d'une personne, second facteur WebAuthn (F02-R04 ; D-068) : seule la clé publique est gardée. */
export const clePhysique = pgTable('cle_physique', {
	id: uuid('id').primaryKey().defaultRandom(),
	utilisateurId: uuid('utilisateur_id')
		.notNull()
		.references(() => utilisateur.id),
	nom: text('nom').notNull(),
	identifiant: text('identifiant').notNull().unique(),
	clePublique: text('cle_publique').notNull(),
	compteur: bigint('compteur', { mode: 'number' }).notNull().default(0),
	transports: text('transports').array().notNull().default([]),
	ajouteeLe: instant('ajoutee_le').notNull(),
	derniereUtilisation: instant('derniere_utilisation'),
	retireeLe: instant('retiree_le'),
	retireePar: uuid('retiree_par').references(() => utilisateur.id)
});

/** Accès du livreur extérieur : un jour, une tournée, expire seul (F02-R07 ; D-069). */
export const accesLivreur = pgTable('acces_livreur', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	jour: date('jour', { mode: 'string' }).notNull(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeType.id),
	empreinte: text('empreinte').notNull().unique(),
	expireLe: instant('expire_le').notNull(),
	creeLe: instant('cree_le').notNull(),
	creePar: uuid('cree_par')
		.notNull()
		.references(() => utilisateur.id),
	revoqueLe: instant('revoque_le'),
	revoquePar: uuid('revoque_par').references(() => utilisateur.id),
	ouvertures: integer('ouvertures').notNull().default(0),
	derniereOuverture: instant('derniere_ouverture')
});

// Lot 5.2 : offres des fermes (migrations/0024_offres.sql ; modèle des données § 11).

export const ETATS_OFFRE = ['brouillon', 'envoyee', 'validee'] as const;

export const offre = pgTable('offre', {
	id: uuid('id').primaryKey().defaultRandom(),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	dateVenteId: uuid('date_vente_id')
		.notNull()
		.references(() => dateVente.id),
	etat: text('etat', { enum: ETATS_OFFRE }).notNull().default('brouillon'),
	mot: text('mot'),
	envoyeeLe: instant('envoyee_le'),
	envoyeePar: uuid('envoyee_par'),
	valideeLe: instant('validee_le'),
	valideePar: uuid('validee_par'),
	...suivi()
});

export const ligneOffre = pgTable('ligne_offre', {
	id: uuid('id').primaryKey().defaultRandom(),
	offreId: uuid('offre_id')
		.notNull()
		.references(() => offre.id),
	produitId: uuid('produit_id')
		.notNull()
		.references(() => produit.id),
	quantite: integer('quantite').notNull(),
	moyenneReference: integer('moyenne_reference'),
	refusMotif: text('refus_motif'),
	refuseeLe: instant('refusee_le'),
	refuseePar: uuid('refusee_par'),
	...suivi()
});

// Lot 7.2 : prix communs et mercuriale (migrations/0025_prix_mercuriale.sql ; D-121).

export const UNITES_PRIX_BASE = ['kg', 'piece', 'colis'] as const;

export const prix = pgTable('prix', {
	id: uuid('id').primaryKey().defaultRandom(),
	produitId: uuid('produit_id')
		.notNull()
		.references(() => produit.id),
	deboucheId: uuid('debouche_id').references(() => debouche.id),
	unite: text('unite', { enum: UNITES_PRIX_BASE }).notNull(),
	centimes: integer('centimes'),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	saisiLe: instant('saisi_le').notNull().defaultNow(),
	saisiPar: uuid('saisi_par')
});

export const mercuriale = pgTable('mercuriale', {
	id: uuid('id').primaryKey().defaultRandom(),
	dateVenteId: uuid('date_vente_id')
		.notNull()
		.references(() => dateVente.id),
	numero: integer('numero').notNull(),
	publieeLe: instant('publiee_le').notNull().defaultNow(),
	publieePar: uuid('publiee_par')
});

export const ligneMercuriale = pgTable('ligne_mercuriale', {
	id: uuid('id').primaryKey().defaultRandom(),
	mercurialeId: uuid('mercuriale_id')
		.notNull()
		.references(() => mercuriale.id),
	produitId: uuid('produit_id')
		.notNull()
		.references(() => produit.id),
	offert: integer('offert').notNull(),
	aValider: integer('a_valider').notNull(),
	stock: integer('stock').notNull(),
	disponible: integer('disponible').notNull(),
	unite: text('unite', { enum: UNITES_PRIX_BASE }).notNull(),
	prixUniteCentimes: integer('prix_unite_centimes').notNull(),
	prixColisCentimes: integer('prix_colis_centimes').notNull()
});

// Lot 8.2 : commandes de stock aux fermes (migrations/0026_commandes_stock.sql ; D-122).

export const ETATS_COMMANDE_STOCK = ['brouillon', 'envoyee', 'annulee'] as const;
export const REPONSES_COMMANDE_STOCK = ['livrerai', 'partie', 'non'] as const;

export const commandeStock = pgTable('commande_stock', {
	id: uuid('id').primaryKey().defaultRandom(),
	numero: integer('numero').generatedByDefaultAsIdentity().unique(),
	jourLivraison: date('jour_livraison', { mode: 'string' }).notNull(),
	etat: text('etat', { enum: ETATS_COMMANDE_STOCK }).notNull().default('brouillon'),
	limiteReponse: instant('limite_reponse'),
	horaires: text('horaires'),
	envoyeeLe: instant('envoyee_le'),
	envoyeePar: uuid('envoyee_par'),
	annuleeLe: instant('annulee_le'),
	annuleePar: uuid('annulee_par'),
	motifAnnulation: text('motif_annulation'),
	...suivi(),
	/** Lot 10 bis.2 (migrations/0028) : fermes gardées sous leur minimum à la préparation (ENT-13). */
	sousMinimum: jsonb('sous_minimum').$type<SousMinimum[]>()
});

export interface SousMinimum {
	ferme_id: string;
	total: number;
	minimum: number;
	motif: string;
}

export const ligneCommandeStock = pgTable('ligne_commande_stock', {
	id: uuid('id').primaryKey().defaultRandom(),
	commandeId: uuid('commande_id')
		.notNull()
		.references(() => commandeStock.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	produitId: uuid('produit_id')
		.notNull()
		.references(() => produit.id),
	colis: integer('colis').notNull()
});

export interface PromesseCommandeStock {
	produit_id: string;
	demande: number;
	promis: number;
}

export const reponseCommandeStock = pgTable('reponse_commande_stock', {
	id: uuid('id').primaryKey().defaultRandom(),
	commandeId: uuid('commande_id')
		.notNull()
		.references(() => commandeStock.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	reponse: text('reponse', { enum: REPONSES_COMMANDE_STOCK }).notNull(),
	promis: jsonb('promis').$type<PromesseCommandeStock[]>(),
	motif: text('motif'),
	mot: text('mot'),
	reponduLe: instant('repondu_le').notNull(),
	reponduPar: uuid('repondu_par')
});

// Lot 6.2 : planification par lots (migrations/0027_planification.sql ; D-123).

export const ETATS_LOT_PLANIFICATION = ['actif', 'supprime'] as const;
export const ETATS_DEMANDE_LOT = ['attente', 'retiree', 'acceptee', 'refusee'] as const;
export const SENS_ALEA = ['moins', 'plus'] as const;
export const MOTIFS_ALEA = ['climat', 'maladie', 'erreur', 'autre'] as const;

export const campagnePlanification = pgTable('campagne_planification', {
	id: uuid('id').primaryKey().defaultRandom(),
	annee: integer('annee').notNull().unique(),
	positionnementOuvert: boolean('positionnement_ouvert').notNull().default(false),
	...suivi()
});

export const ventesEstimees = pgTable('ventes_estimees', {
	id: uuid('id').primaryKey().defaultRandom(),
	campagneId: uuid('campagne_id')
		.notNull()
		.references(() => campagnePlanification.id),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	quantites: integer('quantites').array().notNull(),
	...suivi()
});

export const lotPlanification = pgTable('lot_planification', {
	id: uuid('id').primaryKey().defaultRandom(),
	campagneId: uuid('campagne_id')
		.notNull()
		.references(() => campagnePlanification.id),
	numero: integer('numero').notNull(),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	deboucheId: uuid('debouche_id').references(() => debouche.id),
	quantiteMois: integer('quantite_mois').notNull(),
	moisDebut: smallint('mois_debut').notNull(),
	moisFin: smallint('mois_fin').notNull(),
	etat: text('etat', { enum: ETATS_LOT_PLANIFICATION }).notNull().default('actif'),
	...suivi()
});

export const partLot = pgTable('part_lot', {
	id: uuid('id').primaryKey().defaultRandom(),
	lotId: uuid('lot_id')
		.notNull()
		.references(() => lotPlanification.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	part: integer('part').notNull(),
	changeLe: instant('change_le').notNull(),
	changePar: uuid('change_par')
});

export const demandeLot = pgTable('demande_lot', {
	id: uuid('id').primaryKey().defaultRandom(),
	lotId: uuid('lot_id')
		.notNull()
		.references(() => lotPlanification.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	partDemandee: integer('part_demandee').notNull(),
	etat: text('etat', { enum: ETATS_DEMANDE_LOT }).notNull().default('attente'),
	demandeeLe: instant('demandee_le').notNull(),
	demandeePar: uuid('demandee_par'),
	repondueLe: instant('repondue_le'),
	repondueePar: uuid('repondue_par'),
	partAttribuee: integer('part_attribuee'),
	motifRefus: text('motif_refus')
});

export const aleaPlanification = pgTable('alea_planification', {
	id: uuid('id').primaryKey().defaultRandom(),
	campagneId: uuid('campagne_id')
		.notNull()
		.references(() => campagnePlanification.id),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	deboucheId: uuid('debouche_id').references(() => debouche.id),
	sens: text('sens', { enum: SENS_ALEA }).notNull(),
	pourcentage: integer('pourcentage'),
	mois: smallint('mois'),
	motif: text('motif', { enum: MOTIFS_ALEA }).notNull(),
	mot: text('mot'),
	envoyeLe: instant('envoye_le').notNull(),
	envoyePar: uuid('envoye_par'),
	prisEnCompteLe: instant('pris_en_compte_le'),
	prisEnComptePar: uuid('pris_en_compte_par')
});

// Lot 10 bis.2 : aide aux entrées en stock (migrations/0028_entrees_stock.sql ; D-124).

export const venteSemaine = pgTable('vente_semaine', {
	id: uuid('id').primaryKey().defaultRandom(),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	semaine: date('semaine', { mode: 'string' }).notNull(),
	colis: integer('colis').notNull(),
	aJourAu: instant('a_jour_au').notNull(),
	...suivi()
});
