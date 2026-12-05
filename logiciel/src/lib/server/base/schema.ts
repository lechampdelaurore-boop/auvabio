// Tables du socle, en miroir exact des migrations SQL de logiciel/migrations/.
// Les migrations SQL font foi ; les tests sur une vraie base vérifient que les deux concordent.
import {
	bigint,
	boolean,
	date,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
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
	fermeeLe: instant('fermee_le')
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
			'acces_service'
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
	...suivi()
});
