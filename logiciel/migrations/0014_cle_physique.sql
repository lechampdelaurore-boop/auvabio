-- Clé physique (F02-R04, E3.1, E6.3 ; D-068) : second facteur au standard WebAuthn (clé USB ou NFC du type FIDO2).
-- Seule la clé publique est gardée : rien ici ne permet de se connecter sans la clé elle-même.
CREATE TABLE cle_physique (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	utilisateur_id uuid NOT NULL REFERENCES utilisateur (id),
	nom text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 80),
	-- Identifiant de la clé et clé publique (COSE), en base64url.
	identifiant text NOT NULL UNIQUE,
	cle_publique text NOT NULL,
	-- Compteur de signatures : un compteur qui recule trahit une clé copiée.
	compteur bigint NOT NULL DEFAULT 0 CHECK (compteur >= 0),
	transports text[] NOT NULL DEFAULT '{}',
	ajoutee_le timestamptz NOT NULL,
	derniere_utilisation timestamptz,
	retiree_le timestamptz,
	retiree_par uuid REFERENCES utilisateur (id)
);
CREATE INDEX cle_physique_par_personne ON cle_physique (utilisateur_id) WHERE retiree_le IS NULL;

-- Défi à usage unique de la cérémonie en cours (enregistrement ou connexion), porté par la session.
ALTER TABLE session ADD COLUMN defi text, ADD COLUMN defi_expire_le timestamptz;

-- Le journal des accès note l'ajout et le retrait d'une clé.
ALTER TABLE journal_acces DROP CONSTRAINT journal_acces_action_check;
ALTER TABLE journal_acces ADD CONSTRAINT journal_acces_action_check CHECK (action IN (
	'connexion', 'echec_connexion', 'deconnexion', 'invitation', 'activation',
	'changement_droit', 'retrait_acces', 'export', 'refus_action', 'acces_service', 'cle_physique'
));
