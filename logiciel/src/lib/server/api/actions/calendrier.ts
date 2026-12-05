// Actions du calendrier des ventes en réglages (lot 4 ; D-064). Lecture : tout le monde (une ferme ne voit que
// la livraison de son secteur). Réglages : la coordination, au niveau 3 ; jours fériés : aussi le bureau.
import { estUnJour } from '../../../metier/jours';
import { RegleNonRespectee } from '../../base/objets';
import { REGLES_FERIE } from '../../base/schema';
import {
	changerEtatDate,
	changerRegle,
	creerTournee,
	declarerIndisponibilite,
	ecrireJourFerie,
	fermesDisponibles,
	genererDates,
	listerDates,
	listerIndisponibilites,
	listerJoursFeries,
	listerTournees,
	modifierTournee,
	remplirJoursFeries,
	retirerIndisponibilite,
	type RegleDemandee
} from '../../calendrier/calendrier';
import { definirAction, TOUS_LES_ROLES } from '../action';
import type { Schema } from '../parametres';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function lireJour(valeur: string | undefined, nom: string) {
	if (valeur === undefined) return undefined;
	const jour = valeur.trim();
	if (!estUnJour(jour))
		throw new RegleNonRespectee(`« ${nom} » : une date AAAA-MM-JJ est attendue`);
	return jour;
}

const PARAMETRES_REGLE = {
	valable_du: {
		type: 'texte',
		obligatoire: true,
		longueurMax: 10,
		description: 'Date à partir de laquelle la règle vaut (jour de livraison), AAAA-MM-JJ'
	},
	jour_livraison: {
		type: 'entier',
		obligatoire: true,
		min: 1,
		max: 6,
		description: 'Jour de livraison aux clients : 1 lundi … 6 samedi'
	},
	limite_offres_jours: {
		type: 'entier',
		obligatoire: true,
		min: 0,
		max: 14,
		description: 'Limite des offres : combien de jours avant la livraison'
	},
	limite_offres_heure: {
		type: 'texte',
		obligatoire: true,
		longueurMax: 5,
		description: 'Limite des offres : heure de Paris, HH:MM'
	},
	bon_commande_jours: {
		type: 'entier',
		obligatoire: true,
		min: 0,
		max: 14,
		description: 'Bon de commande : combien de jours avant la livraison'
	},
	bon_commande_heure: {
		type: 'texte',
		obligatoire: true,
		longueurMax: 5,
		description: 'Bon de commande : heure de Paris, HH:MM'
	},
	debouches: {
		type: 'json',
		obligatoire: true,
		description: 'Débouchés servis : liste d’identifiants'
	},
	livraisons: {
		type: 'json',
		description:
			'Livraison des fermes par secteur : liste de { secteur_id, jour_relatif (0 le jour même, -1 la veille), debut, fin (HH:MM), site_id }'
	}
} as const satisfies Schema;

const EXEMPLE_REGLE = {
	valable_du: '2026-12-07',
	jour_livraison: 3,
	limite_offres_jours: 2,
	limite_offres_heure: '12:00',
	bon_commande_jours: 2,
	bon_commande_heure: '18:00',
	debouches: [UUID_EXEMPLE],
	livraisons: [
		{
			secteur_id: UUID_EXEMPLE,
			jour_relatif: -1,
			debut: '14:00',
			fin: '17:00',
			site_id: UUID_EXEMPLE
		}
	]
};

