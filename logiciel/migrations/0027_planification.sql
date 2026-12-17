-- Lot 6.2 : planification par lots (F04-R13 à R15, E-08 à E-17 ; modèle des données § 14, PLA-01 à PLA-14 ;
-- D-123). Le conseil d'administration fixe des lots, les fermes en demandent, la réunion plénière donne les
-- parts ; la planification de chaque ferme se calcule à partir de ses parts, elle n'est jamais saisie.

-- Équivalent en colis (PLA-02) : un conditionnement de référence facultatif par produit planifiable.
ALTER TABLE produit_planifiable
	ADD COLUMN conditionnement_reference_id uuid REFERENCES conditionnement (id);

-- Campagne de mai (année de départ) à avril (année suivante) (PLA-01).
CREATE TABLE campagne_planification (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	annee integer NOT NULL UNIQUE CHECK (annee BETWEEN 2000 AND 2200),
	positionnement_ouvert boolean NOT NULL DEFAULT false,
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1
);

-- Une campagne ne s'efface pas et ne change pas d'année.
CREATE FUNCTION campagne_planification_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une campagne de planification ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.annee <> OLD.annee THEN
		RAISE EXCEPTION 'l''année d''une campagne ne change pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER campagne_planification_non_modifiable BEFORE UPDATE OR DELETE ON campagne_planification
	FOR EACH ROW EXECUTE FUNCTION campagne_planification_figee();

-- Ventes estimées par la coordination, douze mois de mai à avril (PLA-03).
CREATE TABLE ventes_estimees (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	campagne_id uuid NOT NULL REFERENCES campagne_planification (id),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	quantites integer[] NOT NULL CHECK (
		array_length(quantites, 1) = 12 AND array_position(quantites, NULL) IS NULL AND 0 <= ALL (quantites)
	),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT ventes_estimees_unique UNIQUE (campagne_id, produit_planifiable_id)
);

-- Lots fixés par le conseil d'administration (PLA-04) ; mois de 1 (mai) à 12 (avril).
CREATE TABLE lot_planification (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	campagne_id uuid NOT NULL REFERENCES campagne_planification (id),
	numero integer NOT NULL CHECK (numero >= 1),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	-- Vide : tous débouchés.
	debouche_id uuid REFERENCES debouche (id),
	quantite_mois integer NOT NULL CHECK (quantite_mois BETWEEN 1 AND 1000000),
	mois_debut smallint NOT NULL CHECK (mois_debut BETWEEN 1 AND 12),
	mois_fin smallint NOT NULL CHECK (mois_fin BETWEEN 1 AND 12),
	etat text NOT NULL DEFAULT 'actif' CHECK (etat IN ('actif', 'supprime')),
	cree_le timestamptz NOT NULL DEFAULT now(),
	cree_par uuid,
	modifie_le timestamptz NOT NULL DEFAULT now(),
	modifie_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT lot_planification_periode CHECK (mois_debut <= mois_fin),
	CONSTRAINT lot_planification_numero_unique UNIQUE (campagne_id, numero)
);
CREATE INDEX lot_planification_par_produit ON lot_planification (produit_planifiable_id);

-- Un lot ne s'efface pas (« supprimé » le retire des vues, « Annuler » le remet) ; son numéro et sa campagne
-- ne changent pas.
CREATE FUNCTION lot_planification_fige() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'un lot de planification ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF NEW.numero <> OLD.numero OR NEW.campagne_id <> OLD.campagne_id THEN
		RAISE EXCEPTION 'le numéro et la campagne d''un lot ne changent pas' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER lot_planification_non_modifiable BEFORE UPDATE OR DELETE ON lot_planification
	FOR EACH ROW EXECUTE FUNCTION lot_planification_fige();

-- Part de chaque ferme dans un lot, en pour cent (PLA-07) ; retirée quand elle passe à 0. Chaque changement
-- augmente la version du lot (le serveur le fait sous verrou) ; le journal garde avant et après.
CREATE TABLE part_lot (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	lot_id uuid NOT NULL REFERENCES lot_planification (id),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	part integer NOT NULL CHECK (part BETWEEN 1 AND 100),
	change_le timestamptz NOT NULL,
	change_par uuid,
	CONSTRAINT part_lot_unique UNIQUE (lot_id, ferme_id)
);
CREATE INDEX part_lot_par_ferme ON part_lot (ferme_id);

