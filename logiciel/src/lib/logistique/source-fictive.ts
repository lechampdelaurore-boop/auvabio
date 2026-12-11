// Source fictive de commandes (la « prise fictive » de D-105) : données INVENTÉES, pour le développement, les
// essais et le bac à sable. Clients en lettres grecques, adresses « Fictiville » (scénarios du lot 14, § 1.3
// à 1.5). La vraie source (API d'OTF, en lecture) viendra après l'accès à l'API, avec la même forme.
import {
	type ClientLu,
	type CommandeLue,
	type LigneLue,
	type Page,
	type Provenance,
	type SourceCommandes,
	TAILLE_PAGE_MAX
} from './commandes';

export const JOUR_FICTIF = '2026-12-17';

const client = (
	ref: string,
	nom: string,
	n: number | null,
	telephone: string | null,
	observations: string | null
): ClientLu => ({
	ref,
	nom,
	adresse: n === null ? null : `${n} rue de l'Exemple, 00000 Fictiville`,
	telephone,
	observations
});

/** Clients fictifs (scénarios, § 1.3). */
export const CLIENTS_FICTIFS: ClientLu[] = [
	client('CLI-ALPHA', 'Client Alpha', 1, '00 00 00 00 01', 'quai à l’arrière'),
	client('CLI-BETA', 'Client Bêta', 2, '00 00 00 00 02', 'appeler avant d’arriver'),
	client('CLI-GAMMA', 'Client Gamma', 3, '00 00 00 00 03', null),
	client('CLI-DELTA', 'Client Delta', 4, '00 00 00 00 04', null),
	client('CLI-EPSILON', 'Client Epsilon', 5, null, null),
	client('CLI-ZETA', 'Client Zêta', 6, null, null),
	client('CLI-ETA', 'Client Êta', null, null, null),
	client('CLI-THETA', 'Client Thêta', 8, null, null)
];

const PRODUITS: Record<string, string> = {
	'OTF-P1': 'Carotte colis 10 kg',
	'OTF-P2': 'Carotte colis 5 kg',
	'OTF-P3': 'Poireau colis 5 kg',
	'OTF-P4': 'Butternut colis 10 kg',
	'OTF-P5': 'Pomme de terre sac 25 kg',
	'OTF-P6': 'Laitue pièce x12'
};

type LigneCourte = [produit: string, ferme: string, colis: number, provenance: 'stock' | 'apport'];

const commande = (ref: string, clientRef: string, lignes: LigneCourte[]): CommandeLue => ({
	ref,
	jour: JOUR_FICTIF,
	clientRef,
	etat: 'active',
	lignes: lignes.map(([produit, ferme, colis, provenance], i): LigneLue => ({
		ref: `${ref}-${i + 1}`,
		produitRefVente: produit,
		libelle: PRODUITS[produit],
		fermeRefVente: `OTF-F-${ferme}`,
		colis,
		unites: null,
		provenance: (provenance === 'apport' ? 'apport_du_jour' : 'stock') satisfies Provenance
	}))
});

/** Commandes fictives du jeudi 17/12/2026 (scénarios, § 1.5) : 8 commandes, 13 lignes, 8 clients. */
export const COMMANDES_FICTIVES: CommandeLue[] = [
	commande('C-01', 'CLI-ALPHA', [
		['OTF-P1', 'BOULEAU', 4, 'stock'],
		['OTF-P4', 'DOLMEN', 2, 'stock'],
		['OTF-P3', 'ALOUETTES', 6, 'apport']
	]),
	commande('C-02', 'CLI-BETA', [
		['OTF-P1', 'ALOUETTES', 3, 'stock'],
		['OTF-P2', 'BOULEAU', 9, 'apport']
	]),
	commande('C-03', 'CLI-GAMMA', [
		['OTF-P4', 'DOLMEN', 3, 'stock'],
		['OTF-P3', 'COMBE', 2, 'apport'],
		['OTF-P6', 'GENET', 3, 'apport']
	]),
	commande('C-04', 'CLI-DELTA', [['OTF-P5', 'ECUREUILS', 4, 'stock']]),
	commande('C-05', 'CLI-EPSILON', [['OTF-P1', 'BOULEAU', 2, 'stock']]),
	commande('C-06', 'CLI-ZETA', [['OTF-P3', 'COMBE', 3, 'apport']]),
	commande('C-07', 'CLI-THETA', [['OTF-P1', 'ALOUETTES', 1, 'stock']]),
	commande('C-08', 'CLI-ETA', [['OTF-P4', 'DOLMEN', 1, 'stock']])
];

const copie = <T>(x: T): T => structuredClone(x);

function page<T extends { ref: string }>(tous: T[], apres: string | null, taille: number): Page<T> {
	const tries = [...tous].sort((a, b) => (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0));
	const suite = apres === null ? tries : tries.filter((x) => x.ref > apres);
	const elements = suite.slice(0, taille).map(copie);
	const fin = suite.length <= taille;
	return { elements, suivant: fin ? null : elements[elements.length - 1].ref };
}

/**
 * Source fictive modifiable : les essais peuvent changer une commande entre deux lectures (S14-16).
 * Chaque appel est compté (`appels`), comme le serait un appel à l'API de l'outil de vente.
 */
export class SourceFictive implements SourceCommandes {
	readonly nom = 'fictive';
	appels = 0;
	commandes: CommandeLue[];
	clientsConnus: ClientLu[];

	constructor(
		commandes: CommandeLue[] = COMMANDES_FICTIVES,
		clients: ClientLu[] = CLIENTS_FICTIFS,
		readonly taillePage = TAILLE_PAGE_MAX
	) {
		this.commandes = copie(commandes);
		this.clientsConnus = copie(clients);
	}

	commandesDuJour(jour: string, apres: string | null) {
		this.appels++;
		return Promise.resolve(
			page(
				this.commandes.filter((c) => c.jour === jour),
				apres,
				this.taillePage
			)
		);
	}

	clients(refs: string[], apres: string | null) {
		this.appels++;
		const voulus = new Set(refs);
		return Promise.resolve(
			page(
				this.clientsConnus.filter((c) => voulus.has(c.ref)),
				apres,
				this.taillePage
			)
		);
	}
}
