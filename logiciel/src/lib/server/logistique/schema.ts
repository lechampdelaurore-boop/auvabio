// Tables de l'ensemble « logistique » (lot 14 ; D-091, D-107 ; modèle des données § 10), en miroir des
// migrations SQL, qui font foi. Aucune clé étrangère vers le reste du Cageot (LOG-01).
import {
	bigserial,
	boolean,
	date,
	integer,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid
} from 'drizzle-orm/pg-core';

const instant = (nom: string) => timestamp(nom, { withTimezone: true, mode: 'date' });

export const vehicule = pgTable('logistique_vehicule', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	actif: boolean('actif').notNull().default(true),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const capacite = pgTable('logistique_capacite', {
	id: uuid('id').primaryKey().defaultRandom(),
	vehiculeId: uuid('vehicule_id')
		.notNull()
		.references(() => vehicule.id),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	volumeN: integer('volume_n'),
	volumeD: integer('volume_d'),
	chargeUtileGrammes: integer('charge_utile_grammes'),
	reserveN: integer('reserve_n').notNull().default(0),
	reserveD: integer('reserve_d').notNull().default(1),
	reserveGrammes: integer('reserve_grammes').notNull().default(0),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par')
});

export const reservePeriode = pgTable('logistique_reserve_periode', {
	id: uuid('id').primaryKey().defaultRandom(),
	vehiculeId: uuid('vehicule_id')
		.notNull()
		.references(() => vehicule.id),
	duMois: smallint('du_mois').notNull(),
	duJour: smallint('du_jour').notNull(),
	auMois: smallint('au_mois').notNull(),
	auJour: smallint('au_jour').notNull(),
	reserveN: integer('reserve_n').notNull(),
	reserveD: integer('reserve_d').notNull(),
	reserveGrammes: integer('reserve_grammes').notNull(),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	retireeDu: date('retiree_du', { mode: 'string' }),
	retireePar: uuid('retiree_par'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par')
});

export const caisse = pgTable('logistique_caisse', {
	id: uuid('id').primaryKey().defaultRandom(),
	code: text('code').notNull(),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	coefficientN: integer('coefficient_n'),
	coefficientD: integer('coefficient_d'),
	poidsVideGrammes: integer('poids_vide_grammes'),
	placeVideN: integer('place_vide_n'),
	placeVideD: integer('place_vide_d'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par')
});

export const encombrement = pgTable('logistique_encombrement', {
	id: uuid('id').primaryKey().defaultRandom(),
	produitRef: uuid('produit_ref').notNull(),
	valableDu: date('valable_du', { mode: 'string' }).notNull(),
	volumeN: integer('volume_n').notNull(),
	volumeD: integer('volume_d').notNull(),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par')
});

// Lot 14.3 : commandes lues (migration 0019).

export const lecture = pgTable('logistique_lecture', {
	id: uuid('id').primaryKey().defaultRandom(),
	source: text('source').notNull(),
	jour: date('jour', { mode: 'string' }).notNull(),
	commenceeLe: instant('commencee_le').notNull(),
	finieLe: instant('finie_le'),
	appels: integer('appels').notNull().default(0),
	commandesLues: integer('commandes_lues').notNull().default(0),
	lignesLues: integer('lignes_lues').notNull().default(0),
	clientsLus: integer('clients_lus').notNull().default(0),
	resultat: text('resultat', { enum: ['complete', 'arretee_quota', 'erreur'] }).notNull(),
	message: text('message'),
	lanceePar: uuid('lancee_par')
});

export const commandeLue = pgTable('logistique_commande_lue', {
	id: uuid('id').primaryKey().defaultRandom(),
	source: text('source').notNull(),
	ref: text('ref').notNull(),
	jour: date('jour', { mode: 'string' }).notNull(),
	clientRef: text('client_ref').notNull(),
	etat: text('etat', { enum: ['active', 'annulee', 'absente'] }).notNull(),
	empreinte: text('empreinte').notNull(),
	premiereLectureLe: instant('premiere_lecture_le').notNull(),
	lueLe: instant('lue_le').notNull(),
	changeeLe: instant('changee_le')
});

export const ligneLue = pgTable('logistique_ligne_lue', {
	id: uuid('id').primaryKey().defaultRandom(),
	commandeId: uuid('commande_id')
		.notNull()
		.references(() => commandeLue.id),
	ref: text('ref').notNull(),
	produitRefVente: text('produit_ref_vente').notNull(),
	produitRef: uuid('produit_ref'),
	libelle: text('libelle').notNull(),
	fermeRefVente: text('ferme_ref_vente'),
	fermeRef: uuid('ferme_ref'),
	colis: integer('colis').notNull(),
	unites: integer('unites'),
	provenance: text('provenance', { enum: ['stock', 'apport_du_jour', 'a_preciser'] }).notNull(),
	presente: boolean('presente').notNull().default(true)
});

export const clientLu = pgTable('logistique_client_lu', {
	id: uuid('id').primaryKey().defaultRandom(),
	source: text('source').notNull(),
	ref: text('ref').notNull(),
	nom: text('nom').notNull(),
	adresse: text('adresse'),
	telephone: text('telephone'),
	observations: text('observations'),
	luLe: instant('lu_le').notNull()
});

export const appelVente = pgTable('logistique_appel_vente', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	instant: instant('instant').notNull(),
	jour: date('jour', { mode: 'string' }).notNull(),
	nature: text('nature', { enum: ['commandes', 'referentiels'] }).notNull(),
	source: text('source').notNull()
});
