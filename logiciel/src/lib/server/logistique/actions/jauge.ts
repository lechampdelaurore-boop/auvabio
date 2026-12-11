// Actions du lot 14.2 : véhicules et réglages de la jauge (modèle des données § 10.8 ; D-086 à D-090, D-107).
// Lecture : coordination, bâtiment, bureau. Réglages : la coordination (niveau 3).
import { FractionInvalide, lireFraction, ZERO, type Fraction } from '../../../logistique/fraction';
import { ChargeInvalide, type Charge } from '../../../logistique/jauge';
import { definirAction } from '../../api/action';
import { versApi } from '../../api/actions/commun';
import { RegleNonRespectee } from '../../base/objets';
import {
	fixerCaisse,
	fixerCapacite,
	fixerEncombrement,
	fixerReservePeriode,
	jaugeDuJour,
	listerReglagesJauge,
	listerVehicules,
	retirerReservePeriode,
	vehicules
} from '../jauge';
import { fractionVersApi, jaugeVersApi } from './api-jauge';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const LECTEURS = ['coordination', 'batiment', 'bureau'] as const;
const id = { type: 'uuid', obligatoire: true, description: 'Fiche' } as const;
const version = { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' } as const;
const jour = (description: string) =>
	({ type: 'texte', obligatoire: true, longueurMax: 10, description }) as const;
const volume = (description: string) =>
	({ type: 'texte', longueurMax: 20, description: `${description} (ex. : 60, 2/3, 1,5)` }) as const;
const grammes = (description: string) =>
	({
		type: 'entier',
		min: 0,
		max: 100_000_000,
		description: `${description}, en grammes`
	}) as const;

/** Lit une fraction d'équivalent GH donnée par l'API ; refus clair sinon. */
export function fractionDe(texte: string | undefined, nom: string): Fraction | null {
	if (texte === undefined) return null;
	try {
		return lireFraction(texte);
	} catch (e) {
		if (e instanceof FractionInvalide) throw new RegleNonRespectee(`${nom} : ${e.message}`);
		throw e;
	}
}

const capaciteVersApi = (c: {
	valableDu: string;
	volumeN: number | null;
	volumeD: number | null;
	chargeUtileGrammes: number | null;
	reserveN: number;
	reserveD: number;
	reserveGrammes: number;
}) => ({
	valable_du: c.valableDu,
	volume_gh: c.volumeN && c.volumeD ? fractionVersApi({ n: c.volumeN, d: c.volumeD }) : null,
	charge_utile_grammes: c.chargeUtileGrammes,
	reserve_gh: fractionVersApi({ n: c.reserveN, d: c.reserveD }),
	reserve_grammes: c.reserveGrammes
});

export const vehiculesLister = definirAction({
	nom: 'logistique.vehicules.lister',
	description:
		'Véhicules de livraison, avec leurs capacités datées et leurs réserves par période (jauge des camions, F15-R17).',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: {
		tout: { type: 'booleen', description: 'Vrai : aussi les véhicules désactivés' }
	},
	exemple: {},
	executer: async ({ ex }, p) => {
		const [liste, reglages] = await Promise.all([
			listerVehicules(ex, p.tout),
			listerReglagesJauge(ex)
		]);
		return liste.map((v) => ({
			...versApi(v),
			capacites: reglages.capacites.filter((c) => c.vehiculeId === v.id).map(capaciteVersApi),
			reserves_par_periode: reglages.periodes
				.filter((r) => r.vehiculeId === v.id)
				.map((r) => ({
					id: r.id,
					du: { mois: r.duMois, jour: r.duJour },
					au: { mois: r.auMois, jour: r.auJour },
					reserve_gh: fractionVersApi({ n: r.reserveN, d: r.reserveD }),
					reserve_grammes: r.reserveGrammes,
					valable_du: r.valableDu,
					retiree_du: r.retireeDu
				}))
		}));
	}
});

export const vehiculesCreer = definirAction({
	nom: 'logistique.vehicules.creer',
	description:
		'Crée un véhicule (nom unique). Sa capacité se donne ensuite, datée ; sans capacité, la jauge montre les totaux sans pourcentage (F15-R18).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { nom: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Nom' } },
	exemple: { nom: 'Camion V1' },
	executer: async ({ ex, contexte }, p) =>
		versApi(await vehicules.creer(ex, contexte, { nom: p.nom.trim() }))
});

