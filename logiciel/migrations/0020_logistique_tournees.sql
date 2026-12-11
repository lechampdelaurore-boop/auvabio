-- Lot 14.4 : tournées de livraison du jour et leurs garde-fous (F15-R01 à R03, R07, R19 à R26 ; D-101, D-102,
-- D-107 ; modèle des données § 10.4). Ensemble séparé (LOG-01) : un client est désigné par sa référence dans
-- l'outil de vente, une ferme par son identifiant du Cageot, lus par l'API ; aucune clé étrangère hors du lot.
-- Les arrêts et les chargements en plus sont rangés dans l'ordre, en JSON vérifié par le code : l'ordre se
-- change d'un coup (F15-R07) et chaque changement est tracé à l'historique avec son auteur (F15-R26).

-- Tournée type de livraison (à ne pas confondre avec la tournée type du calendrier, lot 4).
CREATE TABLE logistique_tournee_type (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	jours smallint[] NOT NULL CHECK (cardinality(jours) >= 1 AND jours <@ ARRAY[1, 2, 3, 4, 5, 6]::smallint[]),
	zone text CHECK (zone IS NULL OR zone ~ '^[A-Za-z0-9-]{1,10}$'),
	vehicule_id uuid REFERENCES logistique_vehicule (id),
	arrets jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(arrets) = 'array'),
	chargements jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(chargements) = 'array'),
	actif boolean NOT NULL DEFAULT true,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX logistique_tournee_type_nom ON logistique_tournee_type (lower(nom));

-- Tournée du jour : tirée d'une tournée type, ou ponctuelle (type vide, F15-R24). Une tournée supprimée reste
-- (état « supprimee ») pour l'historique ; ses clients retournent « à placer ».
CREATE TABLE logistique_tournee_jour (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	jour date NOT NULL,
	type_id uuid REFERENCES logistique_tournee_type (id),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 60),
	zone text CHECK (zone IS NULL OR zone ~ '^[A-Za-z0-9-]{1,10}$'),
	vehicule_id uuid REFERENCES logistique_vehicule (id),
	-- Réserve du jour (F15-T17) : vide = celle du véhicule ; un motif est exigé quand elle est donnée.
	reserve_n integer CHECK (reserve_n IS NULL OR reserve_n >= 0),
	reserve_d integer CHECK (reserve_d IS NULL OR reserve_d > 0),
	reserve_grammes integer CHECK (reserve_grammes IS NULL OR reserve_grammes >= 0),
	reserve_motif text CHECK (reserve_motif IS NULL OR length(reserve_motif) <= 200),
	arrets jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(arrets) = 'array'),
	chargements jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(chargements) = 'array'),
	etat text NOT NULL DEFAULT 'a_valider'
		CHECK (etat IN ('a_valider', 'validee', 'partie', 'terminee', 'supprimee')),
	-- Jauge au départ, gardée telle quelle (document, F15-R20).
	jauge_depart jsonb,
	partie_le timestamptz,
	-- Avis au livreur quand l'ordre change après le départ (D-101) : liste, acquittée par lui.
	avis jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(avis) = 'array'),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT logistique_tournee_jour_reserve CHECK (
		(reserve_n IS NULL AND reserve_d IS NULL AND reserve_grammes IS NULL AND reserve_motif IS NULL)
		OR (reserve_n IS NOT NULL AND reserve_d IS NOT NULL AND reserve_grammes IS NOT NULL
			AND reserve_motif IS NOT NULL AND length(trim(reserve_motif)) > 0)
	)
);
CREATE UNIQUE INDEX logistique_tournee_jour_nom
	ON logistique_tournee_jour (jour, lower(nom)) WHERE etat <> 'supprimee';
CREATE UNIQUE INDEX logistique_tournee_jour_type
	ON logistique_tournee_jour (jour, type_id) WHERE etat <> 'supprimee' AND type_id IS NOT NULL;
CREATE INDEX logistique_tournee_jour_jour ON logistique_tournee_jour (jour);

-- Sortie d'un client des tournées d'un jour (F15-R25) : transporteur, ou report (motif obligatoire).
-- Une sortie annulée (« remettre à placer ») reste, datée.
CREATE TABLE logistique_sortie_client (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	jour date NOT NULL,
	client_ref text NOT NULL CHECK (length(client_ref) BETWEEN 1 AND 80),
	nature text NOT NULL CHECK (nature IN ('transporteur', 'report')),
	motif text CHECK (motif IS NULL OR length(motif) <= 200),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	annulee_le timestamptz,
	annulee_par uuid,
	CONSTRAINT logistique_sortie_client_motif CHECK (
		nature <> 'report' OR (motif IS NOT NULL AND length(trim(motif)) > 0)
	)
);
CREATE UNIQUE INDEX logistique_sortie_client_active
	ON logistique_sortie_client (jour, client_ref) WHERE annulee_le IS NULL;

-- Validation des tournées d'un jour (F15-R25) : impossible tant qu'un client reste à placer ; un changement
-- après validation la remet « à valider de nouveau ».
CREATE TABLE logistique_journee (
	jour date PRIMARY KEY,
	id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
	etat text NOT NULL DEFAULT 'a_valider' CHECK (etat IN ('a_valider', 'validee', 'a_valider_de_nouveau')),
	validee_le timestamptz,
	validee_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	version integer NOT NULL DEFAULT 1
);
