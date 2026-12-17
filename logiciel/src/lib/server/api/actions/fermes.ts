// Actions des secteurs et des fermes (lot 1.1, modèle des données § 7).
import { ETATS_FERME } from '../../base/schema';
import { peutVoirFerme } from '../../comptes/droits';
import { Refus } from '../../comptes/erreurs';
import {
	creerFerme,
	creerSecteur,
	lireFerme,
	listerFermes,
	listerSecteurs,
	modifierFerme,
	modifierSecteur
} from '../../referentiels/fermes';
import { definirAction, TOUS_LES_ROLES } from '../action';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';

const versFerme = (f: Awaited<ReturnType<typeof lireFerme>>) => ({
	id: f.id,
	nom: f.nom,
	nom_court: f.nomCourt,
	etat: f.etat,
	secteur_id: f.secteurId,
	nom_masque_clients: f.nomMasqueClients,
	ref_zandoly: f.refZandoly,
	ref_socleo: f.refSocleo,
	ref_otf: f.refOtf,
	minimum_livraison_colis: f.minimumLivraisonColis,
	version: f.version
});

const champsFerme = {
	nom: { type: 'texte', longueurMax: 120, description: 'Nom complet de la ferme' },
	nom_court: {
		type: 'texte',
		longueurMax: 20,
		description: 'Nom court, unique, affiché sur les lots et les étiquettes (E-29)'
	},
	secteur_id: { type: 'uuid', description: 'Secteur de livraison (E-22)' },
	nom_masque_clients: {
		type: 'booleen',
		description: 'Masquer le nom de la ferme aux clients (F01-R09)'
	},
	ref_zandoly: {
		type: 'texte',
		longueurMax: 60,
		description: 'Ancienne référence Zandoly (reprise)'
	},
	ref_socleo: {
		type: 'texte',
		longueurMax: 60,
		description: 'Ancienne référence Socleo (reprise)'
	},
	ref_otf: { type: 'texte', longueurMax: 60, description: 'Référence Ouvre ta ferme' },
	minimum_livraison_colis: {
		type: 'entier',
		min: 0,
		max: 10000,
		description:
			'Minimum de livraison en colis pour une entrée en stock (aide aux entrées en stock, ENT-12) ; 0 : aucun'
	}
} as const;

/** 0 efface le minimum (aucun) ; rien : inchangé. */
const minimum = (v: number | undefined) => (v === undefined ? undefined : v === 0 ? null : v);

export const secteursLister = definirAction({
	nom: 'secteurs.lister',
	description: 'Liste des secteurs de livraison.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex }) =>
		(await listerSecteurs(ex)).map((s) => ({
			id: s.id,
			nom: s.nom,
			actif: s.actif,
			version: s.version
		}))
});

export const secteursCreer = definirAction({
	nom: 'secteurs.creer',
	description: 'Crée un secteur de livraison (par exemple « Nord »).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom du secteur' }
	},
	exemple: { nom: 'Nord' },
	executer: async ({ ex, contexte }, p) => {
		const cree = await creerSecteur(ex, contexte, p.nom);
		return { id: cree.id, nom: cree.nom, version: cree.version };
	}
});

export const secteursModifier = definirAction({
	nom: 'secteurs.modifier',
	description:
		'Renomme un secteur, ou le désactive. Refusé si le secteur a changé depuis la version lue.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Secteur' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		nom: { type: 'texte', longueurMax: 60, description: 'Nouveau nom' },
		actif: { type: 'booleen', description: 'Actif ou non' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, nom: 'Nord-Ouest' },
	executer: async ({ ex, contexte }, p) => {
		const s = await modifierSecteur(ex, contexte, p.id, p.version, { nom: p.nom, actif: p.actif });
		return { id: s.id, nom: s.nom, actif: s.actif, version: s.version };
	}
});

export const fermesLister = definirAction({
	nom: 'fermes.lister',
	description: 'Liste des fermes, par nom court. Un membre de ferme ne voit que la sienne.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex, appelant }) => (await listerFermes(ex, appelant.droits)).map(versFerme)
});

export const fermesLire = definirAction({
	nom: 'fermes.lire',
	description: 'Fiche d’une ferme. Un membre de ferme ne lit que la sienne.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { id: { type: 'uuid', obligatoire: true, description: 'Ferme' } },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex, appelant }, p) => {
		if (!peutVoirFerme(appelant.droits, p.id)) throw new Refus('fiche d’une autre ferme');
		return versFerme(await lireFerme(ex, p.id));
	}
});

export const fermesCreer = definirAction({
	nom: 'fermes.creer',
	description: 'Crée la fiche d’une ferme adhérente. Le nom court doit être unique.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		...champsFerme,
		nom: { ...champsFerme.nom, obligatoire: true },
		nom_court: { ...champsFerme.nom_court, obligatoire: true }
	},
	exemple: { nom: 'Ferme des Alouettes', nom_court: 'Alouettes', secteur_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte }, p) =>
		versFerme(
			await creerFerme(ex, contexte, {
				nom: p.nom,
				nomCourt: p.nom_court,
				secteurId: p.secteur_id,
				nomMasqueClients: p.nom_masque_clients,
				refZandoly: p.ref_zandoly,
				refSocleo: p.ref_socleo,
				refOtf: p.ref_otf,
				minimumLivraisonColis: minimum(p.minimum_livraison_colis)
			})
		)
});

export const fermesModifier = definirAction({
	nom: 'fermes.modifier',
	description:
		'Modifie la fiche d’une ferme. Il faut donner la version lue : si la fiche a changé entre-temps, rien n’est écrasé et la version actuelle est renvoyée.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Ferme' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		...champsFerme
	},
	exemple: { id: UUID_EXEMPLE, version: 1, nom_masque_clients: true },
	executer: async ({ ex, contexte }, p) =>
		versFerme(
			await modifierFerme(ex, contexte, p.id, p.version, {
				nom: p.nom,
				nomCourt: p.nom_court,
				secteurId: p.secteur_id,
				nomMasqueClients: p.nom_masque_clients,
				refZandoly: p.ref_zandoly,
				refSocleo: p.ref_socleo,
				refOtf: p.ref_otf,
				minimumLivraisonColis: minimum(p.minimum_livraison_colis)
			})
		)
});

export const fermesChangerEtat = definirAction({
	nom: 'fermes.changer_etat',
	description:
		'Change l’état d’une ferme : active, suspendue (ne peut plus offrir) ou sortie (lecture de son historique seulement).',
	niveau: 3,
	ecriture: true,
	retrait: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Ferme' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		etat: { type: 'liste', valeurs: ETATS_FERME, obligatoire: true, description: 'Nouvel état' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, etat: 'suspendue' },
	executer: async ({ ex, contexte }, p) =>
		versFerme(await modifierFerme(ex, contexte, p.id, p.version, { etat: p.etat }))
});
