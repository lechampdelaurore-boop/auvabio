-- Lot 14.2 : véhicules et réglages de la jauge des camions (F15-R14 à R22 ; D-086 à D-090, D-107 ;
-- modèle des données § 10.2). Ensemble séparé (D-091, LOG-01) : tables « logistique_… », aucune clé
-- étrangère vers le reste du Cageot ; un produit y est désigné par sa référence, lue par l'API.
-- Volumes en fractions exactes d'équivalent GH (numérateur, dénominateur), poids en grammes (LOG-04, M-05).
-- Toutes les valeurs ici sont des réglages : rien n'est propre à l'association (M-09). Les vraies capacités
-- se saisissent dans l'installation, jamais dans le dépôt (Q-060).

CREATE TABLE logistique_vehicule (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX logistique_vehicule_nom ON logistique_vehicule (lower(nom));

-- Capacité d'un véhicule à partir d'une date (F15-R17) ; capacité ou charge utile vides = pas saisies (F15-R18).
-- Une ligne ne se modifie jamais : un changement ajoute une ligne datée (LOG-06).
CREATE TABLE logistique_capacite (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	vehicule_id uuid NOT NULL REFERENCES logistique_vehicule (id),
	valable_du date NOT NULL,
	volume_n integer CHECK (volume_n IS NULL OR volume_n > 0),
	volume_d integer CHECK (volume_d IS NULL OR volume_d > 0),
	charge_utile_grammes integer CHECK (charge_utile_grammes IS NULL OR charge_utile_grammes > 0),
	reserve_n integer NOT NULL DEFAULT 0 CHECK (reserve_n >= 0),
	reserve_d integer NOT NULL DEFAULT 1 CHECK (reserve_d > 0),
	reserve_grammes integer NOT NULL DEFAULT 0 CHECK (reserve_grammes >= 0),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	CONSTRAINT logistique_capacite_volume CHECK ((volume_n IS NULL) = (volume_d IS NULL))
);
CREATE INDEX logistique_capacite_vehicule ON logistique_capacite (vehicule_id, valable_du);
CREATE TRIGGER logistique_capacite_non_modifiable BEFORE UPDATE OR DELETE ON logistique_capacite
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Réserve qui revient chaque année sur une période (hiver, été…), à partir d'une date (F15-R17, F15-T17).
-- Une période retirée garde sa ligne (M-03) : on note seulement à partir de quand elle ne vaut plus.
CREATE TABLE logistique_reserve_periode (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	vehicule_id uuid NOT NULL REFERENCES logistique_vehicule (id),
	du_mois smallint NOT NULL CHECK (du_mois BETWEEN 1 AND 12),
	du_jour smallint NOT NULL CHECK (du_jour BETWEEN 1 AND 31),
	au_mois smallint NOT NULL CHECK (au_mois BETWEEN 1 AND 12),
	au_jour smallint NOT NULL CHECK (au_jour BETWEEN 1 AND 31),
	reserve_n integer NOT NULL CHECK (reserve_n >= 0),
	reserve_d integer NOT NULL CHECK (reserve_d > 0),
	reserve_grammes integer NOT NULL CHECK (reserve_grammes >= 0),
	valable_du date NOT NULL,
	retiree_du date,
	retiree_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	CONSTRAINT logistique_reserve_periode_retrait CHECK (retiree_du IS NULL OR retiree_du > valable_du)
);
CREATE INDEX logistique_reserve_periode_vehicule ON logistique_reserve_periode (vehicule_id);

-- Réglages d'un code de caisse pour la jauge (F15-R15, R16 ; D-089) : coefficient en équivalent GH,
-- poids à vide (vide = inconnu), place d'une caisse vide (vide = celle d'une pleine). Datés, jamais modifiés.
CREATE TABLE logistique_caisse (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	code text NOT NULL CHECK (code ~ '^[A-Z0-9]{1,6}$'),
	valable_du date NOT NULL,
	coefficient_n integer CHECK (coefficient_n IS NULL OR coefficient_n > 0),
	coefficient_d integer CHECK (coefficient_d IS NULL OR coefficient_d > 0),
	poids_vide_grammes integer CHECK (poids_vide_grammes IS NULL OR poids_vide_grammes > 0),
	place_vide_n integer CHECK (place_vide_n IS NULL OR place_vide_n > 0),
	place_vide_d integer CHECK (place_vide_d IS NULL OR place_vide_d > 0),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	CONSTRAINT logistique_caisse_coefficient CHECK ((coefficient_n IS NULL) = (coefficient_d IS NULL)),
	CONSTRAINT logistique_caisse_place CHECK ((place_vide_n IS NULL) = (place_vide_d IS NULL))
);
CREATE INDEX logistique_caisse_code ON logistique_caisse (code, valable_du);
CREATE TRIGGER logistique_caisse_non_modifiable BEFORE UPDATE OR DELETE ON logistique_caisse
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Encombrement d'un produit sans caisse (sac, filet, palox…), en équivalent GH (F15-R15). Daté, jamais modifié.
-- produit_ref : identifiant du produit du Cageot, lu par l'API (pas de clé étrangère, LOG-01).
CREATE TABLE logistique_encombrement (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	produit_ref uuid NOT NULL,
	valable_du date NOT NULL,
	volume_n integer NOT NULL CHECK (volume_n > 0),
	volume_d integer NOT NULL CHECK (volume_d > 0),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid
);
CREATE INDEX logistique_encombrement_produit ON logistique_encombrement (produit_ref, valable_du);
CREATE TRIGGER logistique_encombrement_non_modifiable BEFORE UPDATE OR DELETE ON logistique_encombrement
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
