-- Lot 1.3 : sites, zones et zone par défaut des produits (modèle des données § 3, F01-R11, R12 ; D-056).

-- Site : plateforme principale, plateforme secondaire, point de rendez-vous de collecte (F01-R11).
CREATE TABLE site (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	role text NOT NULL DEFAULT 'principale' CHECK (role IN ('principale', 'secondaire', 'rendez_vous')),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX site_nom ON site (lower(nom));

-- Zone d'un site : chambre froide, chambre chaude, entrepôt… ; l'ordre de relevé guide le relevé de stock.
CREATE TABLE zone (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	site_id uuid NOT NULL REFERENCES site (id),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	ordre_releve integer NOT NULL DEFAULT 0 CHECK (ordre_releve >= 0),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX zone_nom ON zone (site_id, lower(nom));

-- Zone où le produit est rangé quand rien d'autre n'est dit (F01-R12).
ALTER TABLE produit ADD COLUMN zone_defaut_id uuid REFERENCES zone (id);
