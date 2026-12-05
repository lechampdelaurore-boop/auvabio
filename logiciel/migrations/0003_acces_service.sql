-- Lot 0.4 : accès de service pour un assistant ou un programme (modèle des données § 2, F25-R10, R11, R17, R18 ; D-052).

CREATE TABLE acces_service (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom text NOT NULL CHECK (length(trim(nom)) > 0),
	responsable_id uuid NOT NULL REFERENCES utilisateur (id),
	role text NOT NULL CHECK (role IN ('ferme', 'coordination', 'batiment', 'bureau', 'administration')),
	ferme_id uuid,
	-- 1 lire, 2 préparer, 3 valider ; jamais 4 « engager » (F25-R13). 1 par défaut (F25-R11).
	niveau integer NOT NULL DEFAULT 1 CHECK (niveau BETWEEN 1 AND 3),
	limites jsonb NOT NULL DEFAULT '{"par_seconde": 5, "par_minute": 100, "par_jour": 2000}',
	-- Empreinte du secret ; le secret n'est montré qu'une fois, à la personne qui crée l'accès.
	empreinte_secret text NOT NULL UNIQUE,
	etat text NOT NULL DEFAULT 'actif' CHECK (etat IN ('actif', 'suspendu', 'revoque')),
	expire_le timestamptz NOT NULL,
	dernier_appel timestamptz,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid REFERENCES utilisateur (id),
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CHECK ((role = 'ferme') = (ferme_id IS NOT NULL))
);

-- Le journal des accès trace aussi les accès de service et les refus d'action (F25-T02, F25-T13).
ALTER TABLE journal_acces ADD COLUMN acces_id uuid REFERENCES acces_service (id);
ALTER TABLE journal_acces DROP CONSTRAINT journal_acces_action_check;
ALTER TABLE journal_acces ADD CONSTRAINT journal_acces_action_check CHECK (action IN (
	'connexion', 'echec_connexion', 'deconnexion', 'invitation', 'activation',
	'changement_droit', 'retrait_acces', 'export', 'refus_action', 'acces_service'
));
