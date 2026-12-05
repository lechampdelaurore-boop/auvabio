// Actions des sites et des zones (lot 1.3 ; D-056). Lecture : tout le monde. Écriture : la coordination.
import { ROLES_SITE } from '../../base/schema';
import { listerSites, listerZones, sites, zones } from '../../referentiels/sites';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const id = { type: 'uuid', obligatoire: true, description: 'Fiche' } as const;
const version = { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' } as const;
const actif = { type: 'booleen', description: 'Actif (vrai) ou désactivé (faux)' } as const;
const tout = {
	type: 'booleen',
	description: 'Vrai : aussi les fiches désactivées (par défaut, seulement les actives)'
} as const;
const role = {
	type: 'liste',
	valeurs: ROLES_SITE,
	description: 'Plateforme principale, plateforme secondaire ou point de rendez-vous'
} as const;
const ordreReleve = {
	type: 'entier',
	min: 0,
	max: 999,
	description: 'Place de la zone dans le relevé de stock'
} as const;

export const sitesLister = definirAction({
	nom: 'sites.lister',
	description: 'Liste des sites : plateformes et points de rendez-vous.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerSites(ex, p.tout)).map(versApi)
});

export const sitesCreer = definirAction({
	nom: 'sites.creer',
	description: 'Crée un site. Le nom doit être unique.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		role
	},
	exemple: { nom: 'Plateforme principale', role: 'principale' },
	executer: async ({ ex, contexte }, p) =>
		versApi(await sites.creer(ex, contexte, { nom: p.nom.trim(), role: p.role }))
});

export const sitesModifier = definirAction({
	nom: 'sites.modifier',
	description:
		'Renomme ou désactive un site. Il faut donner la version lue : si la fiche a changé entre-temps, rien n’est écrasé.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		role,
		actif
	},
	exemple: { id: UUID_EXEMPLE, version: 1, role: 'secondaire' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await sites.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				role: p.role,
				actif: p.actif
			})
		)
});

export const zonesLister = definirAction({
	nom: 'zones.lister',
	description: 'Liste des zones de stockage, site par site, dans l’ordre du relevé de stock.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { tout },
	exemple: {},
	executer: async ({ ex }, p) => (await listerZones(ex, p.tout)).map(versApi)
});

export const zonesCreer = definirAction({
	nom: 'zones.creer',
	description: 'Crée une zone dans un site (chambre froide, chambre chaude, entrepôt…).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		site_id: { type: 'uuid', obligatoire: true, description: 'Site' },
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		ordre_releve: ordreReleve
	},
	exemple: { site_id: UUID_EXEMPLE, nom: 'Chambre froide', ordre_releve: 1 },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await zones.creer(ex, contexte, {
				siteId: p.site_id,
				nom: p.nom.trim(),
				ordreReleve: p.ordre_releve
			})
		)
});

export const zonesModifier = definirAction({
	nom: 'zones.modifier',
	description:
		'Renomme, range ou désactive une zone. Il faut donner la version lue : si la fiche a changé entre-temps, rien n’est écrasé.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		ordre_releve: ordreReleve,
		actif
	},
	exemple: { id: UUID_EXEMPLE, version: 1, ordre_releve: 2 },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await zones.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				ordreReleve: p.ordre_releve,
				actif: p.actif
			})
		)
});
