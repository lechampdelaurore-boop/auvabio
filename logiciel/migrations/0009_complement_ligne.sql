-- Lot 3.2 : précision apportée par la personne qui contrôle, sans toucher à la saisie (D-061).
-- Exemple : la ferme d'un lot non prévu (E-25), ou « valider l'écart en perte » avec son motif (E-28).
ALTER TABLE ligne_requete ADD COLUMN complement jsonb
	CHECK (complement IS NULL OR (jsonb_typeof(complement) = 'object' AND length(complement::text) <= 2000));
