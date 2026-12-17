// Forme des commandes de stock rendues par commandes_stock.lister (lot 8, D-122), pour les écrans.

export type StatutPart =
	'brouillon' | 'attente' | 'sans_reponse' | 'livrerai' | 'partie' | 'non' | 'annulee';

export interface LignePart {
	produit_id: string;
	produit: string;
	conditionnement: string;
	demande: number;
	promis: number | null;
	manque: number | null;
}

export interface PartFerme {
	ferme_id: string;
	ferme: string;
	statut: StatutPart;
	lignes: LignePart[];
	demande: number | null;
	promis: number | null;
	manque: number | null;
	reponse: {
		reponse: 'livrerai' | 'partie' | 'non';
		libelle: string;
		motif: string | null;
		motif_libelle: string | null;
		mot: string | null;
		repondu_le: string;
		repondu_par: string | null;
	} | null;
	peut_repondre: boolean;
}

export interface CommandeStock {
	id: string;
	numero: number;
	jour_livraison: string;
	etat: 'brouillon' | 'envoyee' | 'annulee';
	limite_reponse: string | null;
	limite_passee: boolean;
	horaires: string | null;
	cree_le: string;
	cree_par: string | null;
	envoyee_le: string | null;
	envoyee_par: string | null;
	annulee_le: string | null;
	annulee_par: string | null;
	motif_annulation: string | null;
	version: number;
	fermes: PartFerme[];
	manques: { produit_id: string; produit: string; manque: number; non_confirme: number }[];
}

/** « Poireau 2 → 1, Carotte 4 → 0 » : les lignes baissées d'une réponse partielle. */
export const baisses = (p: PartFerme) =>
	p.lignes
		.filter((l) => l.promis !== null && l.promis < l.demande)
		.map((l) => `${l.produit} ${l.demande} → ${l.promis}`)
		.join(', ');