export const vehiculesModifier = definirAction({
	nom: 'logistique.vehicules.modifier',
	description:
		'Renomme ou désactive un véhicule. Il faut donner la version lue : rien n’est écrasé si la fiche a changé.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		id,
		version,
		nom: { type: 'texte', longueurMax: 60, description: 'Nom' },
		actif: { type: 'booleen', description: 'Actif (vrai) ou désactivé (faux)' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, nom: 'Camion V1 (remplaçant)' },
	executer: async ({ ex, contexte }, p) =>
		versApi(
			await vehicules.modifier(ex, contexte, p.id, p.version, {
				nom: p.nom?.trim(),
				actif: p.actif
			})
		)
});

export const capaciteFixer = definirAction({
	nom: 'logistique.vehicules.capacite.fixer',
	description:
		'Donne la capacité d’un véhicule à partir d’une date (équivalent GH et charge utile, vides si pas connues) et sa réserve par défaut. Les tournées d’avant gardent l’ancienne (F15-R17).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		vehicule_id: { ...id, description: 'Véhicule' },
		valable_du: jour('À partir de ce jour (AAAA-MM-JJ)'),
		volume_gh: volume('Capacité en équivalent caisse GH'),
		charge_utile_grammes: { ...grammes('Charge utile'), min: 1 },
		reserve_gh: volume('Réserve par défaut, en équivalent GH (0 si absent)'),
		reserve_grammes: grammes('Réserve par défaut (0 si absent)')
	},
	exemple: {
		vehicule_id: UUID_EXEMPLE,
		valable_du: '2026-12-14',
		volume_gh: '60',
		charge_utile_grammes: 900000
	},
	executer: async ({ ex, contexte }, p) =>
		capaciteVersApi(
			await fixerCapacite(ex, contexte, p.vehicule_id, {
				valableDu: p.valable_du,
				volume: fractionDe(p.volume_gh, 'capacité'),
				chargeUtileGrammes: p.charge_utile_grammes ?? null,
				reserveVolume:
					p.reserve_gh === undefined || p.reserve_gh.trim() === '0'
						? ZERO
						: fractionDe(p.reserve_gh, 'réserve')!,
				reserveGrammes: p.reserve_grammes ?? 0
			})
		)
});

export const reservePeriodeFixer = definirAction({
	nom: 'logistique.vehicules.reserve_periode.fixer',
	description:
		'Réserve d’un véhicule qui revient chaque année sur une période (ex. : du 1er novembre au 31 mars), à partir d’une date. Elle l’emporte sur la réserve par défaut ; la réserve du jour d’une tournée l’emporte sur elle (F15-R17).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		vehicule_id: { ...id, description: 'Véhicule' },
		du_mois: { type: 'entier', obligatoire: true, min: 1, max: 12, description: 'Début : mois' },
		du_jour: { type: 'entier', obligatoire: true, min: 1, max: 31, description: 'Début : jour' },
		au_mois: { type: 'entier', obligatoire: true, min: 1, max: 12, description: 'Fin : mois' },
		au_jour: { type: 'entier', obligatoire: true, min: 1, max: 31, description: 'Fin : jour' },
		reserve_gh: { ...volume('Réserve en équivalent GH'), obligatoire: true },
		reserve_grammes: { ...grammes('Réserve'), obligatoire: true },
		valable_du: jour('À partir de ce jour (AAAA-MM-JJ)')
	},
	exemple: {
		vehicule_id: UUID_EXEMPLE,
		du_mois: 11,
		du_jour: 1,
		au_mois: 3,
		au_jour: 31,
		reserve_gh: '10',
		reserve_grammes: 200000,
		valable_du: '2026-11-01'
	},
	executer: async ({ ex, contexte }, p) => {
		const r = await fixerReservePeriode(ex, contexte, p.vehicule_id, {
			du: { mois: p.du_mois, jour: p.du_jour },
			au: { mois: p.au_mois, jour: p.au_jour },
			reserveVolume: p.reserve_gh.trim() === '0' ? ZERO : fractionDe(p.reserve_gh, 'réserve')!,
			reserveGrammes: p.reserve_grammes,
			valableDu: p.valable_du
		});
		return { id: r.id, valable_du: r.valableDu };
	}
});

