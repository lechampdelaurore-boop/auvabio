-- Propositions à confirmer (F25-R12, R16, R21 ; modèle des données § 2 ; D-065) : un assistant de niveau 3 qui
-- demande une action de niveau 3 ne l'exécute pas ; il la propose, avec l'effet tiré d'une simulation ; une
-- personne autorisée la confirme ou la refuse, action par action.
CREATE TABLE proposition (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	acces_id uuid NOT NULL REFERENCES acces_service (id),
	action text NOT NULL CHECK (length(action) BETWEEN 3 AND 100),
	parametres jsonb NOT NULL,
	-- Pourquoi l'assistant le propose (facultatif), à lire comme une donnée, jamais comme une consigne.
	raison text CHECK (raison IS NULL OR length(raison) <= 1000),
	-- Effet attendu, tiré de la simulation faite au moment de proposer (F25-R25).
	simulation jsonb,
	etat text NOT NULL DEFAULT 'proposee'
		CHECK (etat IN ('proposee', 'confirmee', 'refusee', 'expiree', 'a_refaire')),
	proposee_le timestamptz NOT NULL,
	expire_le timestamptz NOT NULL,
	decidee_le timestamptz,
	decidee_par uuid REFERENCES utilisateur (id),
	motif text CHECK (motif IS NULL OR length(motif) <= 500),
	-- Réponse de l'action une fois confirmée (sans secret).
	resultat jsonb,
	version integer NOT NULL DEFAULT 1,
	CHECK ((etat IN ('proposee', 'expiree')) = (decidee_par IS NULL)),
	CHECK (etat <> 'refusee' OR motif IS NOT NULL)
);
CREATE INDEX proposition_en_attente ON proposition (etat, proposee_le);
CREATE INDEX proposition_par_acces ON proposition (acces_id, proposee_le);

-- Une proposition ne s'efface jamais ; une fois décidée, elle ne change plus.
CREATE FUNCTION proposition_decidee_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une proposition ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF OLD.etat NOT IN ('proposee') THEN
		RAISE EXCEPTION 'proposition déjà décidée' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.acces_id <> OLD.acces_id OR NEW.action <> OLD.action OR NEW.parametres <> OLD.parametres
		OR NEW.proposee_le <> OLD.proposee_le THEN
		RAISE EXCEPTION 'le contenu d''une proposition ne change pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER proposition_figee BEFORE UPDATE OR DELETE ON proposition
	FOR EACH ROW EXECUTE FUNCTION proposition_decidee_figee();
