// Liste de préparation à cocher (lot 14.5 ; F16-R12 à R23 ; D-095 à D-097, D-102, D-107 ; modèle des
// données § 10.5). Cœur de calcul : ni base, ni écran. Tris, unité et filtres ne changent que la présentation :
// les coches et les anomalies suivent la ligne.
import type { Provenance } from './commandes';

export const TRIS = ['produit', 'client', 'livraison', 'fournisseur'] as const;
export type Tri = (typeof TRIS)[number];
export const UNITES = ['colis', 'unites'] as const;
export type Unite = (typeof UNITES)[number];

export type NatureAnomalie =
	'manquant' | 'refuse_agreage' | 'quantite_modifiee' | 'autre_lot' | 'autre';
export type EtatAnomalie = 'a_envoyer' | 'envoyee' | 'validee' | 'retiree';

export interface AnomalieDeLigne {
	id: string;
	nature: NatureAnomalie;
	colis: number;
	etat: EtatAnomalie;
}

export interface LignePreparation {
	/** Ligne lue (son identifiant). */
	ref: string;
	clientRef: string;
	clientNom: string;
	/** Rang de livraison du client dans la tournée (1 = premier). */
	rang: number;
	produitRef: string | null;
	produitLibelle: string;
	fermeRef: string | null;
	fermeNom: string;
	colis: number;
	unites: number | null;
	provenance: Provenance;
	/** Code de caisse (GH, GB…) ; null = sans caisse ou à préciser. */
	caisse: string | null;
	cochee: boolean;
	anomalies: AnomalieDeLigne[];
	/** Transit entre zones : sens (« transit 03 vers 63 »), ou null pour une ligne de la tournée. */
	transit: string | null;
}

export interface Filtre {
	provenance?: 'stock' | 'apport_du_jour';
	clients?: string[];
	fermes?: string[];
}

export class RefusPreparation extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RefusPreparation';
	}
}

const comparerTexte = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' });

/** Clé et titre du groupe d'une ligne pour un tri (F16-R13, R19 : ce qui regroupe est en tête). */
export function groupeDe(l: LignePreparation, tri: Tri) {
	switch (tri) {
		case 'produit':
			return { cle: l.produitRef ?? `?${l.produitLibelle}`, titre: l.produitLibelle };
		case 'client':
			return { cle: l.clientRef, titre: l.clientNom };
		case 'livraison':
			return { cle: l.clientRef, titre: `${l.rang}. ${l.clientNom}` };
		case 'fournisseur':
			return { cle: l.fermeRef ?? `?${l.fermeNom}`, titre: l.fermeNom };
	}
}

/** Trie sans rien perdre : même ensemble de lignes, mêmes coches, quel que soit le tri (F16-T07). */
export function trier(lignes: LignePreparation[], tri: Tri): LignePreparation[] {
	const cles: Record<Tri, (a: LignePreparation, b: LignePreparation) => number> = {
		produit: (a, b) =>
			comparerTexte(a.produitLibelle, b.produitLibelle) || comparerTexte(a.clientNom, b.clientNom),
		// Clients par ordre alphabétique, comme les piles du bâtiment (D-095).
		client: (a, b) =>
			comparerTexte(a.clientNom, b.clientNom) || comparerTexte(a.produitLibelle, b.produitLibelle),
		livraison: (a, b) => a.rang - b.rang || comparerTexte(a.produitLibelle, b.produitLibelle),
		fournisseur: (a, b) =>
			comparerTexte(a.fermeNom, b.fermeNom) || comparerTexte(a.produitLibelle, b.produitLibelle)
	};
	return [...lignes].sort((a, b) => cles[tri](a, b) || comparerTexte(a.ref, b.ref));
}

export function filtrer(lignes: LignePreparation[], f: Filtre) {
	return lignes.filter(
		(l) =>
			(!f.provenance || l.provenance === f.provenance) &&
			(!f.clients?.length || f.clients.includes(l.clientRef)) &&
			(!f.fermes?.length || (l.fermeRef !== null && f.fermes.includes(l.fermeRef)))
	);
}

export const filtreActif = (f: Filtre) =>
	Boolean(f.provenance || f.clients?.length || f.fermes?.length);

/** Le filtre en clair, pour la mention « LISTE PARTIELLE » (F16-R23). */
export function texteDuFiltre(f: Filtre) {
	const morceaux: string[] = [];
	if (f.provenance === 'stock') morceaux.push('stock seulement');
	if (f.provenance === 'apport_du_jour') morceaux.push('apports du jour seulement');
	if (f.clients?.length) morceaux.push(`${f.clients.length} client(s) choisi(s)`);
	if (f.fermes?.length) morceaux.push(`${f.fermes.length} ferme(s) choisie(s)`);
	return morceaux.join(', ');
}

