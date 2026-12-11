// Actions du lot 14.4 : tournées de livraison du jour et garde-fous (modèle des données § 10.4, § 10.8 ;
// F15-R01 à R03, R07, R19 à R26 ; D-101, D-107). Lecture : coordination, bâtiment, bureau. Changements des
// tournées du jour : coordination (niveau 2) ; l'ordre des arrêts aussi par le chauffeur-livreur (F15-R07).
// Tournées types et validation du jour : coordination (niveau 3).
import { fractionVersApi as fr, jaugeVersApi } from './api-jauge';
import { fractionDe } from './jauge';
import type {
	ArretType,
	ChargementEnPlus,
	TourneeDuJour,
	Arret
} from '../../../logistique/tournees';
import { definirAction } from '../../api/action';
import { RegleNonRespectee } from '../../base/objets';
import {
	acquitterAvis,
	ajouterArretClient,
	ajouterCollecte,
	changerReserve,
	changerVehicule,
	creerPonctuelle,
	deplacerUnArret,
	doublonsDesTypesActifs,
	ecrireChargement,
	etatDuJour,
	exigerJour,
	exigerJours,
	exigerZone,
	lireArretsTypes,
	lireChargement,
	listerTypes,
	ordonnerTournee,
	partir,
	preparerJour,
	remettreAPlacer,
	retirerChargement,
	retirerUnArret,
	sortirClient,
	supprimerTournee,
	syntheseTransporteur,
	typesDeTournee,
	validerJour,
	versTournee,
	versType
} from '../tournees';
import type { tourneeJour, tourneeType } from '../schema';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const LECTEURS = ['coordination', 'batiment', 'bureau'] as const;
const jour = {
	type: 'texte',
	obligatoire: true,
	longueurMax: 10,
	description: 'Jour de livraison (AAAA-MM-JJ)'
} as const;
const tournee = { type: 'uuid', obligatoire: true, description: 'Tournée du jour' } as const;
const version = {
	type: 'entier',
	min: 1,
	description: 'Version lue de la tournée (facultatif : refus si elle a changé entre-temps)'
} as const;
const rang = {
	type: 'entier',
	min: 1,
	max: 201,
	description: 'Rang voulu (1 = premier) ; à la fin si absent'
} as const;

// Formes de l'API

const arretVersApi = (a: Arret | ArretType) =>
	a.nature === 'client'
		? {
				id: a.id,
				nature: a.nature,
				client_ref: a.clientRef,
				...('etat' in a ? { hors_tournee_type: a.horsType, etat: a.etat } : {})
			}
		: {
				id: a.id,
				nature: a.nature,
				collecte: a.libelle,
				fermes: a.fermesRefs,
				...('etat' in a ? { etat: a.etat } : {})
			};

const chargementVersApi = (c: Omit<ChargementEnPlus, 'aConfirmer'> & { aConfirmer?: boolean }) => ({
	id: c.id,
	libelle: c.libelle,
	caisses: c.caisses,
	volume_gh: fr(c.volume),
	poids_grammes: c.poidsGrammes,
	charge: c.charge,
	depose: c.depose,
	...(c.aConfirmer !== undefined ? { a_confirmer: c.aConfirmer } : {})
});

const typeVersApi = (l: typeof tourneeType.$inferSelect) => {
	const t = versType(l);
	return {
		id: t.id,
		version: l.version,
		nom: t.nom,
		jours: t.jours,
		zone: t.zone,
		vehicule_id: t.vehiculeId,
		actif: l.actif,
		arrets: t.arrets.map(arretVersApi),
		chargements: t.chargements.map(chargementVersApi)
	};
};

const tourneeVersApi = (l: typeof tourneeJour.$inferSelect, t: TourneeDuJour = versTournee(l)) => ({
	id: l.id,
	version: l.version,
	jour: l.jour,
	nom: l.nom,
	ponctuelle: l.typeId === null,
	type_id: l.typeId,
	zone: l.zone,
	vehicule_id: l.vehiculeId,
	etat: l.etat,
	reserve_du_jour:
		l.reserveN !== null && l.reserveD !== null
			? {
					volume_gh: fr({ n: l.reserveN, d: l.reserveD }),
					poids_grammes: l.reserveGrammes,
					motif: l.reserveMotif
				}
			: null,
	arrets: t.arrets.map(arretVersApi),
	chargements: t.chargements.map(chargementVersApi),
	partie_le: l.partieLe,
	jauge_depart: l.jaugeDepart,
	avis_livreur: l.avis
});

