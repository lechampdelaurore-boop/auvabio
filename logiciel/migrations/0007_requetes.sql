-- Lot 2 : circuit des requêtes « saisir, puis envoyer en contrôle » (cadre commun § 12, CTRL-01 à CTRL-12 ;
-- modèle des données § 4 ; D-059). Tant qu'une ligne n'est pas validée, aucune donnée officielle ne change.

CREATE TABLE requete (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	-- Type de saisie (relevé de stock, lot non prévu… ; liste tenue par le code, réglable par le bureau).
	type text NOT NULL CHECK (type ~ '^[a-z0-9_]{1,40}$'),
	etat text NOT NULL DEFAULT 'brouillon'
		CHECK (etat IN ('brouillon', 'envoyee', 'validee_en_partie', 'renvoyee', 'validee', 'annulee')),
	auteur_type text NOT NULL CHECK (auteur_type IN ('utilisateur', 'acces')),
	auteur_id uuid NOT NULL,
	ferme_id uuid REFERENCES ferme (id),
	zone_id uuid REFERENCES zone (id),
	-- Moment de la saisie sur l'appareil, même hors ligne (CTRL-05) ; reçue = arrivée au serveur.
	saisie_le timestamptz NOT NULL,
	recue_le timestamptz NOT NULL DEFAULT now(),
	envoyee_le timestamptz,
	-- Clé tirée par l'appareil : un renvoi après une coupure ne crée pas de doublon (E-30, CTRL-08).
	cle_appareil text CHECK (cle_appareil IS NULL OR length(cle_appareil) BETWEEN 8 AND 200),
	-- Texte libre : des données, jamais des instructions (F25-R09).
	commentaire text CHECK (commentaire IS NULL OR length(commentaire) <= 2000),
	cree_le timestamptz NOT NULL DEFAULT now(),
	modifie_le timestamptz NOT NULL DEFAULT now(),
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX requete_cle_appareil ON requete (cle_appareil) WHERE cle_appareil IS NOT NULL;
CREATE INDEX requete_par_etat ON requete (etat, type);
CREATE INDEX requete_par_auteur ON requete (auteur_id);

CREATE TABLE ligne_requete (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	requete_id uuid NOT NULL REFERENCES requete (id),
	numero integer NOT NULL CHECK (numero > 0),
	-- Ce qui est compté (un lot au lot 3) : référence lue par le type de la requête.
	cible text NOT NULL CHECK (length(cible) BETWEEN 1 AND 200),
	quantite integer CHECK (quantite IS NULL OR quantite >= 0),
	poids_grammes integer CHECK (poids_grammes IS NULL OR poids_grammes >= 0),
	non_trouve boolean NOT NULL DEFAULT false,
	-- Moment de la saisie de cette ligne : celui de la requête, ou celui de la correction après un renvoi.
	saisie_le timestamptz NOT NULL,
	-- Valeur officielle à l'instant de la saisie, calculée à l'envoi (CTRL-03, CTRL-07).
	theorique integer,
	etat text NOT NULL DEFAULT 'en_attente'
		CHECK (etat IN ('en_attente', 'validee', 'renvoyee', 'a_refaire')),
	commentaire_controle text CHECK (commentaire_controle IS NULL OR length(commentaire_controle) <= 1000),
	controlee_par_type text CHECK (controlee_par_type IS NULL OR controlee_par_type IN ('utilisateur', 'acces')),
	controlee_par uuid,
	controlee_le timestamptz,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT ligne_requete_saisie CHECK (non_trouve OR quantite IS NOT NULL),
	CONSTRAINT ligne_requete_numero UNIQUE (requete_id, numero)
);
CREATE INDEX ligne_requete_par_requete ON ligne_requete (requete_id);
