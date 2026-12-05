-- Alertes (F24-R01, R02) et vigilance sur les assistants (F25-R19 ; D-067). Une alerte a un destinataire principal
-- (un rôle) et un suppléant, qui la voit aussi quand elle reste ouverte au-delà du délai de remontée. Elle se règle à
-- la source (l'action qui la traite la ferme) ; la classer sans agir exige un motif. Elle ne s'efface jamais.
CREATE TABLE alerte (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	type text NOT NULL CHECK (length(type) BETWEEN 3 AND 60),
	message text NOT NULL CHECK (length(message) BETWEEN 1 AND 500),
	objet_type text NOT NULL CHECK (length(objet_type) BETWEEN 1 AND 60),
	objet_id uuid NOT NULL,
	-- Détail lisible (compte, seuil, action en cause), sans secret.
	details jsonb NOT NULL DEFAULT '{}',
	destinataire text NOT NULL CHECK (destinataire IN ('ferme', 'coordination', 'batiment', 'bureau', 'administration')),
	suppleant text CHECK (suppleant IN ('ferme', 'coordination', 'batiment', 'bureau', 'administration')),
	etat text NOT NULL DEFAULT 'ouverte' CHECK (etat IN ('ouverte', 'traitee', 'classee')),
	creee_le timestamptz NOT NULL,
	fermee_le timestamptz,
	fermee_par uuid REFERENCES utilisateur (id),
	motif text CHECK (motif IS NULL OR length(motif) BETWEEN 1 AND 500),
	version integer NOT NULL DEFAULT 1,
	CHECK ((etat = 'ouverte') = (fermee_le IS NULL)),
	CHECK (etat <> 'classee' OR (motif IS NOT NULL AND fermee_par IS NOT NULL))
);
CREATE INDEX alerte_ouverte ON alerte (etat, creee_le);
CREATE INDEX alerte_par_objet ON alerte (objet_type, objet_id, etat);

CREATE FUNCTION alerte_fermee_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une alerte ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF OLD.etat <> 'ouverte' THEN
		RAISE EXCEPTION 'alerte déjà fermée' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.type <> OLD.type OR NEW.message <> OLD.message OR NEW.objet_id <> OLD.objet_id
		OR NEW.creee_le <> OLD.creee_le THEN
		RAISE EXCEPTION 'le contenu d''une alerte ne change pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER alerte_figee BEFORE UPDATE OR DELETE ON alerte
	FOR EACH ROW EXECUTE FUNCTION alerte_fermee_figee();

-- Pour compter vite les refus récents d'un accès de service (vigilance, F25-R19).
CREATE INDEX journal_acces_par_acces ON journal_acces (acces_id, instant);
-- Pour compter vite les retraits récents d'un accès de service.
CREATE INDEX cle_demande_par_auteur ON cle_demande (auteur_id, instant);
