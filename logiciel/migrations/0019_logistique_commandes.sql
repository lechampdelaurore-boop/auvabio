-- Lot 14.3 : commandes lues dans l'outil de vente, en lecture seule (D-077, D-092, D-105, D-107 ;
-- modèle des données § 10.3). Copie de lecture : jamais renvoyée à l'outil de vente (LOG-03).
-- Les coordonnées des clients sont des données personnelles : base seulement, jamais dans les journaux (LOG-07).

-- Journal de chaque lecture : ce qui a été lu, combien d'appels, comment elle s'est finie.
CREATE TABLE logistique_lecture (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	source text NOT NULL CHECK (source ~ '^[a-z0-9_]{1,30}$'),
	jour date NOT NULL,
	commencee_le timestamptz NOT NULL,
	finie_le timestamptz,
	appels integer NOT NULL DEFAULT 0 CHECK (appels >= 0),
	commandes_lues integer NOT NULL DEFAULT 0,
	lignes_lues integer NOT NULL DEFAULT 0,
	clients_lus integer NOT NULL DEFAULT 0,
	resultat text NOT NULL CHECK (resultat IN ('complete', 'arretee_quota', 'erreur')),
	message text CHECK (message IS NULL OR length(message) <= 500),
	lancee_par uuid
);
CREATE INDEX logistique_lecture_jour ON logistique_lecture (jour, commencee_le);

-- Commande lue : état « absente » quand une lecture complète du jour ne la trouve plus (signalée, jamais effacée).
CREATE TABLE logistique_commande_lue (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	source text NOT NULL CHECK (source ~ '^[a-z0-9_]{1,30}$'),
	ref text NOT NULL CHECK (length(ref) BETWEEN 1 AND 80),
	jour date NOT NULL,
	client_ref text NOT NULL CHECK (length(client_ref) BETWEEN 1 AND 80),
	etat text NOT NULL CHECK (etat IN ('active', 'annulee', 'absente')),
	empreinte text NOT NULL,
	premiere_lecture_le timestamptz NOT NULL,
	lue_le timestamptz NOT NULL,
	changee_le timestamptz,
	CONSTRAINT logistique_commande_lue_ref UNIQUE (source, ref)
);
CREATE INDEX logistique_commande_lue_jour ON logistique_commande_lue (jour, source);

-- Ligne lue : produit et ferme gardés tels que l'outil de vente les nomme, et rapprochés du Cageot quand on
-- le peut (référence OTF de la fiche) ; vide = inconnu, signalé, jamais deviné (LOG-05).
CREATE TABLE logistique_ligne_lue (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	commande_id uuid NOT NULL REFERENCES logistique_commande_lue (id),
	ref text NOT NULL CHECK (length(ref) BETWEEN 1 AND 80),
	produit_ref_vente text NOT NULL,
	produit_ref uuid,
	libelle text NOT NULL CHECK (length(libelle) <= 200),
	ferme_ref_vente text,
	ferme_ref uuid,
	colis integer NOT NULL CHECK (colis >= 0),
	unites integer CHECK (unites IS NULL OR unites >= 0),
	provenance text NOT NULL CHECK (provenance IN ('stock', 'apport_du_jour', 'a_preciser')),
	presente boolean NOT NULL DEFAULT true,
	CONSTRAINT logistique_ligne_lue_ref UNIQUE (commande_id, ref)
);

-- Coordonnées lues des clients, pour les tournées du jour (copie, remplacée à chaque lecture ; D-105).
CREATE TABLE logistique_client_lu (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	source text NOT NULL CHECK (source ~ '^[a-z0-9_]{1,30}$'),
	ref text NOT NULL CHECK (length(ref) BETWEEN 1 AND 80),
	nom text NOT NULL CHECK (length(nom) BETWEEN 1 AND 200),
	adresse text CHECK (adresse IS NULL OR length(adresse) <= 500),
	telephone text CHECK (telephone IS NULL OR length(telephone) <= 40),
	observations text CHECK (observations IS NULL OR length(observations) <= 2000),
	lu_le timestamptz NOT NULL,
	CONSTRAINT logistique_client_lu_ref UNIQUE (source, ref)
);

-- Compteur d'appels à l'API de l'outil de vente (F21-R05, R06) : une ligne par appel, écrite hors de toute
-- transaction de l'action, pour qu'un appel fait soit compté même si l'action échoue ensuite.
CREATE TABLE logistique_appel_vente (
	id bigserial PRIMARY KEY,
	instant timestamptz NOT NULL,
	jour date NOT NULL,
	nature text NOT NULL CHECK (nature IN ('commandes', 'referentiels')),
	source text NOT NULL CHECK (source ~ '^[a-z0-9_]{1,30}$')
);
CREATE INDEX logistique_appel_vente_instant ON logistique_appel_vente (instant);
CREATE INDEX logistique_appel_vente_jour ON logistique_appel_vente (jour);
