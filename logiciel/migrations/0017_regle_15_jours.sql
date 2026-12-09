-- Règle des 15 jours / 7 jours (D-081, E-20, Q-011) : qui porte une sortie hors commande d'un lot de courte durée.
-- Le Cageot propose d'après l'âge du lot ; une personne de la coordination confirme ou change, avec un motif.
-- Une ligne par mouvement de perte d'un lot de courte durée, écrite en même temps que lui ; jamais modifiée ni effacée.
CREATE TABLE charge_perte (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	mouvement_id uuid NOT NULL UNIQUE REFERENCES mouvement_stock (id),
	lot_id uuid NOT NULL REFERENCES lot (id),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	entre_le date NOT NULL,
	-- Jour (à Paris) où la perte a pris effet.
	sortie_le date NOT NULL,
	age_jours integer NOT NULL CHECK (age_jours >= 0),
	proposee text NOT NULL CHECK (proposee IN ('ferme', 'association')),
	retenue text NOT NULL CHECK (retenue IN ('ferme', 'association')),
	motif_changement text CHECK (motif_changement IS NULL OR length(motif_changement) BETWEEN 1 AND 500),
	-- Dernier jour où la ferme peut récupérer ses colis, quand la perte est à sa charge.
	recuperable_jusqu_au date,
	confirmee_par_type text NOT NULL CHECK (confirmee_par_type IN ('utilisateur', 'acces', 'systeme')),
	confirmee_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	-- La base elle-même tient la règle : l'âge suit les deux dates, la proposition suit l'âge (le jour 15 est
	-- à la charge de l'association), un changement a toujours son motif, le délai de 7 jours suit la charge retenue.
	CONSTRAINT charge_age CHECK (age_jours = sortie_le - entre_le),
	CONSTRAINT charge_proposition CHECK ((proposee = 'association') = (age_jours >= 15)),
	CONSTRAINT charge_motif CHECK ((retenue <> proposee) = (motif_changement IS NOT NULL)),
	CONSTRAINT charge_delai CHECK (
		(retenue = 'ferme' AND recuperable_jusqu_au = sortie_le + 7)
		OR (retenue = 'association' AND recuperable_jusqu_au IS NULL)
	)
);
CREATE INDEX charge_par_lot ON charge_perte (lot_id);
CREATE INDEX charge_par_ferme ON charge_perte (ferme_id);

CREATE TRIGGER charge_non_modifiable BEFORE UPDATE OR DELETE ON charge_perte
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER charge_non_vide BEFORE TRUNCATE ON charge_perte
	FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification();