export const reservePeriodeRetirer = definirAction({
	nom: 'logistique.vehicules.reserve_periode.retirer',
	description:
		'Retire une réserve par période à partir d’un jour ; elle vaut encore pour les tournées d’avant.',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	retrait: true,
	parametres: { id, du: jour('Plus valable à partir de ce jour (AAAA-MM-JJ)') },
	exemple: { id: UUID_EXEMPLE, du: '2027-04-01' },
	executer: async ({ ex, contexte }, p) => {
		const r = await retirerReservePeriode(ex, contexte, p.id, p.du);
		return { id: r.id, retiree_du: r.retireeDu };
	}
});

export const caissesLister = definirAction({
	nom: 'logistique.caisses.lister',
	description:
		'Réglages des caisses pour la jauge, par code et par date : coefficient en équivalent GH, poids à vide, place d’une caisse vide (F15-R15, R16).',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: {},
	exemple: {},
	executer: async ({ ex }) => {
		const { caisses, encombrements } = await listerReglagesJauge(ex);
		return {
			caisses: caisses.map((c) => ({
				code: c.code,
				valable_du: c.valableDu,
				coefficient_gh:
					c.coefficientN && c.coefficientD
						? fractionVersApi({ n: c.coefficientN, d: c.coefficientD })
						: null,
				poids_vide_grammes: c.poidsVideGrammes,
				place_vide_gh:
					c.placeVideN && c.placeVideD
						? fractionVersApi({ n: c.placeVideN, d: c.placeVideD })
						: null
			})),
			encombrements: encombrements.map((e) => ({
				produit_id: e.produitRef,
				valable_du: e.valableDu,
				volume_gh: fractionVersApi({ n: e.volumeN, d: e.volumeD })
			}))
		};
	}
});

export const caissesFixer = definirAction({
	nom: 'logistique.caisses.fixer',
	description:
		'Fixe, à partir d’une date, le coefficient d’un code de caisse en équivalent GH (ex. : « 3 GB = 2 GH » ou « 2/3 »), son poids à vide et la place d’une caisse vide. Un champ absent reste inconnu : la jauge le dit, sans rien deviner (F15-R15).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		code: {
			type: 'texte',
			obligatoire: true,
			longueurMax: 6,
			description: 'Code : GH, GB, PH, PB…'
		},
		valable_du: jour('À partir de ce jour (AAAA-MM-JJ)'),
		coefficient_gh: volume('Part d’une caisse GH'),
		poids_vide_grammes: { ...grammes('Poids à vide'), min: 1 },
		place_vide_gh: volume('Place d’une caisse vide empilée (absente : celle d’une pleine)')
	},
	exemple: {
		code: 'GB',
		valable_du: '2026-12-14',
		coefficient_gh: '3 GB = 2 GH',
		poids_vide_grammes: 1000
	},
	executer: async ({ ex, contexte }, p) => {
		const c = await fixerCaisse(ex, contexte, {
			code: p.code.trim().toUpperCase(),
			valableDu: p.valable_du,
			coefficient: fractionDe(p.coefficient_gh, 'coefficient'),
			poidsVideGrammes: p.poids_vide_grammes ?? null,
			placeVide: fractionDe(p.place_vide_gh, 'place vide')
		});
		return { id: c.id, code: c.code, valable_du: c.valableDu };
	}
});

export const encombrementsFixer = definirAction({
	nom: 'logistique.encombrements.fixer',
	description:
		'Fixe, à partir d’une date, l’encombrement d’un produit sans caisse (sac, filet, palox), en équivalent GH (F15-R15).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: {
		produit_id: { ...id, description: 'Produit sans caisse' },
		valable_du: jour('À partir de ce jour (AAAA-MM-JJ)'),
		volume_gh: { ...volume('Encombrement en équivalent GH'), obligatoire: true }
	},
	exemple: { produit_id: UUID_EXEMPLE, valable_du: '2026-12-14', volume_gh: '1/2' },
	executer: async (ctx, p) => {
		const e = await fixerEncombrement(
			ctx,
			p.produit_id,
			p.valable_du,
			fractionDe(p.volume_gh, 'encombrement')!
		);
		return { id: e.id, produit_id: e.produitRef, valable_du: e.valableDu };
	}
});