/** Lit la règle venue de l'API ; les listes arrivent en JSON et sont vérifiées ici. */
function lireRegle(p: {
	valable_du: string;
	jour_livraison: number;
	limite_offres_jours: number;
	limite_offres_heure: string;
	bon_commande_jours: number;
	bon_commande_heure: string;
	debouches: unknown;
	livraisons: unknown;
}): RegleDemandee {
	const uuid = (v: unknown, nom: string) => {
		if (typeof v !== 'string' || !UUID.test(v)) {
			throw new RegleNonRespectee(`« ${nom} » : un identifiant (UUID) est attendu`);
		}
		return v.toLowerCase();
	};
	if (!Array.isArray(p.debouches))
		throw new RegleNonRespectee('« debouches » : une liste est attendue');
	const livraisons = p.livraisons ?? [];
	if (!Array.isArray(livraisons))
		throw new RegleNonRespectee('« livraisons » : une liste est attendue');
	return {
		valableDu: lireJour(p.valable_du, 'valable_du') ?? '',
		jourLivraison: p.jour_livraison,
		limiteOffresJours: p.limite_offres_jours,
		limiteOffresHeure: p.limite_offres_heure.trim(),
		bonCommandeJours: p.bon_commande_jours,
		bonCommandeHeure: p.bon_commande_heure.trim(),
		debouches: p.debouches.map((d) => uuid(d, 'debouches')),
		livraisons: livraisons.map((l: unknown) => {
			if (typeof l !== 'object' || l === null) {
				throw new RegleNonRespectee('« livraisons » : chaque ligne est un objet');
			}
			const ligne = l as Record<string, unknown>;
			const jourRelatif = ligne.jour_relatif ?? 0;
			if (
				typeof jourRelatif !== 'number' ||
				!Number.isInteger(jourRelatif) ||
				Math.abs(jourRelatif) > 6
			) {
				throw new RegleNonRespectee('« jour_relatif » : un entier de -6 à 6 est attendu');
			}
			return {
				secteurId: uuid(ligne.secteur_id, 'secteur_id'),
				jourRelatif,
				debut: typeof ligne.debut === 'string' ? ligne.debut.trim() : '',
				fin: typeof ligne.fin === 'string' ? ligne.fin.trim() : '',
				siteId: uuid(ligne.site_id, 'site_id')
			};
		})
	};
}

export const calendrierTourneesLister = definirAction({
	nom: 'calendrier.tournees.lister',
	description:
		'Tournées types avec toutes leurs règles datées (la plus récente d’abord) : jour de livraison, limite des offres, bon de commande, débouchés, livraison des fermes par secteur.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex }) =>
		(await listerTournees(ex)).map((t) =>
			versApi({
				...t,
				regles: t.regles.map((r) =>
					versApi({
						...r,
						livraisons: r.livraisons.map((l) => versApi({ ...l, regleId: undefined }))
					})
				)
			})
		)
});

export const calendrierTourneesCreer = definirAction({
	nom: 'calendrier.tournees.creer',
	description:
		'Crée une tournée type (par exemple « T-MER ») et sa première règle : jour de livraison, limite des offres et bon de commande (jours avant et heure), débouchés servis, livraison des fermes par secteur.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom de la tournée' },
		...PARAMETRES_REGLE
	},
	exemple: { nom: 'T-MER', ...EXEMPLE_REGLE },
	executer: async ({ ex, contexte }, p) =>
		versApi(await creerTournee(ex, contexte, p.nom, lireRegle(p)))
});

export const calendrierTourneesModifier = definirAction({
	nom: 'calendrier.tournees.modifier',
	description:
		'Renomme une tournée ou la met en pause (actif faux : plus aucune date engendrée ; les dates déjà là restent).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Tournée' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		nom: { type: 'texte', longueurMax: 60, description: 'Nouveau nom' },
		actif: { type: 'booleen', description: 'Active ou en pause' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, actif: false },
	executer: async ({ ex, contexte }, p) =>
		versApi(await modifierTournee(ex, contexte, p.id, p.version, { nom: p.nom, actif: p.actif }))
});

export const calendrierTourneesChangerRegle = definirAction({
	nom: 'calendrier.tournees.changer_regle',
	description:
		'Change la règle d’une tournée à partir d’une date : une nouvelle règle, datée et historisée. Les dates de vente déjà engendrées gardent leurs heures, sauf si l’on demande de recalculer celles encore ouvertes.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Tournée' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		...PARAMETRES_REGLE,
		recalculer_dates_ouvertes: {
			type: 'booleen',
			description:
				'Vrai : appliquer aussi la nouvelle règle aux dates déjà engendrées et encore ouvertes'
		}
	},
	exemple: { id: UUID_EXEMPLE, version: 1, ...EXEMPLE_REGLE },
	executer: async ({ ex, contexte, instant }, p) => {
		const r = await changerRegle(
			ex,
			contexte,
			p.id,
			p.version,
			lireRegle(p),
			p.recalculer_dates_ouvertes ?? false,
			instant
		);
		return { regle: versApi(r.regle), recalculees: r.recalculees };
	}
});

