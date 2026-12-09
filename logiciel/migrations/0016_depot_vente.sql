-- Type de stock « dépôt-vente » : produits transformés de fermes adhérentes, vendus pour leur compte (Q-036, D-080, F12-R02).
-- La contrainte d'origine (0008_stock.sql) est remplacée par la même liste, plus « depot_vente ».
ALTER TABLE lot DROP CONSTRAINT lot_type_stock_check;
ALTER TABLE lot ADD CONSTRAINT lot_type_stock_check
	CHECK (type_stock IN ('courte_duree', 'longue_conservation', 'achat_revente', 'depot_vente', 'transit'));
