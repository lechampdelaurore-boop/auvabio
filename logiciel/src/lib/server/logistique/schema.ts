// Tables de l'ensemble « logistique » (lot 14 ; D-091, D-107 ; modèle des données § 10), en miroir des
// migrations SQL, qui font foi. Aucune clé étrangère vers le reste du Cageot (LOG-01).
import {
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
