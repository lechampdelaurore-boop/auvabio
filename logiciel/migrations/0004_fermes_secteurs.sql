-- Lot 1.1 : secteurs et fermes (modèle des données § 3, F01-R06, R08, R09, E-22, E-29 ; D-054).

CREATE TABLE secteur (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX secteur_nom ON secteur (lower(nom));

CREATE TABLE ferme (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 120),
	-- Nom court affiché sur les lots, au bâtiment et sur l'étiquette (E-29).
	nom_court text NOT NULL CHECK (length(trim(nom_court)) BETWEEN 1 AND 20),
	-- active ; suspendue = ne peut pas offrir ; sortie = lecture de son historique seulement (F01-R08).
	etat text NOT NULL DEFAULT 'active' CHECK (etat IN ('active', 'suspendue', 'sortie')),
	secteur_id uuid REFERENCES secteur (id),
	nom_masque_clients boolean NOT NULL DEFAULT false,
	ref_zandoly text,
	ref_socleo text,
	ref_otf text,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX ferme_nom_court ON ferme (lower(nom_court));
CREATE UNIQUE INDEX ferme_ref_zandoly ON ferme (ref_zandoly) WHERE ref_zandoly IS NOT NULL;
CREATE UNIQUE INDEX ferme_ref_socleo ON ferme (ref_socleo) WHERE ref_socleo IS NOT NULL;
CREATE UNIQUE INDEX ferme_ref_otf ON ferme (ref_otf) WHERE ref_otf IS NOT NULL;

-- Les rôles « ferme » et les accès de service désignent désormais une vraie ferme.
ALTER TABLE attribution_role ADD CONSTRAINT attribution_role_ferme FOREIGN KEY (ferme_id) REFERENCES ferme (id);
ALTER TABLE acces_service ADD CONSTRAINT acces_service_ferme FOREIGN KEY (ferme_id) REFERENCES ferme (id);