// Tournées types

/** Un chargement récurrent de tournée type n'a pas d'état « à confirmer » : il l'a chaque jour. */
function sansConfirmation(c: ChargementEnPlus): Omit<ChargementEnPlus, 'aConfirmer'> {
	const reste: Partial<ChargementEnPlus> = { ...c };
	delete reste.aConfirmer;
	return reste as Omit<ChargementEnPlus, 'aConfirmer'>;
}

export const tourneesTypesLister = definirAction({
	nom: 'logistique.tournees_types.lister',
	description:
		'Tournées types de livraison (jours, zone, véhicule habituel, arrêts dans l’ordre, chargements récurrents), avec les clients inscrits dans deux tournées types du même jour.',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: { tout: { type: 'booleen', description: 'Inclure les tournées types inactives' } },
	exemple: {},
	executer: async ({ ex }, p) => ({
		tournees_types: (await listerTypes(ex, p.tout === true)).map(typeVersApi),
		doublons: await doublonsDesTypesActifs(ex)
	})
});

const joursParam = {
	type: 'json',
	description: 'Jours de livraison : liste de 1 (lundi) à 6 (samedi), ex. [2, 4]'
} as const;

function lireJours(v: unknown) {
	if (!Array.isArray(v) || v.some((x) => typeof x !== 'number')) {
		throw new RegleNonRespectee('jours : liste de nombres de 1 à 6 attendue');
	}
	return exigerJours(v as number[]);
}

export const tourneesTypesCreer = definirAction({
	nom: 'logistique.tournees_types.creer',
	description:
		'Crée une tournée type de livraison : nom, jours, zone (code court, ex. numéro de département, pour le sens du transit), véhicule habituel. Les arrêts se donnent ensuite.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		jours: { ...joursParam, obligatoire: true },
		zone: { type: 'texte', longueurMax: 10, description: 'Zone (ex. 63)' },
		vehicule_id: { type: 'uuid', description: 'Véhicule habituel' }
	},
	exemple: { nom: 'T-Sud', jours: [4], zone: '63' },
	executer: async ({ ex, contexte }, p) =>
		typeVersApi(
			await typesDeTournee.creer(ex, contexte, {
				nom: p.nom.trim(),
				jours: lireJours(p.jours),
				zone: exigerZone(p.zone),
				vehiculeId: p.vehicule_id ?? null
			})
		)
});

export const tourneesTypesModifier = definirAction({
	nom: 'logistique.tournees_types.modifier',
	description:
		'Change le nom, les jours, la zone, le véhicule habituel ou l’état actif d’une tournée type. Les tournées du jour déjà préparées ne changent pas.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Tournée type' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		jours: joursParam,
		zone: { type: 'texte', longueurMax: 10, description: 'Zone' },
		vehicule_id: { type: 'uuid', description: 'Véhicule habituel' },
		sans_vehicule: { type: 'booleen', description: 'Retirer le véhicule habituel' },
		actif: { type: 'booleen', description: 'Actif' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, jours: [2, 4] },
	executer: async ({ ex, contexte }, p) =>
		typeVersApi(
			await typesDeTournee.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				jours: p.jours === undefined ? undefined : lireJours(p.jours),
				zone: p.zone === undefined ? undefined : exigerZone(p.zone),
				vehiculeId: p.sans_vehicule ? null : p.vehicule_id,
				actif: p.actif
			})
		)
});

