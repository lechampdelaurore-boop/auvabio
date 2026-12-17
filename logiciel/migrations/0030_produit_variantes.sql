-- Variantes de produit (D-134, réponse à Q-005) : un calibre, une variété ou un produit en conversion
-- sont des produits distincts, même sur le même produit planifiable, le même conditionnement et le même
-- débouché. Le libellé, qui dit en clair ce qui les distingue (F01-R03), entre donc dans la règle
-- d'unicité : deux produits actifs identiques en tout, libellé compris, restent refusés (F01-T01).
DROP INDEX produit_combinaison;
CREATE UNIQUE INDEX produit_combinaison ON produit (
	produit_planifiable_id,
	conditionnement_id,
	coalesce(debouche_id, '00000000-0000-0000-0000-000000000000'::uuid),
	lower(btrim(libelle))
) WHERE actif;
