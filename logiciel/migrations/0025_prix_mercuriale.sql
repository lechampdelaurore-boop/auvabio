-- Lot 7.2 : prix communs et mercuriale (F06, F19 ; modèle des données § 12, PRX-01 à PRX-05, MER-01 à MER-12 ; D-121).
-- Le prix est le « prix de vente client HT, commission incluse », décidé par le groupe prix (E-04). Montants en
-- centimes entiers (M-06). Rien ne se modifie ni ne s'efface : un nouveau prix remplace l'ancien à partir de son
-- jour ; une nouvelle publication crée la version suivante de la mercuriale.

CREATE TABLE prix (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	produit_id uuid NOT NULL REFERENCES produit (id),
	-- Vide = prix commun à tous les débouchés ; sinon prix particulier à ce débouché (PRX-03).
	debouche_id uuid REFERENCES debouche (id),
	unite text NOT NULL CHECK (unite IN ('kg', 'piece', 'colis')),
	-- Vide = prix retiré à partir de ce jour (PRX-04).
	centimes integer CHECK (centimes IS NULL OR centimes BETWEEN 1 AND 1000000),
	valable_du date NOT NULL,
	saisi_le timestamptz NOT NULL DEFAULT now(),
	saisi_par uuid
);
CREATE INDEX prix_par_produit ON prix (produit_id, valable_du);
CREATE TRIGGER prix_non_modifiable BEFORE UPDATE OR DELETE ON prix
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Version publiée d'une mercuriale (MER-06) : jamais modifiée.
CREATE TABLE mercuriale (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	date_vente_id uuid NOT NULL REFERENCES date_vente (id),
	numero integer NOT NULL CHECK (numero > 0),
	publiee_le timestamptz NOT NULL DEFAULT now(),
	publiee_par uuid,
	CONSTRAINT mercuriale_unique UNIQUE (date_vente_id, numero)
);
CREATE TRIGGER mercuriale_non_modifiable BEFORE UPDATE OR DELETE ON mercuriale
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

CREATE TABLE ligne_mercuriale (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	mercuriale_id uuid NOT NULL REFERENCES mercuriale (id),
	produit_id uuid NOT NULL REFERENCES produit (id),
	offert integer NOT NULL CHECK (offert >= 0),
	a_valider integer NOT NULL CHECK (a_valider >= 0 AND a_valider <= offert),
	stock integer NOT NULL CHECK (stock >= 0),
	disponible integer NOT NULL CHECK (disponible > 0),
	unite text NOT NULL CHECK (unite IN ('kg', 'piece', 'colis')),
	prix_unite_centimes integer NOT NULL CHECK (prix_unite_centimes > 0),
	prix_colis_centimes integer NOT NULL CHECK (prix_colis_centimes > 0),
	CONSTRAINT ligne_mercuriale_unique UNIQUE (mercuriale_id, produit_id)
);
CREATE TRIGGER ligne_mercuriale_non_modifiable BEFORE UPDATE OR DELETE ON ligne_mercuriale
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