export const tourneesTypesArretsEcrire = definirAction({
	nom: 'logistique.tournees_types.arrets.ecrire',
	description:
		'Donne les arrêts d’une tournée type dans l’ordre : { "client_ref": … } pour un client, { "collecte": libellé, "fermes": [identifiants] } pour un point de collecte ; et ses chargements récurrents ({ libelle, caisses: { code, nombre } } ou { libelle, volume_gh, poids_grammes }, charge, depose), proposés chaque jour à confirmer. Garder l’« id » d’un arrêt existant pour qu’un chargement le désigne.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id: { type: 'uuid', obligatoire: true, description: 'Tournée type' },
		version: { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' },
		arrets: { type: 'json', obligatoire: true, description: 'Arrêts dans l’ordre' },
		chargements: { type: 'json', description: 'Chargements récurrents (liste)' }
	},
	exemple: {
		id: UUID_EXEMPLE,
		version: 1,
		arrets: [{ client_ref: 'CLI-ALPHA' }, { client_ref: 'CLI-BETA' }]
	},
	executer: async (ctx, p) => {
		const arrets = await lireArretsTypes(ctx, p.arrets);
		const avant = await typesDeTournee.lire(ctx.ex, p.id);
		const chargements =
			p.chargements === undefined
				? (avant.chargements as unknown[])
				: (Array.isArray(p.chargements) ? p.chargements : [null]).map((c) =>
						sansConfirmation(lireChargement(c, arrets, true))
					);
		if (p.chargements === undefined) {
			// Les chargements gardés doivent encore désigner des arrêts de la tournée.
			for (const c of chargements)
				lireChargement(chargementVersApi(c as ChargementEnPlus), arrets, true);
		}
		return typeVersApi(
			await typesDeTournee.modifier(ctx.ex, ctx.contexte, p.id, p.version, { arrets, chargements })
		);
	}
});

// Tournées du jour

export const tourneesPreparerJour = definirAction({
	nom: 'logistique.tournees.preparer_jour',
	description:
		'Crée les tournées d’un jour à partir des tournées types et des commandes lues : un client seulement s’il a une commande, une collecte seulement si une de ses fermes remet un apport du jour. Peut se relancer : un type déjà préparé n’est pas refait ; un nouveau client apparaît « à placer ».',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: (ctx, p) => preparerJour(ctx, p.jour)
});

async function etatVersApi(ctx: Parameters<typeof etatDuJour>[0], j: string, avecJauges: boolean) {
	exigerJour(j);
	const e = await etatDuJour(ctx, j, avecJauges);
	return {
		jour: e.jour,
		etat: e.etat,
		validee_le: e.validee_le,
		tournees: e.tournees.map((t) => ({
			...tourneeVersApi(t.ligne, t.tournee),
			alertes: t.alertes,
			jauge: t.jauge
				? { ...jaugeVersApi(t.jauge.jauge, true), origine_reserve: t.jauge.capacite.origineReserve }
				: null,
			jauge_restant: t.restant ? jaugeVersApi(t.restant.jauge) : null
		})),
		a_placer: e.a_placer,
		sorties: e.sorties.map((s) => ({
			client_ref: s.clientRef,
			nature: s.nature,
			motif: s.motif
		})),
		transits: e.transits.map((t) => ({
			ligne_ref: t.ligneRef,
			client_ref: t.clientRef,
			produit_ref: t.produitRef,
			colis: t.colis,
			de: t.de.nom,
			vers: t.vers?.nom ?? null,
			sens: t.sens
		})),
		collecte_apres_client: e.collecte_apres_client,
		doublons_des_types: e.doublons_des_types
	};
}

export const tourneesLister = definirAction({
	nom: 'logistique.tournees.lister',
	description:
		'Tournées d’un jour sans les jauges : arrêts dans l’ordre, état, clients « à placer », sorties, transit (ex. « transit 03 vers 63 »), alertes (client sans commande, collecte après le client, client dans deux tournées types).',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: (ctx, p) => etatVersApi(ctx, p.jour, false)
});

export const tourneesLire = definirAction({
	nom: 'logistique.tournees.lire',
	description:
		'Comme « lister », avec la jauge de chaque tournée (volume en équivalent GH, poids, réserve, au plus haut et arrêt par arrêt) ; pour une tournée partie, aussi ce qui reste à bord.',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: (ctx, p) => etatVersApi(ctx, p.jour, true)
});

export const tourneesCreerPonctuelle = definirAction({
	nom: 'logistique.tournees.creer_ponctuelle',
	description:
		'Crée une tournée pour un seul jour, hors tournée type (F15-R24) : nom, zone, véhicule. Les clients s’y ajoutent ou s’y déplacent ensuite.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		jour,
		nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' },
		zone: { type: 'texte', longueurMax: 10, description: 'Zone (ex. 63)' },
		vehicule_id: { type: 'uuid', description: 'Véhicule' }
	},
	exemple: { jour: '2026-12-17', nom: 'T9', zone: '63' },
	executer: async (ctx, p) => {
		exigerJour(p.jour);
		return tourneeVersApi(
			await creerPonctuelle(ctx, {
				jour: p.jour,
				nom: p.nom,
				zone: p.zone ?? null,
				vehiculeId: p.vehicule_id ?? null
			})
		);
	}
});

