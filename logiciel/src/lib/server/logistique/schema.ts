// Tables de l'ensemble « logistique » (lot 14 ; D-091, D-107 ; modèle des données § 10), en miroir des
// migrations SQL, qui font foi. Aucune clé étrangère vers le reste du Cageot (LOG-01).
import {
	bigserial,
	boolean,
	customType,
	date,
	integer,
	jsonb,
	pgTable,
	primaryKey,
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

// Lot 14.4 : tournées de livraison (migration 0020).

export const tourneeType = pgTable('logistique_tournee_type', {
	id: uuid('id').primaryKey().defaultRandom(),
	nom: text('nom').notNull(),
	jours: smallint('jours').array().notNull(),
	zone: text('zone'),
	vehiculeId: uuid('vehicule_id').references(() => vehicule.id),
	arrets: jsonb('arrets').notNull().default([]),
	chargements: jsonb('chargements').notNull().default([]),
	actif: boolean('actif').notNull().default(true),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const tourneeJour = pgTable('logistique_tournee_jour', {
	id: uuid('id').primaryKey().defaultRandom(),
	jour: date('jour', { mode: 'string' }).notNull(),
	typeId: uuid('type_id').references(() => tourneeType.id),
	nom: text('nom').notNull(),
	zone: text('zone'),
	vehiculeId: uuid('vehicule_id').references(() => vehicule.id),
	reserveN: integer('reserve_n'),
	reserveD: integer('reserve_d'),
	reserveGrammes: integer('reserve_grammes'),
	reserveMotif: text('reserve_motif'),
	arrets: jsonb('arrets').notNull().default([]),
	chargements: jsonb('chargements').notNull().default([]),
	etat: text('etat', { enum: ['a_valider', 'validee', 'partie', 'terminee', 'supprimee'] })
		.notNull()
		.default('a_valider'),
	jaugeDepart: jsonb('jauge_depart'),
	partieLe: instant('partie_le'),
	avis: jsonb('avis').notNull().default([]),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par'),
	version: integer('version').notNull().default(1)
});

export const sortieClient = pgTable('logistique_sortie_client', {
	id: uuid('id').primaryKey().defaultRandom(),
	jour: date('jour', { mode: 'string' }).notNull(),
	clientRef: text('client_ref').notNull(),
	nature: text('nature', { enum: ['transporteur', 'report'] }).notNull(),
	motif: text('motif'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	creePar: uuid('cree_par'),
	annuleeLe: instant('annulee_le'),
	annuleePar: uuid('annulee_par')
});

export const journee = pgTable('logistique_journee', {
	jour: date('jour', { mode: 'string' }).primaryKey(),
	id: uuid('id').notNull().defaultRandom(),
	etat: text('etat', { enum: ['a_valider', 'validee', 'a_valider_de_nouveau'] })
		.notNull()
		.default('a_valider'),
	valideeLe: instant('validee_le'),
	valideePar: uuid('validee_par'),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	version: integer('version').notNull().default(1)
});

// Lot 14.5 : préparation (migration 0021).

export const preparation = pgTable('logistique_preparation', {
	id: uuid('id').primaryKey().defaultRandom(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeJour.id),
	etat: text('etat', { enum: ['en_cours', 'terminee'] })
		.notNull()
		.default('en_cours'),
	termineeLe: instant('terminee_le'),
	termineePar: uuid('terminee_par'),
	rouverteLe: instant('rouverte_le'),
	rouvertePar: uuid('rouverte_par'),
	creeLe: instant('cree_le').notNull().defaultNow(),
	modifieLe: instant('modifie_le').notNull().defaultNow(),
	version: integer('version').notNull().default(1)
});

export const coche = pgTable(
	'logistique_coche',
	{
		preparationId: uuid('preparation_id')
			.notNull()
			.references(() => preparation.id),
		ligneRef: uuid('ligne_ref').notNull(),
		cocheeLe: instant('cochee_le').notNull(),
		cocheePar: uuid('cochee_par')
	},
	(t) => [primaryKey({ columns: [t.preparationId, t.ligneRef] })]
);

export const NATURES_ANOMALIE = [
	'manquant',
	'refuse_agreage',
	'quantite_modifiee',
	'autre_lot',
	'autre'
] as const;

export const anomalie = pgTable('logistique_anomalie', {
	id: uuid('id').primaryKey().defaultRandom(),
	preparationId: uuid('preparation_id')
		.notNull()
		.references(() => preparation.id),
	ligneRef: uuid('ligne_ref').notNull(),
	nature: text('nature', { enum: NATURES_ANOMALIE }).notNull(),
	colis: integer('colis').notNull(),
	commentaire: text('commentaire'),
	lotRef: text('lot_ref'),
	etat: text('etat', { enum: ['a_envoyer', 'envoyee', 'validee', 'retiree'] })
		.notNull()
		.default('a_envoyer'),
	requeteId: uuid('requete_id'),
	ligneRequeteId: uuid('ligne_requete_id'),
	colisValides: integer('colis_valides'),
	saisieLe: instant('saisie_le').notNull(),
	creePar: uuid('cree_par')
});

// Lot 14.6 : livraison, caisses par client, fin de tournée (migration 0022).

const octets = customType<{ data: Buffer }>({ dataType: () => 'bytea' });

export const photoLivraison = pgTable('logistique_photo', {
	id: uuid('id').primaryKey().defaultRandom(),
	typeMime: text('type_mime').notNull(),
	octets: octets('octets').notNull(),
	empreinte: text('empreinte').notNull(),
	priseLe: instant('prise_le').notNull(),
	creePar: uuid('cree_par'),
	creeLe: instant('cree_le').notNull().defaultNow()
});

export const livraison = pgTable('logistique_livraison', {
	id: uuid('id').primaryKey().defaultRandom(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeJour.id),
	arretId: text('arret_id').notNull(),
	clientRef: text('client_ref').notNull(),
	etat: text('etat', { enum: ['en_cours', 'livree', 'non_livree'] })
		.notNull()
		.default('en_cours'),
	receptionnaire: text('receptionnaire'),
	clientAbsent: boolean('client_absent').notNull().default(false),
	photoDepotId: uuid('photo_depot_id').references(() => photoLivraison.id),
	motifNonLivre: text('motif_non_livre'),
	saisieDifferee: boolean('saisie_differee').notNull().default(false),
	caissesDeposees: jsonb('caisses_deposees').notNull().default({}),
	caissesReprises: jsonb('caisses_reprises').notNull().default({}),
	valideeLe: instant('validee_le'),
	valideePar: uuid('validee_par'),
	version: integer('version').notNull().default(1)
});

export const mouvementCaisse = pgTable('logistique_mouvement_caisse', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	clientRef: text('client_ref').notNull(),
	code: text('code').notNull(),
	quantite: integer('quantite').notNull(),
	nature: text('nature', { enum: ['depot', 'reprise', 'annulation'] }).notNull(),
	livraisonId: uuid('livraison_id')
		.notNull()
		.references(() => livraison.id),
	instant: instant('instant').notNull(),
	creePar: uuid('cree_par')
});

const etatEnvoi = ['a_envoyer', 'envoyee', 'validee', 'retiree'] as const;

export const reserve = pgTable('logistique_reserve', {
	id: uuid('id').primaryKey().defaultRandom(),
	livraisonId: uuid('livraison_id')
		.notNull()
		.references(() => livraison.id),
	ligneRef: uuid('ligne_ref').notNull(),
	categorie: text('categorie', {
		enum: ['manquant', 'deteriore', 'dlc_ddm', 'agreage', 'etiquetage', 'autre']
	}).notNull(),
	colis: integer('colis').notNull(),
	repris: boolean('repris'),
	commentaire: text('commentaire'),
	photoId: uuid('photo_id').references(() => photoLivraison.id),
	etat: text('etat', { enum: etatEnvoi }).notNull().default('a_envoyer'),
	requeteId: uuid('requete_id'),
	ligneRequeteId: uuid('ligne_requete_id'),
	saisieLe: instant('saisie_le').notNull(),
	creePar: uuid('cree_par')
});

export const vente = pgTable('logistique_vente', {
	id: uuid('id').primaryKey().defaultRandom(),
	livraisonId: uuid('livraison_id')
		.notNull()
		.references(() => livraison.id),
	produitRef: uuid('produit_ref').notNull(),
	fermeRef: uuid('ferme_ref').notNull(),
	colis: integer('colis').notNull(),
	caisse: text('caisse'),
	commentaire: text('commentaire'),
	etat: text('etat', { enum: etatEnvoi }).notNull().default('a_envoyer'),
	requeteId: uuid('requete_id'),
	ligneRequeteId: uuid('ligne_requete_id'),
	saisieLe: instant('saisie_le').notNull(),
	creePar: uuid('cree_par')
});

export const finTournee = pgTable('logistique_fin_tournee', {
	id: uuid('id').primaryKey().defaultRandom(),
	tourneeId: uuid('tournee_id')
		.notNull()
		.references(() => tourneeJour.id),
	vehiculeId: uuid('vehicule_id').references(() => vehicule.id),
	etat: text('etat', { enum: ['terminee', 'a_refaire'] }).notNull(),
	compteurDepart: integer('compteur_depart').notNull(),
	compteurRetour: integer('compteur_retour').notNull(),
	heureRetour: instant('heure_retour').notNull(),
	caissesRamenees: jsonb('caisses_ramenees').notNull().default({}),
	ecarts: jsonb('ecarts').notNull().default([]),
	requeteId: uuid('requete_id'),
	valideeLe: instant('validee_le').notNull(),
	valideePar: uuid('validee_par'),
	version: integer('version').notNull().default(1)
});
