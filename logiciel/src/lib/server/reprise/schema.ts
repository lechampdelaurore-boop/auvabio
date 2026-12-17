// Tables de la reprise de Zandoly (migrations/0029_reprise_zandoly.sql ; modèle des données § 19.3).
import {
	bigint,
	boolean,
	date,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid
} from 'drizzle-orm/pg-core';
import { debouche, ferme, produit, produitPlanifiable, zone } from '../base/schema';

const milliemes = (nom: string) => bigint(nom, { mode: 'number' }).notNull();

export const repriseLancement = pgTable('reprise_lancement', {
	id: uuid('id').primaryKey().defaultRandom(),
	debut: timestamp('debut', { withTimezone: true }).notNull(),
	fin: timestamp('fin', { withTimezone: true }).notNull(),
	mode: text('mode', { enum: ['simulation', 'ecriture'] }).notNull(),
	empreinte: text('empreinte').notNull(),
	verdict: text('verdict').notNull(),
	bilan: jsonb('bilan').notNull()
});

export const reprisePlanification = pgTable('reprise_planification', {
	id: uuid('id').primaryKey().defaultRandom(),
	refZandoly: text('ref_zandoly').notNull().unique(),
	annee: integer('annee').notNull(),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	produitPlanifiableId: uuid('produit_planifiable_id')
		.notNull()
		.references(() => produitPlanifiable.id),
	deboucheId: uuid('debouche_id').references(() => debouche.id),
	unite: text('unite', { enum: ['kg', 'piece'] }).notNull(),
	saisie: text('saisie', { enum: ['mois', 'semaine'] }).notNull(),
	quantiteTotaleMilliemes: milliemes('quantite_totale_milliemes'),
	lancementId: uuid('lancement_id')
		.notNull()
		.references(() => repriseLancement.id)
});

export const reprisePeriode = pgTable('reprise_planification_periode', {
	id: uuid('id').primaryKey().defaultRandom(),
	refZandoly: text('ref_zandoly').notNull().unique(),
	planificationId: uuid('planification_id')
		.notNull()
		.references(() => reprisePlanification.id),
	periode: text('periode').notNull(),
	date: date('date', { mode: 'string' }),
	quantiteMilliemes: milliemes('quantite_milliemes')
});

export const repriseOffre = pgTable('reprise_offre', {
	id: uuid('id').primaryKey().defaultRandom(),
	refZandoly: text('ref_zandoly').notNull().unique(),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	dateLivraison: date('date_livraison', { mode: 'string' }).notNull(),
	deboucheId: uuid('debouche_id')
		.notNull()
		.references(() => debouche.id),
	etat: text('etat', { enum: ['brouillon', 'envoyee', 'annulee'] }).notNull(),
	amendeRef: text('amende_ref'),
	lancementId: uuid('lancement_id')
		.notNull()
		.references(() => repriseLancement.id)
});

export const repriseOffreLigne = pgTable('reprise_offre_ligne', {
	id: uuid('id').primaryKey().defaultRandom(),
	refZandoly: text('ref_zandoly').notNull().unique(),
	offreId: uuid('offre_id')
		.notNull()
		.references(() => repriseOffre.id),
	produitId: uuid('produit_id').references(() => produit.id),
	produitRef: text('produit_ref').notNull(),
	quantiteMilliemes: milliemes('quantite_milliemes'),
	unite: text('unite'),
	facteurMilliemes: bigint('facteur_milliemes', { mode: 'number' })
});

export const repriseStockLong = pgTable('reprise_stock_long', {
	id: uuid('id').primaryKey().defaultRandom(),
	refZandoly: text('ref_zandoly').notNull().unique(),
	fermeId: uuid('ferme_id')
		.notNull()
		.references(() => ferme.id),
	produitRef: text('produit_ref').notNull(),
	annee: integer('annee'),
	date: date('date', { mode: 'string' }),
	zoneId: uuid('zone_id').references(() => zone.id),
	initialeMilliemes: milliemes('initiale_milliemes'),
	sortiesMilliemes: milliemes('sorties_milliemes'),
	nombreSorties: integer('nombre_sorties').notNull(),
	restanteMilliemes: milliemes('restante_milliemes'),
	ecart: boolean('ecart').notNull(),
	explication: text('explication'),
	lancementId: uuid('lancement_id')
		.notNull()
		.references(() => repriseLancement.id)
});

export const repriseVenteMois = pgTable('reprise_vente_mois', {
	id: uuid('id').primaryKey().defaultRandom(),
	fermeRef: text('ferme_ref').notNull(),
	fermeId: uuid('ferme_id').references(() => ferme.id),
	produitRef: text('produit_ref').notNull(),
	produitId: uuid('produit_id').references(() => produit.id),
	mois: date('mois', { mode: 'string' }).notNull(),
	typeLivraison: text('type_livraison').notNull(),
	lignes: integer('lignes').notNull(),
	quantiteMilliemes: milliemes('quantite_milliemes'),
	poidsMilliemes: milliemes('poids_milliemes'),
	montantCentimes: milliemes('montant_centimes'),
	lancementId: uuid('lancement_id')
		.notNull()
		.references(() => repriseLancement.id)
});
