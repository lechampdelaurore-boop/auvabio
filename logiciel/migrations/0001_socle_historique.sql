-- Lot 0.2 : base et historique (modèle des données § 1 et § 2, D-043).
-- Données d'exemple : aucune. Une migration appliquée ne se modifie jamais : on en ajoute une autre.

-- Refus de toute modification ou suppression (historique et réglages, M-04, F03-R11).
CREATE FUNCTION refuser_modification() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'table % : ni modification ni suppression (historique non effaçable)', TG_TABLE_NAME
		USING ERRCODE = 'CG001';
END;
$$;

-- Ligne d'historique (M-04) : objet, action, avant, après, auteur, voie, clé de la demande.
CREATE TABLE historique (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	numero bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
	objet_type text NOT NULL CHECK (objet_type ~ '^[a-z_]+$'),
	objet_id uuid NOT NULL,
	action text NOT NULL CHECK (action IN ('creation', 'modification', 'archivage', 'desarchivage', 'validation', 'refus')),
	avant jsonb,
	apres jsonb,
	auteur_type text NOT NULL CHECK (auteur_type IN ('utilisateur', 'acces', 'systeme')),
	auteur_id uuid,
	confirme_par uuid,
	voie text NOT NULL CHECK (voie IN ('ecran', 'api', 'assistant', 'systeme')),
	cle_demande text,
	instant timestamptz NOT NULL DEFAULT clock_timestamp(),
	CHECK ((auteur_type = 'systeme') = (auteur_id IS NULL))
);
CREATE INDEX historique_par_objet ON historique (objet_type, objet_id, numero);

CREATE TRIGGER historique_non_modifiable BEFORE UPDATE OR DELETE ON historique
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER historique_non_videe BEFORE TRUNCATE ON historique
	FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification();

-- Réglage (M-09, F03-R11) : un changement ajoute une ligne datée, l'ancienne reste.
CREATE TABLE reglage (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	cle text NOT NULL CHECK (cle ~ '^[a-z0-9_]+(\.[a-z0-9_]+)*$'),
	valeur jsonb NOT NULL,
	valable_a_partir_de timestamptz NOT NULL DEFAULT now(),
	auteur_type text NOT NULL CHECK (auteur_type IN ('utilisateur', 'acces', 'systeme')),
	auteur_id uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	CHECK ((auteur_type = 'systeme') = (auteur_id IS NULL))
);
CREATE INDEX reglage_par_cle ON reglage (cle, valable_a_partir_de DESC, cree_le DESC);

CREATE TRIGGER reglage_non_modifiable BEFORE UPDATE OR DELETE ON reglage
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER reglage_non_vide BEFORE TRUNCATE ON reglage
	FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification();

-- Clé de demande (M-10) : une demande rejouée n'a d'effet qu'une fois. Gardée 30 jours au moins.
CREATE TABLE cle_demande (
	auteur_id uuid NOT NULL,
	cle text NOT NULL CHECK (length(cle) BETWEEN 8 AND 200),
	action text NOT NULL,
	empreinte text NOT NULL,
	statut integer,
	reponse jsonb,
	instant timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (auteur_id, cle)
);
