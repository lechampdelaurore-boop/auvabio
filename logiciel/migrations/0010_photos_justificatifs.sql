-- Lot 3.2b : photos du relevé rattachées au lot (E-26, E-27) et justificatif de perte (E-28) ; D-062.

-- Photo compressée sur le téléphone (300 Ko au plus), rangée dans la base (une pièce de moins, DURE-01).
CREATE TABLE photo (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	-- Ligne du relevé où elle a été prise, et lot auquel elle se rattache (au plus tard à la validation).
	ligne_requete_id uuid REFERENCES ligne_requete (id),
	lot_id uuid REFERENCES lot (id),
	type_mime text NOT NULL CHECK (type_mime IN ('image/jpeg', 'image/png', 'image/webp')),
	octets bytea NOT NULL CHECK (octet_length(octets) BETWEEN 1 AND 307200),
	empreinte text NOT NULL CHECK (empreinte ~ '^[0-9a-f]{64}$'),
	prise_le timestamptz NOT NULL,
	-- Clé tirée par le téléphone : une photo renvoyée après une coupure n'est gardée qu'une fois (E-30).
	cle_appareil text UNIQUE CHECK (cle_appareil IS NULL OR length(cle_appareil) BETWEEN 8 AND 200),
	auteur_type text NOT NULL CHECK (auteur_type IN ('utilisateur', 'acces', 'systeme')),
	auteur_id uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT photo_rattachee CHECK (ligne_requete_id IS NOT NULL OR lot_id IS NOT NULL)
);
CREATE INDEX photo_par_ligne ON photo (ligne_requete_id);
CREATE INDEX photo_par_lot ON photo (lot_id);

-- Une photo ne se modifie pas : seul son rattachement au lot se complète, une fois.
CREATE FUNCTION photo_rattachement_seulement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF OLD.lot_id IS NOT NULL OR NEW.lot_id IS NULL
		OR (to_jsonb(NEW) - 'lot_id') <> (to_jsonb(OLD) - 'lot_id') THEN
		RAISE EXCEPTION 'une photo ne se modifie pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER photo_non_modifiable BEFORE UPDATE ON photo
	FOR EACH ROW EXECUTE FUNCTION photo_rattachement_seulement();
CREATE TRIGGER photo_non_effacable BEFORE DELETE ON photo
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Justificatif de perte pour la ferme : préparé en brouillon, relu, puis envoyé (niveau 4, jamais par un assistant).
CREATE TABLE justificatif_perte (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	mouvement_id uuid NOT NULL UNIQUE REFERENCES mouvement_stock (id),
	lot_id uuid NOT NULL REFERENCES lot (id),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	texte text NOT NULL CHECK (length(texte) BETWEEN 1 AND 4000),
	etat text NOT NULL DEFAULT 'brouillon' CHECK (etat IN ('brouillon', 'relu', 'envoye')),
	relu_par uuid,
	relu_le timestamptz,
	envoye_par uuid,
	envoye_le timestamptz,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT justificatif_envoi CHECK ((etat = 'envoye') = (envoye_le IS NOT NULL))
);
CREATE INDEX justificatif_par_ferme ON justificatif_perte (ferme_id);
