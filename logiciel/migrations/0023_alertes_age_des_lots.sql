-- Alertes d'âge des lots de courte durée, J+12 et J+15 (règle des 15 jours : F12-R06, F24 ; D-085, D-108).
-- Une alerte destinée aux fermes porte la ferme concernée : seules les personnes de cette ferme la voient.
ALTER TABLE alerte ADD COLUMN ferme_id uuid REFERENCES ferme (id);
ALTER TABLE alerte ADD CONSTRAINT alerte_ferme_designee CHECK (destinataire <> 'ferme' OR ferme_id IS NOT NULL);

-- Une seule alerte d'âge par lot, par seuil et par destinataire, même si deux serveurs la calculent en même temps.
CREATE UNIQUE INDEX alerte_age_du_lot ON alerte (type, objet_id, destinataire)
	WHERE type IN ('lot_j12', 'lot_j15');

-- La ferme d'une alerte ne change pas plus que son contenu.
CREATE OR REPLACE FUNCTION alerte_fermee_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une alerte ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF OLD.etat <> 'ouverte' THEN
		RAISE EXCEPTION 'alerte déjà fermée' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.type <> OLD.type OR NEW.message <> OLD.message OR NEW.objet_id <> OLD.objet_id
		OR NEW.creee_le <> OLD.creee_le OR NEW.ferme_id IS DISTINCT FROM OLD.ferme_id THEN
		RAISE EXCEPTION 'le contenu d''une alerte ne change pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