export const tourneesAjouterArret = definirAction({
	nom: 'logistique.tournees.ajouter_arret',
	description:
		'Ajoute un arrêt à une tournée du jour : un client qui a une commande (« client_ref »), signalé « hors tournée type » s’il n’est pas dans son type ; ou un point de collecte (« collecte » et « fermes »). Jamais avant un client déjà livré ; un client n’est que dans une tournée par jour.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		client_ref: { type: 'texte', longueurMax: 80, description: 'Client (référence de vente)' },
		collecte: { type: 'texte', longueurMax: 120, description: 'Libellé du point de collecte' },
		fermes: { type: 'json', description: 'Fermes de la collecte (identifiants)' },
		rang,
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, client_ref: 'CLI-THETA' },
	executer: async (ctx, p) => {
		if ((p.client_ref === undefined) === (p.collecte === undefined)) {
			throw new RegleNonRespectee('donner soit « client_ref », soit « collecte » et « fermes »');
		}
		const ligne =
			p.client_ref !== undefined
				? await ajouterArretClient(ctx, {
						tourneeId: p.tournee_id,
						clientRef: p.client_ref.trim(),
						rang: p.rang,
						version: p.version
					})
				: await ajouterCollecte(ctx, {
						tourneeId: p.tournee_id,
						arret: (await lireArretsTypes(ctx, [{ collecte: p.collecte, fermes: p.fermes }]))[0],
						rang: p.rang,
						version: p.version
					});
		return tourneeVersApi(ligne);
	}
});

export const tourneesRetirerArret = definirAction({
	nom: 'logistique.tournees.retirer_arret',
	description:
		'Retire un arrêt d’une tournée du jour ; un client retiré retourne « à placer ». Refusé pour un client déjà livré.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		arret_id: { type: 'uuid', obligatoire: true, description: 'Arrêt' },
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, arret_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await retirerUnArret(ctx, {
				tourneeId: p.tournee_id,
				arretId: p.arret_id,
				version: p.version
			})
		)
});

export const tourneesDeplacerArret = definirAction({
	nom: 'logistique.tournees.deplacer_arret',
	description:
		'Déplace un arrêt vers une autre tournée du même jour, au rang voulu ; les deux tournées sont recalculées, la tournée type ne change pas. Refusé pour un client déjà livré.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		arret_id: { type: 'uuid', obligatoire: true, description: 'Arrêt' },
		vers_tournee_id: { type: 'uuid', obligatoire: true, description: 'Tournée d’arrivée' },
		rang,
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, arret_id: UUID_EXEMPLE, vers_tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await deplacerUnArret(ctx, {
				tourneeId: p.tournee_id,
				arretId: p.arret_id,
				versId: p.vers_tournee_id,
				rang: p.rang,
				version: p.version
			})
		)
});

export const tourneesOrdonner = definirAction({
	nom: 'logistique.tournees.ordonner',
	description:
		'Change l’ordre des arrêts d’une tournée du jour : « ordre » reprend chaque arrêt une seule fois. Un client déjà livré garde son rang. Après le départ, le livreur reçoit un avis du changement.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination', 'batiment'],
	parametres: {
		tournee_id: tournee,
		ordre: {
			type: 'json',
			obligatoire: true,
			description: 'Identifiants des arrêts, dans l’ordre'
		},
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, ordre: [UUID_EXEMPLE] },
	executer: async (ctx, p) => {
		if (!Array.isArray(p.ordre) || p.ordre.some((x) => typeof x !== 'string')) {
			throw new RegleNonRespectee('ordre : liste d’identifiants d’arrêts attendue');
		}
		return tourneeVersApi(
			await ordonnerTournee(ctx, {
				tourneeId: p.tournee_id,
				ordre: p.ordre as string[],
				version: p.version
			})
		);
	}
});