/** Avancement : toujours sur toute la liste, filtre ou non (F16-R17) ; le transit est à part (F16-R22). */
export function avancement(lignes: LignePreparation[]) {
	const principales = lignes.filter((l) => l.transit === null);
	return {
		faites: principales.filter((l) => l.cochee).length,
		total: principales.length,
		colis: principales.reduce((s, l) => s + l.colis, 0)
	};
}

/** Quantité affichée dans l'unité choisie ; null si les unités ne sont pas connues. */
export const quantite = (l: LignePreparation, unite: Unite) =>
	unite === 'colis' ? l.colis : l.unites;

export interface Groupe {
	cle: string;
	titre: string;
	lignes: LignePreparation[];
	totalLignes: number;
	totalColis: number;
	faites: number;
}

export function grouper(lignes: LignePreparation[], tri: Tri): Groupe[] {
	const groupes: Groupe[] = [];
	for (const l of trier(lignes, tri)) {
		const { cle, titre } = groupeDe(l, tri);
		let g = groupes.find((x) => x.cle === cle);
		if (!g) {
			g = { cle, titre, lignes: [], totalLignes: 0, totalColis: 0, faites: 0 };
			groupes.push(g);
		}
		g.lignes.push(l);
		g.totalLignes++;
		g.totalColis += l.colis;
		if (l.cochee) g.faites++;
	}
	return groupes;
}

/**
 * Liste vue avec un tri et un filtre : groupes de la tournée, bloc du transit entre zones à part, avancement
 * de toute la liste, et ce que le filtre cache (« 16 colis prévus, dont 6 affichés », F16-R23).
 */
export function vue(lignes: LignePreparation[], tri: Tri, f: Filtre) {
	const principales = lignes.filter((l) => l.transit === null);
	const transit = lignes.filter((l) => l.transit !== null);
	const visibles = filtrer(principales, f);
	const colisTotal = principales.reduce((s, l) => s + l.colis, 0);
	const colisVisibles = visibles.reduce((s, l) => s + l.colis, 0);
	return {
		groupes: grouper(visibles, tri),
		// Le bloc du transit reste entier quel que soit le filtre de provenance (F16-R22) : ce sont des apports.
		transit: grouper(filtrer(transit, { ...f, provenance: undefined }), tri),
		avancement: avancement(lignes),
		partielle: filtreActif(f)
			? {
					filtre: texteDuFiltre(f),
					lignes: visibles.length,
					sur: principales.length,
					colis: colisVisibles,
					surColis: colisTotal,
					texte: `LISTE PARTIELLE : ${texteDuFiltre(f)} ; ${visibles.length} lignes sur ${principales.length}, ${colisVisibles} colis sur ${colisTotal}`
				}
			: null
	};
}

/** Lignes non cochées, transit compris, avant « Préparation terminée » (F16-R20). */
export const nonCochees = (lignes: LignePreparation[]) => lignes.filter((l) => !l.cochee).length;

// Anomalies (F16-R15, R21)

/** Colis qu'une nouvelle anomalie peut encore porter sur une ligne. */
export const colisRestants = (l: Pick<LignePreparation, 'colis' | 'anomalies'>) =>
	l.colis - l.anomalies.filter((a) => a.etat !== 'retiree').reduce((s, a) => s + a.colis, 0);

export function verifierAnomalie(
	l: Pick<LignePreparation, 'colis' | 'anomalies'>,
	a: { nature: NatureAnomalie; colis: number; commentaire: string | null; lotRef: string | null }
) {
	const reste = colisRestants(l);
	if (!Number.isInteger(a.colis) || a.colis < 1) {
		throw new RefusPreparation('une anomalie porte au moins 1 colis');
	}
	if (a.colis > reste) {
		throw new RefusPreparation(
			reste <= 0
				? 'tous les colis de cette ligne portent déjà une anomalie'
				: `${reste} colis au plus sur cette ligne (${l.colis} prévus, ${l.colis - reste} déjà notés)`
		);
	}
	if (a.nature === 'autre' && !a.commentaire?.trim()) {
		throw new RefusPreparation('« autre » : préciser dans le commentaire');
	}
	if (a.nature === 'autre_lot' && !a.lotRef?.trim()) {
		throw new RefusPreparation('« autre lot » : donner le lot pris');
	}
}

/** Natures qui retirent des colis à la livraison une fois validées (F16-R21). */
export const NATURES_EN_MOINS: readonly NatureAnomalie[] = [
	'manquant',
	'refuse_agreage',
	'quantite_modifiee'
];
