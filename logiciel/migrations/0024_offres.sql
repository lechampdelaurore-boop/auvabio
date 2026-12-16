-- Lot 5.2 : offres des fermes (F05 ; modèle des données § 11, OFF-01 à OFF-12 ; D-120).
-- Une offre = une ferme × une date de vente (donc un débouché, D-082) ; quantités en colis entiers ; aucun prix.

CREATE TABLE offre (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	date_vente_id uuid NOT NULL REFERENCES date_vente (id),
	-- « Close » n'est pas un état : une offre est close quand sa date de vente est passée (OFF-04).
	etat text NOT NULL DEFAULT 'brouillon' CHECK (etat IN ('brouillon', 'envoyee', 'validee')),
	-- Mot pour la coordination (F05-R11).
	mot text CHECK (mot IS NULL OR length(mot) BETWEEN 1 AND 500),
	envoyee_le timestamptz,
	envoyee_par uuid,
	validee_le timestamptz,
	validee_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT offre_unique UNIQUE (ferme_id, date_vente_id),
	CONSTRAINT offre_envoyee_datee CHECK (etat = 'brouillon' OR envoyee_le IS NOT NULL),
	CONSTRAINT offre_validee_datee CHECK (etat <> 'validee' OR validee_le IS NOT NULL)
);
CREATE INDEX offre_par_date ON offre (date_vente_id);

-- La ferme et la date de vente d'une offre ne changent jamais ; une offre ne s'efface pas.
CREATE FUNCTION offre_identite_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une offre ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.ferme_id <> OLD.ferme_id OR NEW.date_vente_id <> OLD.date_vente_id THEN
		RAISE EXCEPTION 'la ferme et la date d''une offre ne changent pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER offre_figee BEFORE UPDATE OR DELETE ON offre
	FOR EACH ROW EXECUTE FUNCTION offre_identite_figee();

CREATE TABLE ligne_offre (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	offre_id uuid NOT NULL REFERENCES offre (id),
	produit_id uuid NOT NULL REFERENCES produit (id),
	quantite integer NOT NULL CHECK (quantite BETWEEN 1 AND 9999),
	-- Contrôle de vraisemblance (F05-R07, OFF-07) : moyenne de référence quand la quantité est inhabituelle,
	-- gardée avec la confirmation de la ferme ; vide quand la quantité est ordinaire.
	moyenne_reference integer CHECK (moyenne_reference IS NULL OR moyenne_reference > 0),
	-- Refus d'une ligne par la coordination, avec son motif (F05-R04, OFF-06).
	refus_motif text CHECK (refus_motif IS NULL OR length(refus_motif) BETWEEN 1 AND 500),
	refusee_le timestamptz,
	refusee_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT ligne_offre_unique UNIQUE (offre_id, produit_id),
	CONSTRAINT ligne_offre_refus_complet CHECK ((refus_motif IS NULL) = (refusee_le IS NULL))
);
CREATE INDEX ligne_offre_par_produit ON ligne_offre (produit_id);