export const tourneesChangerVehicule = definirAction({
	nom: 'logistique.tournees.changer_vehicule',
	description:
		'Change le véhicule d’une tournée pour ce jour seulement (la tournée type garde le sien) ; la jauge est recalculée avec sa capacité.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		vehicule_id: { type: 'uuid', description: 'Véhicule ; absent = aucun véhicule' },
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, vehicule_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await changerVehicule(ctx, {
				tourneeId: p.tournee_id,
				vehiculeId: p.vehicule_id ?? null,
				version: p.version
			})
		)
});

export const tourneesChangerReserve = definirAction({
	nom: 'logistique.tournees.changer_reserve',
	description:
		'Donne la réserve du jour d’une tournée (volume en équivalent GH et poids), avec son motif : elle remplace celle du véhicule pour ce jour et le changement est tracé. « retirer » revient à la réserve du véhicule.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		volume_gh: { type: 'texte', longueurMax: 20, description: 'Réserve en équivalent GH (ex. 20)' },
		poids_grammes: { type: 'entier', min: 0, max: 100_000_000, description: 'Réserve en grammes' },
		motif: { type: 'texte', longueurMax: 200, description: 'Motif (obligatoire)' },
		retirer: { type: 'booleen', description: 'Revenir à la réserve du véhicule' },
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, volume_gh: '20', poids_grammes: 0, motif: 'palettes' },
	executer: async (ctx, p) => {
		const reserve = p.retirer
			? null
			: {
					volume: fractionDe(p.volume_gh ?? '0', 'volume_gh')!,
					grammes: p.poids_grammes ?? 0,
					motif: p.motif ?? ''
				};
		return tourneeVersApi(
			await changerReserve(ctx, { tourneeId: p.tournee_id, reserve, version: p.version })
		);
	}
});

export const tourneesSupprimer = definirAction({
	nom: 'logistique.tournees.supprimer',
	description:
		'Supprime une tournée du jour qui n’est pas partie. Si elle a des clients, « confirmer » doit être vrai : ils retournent « à placer ». La tournée reste dans l’historique.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		confirmer: { type: 'booleen', description: 'Confirmer que ses clients retournent à placer' },
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, confirmer: true },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await supprimerTournee(ctx, {
				tourneeId: p.tournee_id,
				confirmer: p.confirmer === true,
				version: p.version
			})
		)
});

export const tourneesSortirClient = definirAction({
	nom: 'logistique.tournees.sortir_client',
	description:
		'Sort un client « à placer » des tournées du jour : « transporteur » (livré par un transporteur) ou « report » (motif obligatoire : client fermé, livraison avancée…).',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		jour,
		client_ref: { type: 'texte', obligatoire: true, longueurMax: 80, description: 'Client' },
		nature: {
			type: 'liste',
			obligatoire: true,
			valeurs: ['transporteur', 'report'] as const,
			description: 'Transporteur ou report'
		},
		motif: { type: 'texte', longueurMax: 200, description: 'Motif (obligatoire pour un report)' }
	},
	exemple: { jour: '2026-12-17', client_ref: 'CLI-THETA', nature: 'report', motif: 'client fermé' },
	executer: async (ctx, p) => {
		exigerJour(p.jour);
		const s = await sortirClient(ctx, {
			jour: p.jour,
			clientRef: p.client_ref.trim(),
			nature: p.nature,
			motif: p.motif ?? null
		});
		return { id: s.id, jour: s.jour, client_ref: s.clientRef, nature: s.nature, motif: s.motif };
	}
});

export const tourneesRemettreAPlacer = definirAction({
	nom: 'logistique.tournees.remettre_a_placer',
	description: 'Défait la sortie d’un client : il redevient « à placer » pour ce jour.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		jour,
		client_ref: { type: 'texte', obligatoire: true, longueurMax: 80, description: 'Client' }
	},
	exemple: { jour: '2026-12-17', client_ref: 'CLI-THETA' },
	executer: async (ctx, p) => {
		exigerJour(p.jour);
		await remettreAPlacer(ctx, { jour: p.jour, clientRef: p.client_ref.trim() });
		return { jour: p.jour, client_ref: p.client_ref.trim(), a_placer: true };
	}
});

