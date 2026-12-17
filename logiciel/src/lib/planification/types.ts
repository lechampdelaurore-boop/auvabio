// Ce que l'API de la planification par lots renvoie (lot 6 ; modèle des données § 14 ; D-123), pour les écrans.
import type { UnitePlanification } from '../metier/planification';

export interface Campagne {
	id: string;
	annee: number;
	libelle: string;
	du: string;
	au: string;
	en_cours: boolean;
	a_venir: boolean;
	positionnement_ouvert: boolean;
	version: number;
}

export interface Campagnes {
	campagne_en_cours: Campagne | null;
	campagne_a_venir: Campagne | null;
	campagnes: Campagne[];
}

export interface ProduitVu {
	produit_planifiable_id: string;
	produit: string;
	unite: UnitePlanification;
	conditionnement_reference: string | null;
	unite_par_colis: number | null;
}

export interface Demande {
	id: string;
	lot_id: string;
	lot: number;
	ferme_id: string;
	ferme: string;
	part_demandee: number;
	etat: 'attente' | 'retiree' | 'acceptee' | 'refusee';
	demandee_le: string;
	repondue_le: string | null;
	part_attribuee: number | null;
	motif_refus: string | null;
}

export interface Part {
	ferme_id: string;
	ferme: string;
	part: number;
	part_texte: string;
	quantite_mois: number;
}

export interface Lot extends ProduitVu {
	id: string;
	numero: number;
	debouche_id: string | null;
	debouche: string | null;
	quantite_mois: number;
	colis_mois: number | null;
	mois_debut: number;
	mois_fin: number;
	nombre_de_mois: number;
	total: number;
	etat: 'actif' | 'supprime';
	somme_parts: number;
	reste: number;
	version: number;
	// Coordination et bureau.
	plus_que_le_lot?: boolean;
	parts?: Part[];
	demandes?: Demande[];
	attribue?: number[];
	// Ferme.
	mes_parts?: { ferme_id: string; part: number; part_texte: string }[];
	mes_demandes?: Demande[];
	autres_demandes?: number;
	ventes_estimees?: number[] | null;
}

export interface Alea {
	id: string;
	ferme_id: string;
	ferme: string;
	produit_planifiable_id: string;
	produit: string;
	debouche: string | null;
	sens: 'moins' | 'plus';
	pourcentage: number | null;
	mois: number | null;
	motif_libelle: string;
	mot: string | null;
	texte: string;
	sans_disponibilite: boolean;
	envoye_le: string;
	pris_en_compte: boolean;
	pris_en_compte_le: string | null;
}

export interface LignePlanification extends ProduitVu {
	debouche_id: string | null;
	debouche: string | null;
	quantites: number[];
	colis: number[] | null;
	total: number;
	lots: { lot: number; part: number; part_texte: string }[];
}

export interface PlanificationFerme {
	ferme_id: string;
	ferme: string;
	lignes: LignePlanification[];
}

export interface ProduitDeCampagne extends ProduitVu {
	ventes_estimees: number[] | null;
	ventes_estimees_version: number | null;
	lots_par_mois: number[];
	attribue_par_mois: number[];
	depasse: boolean[];
	fermes_sans_disponibilite: string[];
}

export interface CampagneLue extends Campagne {
	lots: Lot[];
	aleas: Alea[];
	planification: PlanificationFerme[];
	produits?: ProduitDeCampagne[];
	demandes_en_attente?: number;
}
