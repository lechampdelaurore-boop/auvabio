-- Accès du livreur extérieur (F02-R07, F02-T03 ; D-069) : un lien personnel, limité à un jour et une tournée, qui
-- expire seul à minuit (heure de Paris) le soir de ce jour. Pas de compte : seule l'empreinte du lien est gardée.
CREATE TABLE acces_livreur (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	-- Comment la coordination désigne le livreur (« transporteur du jeudi ») ; jamais d'adresse ni de téléphone.
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 80),
	jour date NOT NULL,
	tournee_id uuid NOT NULL REFERENCES tournee_type (id),
	empreinte text NOT NULL UNIQUE,
	expire_le timestamptz NOT NULL,
	cree_le timestamptz NOT NULL,
	cree_par uuid NOT NULL REFERENCES utilisateur (id),
	revoque_le timestamptz,
	revoque_par uuid REFERENCES utilisateur (id),
	ouvertures integer NOT NULL DEFAULT 0 CHECK (ouvertures >= 0),
	derniere_ouverture timestamptz,
	CHECK ((revoque_le IS NULL) = (revoque_par IS NULL))
);
CREATE INDEX acces_livreur_par_jour ON acces_livreur (jour);