/** Lit la liste des charges d'un essai de jauge (paramètre « charges » en JSON). */
function lireCharges(valeur: unknown, arrets: number): Charge[] {
	if (!Array.isArray(valeur) || valeur.length > 2000) {
		throw new RegleNonRespectee('« charges » : une liste (2 000 éléments au plus) attendue');
	}
	const point = (v: unknown, defaut: number) => (v === undefined ? defaut : Number(v));
	return valeur.map((brut, i): Charge => {
		const c = (brut ?? {}) as Record<string, unknown>;
		const trajet = {
			charge: point(c.charge, 0),
			depose: point(c.depose, arrets + 1),
			transit: c.transit === true,
			libelle: typeof c.libelle === 'string' ? c.libelle.slice(0, 120) : undefined
		};
		if (typeof c.produit_id === 'string' && Number.isSafeInteger(c.colis)) {
			return { ...trajet, nature: 'colis', produitRef: c.produit_id, colis: c.colis as number };
		}
		if (typeof c.caisses_vides === 'string' && Number.isSafeInteger(c.nombre)) {
			return {
				...trajet,
				nature: 'caisses_vides',
				code: c.caisses_vides,
				nombre: c.nombre as number
			};
		}
		if (
			typeof c.libelle === 'string' &&
			(c.volume_gh !== undefined || c.poids_grammes !== undefined)
		) {
			const v = typeof c.volume_gh === 'string' ? fractionDe(c.volume_gh, `charge ${i + 1}`) : null;
			const g = Number.isSafeInteger(c.poids_grammes) ? (c.poids_grammes as number) : null;
			return { ...trajet, nature: 'libre', volume: v, poidsGrammes: g };
		}
		throw new RegleNonRespectee(
			`charge ${i + 1} : { produit_id, colis }, { caisses_vides, nombre } ou { libelle, volume_gh, poids_grammes } attendu`
		);
	});
}

export const jaugeCalculer = definirAction({
	nom: 'logistique.jauge.calculer',
	description:
		'Calcule, sans rien enregistrer, la jauge d’un chargement avec un véhicule un jour donné : volume en équivalent GH et poids au plus haut le long du trajet, réserve, pourcentages, couleur, et ce qui manque si elle est incomplète (F15-R14 à R22). Sert à essayer les réglages.',
	niveau: 1,
	ecriture: false,
	roles: LECTEURS,
	parametres: {
		vehicule_id: { ...id, description: 'Véhicule' },
		jour: jour('Jour de la tournée (AAAA-MM-JJ) : ses réglages servent au calcul'),
		arrets: {
			type: 'entier',
			min: 0,
			max: 200,
			description: 'Nombre d’arrêts (0 par défaut) ; points : 0 départ, 1 à n arrêts, n + 1 retour'
		},
		charges: {
			type: 'json',
			obligatoire: true,
			description:
				'Liste : { produit_id, colis } ou { caisses_vides: "GH", nombre } ou { libelle, volume_gh, poids_grammes }, avec charge et depose (points) et transit (vrai/faux) facultatifs'
		},
		reserve_du_jour_gh: volume('Réserve de ce jour seulement'),
		reserve_du_jour_grammes: grammes('Réserve de ce jour seulement')
	},
	exemple: {
		vehicule_id: UUID_EXEMPLE,
		jour: '2026-12-17',
		charges: [{ produit_id: UUID_EXEMPLE, colis: 30 }]
	},
	executer: async (ctx, p) => {
		const arrets = p.arrets ?? 0;
		try {
			const reserveDuJour =
				p.reserve_du_jour_gh !== undefined || p.reserve_du_jour_grammes !== undefined
					? {
							volume:
								p.reserve_du_jour_gh && p.reserve_du_jour_gh.trim() !== '0'
									? fractionDe(p.reserve_du_jour_gh, 'réserve du jour')!
									: ZERO,
							grammes: p.reserve_du_jour_grammes ?? 0
						}
					: null;
			const { jauge, capacite } = await jaugeDuJour(ctx, {
				vehiculeId: p.vehicule_id,
				jour: p.jour,
				arrets,
				charges: lireCharges(p.charges, arrets),
				reserveDuJour
			});
			return { ...jaugeVersApi(jauge, true), origine_reserve: capacite.origineReserve };
		} catch (e) {
			if (e instanceof ChargeInvalide) throw new RegleNonRespectee(e.message);
			throw e;
		}
	}
});