export const calendrierJoursFeriesLister = definirAction({
	nom: 'calendrier.jours_feries.lister',
	description:
		'Jours fériés réglés, avec ce que devient une livraison ou une heure limite qui y tombe : avancer, reculer ou supprimer.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		du: { type: 'texte', longueurMax: 10, description: 'À partir du (AAAA-MM-JJ)' },
		au: { type: 'texte', longueurMax: 10, description: 'Jusqu’au (AAAA-MM-JJ)' }
	},
	exemple: { du: '2026-12-01', au: '2027-01-31' },
	executer: async ({ ex }, p) =>
		(await listerJoursFeries(ex, lireJour(p.du, 'du'), lireJour(p.au, 'au'))).map(versApi)
});

const regleFerie = {
	type: 'liste',
	valeurs: REGLES_FERIE,
	obligatoire: true,
	description:
		'Avancer au jour ouvré d’avant, reculer à celui d’après, ou supprimer la livraison (une heure limite, elle, s’avance)'
} as const;

export const calendrierJoursFeriesEcrire = definirAction({
	nom: 'calendrier.jours_feries.ecrire',
	description:
		'Ajoute ou change un jour férié et sa règle. Les dates de vente déjà engendrées ne bougent pas : on les ferme ou on les recalcule à part.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination', 'bureau'],
	parametres: {
		jour: { type: 'texte', obligatoire: true, longueurMax: 10, description: 'Jour, AAAA-MM-JJ' },
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom du jour férié' },
		regle: regleFerie
	},
	exemple: { jour: '2026-12-25', nom: 'Noël', regle: 'avancer' },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(
			await ecrireJourFerie(ex, contexte, lireJour(p.jour, 'jour') ?? '', p.nom, p.regle, instant)
		)
});

export const calendrierJoursFeriesRemplirAnnee = definirAction({
	nom: 'calendrier.jours_feries.remplir_annee',
	description:
		'Inscrit d’un coup les onze jours fériés légaux d’une année avec la même règle ; un jour déjà réglé n’est pas touché.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination', 'bureau'],
	parametres: {
		annee: { type: 'entier', obligatoire: true, min: 2020, max: 2100, description: 'Année' },
		regle: regleFerie
	},
	exemple: { annee: 2027, regle: 'avancer' },
	executer: async ({ ex, contexte, instant }, p) => {
		const r = await remplirJoursFeries(ex, contexte, p.annee, p.regle, instant);
		return { ajoutes: r.ajoutes.map(versApi), deja_regles: r.dejaRegles };
	}
});

export const calendrierDatesGenerer = definirAction({
	nom: 'calendrier.dates.generer',
	description:
		'Engendre les dates de vente à venir (par défaut du lendemain à quatre semaines, réglage « calendrier.semaines_avance ») pour chaque tournée active et chaque débouché. Une date déjà là n’est jamais touchée. Le logiciel le fait aussi seul, chaque heure.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		du: { type: 'texte', longueurMax: 10, description: 'Premier jour (AAAA-MM-JJ)' },
		au: { type: 'texte', longueurMax: 10, description: 'Dernier jour (AAAA-MM-JJ)' }
	},
	exemple: {},
	executer: async ({ ex, contexte, instant }, p) => {
		const du = lireJour(p.du, 'du');
		const au = lireJour(p.au, 'au');
		if (!du !== !au)
			throw new RegleNonRespectee('donnez « du » et « au » ensemble, ou aucun des deux');
		const r = await genererDates(ex, contexte, instant, du && au ? { du, au } : undefined);
		return { du: r.du, au: r.au, creees: r.creees.map(versApi) };
	}
});

export const calendrierDatesLister = definirAction({
	nom: 'calendrier.dates.lister',
	description:
		'Dates de vente d’une période : tournée, débouché, jour (et jour prévu si un férié l’a déplacé), limite des offres, bon de commande, état, offres encore ouvertes ou non à l’instant, livraison des fermes par secteur. Une ferme ne voit que la livraison de son secteur et si elle s’est dite indisponible.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		du: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Premier jour (AAAA-MM-JJ)'
		},
		au: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Dernier jour (AAAA-MM-JJ)'
		},
		tournee_id: { type: 'uuid', description: 'Seulement cette tournée' },
		debouche_id: { type: 'uuid', description: 'Seulement ce débouché' }
	},
	exemple: { du: '2026-12-08', au: '2027-01-04' },
	executer: async ({ ex, appelant, instant }, p) =>
		(
			await listerDates(
				ex,
				appelant.droits,
				{
					du: lireJour(p.du, 'du') ?? '',
					au: lireJour(p.au, 'au') ?? '',
					tourneeId: p.tournee_id,
					deboucheId: p.debouche_id
				},
				instant
			)
		).map((d) => versApi({ ...d, livraisons: d.livraisons.map(versApi) }))
});