-- Demande d'une ferme : lot entier ou demi-lot (PLA-06, PLA-08).
CREATE TABLE demande_lot (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	lot_id uuid NOT NULL REFERENCES lot_planification (id),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	part_demandee integer NOT NULL CHECK (part_demandee IN (50, 100)),
	etat text NOT NULL DEFAULT 'attente' CHECK (etat IN ('attente', 'retiree', 'acceptee', 'refusee')),
	demandee_le timestamptz NOT NULL,
	demandee_par uuid,
	repondue_le timestamptz,
	repondue_par uuid,
	part_attribuee integer CHECK (part_attribuee BETWEEN 1 AND 100),
	motif_refus text CHECK (motif_refus IS NULL OR length(motif_refus) BETWEEN 1 AND 500),
	CONSTRAINT demande_lot_reponse CHECK ((etat = 'attente') = (repondue_le IS NULL)),
	CONSTRAINT demande_lot_acceptee CHECK ((etat = 'acceptee') = (part_attribuee IS NOT NULL)),
	CONSTRAINT demande_lot_refusee CHECK ((etat = 'refusee') = (motif_refus IS NOT NULL))
);
CREATE UNIQUE INDEX demande_lot_une_en_attente ON demande_lot (lot_id, ferme_id) WHERE etat = 'attente';
CREATE INDEX demande_lot_par_ferme ON demande_lot (ferme_id);

-- Une demande ne s'efface pas ; une fois retirée ou répondue, elle ne change plus.
CREATE FUNCTION demande_lot_figee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'une demande de lot ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF OLD.etat <> 'attente' OR NEW.lot_id <> OLD.lot_id OR NEW.ferme_id <> OLD.ferme_id
		OR NEW.part_demandee <> OLD.part_demandee OR NEW.demandee_le <> OLD.demandee_le THEN
		RAISE EXCEPTION 'une demande de lot ne change plus' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER demande_lot_non_modifiable BEFORE UPDATE OR DELETE ON demande_lot
	FOR EACH ROW EXECUTE FUNCTION demande_lot_figee();

-- Aléa de planification, pour information (PLA-10, F04-R13) : jamais modifié, sauf la prise en compte.
CREATE TABLE alea_planification (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	campagne_id uuid NOT NULL REFERENCES campagne_planification (id),
	ferme_id uuid NOT NULL REFERENCES ferme (id),
	produit_planifiable_id uuid NOT NULL REFERENCES produit_planifiable (id),
	debouche_id uuid REFERENCES debouche (id),
	sens text NOT NULL CHECK (sens IN ('moins', 'plus')),
	pourcentage integer CHECK (pourcentage BETWEEN 1 AND 1000),
	mois smallint CHECK (mois BETWEEN 1 AND 12),
	motif text NOT NULL CHECK (motif IN ('climat', 'maladie', 'erreur', 'autre')),
	mot text CHECK (mot IS NULL OR length(mot) BETWEEN 1 AND 500),
	envoye_le timestamptz NOT NULL,
	envoye_par uuid,
	pris_en_compte_le timestamptz,
	pris_en_compte_par uuid,
	CONSTRAINT alea_planification_moins CHECK (sens = 'plus' OR pourcentage IS NULL OR pourcentage <= 100)
);
CREATE INDEX alea_planification_par_campagne ON alea_planification (campagne_id);

CREATE FUNCTION alea_planification_fige() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		RAISE EXCEPTION 'un aléa de planification ne s''efface pas' USING ERRCODE = 'CG001';
	END IF;
	IF OLD.pris_en_compte_le IS NOT NULL OR NEW.pris_en_compte_le IS NULL
		OR (to_jsonb(NEW) - 'pris_en_compte_le' - 'pris_en_compte_par')
			<> (to_jsonb(OLD) - 'pris_en_compte_le' - 'pris_en_compte_par') THEN
		RAISE EXCEPTION 'un aléa de planification ne change plus' USING ERRCODE = 'CG001';
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER alea_planification_non_modifiable BEFORE UPDATE OR DELETE ON alea_planification
	FOR EACH ROW EXECUTE FUNCTION alea_planification_fige();
