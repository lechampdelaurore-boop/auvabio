-- Lot 1.2 : familles, débouchés, emballages, conditionnements, produits planifiables, produits
-- (modèle des données § 3, F01-R01 à R03, R05 à R07, R10, R13 ; E-05, E-06 ; D-055).
-- Rien n'est supprimé : chaque fiche se désactive (F01-R07, M-03).

CREATE TABLE famille (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	ordre integer NOT NULL DEFAULT 0,
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX famille_nom ON famille (lower(nom));

-- Débouchés : magasin, restauration collective, transformation, maraîchers… (F01-R10).
CREATE TABLE debouche (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	code text NOT NULL CHECK (code ~ '^[a-z0-9_]{1,30}$'),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	ordre integer NOT NULL DEFAULT 0,
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX debouche_code ON debouche (code);
CREATE UNIQUE INDEX debouche_nom ON debouche (lower(nom));

-- Emballages consignés, ou types de caisse : PB, PH, GB, GH… (F01-R13, E-05). Pas des produits vendus.
CREATE TABLE emballage (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	code text NOT NULL CHECK (code ~ '^[A-Z0-9]{1,6}$'),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	contenance text CHECK (contenance IS NULL OR length(trim(contenance)) BETWEEN 1 AND 40),
	-- Valeur de la consigne en centimes hors taxes (M-06) ; vide si l'emballage n'est pas consigné.
	consigne_centimes integer CHECK (consigne_centimes IS NULL OR consigne_centimes >= 0),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX emballage_code ON emballage (code);

-- Conditionnement : « colis 10 kg », « botte de 6 »… Le type de caisse n'est PAS ici (D-045) : il est porté par le produit.
CREATE TABLE conditionnement (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	unites_par_colis integer CHECK (unites_par_colis IS NULL OR unites_par_colis > 0),
	poids_net_grammes integer CHECK (poids_net_grammes IS NULL OR poids_net_grammes > 0),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX conditionnement_nom ON conditionnement (lower(nom));

-- Produit planifiable : le « type de produit » sur lequel on planifie et on répartit (F01-R01).
CREATE TABLE produit_planifiable (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 80),
	famille_id uuid NOT NULL REFERENCES famille (id),
	unite_planification text NOT NULL DEFAULT 'colis'
		CHECK (unite_planification IN ('colis', 'kg', 'piece')),
	actif boolean NOT NULL DEFAULT true,
	ref_zandoly text,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
-- Nom unique parmi les fiches actives seulement : un ancien nom désactivé peut resservir.
CREATE UNIQUE INDEX produit_planifiable_nom ON produit_planifiable (lower(nom)) WHERE actif;
CREATE UNIQUE INDEX produit_planifiable_ref_zandoly ON produit_planifiable (ref_zandoly)
	WHERE ref_zandoly IS NOT NULL;

-- Produit : ce qui se vend = produit planifiable + conditionnement (+ débouché réservé) (F01-R02).
CREATE TABLE produit (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	conditionnement_id uuid NOT NULL REFERENCES conditionnement (id),
	-- Vide = tous les débouchés permis.
	debouche_id uuid REFERENCES debouche (id),
	-- Ce qui le distingue de ses variantes, en clair (F01-R03).
	libelle text NOT NULL CHECK (length(trim(libelle)) BETWEEN 1 AND 120),
	unite_stock text NOT NULL DEFAULT 'kg' CHECK (unite_stock IN ('kg', 'piece')),
	poids_colis_grammes integer CHECK (poids_colis_grammes IS NULL OR poids_colis_grammes > 0),
	-- Type de caisse fixé par la norme de l'association (E-05) ; vide et non « à préciser » = sans caisse.
	emballage_id uuid REFERENCES emballage (id),
	caisse_a_preciser boolean NOT NULL DEFAULT false,
	conservation_jours integer CHECK (conservation_jours IS NULL OR conservation_jours > 0),
	gere_par_lot boolean NOT NULL DEFAULT true,
	actif boolean NOT NULL DEFAULT true,
	ref_zandoly text,
	ref_socleo text,
	ref_otf text,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	-- Un produit au kilo a toujours un poids par colis, pour convertir colis et kilos (F01-R05, M-05).
	CONSTRAINT produit_poids_si_kg CHECK (unite_stock <> 'kg' OR poids_colis_grammes IS NOT NULL),
	-- « Caisse à préciser » et un type de caisse ne vont pas ensemble (E-06).
	CONSTRAINT produit_caisse_coherente CHECK (NOT (caisse_a_preciser AND emballage_id IS NOT NULL))
);
-- Pas deux produits actifs pour le même produit planifiable, conditionnement et débouché (F01-T01).
CREATE UNIQUE INDEX produit_combinaison ON produit (
	produit_planifiable_id,
	conditionnement_id,
	coalesce(debouche_id, '00000000-0000-0000-0000-000000000000'::uuid)
) WHERE actif;
CREATE UNIQUE INDEX produit_ref_zandoly ON produit (ref_zandoly) WHERE ref_zandoly IS NOT NULL;
CREATE UNIQUE INDEX produit_ref_socleo ON produit (ref_socleo) WHERE ref_socleo IS NOT NULL;
CREATE UNIQUE INDEX produit_ref_otf ON produit (ref_otf) WHERE ref_otf IS NOT NULL;
CREATE INDEX produit_par_planifiable ON produit (produit_planifiable_id);
