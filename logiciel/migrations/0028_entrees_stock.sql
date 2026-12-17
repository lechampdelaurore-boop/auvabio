-- Lot 10 bis.2 : aide aux entrées en stock (modèle des données § 15 ; D-124).

-- Minimum de livraison d'une ferme, en colis (ENT-12 ; Q-058) ; vide : aucun minimum.
ALTER TABLE ferme
	ADD COLUMN minimum_livraison_colis integer CHECK (minimum_livraison_colis BETWEEN 1 AND 10000);

-- Ventes de la semaine, en colis du conditionnement de référence du produit planifiable (ENT-03) ;
-- « à jour au » : jusqu'à quand l'outil de vente les connaissait (ENT-04).
CREATE TABLE vente_semaine (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	semaine date NOT NULL CHECK (extract(isodow FROM semaine) = 1),
	colis integer NOT NULL CHECK (colis BETWEEN 0 AND 100000),
	a_jour_au timestamptz NOT NULL,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT vente_semaine_unique UNIQUE (produit_planifiable_id, semaine)
);
CREATE INDEX vente_semaine_par_semaine ON vente_semaine (semaine);

-- Fermes gardées sous leur minimum lors de la préparation (ENT-13) : ferme, total, minimum, motif.
ALTER TABLE commande_stock ADD COLUMN sous_minimum jsonb;
