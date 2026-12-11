-- Lot 14.5 : liste de préparation à cocher, anomalies envoyées en une requête (F16-R12 à R23 ; D-095 à D-097,
-- D-102, D-107 ; modèle des données § 10.5, § 10.7). La liste elle-même se calcule (lignes lues et tournées du
-- jour) ; seules les coches, les anomalies et l'état de la préparation s'enregistrent.

-- Préparation d'une tournée du jour : en cours, terminée (figée), rouverte (de nouveau en cours).
CREATE TABLE logistique_preparation (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	tournee_id uuid NOT NULL UNIQUE REFERENCES logistique_tournee_jour (id),
	etat text NOT NULL DEFAULT 'en_cours' CHECK (etat IN ('en_cours', 'terminee')),
	terminee_le timestamptz,
	terminee_par uuid,
	rouverte_le timestamptz,
	rouverte_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	modifie_le timestamptz NOT NULL DEFAULT now(),
	version integer NOT NULL DEFAULT 1
);

-- Coche d'une ligne (ligne lue désignée par son identifiant) : présente = cochée.
CREATE TABLE logistique_coche (
	preparation_id uuid NOT NULL REFERENCES logistique_preparation (id),
	ligne_ref uuid NOT NULL,
	cochee_le timestamptz NOT NULL,
	cochee_par uuid,
	PRIMARY KEY (preparation_id, ligne_ref)
);

-- Anomalie notée sur une ligne (F16-R15, R21) : nombre de colis contrôlé, plusieurs par ligne ; envoyée en
-- ligne d'une requête « anomalie_preparation » (circuit commun : personne ne valide sa propre saisie).
CREATE TABLE logistique_anomalie (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	preparation_id uuid NOT NULL REFERENCES logistique_preparation (id),
	ligne_ref uuid NOT NULL,
	nature text NOT NULL
		CHECK (nature IN ('manquant', 'refuse_agreage', 'quantite_modifiee', 'autre_lot', 'autre')),
	colis integer NOT NULL CHECK (colis >= 1),
	commentaire text CHECK (commentaire IS NULL OR length(commentaire) <= 500),
	lot_ref text CHECK (lot_ref IS NULL OR length(lot_ref) <= 80),
	etat text NOT NULL DEFAULT 'a_envoyer' CHECK (etat IN ('a_envoyer', 'envoyee', 'validee', 'retiree')),
	-- Requête et ligne de requête qui la portent, une fois envoyée (sans clé étrangère hors du lot, LOG-01).
	requete_id uuid,
	ligne_requete_id uuid,
	-- Colis retenus à la validation (ceux de la ligne de requête, peut-être corrigés après un renvoi).
	colis_valides integer CHECK (colis_valides IS NULL OR colis_valides >= 0),
	saisie_le timestamptz NOT NULL,
	cree_par uuid,
	CONSTRAINT logistique_anomalie_commentaire CHECK (
		nature <> 'autre' OR (commentaire IS NOT NULL AND length(trim(commentaire)) > 0)
	),
	CONSTRAINT logistique_anomalie_lot CHECK (nature <> 'autre_lot' OR lot_ref IS NOT NULL)
);
CREATE INDEX logistique_anomalie_preparation ON logistique_anomalie (preparation_id, ligne_ref);
CREATE UNIQUE INDEX logistique_anomalie_ligne_requete
	ON logistique_anomalie (ligne_requete_id) WHERE ligne_requete_id IS NOT NULL;
