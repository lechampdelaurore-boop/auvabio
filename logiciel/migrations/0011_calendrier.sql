-- Lot 4 : calendrier des ventes en réglages (F03-R01 à R03, R07, R08, R11 ; E-22 ; modèle des données § 6 ; D-064).
-- Rien d'écrit en dur (DURE-05) : tournées, heures limites, livraisons des fermes et jours fériés sont des fiches.

-- Tournée type : son identité ; ses règles (jours, heures, débouchés, livraisons) sont datées à part.
CREATE TABLE tournee_type (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(nom) BETWEEN 1 AND 60),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX tournee_type_nom ON tournee_type (lower(nom));

-- Règle d'une tournée, valable à partir d'une date (F03-R11) : un changement est une nouvelle règle, datée ;
-- les dates de vente déjà engendrées gardent la règle qui les a faites.
CREATE TABLE tournee_regle (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	tournee_id uuid NOT NULL REFERENCES tournee_type (id),
	valable_du date NOT NULL,
	-- 1 = lundi … 6 = samedi : jour de livraison aux clients.
	jour_livraison smallint NOT NULL CHECK (jour_livraison BETWEEN 1 AND 6),
	-- Limite des offres et bon de commande : tant de jours avant la livraison, à telle heure (heure de Paris).
	limite_offres_jours smallint NOT NULL CHECK (limite_offres_jours BETWEEN 0 AND 14),
	limite_offres_heure time NOT NULL,
	bon_commande_jours smallint NOT NULL CHECK (bon_commande_jours BETWEEN 0 AND 14),
	bon_commande_heure time NOT NULL,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	CONSTRAINT tournee_regle_unique UNIQUE (tournee_id, valable_du),
	-- Le bon de commande part après la limite des offres.
	CONSTRAINT tournee_regle_ordre CHECK (
		bon_commande_jours < limite_offres_jours
		OR (bon_commande_jours = limite_offres_jours AND bon_commande_heure > limite_offres_heure)
	)
);

CREATE TABLE tournee_regle_debouche (
	regle_id uuid NOT NULL REFERENCES tournee_regle (id),
	debouche_id uuid NOT NULL REFERENCES debouche (id),
	PRIMARY KEY (regle_id, debouche_id)
);

-- Livraison des fermes, par secteur (E-22) : le jour relatif à la livraison des clients (0 le jour même,
-- −1 la veille…), les heures et le site.
CREATE TABLE tournee_regle_livraison (
	regle_id uuid NOT NULL REFERENCES tournee_regle (id),
	secteur_id uuid NOT NULL REFERENCES secteur (id),
	jour_relatif smallint NOT NULL CHECK (jour_relatif BETWEEN -6 AND 6),
	debut time NOT NULL,
	fin time NOT NULL CHECK (fin > debut),
	site_id uuid NOT NULL REFERENCES site (id),
	PRIMARY KEY (regle_id, secteur_id)
);

-- Les règles d'une tournée ne se modifient pas : on en ajoute une nouvelle, datée (F03-R11).
CREATE TRIGGER tournee_regle_non_modifiable BEFORE UPDATE OR DELETE ON tournee_regle
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER tournee_regle_debouche_non_modifiable BEFORE UPDATE OR DELETE ON tournee_regle_debouche
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER tournee_regle_livraison_non_modifiable BEFORE UPDATE OR DELETE ON tournee_regle_livraison
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Jour férié (F03-R08) : la règle dit ce que devient une livraison ou une heure limite qui y tombe.
CREATE TABLE jour_ferie (
	jour date PRIMARY KEY,
	nom text NOT NULL CHECK (length(nom) BETWEEN 1 AND 60),
	regle text NOT NULL CHECK (regle IN ('avancer', 'reculer', 'supprimer')),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);

-- Date de vente (F03-R02) : engendrée à l'avance, unique par jour, tournée et débouché.
CREATE TABLE date_vente (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	jour date NOT NULL,
	tournee_id uuid NOT NULL REFERENCES tournee_type (id),
	regle_id uuid NOT NULL REFERENCES tournee_regle (id),
	debouche_id uuid NOT NULL REFERENCES debouche (id),
	-- Jour prévu par la règle, quand un jour férié l'a déplacée.
	jour_prevu date NOT NULL,
	limite_offres timestamptz NOT NULL,
	bon_commande timestamptz NOT NULL CHECK (bon_commande > limite_offres),
	etat text NOT NULL DEFAULT 'ouverte' CHECK (etat IN ('ouverte', 'fermee', 'annulee')),
	motif text CHECK (motif IS NULL OR length(motif) <= 500),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT date_vente_unique UNIQUE (jour, tournee_id, debouche_id),
	CONSTRAINT date_vente_motif CHECK (etat = 'ouverte' OR motif IS NOT NULL)
);
CREATE INDEX date_vente_par_jour ON date_vente (jour);

-- Indisponibilité d'une ferme (F03-R07) : ni rappel ni attribution pendant la période.
CREATE TABLE indisponibilite_ferme (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	du date NOT NULL,
	au date NOT NULL CHECK (au >= du),
	motif text CHECK (motif IS NULL OR length(motif) <= 200),
	retiree_le timestamptz,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE INDEX indisponibilite_par_ferme ON indisponibilite_ferme (ferme_id, du);
