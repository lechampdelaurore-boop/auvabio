-- Lot 0.3 : comptes, rôles, sessions, journal des accès (modèle des données § 2, F02, D-050).
-- Aucune adresse ni mot de passe réel : la base se remplit par invitation, sur l'installation.

CREATE TABLE utilisateur (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	nom_affiche text NOT NULL CHECK (length(trim(nom_affiche)) > 0),
	adresse text NOT NULL CHECK (adresse = lower(trim(adresse)) AND adresse LIKE '%_@_%'),
	-- Empreinte scrypt du mot de passe ; jamais le mot de passe lui-même.
	mot_de_passe text,
	-- Secret du second facteur, chiffré (AES-256-GCM) avec la clé de l'installation.
	second_facteur_chiffre text,
	-- Dernier pas de temps accepté : un code déjà utilisé est refusé.
	second_facteur_dernier_pas bigint,
	etat text NOT NULL DEFAULT 'invite' CHECK (etat IN ('invite', 'actif', 'suspendu', 'retire')),
	dernier_acces timestamptz,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CHECK (etat = 'invite' OR (mot_de_passe IS NOT NULL AND second_facteur_chiffre IS NOT NULL) OR etat = 'retire')
);
CREATE UNIQUE INDEX utilisateur_adresse ON utilisateur (adresse);

CREATE TABLE attribution_role (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	utilisateur_id uuid NOT NULL REFERENCES utilisateur (id),
	role text NOT NULL CHECK (role IN ('ferme', 'coordination', 'batiment', 'bureau', 'administration')),
	-- Lien vers la ferme : clé étrangère ajoutée au lot 1, avec la table des fermes.
	ferme_id uuid,
	droit_saisie_controle boolean NOT NULL DEFAULT false,
	du date NOT NULL DEFAULT current_date,
	au date,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	retire_le timestamptz,
	retire_par uuid,
	CHECK ((role = 'ferme') = (ferme_id IS NOT NULL)),
	CHECK (au IS NULL OR au >= du)
);
CREATE INDEX attribution_par_utilisateur ON attribution_role (utilisateur_id);

CREATE TABLE invitation (
	empreinte text PRIMARY KEY,
	utilisateur_id uuid NOT NULL REFERENCES utilisateur (id),
	expire_le timestamptz NOT NULL,
	utilisee_le timestamptz,
	cree_le timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE session (
	-- Empreinte du jeton gardé dans le témoin du navigateur ; le jeton lui-même n'est jamais stocké.
	empreinte text PRIMARY KEY,
	utilisateur_id uuid NOT NULL REFERENCES utilisateur (id),
	etape text NOT NULL CHECK (etape IN ('second_facteur', 'ouverte')),
	cree_le timestamptz NOT NULL DEFAULT now(),
	expire_le timestamptz NOT NULL,
	derniere_activite timestamptz NOT NULL DEFAULT now(),
	fermee_le timestamptz
);
CREATE INDEX session_par_utilisateur ON session (utilisateur_id);

-- Journal des accès et des exports (F24-R08) : jamais d'adresse ni de mot de passe dedans (M-11).
CREATE TABLE journal_acces (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	numero bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
	utilisateur_id uuid REFERENCES utilisateur (id),
	action text NOT NULL CHECK (action IN (
		'connexion', 'echec_connexion', 'deconnexion', 'invitation', 'activation',
		'changement_droit', 'retrait_acces', 'export'
	)),
	resultat text NOT NULL,
	instant timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX journal_acces_par_utilisateur ON journal_acces (utilisateur_id, instant);

CREATE TRIGGER journal_acces_non_modifiable BEFORE UPDATE OR DELETE ON journal_acces
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER journal_acces_non_vide BEFORE TRUNCATE ON journal_acces
	FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification();
