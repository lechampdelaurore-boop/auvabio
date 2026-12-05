-- Lot 3.1 : stock par lot et mouvements (modèle des données § 5, F12-R01 à R04, R10, R15, R16 ; D-060).
-- Le niveau d'un lot n'est jamais saisi : c'est la somme de ses mouvements. Un mouvement ne se modifie jamais.

-- Numéro de lot lisible, « L-26-00001 », qui repart à 1 chaque année (c'est le code-barres de l'étiquette, E-23).
CREATE TABLE compteur_lot (
	annee integer PRIMARY KEY CHECK (annee BETWEEN 2000 AND 2999),
	dernier integer NOT NULL CHECK (dernier > 0)
);

CREATE TABLE lot (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	numero text NOT NULL CHECK (numero ~ '^L-[0-9]{2}-[0-9]{5,}$'),
	produit_id uuid NOT NULL REFERENCES produit (id),
	-- La ferme d'origine (F12-R01) ; un lot non prévu n'entre au stock qu'une fois sa ferme choisie (E-25).
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	type_stock text NOT NULL DEFAULT 'courte_duree'
		CHECK (type_stock IN ('courte_duree', 'longue_conservation', 'achat_revente', 'transit')),
	entre_le date NOT NULL,
	-- DLC ou DDM, facultative.
	limite_le date,
	-- Zone où le lot se trouve aujourd'hui ; chaque changement passe par un mouvement de transfert.
	zone_id uuid REFERENCES zone (id),
	origine text NOT NULL DEFAULT 'saisie_directe'
		CHECK (origine IN ('reception', 'trouve_au_releve', 'reprise_zandoly', 'declaration_longue_conservation', 'saisie_directe')),
	campagne text CHECK (campagne IS NULL OR length(campagne) <= 40),
	palox integer CHECK (palox IS NULL OR palox >= 0),
	commentaire text CHECK (commentaire IS NULL OR length(commentaire) <= 2000),
	quantite_initiale integer NOT NULL CHECK (quantite_initiale >= 0),
	poids_initial_grammes integer CHECK (poids_initial_grammes IS NULL OR poids_initial_grammes >= 0),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX lot_numero ON lot (numero);
CREATE INDEX lot_par_produit ON lot (produit_id);
CREATE INDEX lot_par_ferme ON lot (ferme_id);

CREATE TABLE mouvement_stock (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	numero bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
	lot_id uuid NOT NULL REFERENCES lot (id),
	type text NOT NULL
		CHECK (type IN ('entree', 'sortie', 'transfert', 'recalage', 'perte', 'retour_ferme', 'correction')),
	-- Colis, signé ; jamais nul, sauf pour un transfert de zone qui ne change pas le niveau.
	quantite integer NOT NULL,
	poids_grammes integer,
	-- Moment où le mouvement prend effet : celui de la saisie (CTRL-05), qui peut précéder son enregistrement.
	prend_effet_le timestamptz NOT NULL,
	motif text CHECK (motif IS NULL OR length(motif) <= 500),
	ligne_requete_id uuid REFERENCES ligne_requete (id),
	zone_depart_id uuid REFERENCES zone (id),
	zone_arrivee_id uuid REFERENCES zone (id),
	auteur_type text NOT NULL CHECK (auteur_type IN ('utilisateur', 'acces', 'systeme')),
	auteur_id uuid,
	cree_le timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT mouvement_quantite CHECK ((type = 'transfert') = (quantite = 0)),
	CONSTRAINT mouvement_sens CHECK (
		(type IN ('sortie', 'perte', 'retour_ferme') AND quantite < 0)
		OR (type = 'entree' AND quantite > 0)
		OR type IN ('transfert', 'recalage', 'correction')
	),
	CONSTRAINT mouvement_motif CHECK (type NOT IN ('perte', 'correction', 'recalage') OR motif IS NOT NULL),
	CONSTRAINT mouvement_recalage CHECK (type <> 'recalage' OR ligne_requete_id IS NOT NULL),
	CONSTRAINT mouvement_transfert CHECK (type <> 'transfert' OR zone_arrivee_id IS NOT NULL)
);
CREATE INDEX mouvement_par_lot ON mouvement_stock (lot_id, prend_effet_le);

CREATE TRIGGER mouvement_non_modifiable BEFORE UPDATE OR DELETE ON mouvement_stock
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();
CREATE TRIGGER mouvement_non_vide BEFORE TRUNCATE ON mouvement_stock
	FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification();
