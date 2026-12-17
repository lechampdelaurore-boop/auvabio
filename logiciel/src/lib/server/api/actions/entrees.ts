// Actions de l'aide aux entrées en stock (lot 10 bis.2 ; modèle des données § 15.3 ; D-124). Lecture : niveau 1 ;
// ventes et préparation du brouillon de commande de stock : niveau 2. Le minimum de livraison se règle sur la
// fiche de la ferme (fermes.modifier).
import { estUnJour, jourDeParis } from '../../../metier/jours';
import { lundiDe } from '../../../metier/entrees';
import { RegleNonRespectee } from '../../base/objets';
import {
	enregistrerVentes,
	lireSemaine,
	preparer,
	type LigneProposee,
	type LigneVentes
} from '../../entrees/entrees';
import { definirAction } from '../action';
import { ParametresInvalides } from '../parametres';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const objet = (v: unknown) =>
	(typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;

function uuid(v: unknown, nom: string) {
	if (typeof v !== 'string' || !UUID.test(v))
		throw new RegleNonRespectee(`« ${nom} » : un identifiant (UUID) est attendu`);
	return v.toLowerCase();
}

const liste = (v: unknown, nom: string) => {
	if (!Array.isArray(v)) throw new RegleNonRespectee(`« ${nom} » : une liste est attendue`);
	return v.map(objet);
};

const nombreDe = (v: unknown) => (typeof v === 'number' ? v : Number.NaN);

/** [{ produit_planifiable_id ou produit (nom), semaine, colis }]. */
function lireVentes(v: unknown): LigneVentes[] {
	return liste(v, 'lignes').map((l) => ({
		produit_planifiable_id:
			l.produit_planifiable_id === undefined
				? undefined
				: uuid(l.produit_planifiable_id, 'produit_planifiable_id'),
		produit: typeof l.produit === 'string' ? l.produit : undefined,
		semaine: typeof l.semaine === 'string' ? l.semaine : '',
		colis: nombreDe(l.colis)
	}));
}

/** [{ ferme_id, produit_planifiable_id, colis }]. */
function lireLignes(v: unknown): LigneProposee[] {
	return liste(v, 'lignes').map((l) => ({
		ferme_id: uuid(l.ferme_id, 'ferme_id'),
		produit_planifiable_id: uuid(l.produit_planifiable_id, 'produit_planifiable_id'),
		colis: nombreDe(l.colis)
	}));
}

/** [{ ferme_id, motif }]. */
function lireMotifs(v: unknown) {
	if (v === undefined) return [];
	return liste(v, 'motifs').map((m) => ({
		ferme_id: uuid(m.ferme_id, 'ferme_id'),
		motif: typeof m.motif === 'string' ? m.motif : ''
	}));
}

export const entreesLire = definirAction({
	nom: 'entrees.lire',
	description:
		'Aide aux entrées en stock d’une semaine (du lundi au dimanche ; rien : la semaine du jour), en colis du conditionnement de référence de chaque produit planifiable : ventes des semaines précédentes et leur date de mise à jour, ventes prévues (moyenne), offres envoyées ou validées, stock (longue conservation à part), commandes de stock envoyées, besoin, proposition par ferme au prorata de ce qu’elle a planifié et pas encore offert, manque, fermes sans disponibilité, minimums. Lecture seule : la coordination décide.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		semaine: { type: 'texte', longueurMax: 10, description: 'Lundi de la semaine, AAAA-MM-JJ' }
	},
	exemple: { semaine: '2026-12-14' },
	executer: async ({ ex, instant }, p) => {
		if (p.semaine !== undefined && !estUnJour(p.semaine))
			throw new ParametresInvalides('semaine : un jour AAAA-MM-JJ');
		return lireSemaine(ex, p.semaine ?? lundiDe(jourDeParis(instant)), instant);
	}
});

export const entreesVentes = definirAction({
	nom: 'entrees.ventes',
	description:
		'Enregistre les ventes d’une ou plusieurs semaines, en colis du conditionnement de référence : lignes { produit_planifiable_id ou produit (nom exact), semaine (lundi AAAA-MM-JJ), colis de 0 à 100 000 }, avec « à jour au » (jusqu’à quand l’outil de vente les connaissait). Une valeur déjà saisie est remplacée, l’ancienne reste au journal. Une seule ligne fautive refuse tout, lignes citées.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		a_jour_au: {
			type: 'instant',
			obligatoire: true,
			description: 'Jusqu’à quand les ventes sont connues'
		},
		lignes: {
			type: 'json',
			obligatoire: true,
			description: 'Liste de { produit_planifiable_id ou produit, semaine, colis }'
		}
	},
	exemple: {
		a_jour_au: '2026-12-11T08:20:00Z',
		lignes: [{ produit: 'Carotte', semaine: '2026-12-07', colis: 50 }]
	},
	executer: async ({ ex, contexte, instant }, p) =>
		enregistrerVentes(ex, contexte, { aJourAu: p.a_jour_au, lignes: lireVentes(p.lignes) }, instant)
});

export const entreesPreparer = definirAction({
	nom: 'entrees.preparer',
	description:
		'Prépare la commande de stock depuis l’aide aux entrées en stock : jour de livraison (lundi ou jeudi au départ) et lignes { ferme_id, produit_planifiable_id, colis } (0 : ignorée) ; chaque produit planifiable devient son produit au conditionnement de référence. Une ferme gardée sous son minimum de livraison exige un motif { ferme_id, motif }. Crée un brouillon de commande de stock : rien ne part avant l’envoi par la coordination.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		jour_livraison: {
			type: 'texte',
			longueurMax: 10,
			obligatoire: true,
			description: 'Jour de livraison AAAA-MM-JJ'
		},
		lignes: {
			type: 'json',
			obligatoire: true,
			description: 'Liste de { ferme_id, produit_planifiable_id, colis }'
		},
		motifs: {
			type: 'json',
			description: 'Liste de { ferme_id, motif } pour les fermes gardées sous leur minimum'
		}
	},
	exemple: {
		jour_livraison: '2026-12-17',
		lignes: [{ ferme_id: UUID_EXEMPLE, produit_planifiable_id: UUID_EXEMPLE, colis: 5 }]
	},
	executer: async ({ ex, contexte, appelant, instant }, p) => {
		if (!estUnJour(p.jour_livraison))
			throw new ParametresInvalides('jour_livraison : un jour AAAA-MM-JJ');
		return preparer(
			ex,
			contexte,
			appelant.droits,
			{
				jourLivraison: p.jour_livraison,
				lignes: lireLignes(p.lignes),
				motifs: lireMotifs(p.motifs)
			},
			instant
		);
	}
});
