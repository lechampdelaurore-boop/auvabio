// Commandes lues dans l'outil de vente (lot 14.3 ; D-077, D-092, D-105, D-107 ; modèle des données § 10.3).
// Format NEUTRE (D-105) : la même forme quelle que soit la source (fictive aujourd'hui, API d'OTF demain).
// Le Cageot lit seulement : il ne crée ni ne modifie jamais une commande dans l'outil de vente (LOG-03).

/** Provenance d'une ligne : stock, apport du jour (le « transit » au premier sens, D-092) ou à préciser (D-105). */
export const PROVENANCES = ['stock', 'apport_du_jour', 'a_preciser'] as const;
export type Provenance = (typeof PROVENANCES)[number];

export interface LigneLue {
	/** Référence de la ligne dans l'outil de vente. */
	ref: string;
	/** Référence du produit dans l'outil de vente (rapprochée par la « référence OTF » du produit du Cageot). */
	produitRefVente: string;
	libelle: string;
	/** Référence de la ferme qui sert la ligne dans l'outil de vente ; null = à préciser. */
	fermeRefVente: string | null;
	colis: number;
	unites: number | null;
	provenance: Provenance;
}

export interface CommandeLue {
	ref: string;
	/** Jour de livraison, AAAA-MM-JJ. */
	jour: string;
	clientRef: string;
	etat: 'active' | 'annulee';
	lignes: LigneLue[];
}

/** Coordonnées d'un client (données personnelles : base seulement, LOG-07) ; null = à préciser. */
export interface ClientLu {
	ref: string;
	nom: string;
	adresse: string | null;
	telephone: string | null;
	observations: string | null;
}

/** Une page de lecture : jusqu'à 500 éléments, reprise par « identifiant supérieur à » (F21). */
export interface Page<T> {
	elements: T[];
	/** Dernier identifiant lu, à redonner pour la page suivante ; null quand tout est lu. */
	suivant: string | null;
}

export const TAILLE_PAGE_MAX = 500;

/**
 * La « prise » de D-105 : une source de commandes. Chaque appel de méthode compte pour UN appel à l'API de
 * l'outil de vente. Lecture groupée par date de livraison (question L14-16) : jamais un appel par vente.
 */
export interface SourceCommandes {
	readonly nom: string;
	commandesDuJour(jour: string, apres: string | null): Promise<Page<CommandeLue>>;
	clients(refs: string[], apres: string | null): Promise<Page<ClientLu>>;
}

export class SourceInvalide extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SourceInvalide';
	}
}

const FORME_REF = /^[A-Za-z0-9_.:-]{1,80}$/;

/** Vérifie ce qu'une source a rendu : rien d'incohérent n'entre dans la copie de lecture. */
export function verifierCommande(c: CommandeLue, jour: string) {
	const refus = (quoi: string) => new SourceInvalide(`commande ${String(c?.ref)} : ${quoi}`);
	if (!FORME_REF.test(c.ref)) throw refus('référence illisible');
	if (c.jour !== jour) throw refus(`jour ${c.jour} au lieu de ${jour}`);
	if (!FORME_REF.test(c.clientRef)) throw refus('client illisible');
	if (c.etat !== 'active' && c.etat !== 'annulee') throw refus('état inconnu');
	const vues = new Set<string>();
	for (const l of c.lignes) {
		if (!FORME_REF.test(l.ref) || vues.has(l.ref))
			throw refus(`ligne ${l.ref} illisible ou en double`);
		vues.add(l.ref);
		if (!FORME_REF.test(l.produitRefVente)) throw refus(`ligne ${l.ref} : produit illisible`);
		if (l.fermeRefVente !== null && !FORME_REF.test(l.fermeRefVente)) {
			throw refus(`ligne ${l.ref} : ferme illisible`);
		}
		if (!Number.isSafeInteger(l.colis) || l.colis < 0) throw refus(`ligne ${l.ref} : colis`);
		if (l.unites !== null && (!Number.isSafeInteger(l.unites) || l.unites < 0)) {
			throw refus(`ligne ${l.ref} : unités`);
		}
		if (!PROVENANCES.includes(l.provenance)) throw refus(`ligne ${l.ref} : provenance inconnue`);
	}
}

/** Empreinte stable d'une commande, pour voir qu'elle a changé entre deux lectures (S14-16). */
export function empreinteCommande(c: CommandeLue): string {
	const lignes = [...c.lignes]
		.sort((a, b) => (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0))
		.map((l) => [
			l.ref,
			l.produitRefVente,
			l.fermeRefVente,
			l.colis,
			l.unites,
			l.provenance,
			l.libelle
		]);
	return JSON.stringify([c.ref, c.jour, c.clientRef, c.etat, lignes]);
}
