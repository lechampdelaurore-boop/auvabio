-- Lot 13.3 : reprise de Zandoly, répétition générale (modèle des données § 19.3 ; D-133).
-- Copies en lecture de ce que Zandoly tenait, retrouvées par leur référence Zandoly (REP-10) ; quantités en
-- millièmes et montants en centimes (M-05). Rien ici n'est recalculé : c'est l'historique repris.

CREATE TABLE reprise_lancement (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	debut timestamptz NOT NULL,
	fin timestamptz NOT NULL,
	mode text NOT NULL CHECK (mode IN ('simulation', 'ecriture')),
	empreinte text NOT NULL CHECK (empreinte ~ '^[0-9a-f]{64}$'),
	verdict text NOT NULL,
	-- Bilan complet (nombres, totaux, cas, différences) : données réelles, gardées dans la seule base.
	bilan jsonb NOT NULL
);
CREATE INDEX reprise_lancement_par_debut ON reprise_lancement (debut DESC);

CREATE TABLE reprise_planification (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ref_zandoly text NOT NULL UNIQUE,
	annee integer NOT NULL,
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	debouche_id uuid REFERENCES debouche (id),
	unite text NOT NULL CHECK (unite IN ('kg', 'piece')),
	saisie text NOT NULL CHECK (saisie IN ('mois', 'semaine')),
	quantite_totale_milliemes bigint NOT NULL,
	lancement_id uuid NOT NULL REFERENCES reprise_lancement (id)
);
CREATE INDEX reprise_planification_par_ferme ON reprise_planification (ferme_id, annee);

CREATE TABLE reprise_planification_periode (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ref_zandoly text NOT NULL UNIQUE,
	planification_id uuid NOT NULL REFERENCES reprise_planification (id),
	periode text NOT NULL,
	date date,
	quantite_milliemes bigint NOT NULL
);
CREATE INDEX reprise_periode_par_planification ON reprise_planification_periode (planification_id);

CREATE TABLE reprise_offre (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ref_zandoly text NOT NULL UNIQUE,
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	date_livraison date NOT NULL,
	debouche_id uuid NOT NULL REFERENCES debouche (id),
	etat text NOT NULL CHECK (etat IN ('brouillon', 'envoyee', 'annulee')),
	amende_ref text,
	lancement_id uuid NOT NULL REFERENCES reprise_lancement (id)
);
CREATE INDEX reprise_offre_par_date ON reprise_offre (date_livraison);

CREATE TABLE reprise_offre_ligne (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ref_zandoly text NOT NULL UNIQUE,
	offre_id uuid NOT NULL REFERENCES reprise_offre (id),
	produit_id uuid REFERENCES produit (id),
	produit_ref text NOT NULL,
	quantite_milliemes bigint NOT NULL,
	unite text,
	facteur_milliemes bigint
);
CREATE INDEX reprise_offre_ligne_par_offre ON reprise_offre_ligne (offre_id);

CREATE TABLE reprise_stock_long (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ref_zandoly text NOT NULL UNIQUE,
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	produit_ref text NOT NULL,
	annee integer,
	date date,
	zone_id uuid REFERENCES zone (id),
	initiale_milliemes bigint NOT NULL,
	sorties_milliemes bigint NOT NULL,
	nombre_sorties integer NOT NULL,
	restante_milliemes bigint NOT NULL,
	ecart boolean NOT NULL,
	explication text,
	lancement_id uuid NOT NULL REFERENCES reprise_lancement (id)
);

CREATE TABLE reprise_vente_mois (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ferme_ref text NOT NULL,
	ferme_id uuid REFERENCES ferme (id),
	produit_ref text NOT NULL,
	produit_id uuid REFERENCES produit (id),
	mois date NOT NULL CHECK (extract(day FROM mois) = 1),
	type_livraison text NOT NULL,
	lignes integer NOT NULL,
	quantite_milliemes bigint NOT NULL,
	poids_milliemes bigint NOT NULL,
	montant_centimes bigint NOT NULL,
	lancement_id uuid NOT NULL REFERENCES reprise_lancement (id),
	CONSTRAINT reprise_vente_mois_unique UNIQUE (ferme_ref, produit_ref, mois, type_livraison)
);