const dateId = { type: 'uuid', obligatoire: true, description: 'Date de vente' } as const;
const dateVersion = {
	type: 'entier',
	obligatoire: true,
	min: 1,
	description: 'Version lue'
} as const;

export const calendrierDatesFermer = definirAction({
	nom: 'calendrier.dates.fermer',
	description:
		'Ferme ou annule une date de vente, avec un motif (intempéries, fermeture exceptionnelle…). La réponse liste les fermes et les clients à prévenir (vide tant que les offres et les commandes ne sont pas dans le logiciel).',
	niveau: 3,
	ecriture: true,
	retrait: true,
	roles: ['coordination'],
	parametres: {
		id: dateId,
		version: dateVersion,
		etat: {
			type: 'liste',
			valeurs: ['fermee', 'annulee'] as const,
			obligatoire: true,
			description: 'Fermée (plus d’offres) ou annulée (pas de livraison)'
		},
		motif: { type: 'texte', obligatoire: true, longueurMax: 500, description: 'Motif' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, etat: 'annulee', motif: 'Route coupée par la neige' },
	executer: async ({ ex, contexte, instant }, p) => {
		const r = await changerEtatDate(ex, contexte, p.id, p.version, p.etat, p.motif, instant);
		return { date: versApi(r.date), a_prevenir: r.aPrevenir };
	}
});

export const calendrierDatesRouvrir = definirAction({
	nom: 'calendrier.dates.rouvrir',
	description: 'Rouvre une date de vente fermée ou annulée.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { id: dateId, version: dateVersion },
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(
			(await changerEtatDate(ex, contexte, p.id, p.version, 'ouverte', undefined, instant)).date
		)
});

export const calendrierDatesFermesDisponibles = definirAction({
	nom: 'calendrier.dates.fermes_disponibles',
	description:
		'Fermes actives disponibles pour une date de vente, et celles qui se sont dites indisponibles ce jour-là (ni rappel ni attribution pour elles).',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: { id: dateId },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex }, p) => {
		const r = await fermesDisponibles(ex, p.id);
		return { disponibles: r.disponibles, indisponibles: r.indisponibles };
	}
});

export const calendrierIndisponibilitesDeclarer = definirAction({
	nom: 'calendrier.indisponibilites.declarer',
	description:
		'Une ferme se déclare indisponible sur une période (congés, récolte finie…) : pas de rappel ni d’attribution pendant ce temps. Une ferme ne le fait que pour elle-même ; la coordination pour toute ferme.',
	niveau: 2,
	ecriture: true,
	roles: ['ferme', 'coordination'],
	parametres: {
		ferme_id: { type: 'uuid', obligatoire: true, description: 'Ferme' },
		du: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Premier jour (AAAA-MM-JJ)'
		},
		au: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 10,
			description: 'Dernier jour (AAAA-MM-JJ)'
		},
		motif: { type: 'texte', longueurMax: 200, description: 'Motif (facultatif)' }
	},
	exemple: { ferme_id: UUID_EXEMPLE, du: '2026-12-21', au: '2027-01-03', motif: 'congés' },
	executer: async ({ ex, contexte, appelant }, p) =>
		versApi(
			await declarerIndisponibilite(ex, contexte, appelant.droits, {
				fermeId: p.ferme_id,
				du: lireJour(p.du, 'du') ?? '',
				au: lireJour(p.au, 'au') ?? '',
				motif: p.motif
			})
		)
});

export const calendrierIndisponibilitesRetirer = definirAction({
	nom: 'calendrier.indisponibilites.retirer',
	description:
		'Retire une indisponibilité (la ferme est de nouveau disponible) ; elle reste dans l’historique.',
	niveau: 2,
	ecriture: true,
	retrait: true,
	roles: ['ferme', 'coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Indisponibilité' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1 },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		versApi(await retirerIndisponibilite(ex, contexte, appelant.droits, p.id, p.version, instant))
});

export const calendrierIndisponibilitesLister = definirAction({
	nom: 'calendrier.indisponibilites.lister',
	description:
		'Indisponibilités en cours : les siennes pour une ferme, toutes pour la coordination et le bureau.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { ferme_id: { type: 'uuid', description: 'Seulement cette ferme' } },
	exemple: {},
	executer: async ({ ex, appelant }, p) =>
		(await listerIndisponibilites(ex, appelant.droits, p.ferme_id)).map(versApi)
});
