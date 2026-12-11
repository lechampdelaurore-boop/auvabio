-- Lot 14.6 : livraison d'un arrêt, réserves, vente à la sauvette, caisses par client, fin de tournée
-- (F17-R08, R14 à R21 ; F18-R04, R10, R11, R14 ; D-098 à D-103, D-107 ; modèle des données § 10.6, § 10.7).
-- Réserves, ventes et écarts de caisses partent en requêtes (circuit commun : personne ne valide sa propre
-- saisie). Photos gardées dans l'ensemble (LOG-01) : dépôt chez un client absent, réserve.

CREATE TABLE logistique_photo (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	type_mime text NOT NULL CHECK (type_mime IN ('image/jpeg', 'image/png', 'image/webp')),
	octets bytea NOT NULL CHECK (octet_length(octets) BETWEEN 1 AND 307200),
	empreinte text NOT NULL CHECK (empreinte ~ '^[0-9a-f]{64}$'),
	prise_le timestamptz NOT NULL,
	cree_par uuid,
	cree_le timestamptz NOT NULL DEFAULT now()
);

-- Livraison d'un arrêt client d'une tournée du jour : en cours (réserves et ventes notées), livrée, non livrée.
CREATE TABLE logistique_livraison (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	tournee_id uuid NOT NULL REFERENCES logistique_tournee_jour (id),
	arret_id text NOT NULL CHECK (length(arret_id) BETWEEN 1 AND 60),
	client_ref text NOT NULL CHECK (length(client_ref) BETWEEN 1 AND 80),
	etat text NOT NULL DEFAULT 'en_cours' CHECK (etat IN ('en_cours', 'livree', 'non_livree')),
	receptionnaire text CHECK (receptionnaire IS NULL OR length(receptionnaire) <= 120),
	client_absent boolean NOT NULL DEFAULT false,
	photo_depot_id uuid REFERENCES logistique_photo (id),
	motif_non_livre text CHECK (motif_non_livre IS NULL OR length(motif_non_livre) <= 300),
	saisie_differee boolean NOT NULL DEFAULT false,
	caisses_deposees jsonb NOT NULL DEFAULT '{}',
	caisses_reprises jsonb NOT NULL DEFAULT '{}',
	validee_le timestamptz,
	validee_par uuid,
	version integer NOT NULL DEFAULT 1,
	CONSTRAINT logistique_livraison_arret UNIQUE (tournee_id, arret_id),
	CONSTRAINT logistique_livraison_absent CHECK (
		etat <> 'livree' OR NOT client_absent OR photo_depot_id IS NOT NULL
	),
	CONSTRAINT logistique_livraison_non_livre CHECK (
		etat <> 'non_livree' OR (motif_non_livre IS NOT NULL AND length(trim(motif_non_livre)) > 0)
	)
);

-- Mouvements de caisses d'un client (F18-R02) : dépôt (+), reprise (−), annulation à la réouverture d'une
-- livraison. Le stock de caisses d'un client est leur somme. Une ligne ne se modifie jamais.
CREATE TABLE logistique_mouvement_caisse (
	id bigserial PRIMARY KEY,
	client_ref text NOT NULL CHECK (length(client_ref) BETWEEN 1 AND 80),
	code text NOT NULL CHECK (code ~ '^[A-Z0-9]{1,6}$'),
	quantite integer NOT NULL CHECK (quantite <> 0),
	nature text NOT NULL CHECK (nature IN ('depot', 'reprise', 'annulation')),
	livraison_id uuid NOT NULL REFERENCES logistique_livraison (id),
	instant timestamptz NOT NULL,
	cree_par uuid
);
CREATE INDEX logistique_mouvement_caisse_client ON logistique_mouvement_caisse (client_ref, code);
CREATE TRIGGER logistique_mouvement_caisse_non_modifiable BEFORE UPDATE OR DELETE ON logistique_mouvement_caisse
	FOR EACH ROW EXECUTE FUNCTION refuser_modification();

-- Réserve à la livraison (F17-R16, R19) : sur une ligne lue, part en requête à la validation.
CREATE TABLE logistique_reserve (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	livraison_id uuid NOT NULL REFERENCES logistique_livraison (id),
	ligne_ref uuid NOT NULL,
	categorie text NOT NULL
		CHECK (categorie IN ('manquant', 'deteriore', 'dlc_ddm', 'agreage', 'etiquetage', 'autre')),
	colis integer NOT NULL CHECK (colis >= 1),
	repris boolean,
	commentaire text CHECK (commentaire IS NULL OR length(commentaire) <= 500),
	photo_id uuid REFERENCES logistique_photo (id),
	etat text NOT NULL DEFAULT 'a_envoyer' CHECK (etat IN ('a_envoyer', 'envoyee', 'validee', 'retiree')),
	requete_id uuid,
	ligne_requete_id uuid,
	saisie_le timestamptz NOT NULL,
	cree_par uuid,
	CONSTRAINT logistique_reserve_repris CHECK ((categorie = 'manquant') = (repris IS NULL)),
	CONSTRAINT logistique_reserve_autre CHECK (
		categorie <> 'autre' OR (commentaire IS NOT NULL AND length(trim(commentaire)) > 0)
	)
);

-- Vente à la sauvette (F17-R17, R21) : produit et ferme du Cageot, colis, caisse ; part en requête.
CREATE TABLE logistique_vente (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	livraison_id uuid NOT NULL REFERENCES logistique_livraison (id),
	produit_ref uuid NOT NULL,
	ferme_ref uuid NOT NULL,
	colis integer NOT NULL CHECK (colis >= 1),
	caisse text CHECK (caisse IS NULL OR caisse ~ '^[A-Z0-9]{1,6}$'),
	commentaire text CHECK (commentaire IS NULL OR length(commentaire) <= 500),
	etat text NOT NULL DEFAULT 'a_envoyer' CHECK (etat IN ('a_envoyer', 'envoyee', 'validee', 'retiree')),
	requete_id uuid,
	ligne_requete_id uuid,
	saisie_le timestamptz NOT NULL,
	cree_par uuid
);

-- Fin de tournée (F17-R08) : compteur, kilomètres, heure de retour, caisses ramenées et écarts.
CREATE TABLE logistique_fin_tournee (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	tournee_id uuid NOT NULL UNIQUE REFERENCES logistique_tournee_jour (id),
	vehicule_id uuid REFERENCES logistique_vehicule (id),
	etat text NOT NULL CHECK (etat IN ('terminee', 'a_refaire')),
	compteur_depart integer NOT NULL CHECK (compteur_depart >= 0),
	compteur_retour integer NOT NULL CHECK (compteur_retour >= compteur_depart),
	heure_retour timestamptz NOT NULL,
	caisses_ramenees jsonb NOT NULL DEFAULT '{}',
	ecarts jsonb NOT NULL DEFAULT '[]',
	requete_id uuid,
	validee_le timestamptz NOT NULL,
	validee_par uuid,
	version integer NOT NULL DEFAULT 1
);
