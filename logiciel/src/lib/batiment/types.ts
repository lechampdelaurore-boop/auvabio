// Ce que le téléphone du bâtiment garde en attendant le réseau (E-30, CTRL-08 ; D-063).
// Rien n'est effacé avant la réponse « reçu » du serveur.

export interface PhotoEnAttente {
	/** Clé tirée par le téléphone : une photo renvoyée n'est gardée qu'une fois. */
	cle: string;
	/** JPEG réduit à 300 Ko au plus, en base 64. */
	contenu: string;
	prise_le: string;
}

export interface LigneEnAttente {
	/** Numéro du lot (« L-26-00001 ») ou lot non prévu (« nouveau:<produit>[:<ferme>] »). */
	cible: string;
	libelle: string;
	quantite?: number;
	non_trouve?: boolean;
	photos: PhotoEnAttente[];
}

export interface ReleveEnAttente {
	/** Clé d'appareil de la requête : un relevé renvoyé n'arrive qu'une fois. */
	cle: string;
	zone_id: string;
	zone: string;
	/** Moment de la saisie : c'est lui qui compte au contrôle (CTRL-05). */
	saisie_le: string;
	lignes: LigneEnAttente[];
	essais: number;
	dernier_essai: string | null;
	/** Refus du serveur (autre qu'une coupure) : le relevé reste, à corriger ou à supprimer à la main. */
	erreur: string | null;
}

export interface LotAttendu {
	id: string;
	numero: string;
	produit: string;
	ferme: string;
	zone_id: string | null;
}

/** Copie du stock attendu, prise avant d'entrer en chambre froide (E-30). */
export interface Instantane {
	charge_le: string;
	zones: { id: string; nom: string }[];
	lots: LotAttendu[];
	produits: { id: string; nom: string }[];
	fermes: { id: string; nom: string }[];
}
