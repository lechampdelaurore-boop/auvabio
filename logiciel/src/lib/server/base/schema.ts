// Tables du socle, en miroir exact de migrations/0001_socle_historique.sql.
// Les migrations SQL font foi ; les tests sur une vraie base vérifient que les deux concordent.
import {
	bigint,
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