export const tourneesValider = definirAction({
	nom: 'logistique.tournees.valider',
	description:
		'Valide les tournées d’un jour. Refusé tant qu’un client reste « à placer » ou qu’une collecte passe après le client qu’elle livre. Tout changement ensuite remet le jour « à valider de nouveau ».',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: async (ctx, p) => {
		exigerJour(p.jour);
		const j = await validerJour(ctx, p.jour);
		return { jour: j.jour, etat: j.etat, validee_le: j.valideeLe };
	}
});

export const tourneesPartir = definirAction({
	nom: 'logistique.tournees.partir',
	description:
		'Marque le départ d’une tournée validée et garde sa jauge au départ, telle quelle. Ensuite, un client livré ne se retire, ne se déplace ni ne change de rang.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination', 'batiment'],
	parametres: { tournee_id: tournee, version },
	exemple: { tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await partir(ctx, { tourneeId: p.tournee_id, version: p.version }, (j) => ({
				...jaugeVersApi(j.jauge, true),
				origine_reserve: j.capacite.origineReserve
			}))
		)
});

export const tourneesAvisAcquitter = definirAction({
	nom: 'logistique.tournees.avis.acquitter',
	description: 'Le chauffeur-livreur a lu les avis de changement de sa tournée.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination', 'batiment'],
	parametres: { tournee_id: tournee },
	exemple: { tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) => tourneeVersApi(await acquitterAvis(ctx, { tourneeId: p.tournee_id }))
});

export const chargementsFixer = definirAction({
	nom: 'logistique.chargements.fixer',
	description:
		'Ajoute un chargement en plus à une tournée du jour, ou le change (même « id ») : { libelle, caisses: { code, nombre } } pour des caisses vides, ou { libelle, volume_gh, poids_grammes } ; « charge » (« depart » ou un arrêt) et « depose » (un arrêt ou « retour »). Pour confirmer un chargement récurrent, le reprendre avec « a_confirmer » faux.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		chargement: { type: 'json', obligatoire: true, description: 'Le chargement' },
		version
	},
	exemple: {
		tournee_id: UUID_EXEMPLE,
		chargement: { libelle: 'palettes vides', volume_gh: '4', poids_grammes: 40000 }
	},
	executer: async (ctx, p) =>
		tourneeVersApi(
			await ecrireChargement(ctx, {
				tourneeId: p.tournee_id,
				chargement: p.chargement,
				version: p.version
			})
		)
});

export const chargementsRetirer = definirAction({
	nom: 'logistique.chargements.retirer',
	description: 'Retire un chargement en plus d’une tournée du jour.',
	niveau: 2,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		tournee_id: tournee,
		chargement_id: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Chargement' },
		version
	},
	exemple: { tournee_id: UUID_EXEMPLE, chargement_id: UUID_EXEMPLE },
	executer: async (ctx, p) =>
		tourneeVersApi(
			await retirerChargement(ctx, {
				tourneeId: p.tournee_id,
				chargementId: p.chargement_id,
				version: p.version
			})
		)
});

export const tourneesSynthese = definirAction({
	nom: 'logistique.tournees.synthese',
	description:
		'Synthèse transporteur d’une tournée, à imprimer : une ligne par client dans l’ordre de livraison (nom, adresse, téléphone, observations, colis, poids caisses comprises), total en bas ; les mentions obligatoires manquantes sont listées dans « a_regler ». Jamais la jauge, ni la réserve, ni les chargements en plus.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'batiment'],
	parametres: { tournee_id: tournee },
	exemple: { tournee_id: UUID_EXEMPLE },
	executer: async (ctx, p) => {
		const { ligne, synthese } = await syntheseTransporteur(ctx, p.tournee_id);
		return {
			tournee: ligne.nom,
			jour: ligne.jour,
			lignes: synthese.lignes.map((l) => ({
				ordre: l.ordre,
				client_ref: l.clientRef,
				nom: l.nom,
				adresse: l.adresse,
				telephone: l.telephone,
				observations: l.observations,
				colis: l.colis,
				poids_grammes: l.poidsGrammes,
				manque: l.manque,
				modifie_a_la_preparation: l.modifiee
			})),
			total_colis: synthese.totalColis,
			total_poids_grammes: synthese.totalPoidsGrammes,
			a_regler: synthese.aRegler.map((a) => ({ client_ref: a.clientRef, manque: a.manque }))
		};
	}
});
