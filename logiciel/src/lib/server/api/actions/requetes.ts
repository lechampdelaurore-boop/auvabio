// Actions du circuit des requêtes (lot 2, modèle des données § 7 ; D-059).
// Saisir et envoyer : niveau 2 (préparer) ; valider ou renvoyer : niveau 3 (valider) ; jamais par l'auteur.
import { RegleNonRespectee } from '../../base/objets';
import { CHARGES_PERTE } from '../../base/schema';
import {
	aControler,
	annuler,
	completerLigne,
	corrigerLigne,
	creerBrouillon,
	envoyer,
	lireRequete,
	mesRequetes,
	modifierBrouillon,
	renvoyerLigne,
	validerLignes,
	type LigneSaisie
} from '../../requetes/requetes';
import { typesRequete } from '../../requetes/types';
import { definirAction, TOUS_LES_ROLES } from '../action';
import { versApi } from './commun';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';
const id = { type: 'uuid', obligatoire: true, description: 'Requête' } as const;
const version = { type: 'entier', obligatoire: true, min: 1, description: 'Version lue' } as const;
const lignes = {
	type: 'json',
	description:
		'Lignes : [{ "cible": "…", "quantite": 6 }] ; « non_trouve »: true pour un lot absent ; « poids_grammes » au choix'
} as const;

/** Lignes envoyées par l'appareil, vérifiées une à une (les textes restent des données, F25-R09). */
function lireLignes(brut: unknown): LigneSaisie[] {
	if (!Array.isArray(brut)) throw new RegleNonRespectee('« lignes » : une liste est attendue');
	return brut.map((l: unknown, i) => {
		const o = (l ?? {}) as Record<string, unknown>;
		const refus = (quoi: string) => new RegleNonRespectee(`ligne ${i + 1} : ${quoi}`);
		if (typeof o.cible !== 'string' || !o.cible.trim() || o.cible.length > 200) {
			throw refus('« cible » attendue (200 caractères au plus)');
		}
		const entier = (v: unknown, nom: string) => {
			if (v === undefined || v === null) return undefined;
			if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
				throw refus(`« ${nom} » : un entier positif ou nul attendu`);
			}
			return v;
		};
		return {
			cible: o.cible.trim(),
			quantite: entier(o.quantite, 'quantite'),
			poidsGrammes: entier(o.poids_grammes, 'poids_grammes'),
			nonTrouve: o.non_trouve === true
		};
	});
}

const versRequete = (q: object & { lignes?: object[] }) => ({
	...versApi(q),
	...(q.lignes ? { lignes: q.lignes.map(versApi) } : {})
});

export const requetesTypes = definirAction({
	nom: 'requetes.types',
	description: 'Types de requête possibles (saisies envoyées en contrôle).',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: () =>
		Promise.resolve(
			typesRequete().map((t) => ({
				code: t.code,
				libelle: t.libelle,
				reglage_par_defaut: versApi(t.reglageParDefaut)
			}))
		)
});

export const requetesCreerBrouillon = definirAction({
	nom: 'requetes.creer_brouillon',
	description:
		'Saisit une requête en brouillon (par exemple un relevé de stock). Rien d’officiel ne change. La « cle_appareil », tirée par le téléphone, évite un doublon si l’envoi est rejoué après une coupure.',
	niveau: 2,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		type: { type: 'texte', obligatoire: true, longueurMax: 40, description: 'Type de requête' },
		lignes: { ...lignes, obligatoire: true },
		ferme_id: { type: 'uuid', description: 'Ferme concernée, s’il y en a une' },
		zone_id: { type: 'uuid', description: 'Zone, pour un relevé' },
		saisie_le: { type: 'instant', description: 'Moment de la saisie sur l’appareil' },
		cle_appareil: {
			type: 'texte',
			longueurMax: 200,
			description: 'Clé unique tirée par l’appareil (8 caractères au moins)'
		},
		commentaire: { type: 'texte', longueurMax: 2000, description: 'Commentaire libre' }
	},
	exemple: {
		type: 'releve_stock',
		lignes: [{ cible: 'L-26-00001', quantite: 6 }],
		cle_appareil: 'telephone-2c9f-0001'
	},
	executer: async ({ ex, contexte, appelant, instant }, p) => {
		const r = await creerBrouillon(
			ex,
			contexte,
			appelant.droits,
			{
				type: p.type,
				lignes: lireLignes(p.lignes),
				fermeId: p.ferme_id,
				zoneId: p.zone_id,
				saisieLe: p.saisie_le,
				cleAppareil: p.cle_appareil,
				commentaire: p.commentaire
			},
			instant
		);
		return { ...versRequete({ ...r.requete, lignes: r.lignes }), rejouee: r.rejouee };
	}
});

export const requetesModifierBrouillon = definirAction({
	nom: 'requetes.modifier_brouillon',
	description: 'Remplace les lignes ou le commentaire d’un brouillon, avant l’envoi.',
	niveau: 2,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		id,
		version,
		lignes,
		commentaire: { type: 'texte', longueurMax: 2000, description: 'Commentaire libre' }
	},
	exemple: { id: UUID_EXEMPLE, version: 1, lignes: [{ cible: 'L-26-00001', quantite: 5 }] },
	executer: async ({ ex, contexte }, p) => {
		const r = await modifierBrouillon(ex, contexte, p.id, p.version, {
			lignes: p.lignes === undefined ? undefined : lireLignes(p.lignes),
			commentaire: p.commentaire
		});
		return versRequete({ ...r.requete, lignes: r.lignes });
	}
});

export const requetesCorrigerLigne = definirAction({
	nom: 'requetes.corriger_ligne',
	description:
		'Corrige une ligne renvoyée avec un commentaire, avant de renvoyer la requête en contrôle.',
	niveau: 2,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		ligne_id: { type: 'uuid', obligatoire: true, description: 'Ligne' },
		quantite: { type: 'entier', min: 0, description: 'Nombre de colis compté' },
		poids_grammes: { type: 'entier', min: 0, description: 'Poids, en grammes' },
		non_trouve: { type: 'booleen', description: 'Lot absent' },
		saisie_le: { type: 'instant', description: 'Moment de la correction sur l’appareil' }
	},
	exemple: { ligne_id: UUID_EXEMPLE, quantite: 10 },
	executer: async ({ ex, contexte, instant }, p) =>
		versApi(
			await corrigerLigne(
				ex,
				contexte,
				p.ligne_id,
				{
					quantite: p.quantite,
					poidsGrammes: p.poids_grammes,
					nonTrouve: p.non_trouve,
					saisieLe: p.saisie_le
				},
				instant
			)
		)
});

export const requetesEnvoyer = definirAction({
	nom: 'requetes.envoyer',
	description:
		'Envoie la requête en contrôle (ou renvoie les lignes corrigées). La valeur officielle à l’heure de la saisie est calculée pour chaque ligne.',
	niveau: 2,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: { id, version },
	exemple: { id: UUID_EXEMPLE, version: 1 },
	executer: async ({ ex, contexte, appelant, instant }, p) => {
		await envoyer(ex, contexte, p.id, p.version, instant);
		// Réponse avec l'écart et sa couleur, comme la personne qui contrôle la verra.
		return versRequete(await lireRequete(ex, contexte, appelant.droits, p.id, instant));
	}
});

export const requetesAnnuler = definirAction({
	nom: 'requetes.annuler',
	description: 'Annule sa propre requête, tant qu’aucune ligne n’est validée.',
	niveau: 2,
	ecriture: true,
	retrait: true,
	roles: TOUS_LES_ROLES,
	parametres: { id, version },
	exemple: { id: UUID_EXEMPLE, version: 2 },
	executer: async ({ ex, contexte }, p) => versApi(await annuler(ex, contexte, p.id, p.version))
});

export const requetesValiderLignes = definirAction({
	nom: 'requetes.valider_lignes',
	description:
		'Valide des lignes en attente : « sans_ecart » valide en un geste toutes celles dont l’écart ne dépasse pas le seuil ; sinon, donner les lignes choisies. Jamais sa propre saisie. Une ligne dont la valeur officielle a changé depuis l’envoi passe « à refaire ».',
	niveau: 3,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		id,
		version,
		sans_ecart: { type: 'booleen', description: 'Vrai : toutes les lignes sans écart' },
		lignes: {
			type: 'json',
			description: 'Identifiants des lignes à valider, si pas « sans_ecart »'
		}
	},
	exemple: { id: UUID_EXEMPLE, version: 2, sans_ecart: true },
	executer: async ({ ex, contexte, appelant, instant }, p) => {
		let choix: { sansEcart: true } | { lignes: string[] };
		if (p.sans_ecart === true) choix = { sansEcart: true };
		else if (Array.isArray(p.lignes) && p.lignes.every((l) => typeof l === 'string')) {
			choix = { lignes: p.lignes };
		} else throw new RegleNonRespectee('« sans_ecart » ou la liste des lignes à valider attendu');
		const r = await validerLignes(ex, contexte, appelant.droits, p.id, p.version, choix, instant);
		return {
			...versRequete({ ...r.requete, lignes: r.lignes }),
			validees: r.validees,
			a_refaire: r.a_refaire,
			restantes: r.restantes
		};
	}
});

export const requetesRenvoyerLigne = definirAction({
	nom: 'requetes.renvoyer_ligne',
	description:
		'Renvoie une ligne à la personne qui a saisi, avec un commentaire (par exemple « recompte »).',
	niveau: 3,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		ligne_id: { type: 'uuid', obligatoire: true, description: 'Ligne' },
		commentaire: { type: 'texte', obligatoire: true, longueurMax: 1000, description: 'Commentaire' }
	},
	exemple: { ligne_id: UUID_EXEMPLE, commentaire: 'recompte, le lot est derrière la palette' },
	executer: async ({ ex, contexte, appelant, instant }, p) => {
		const r = await renvoyerLigne(
			ex,
			contexte,
			appelant.droits,
			p.ligne_id,
			p.commentaire,
			instant
		);
		return versRequete({ ...r.requete, lignes: r.lignes });
	}
});

export const requetesLire = definirAction({
	nom: 'requetes.lire',
	description: 'Une requête, ses lignes, l’écart de chaque ligne et sa couleur.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: { id },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		versRequete(await lireRequete(ex, contexte, appelant.droits, p.id, instant))
});

export const requetesListerMiennes = definirAction({
	nom: 'requetes.lister_miennes',
	description: '« Mes requêtes » : celles que j’ai saisies, avec l’état de chaque ligne.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex, contexte, instant }) =>
		(await mesRequetes(ex, contexte, instant)).map(versRequete)
});

export const requetesAControler = definirAction({
	nom: 'requetes.a_controler',
	description:
		'« À contrôler » : les requêtes d’autres personnes qui attendent mon contrôle, les plus anciennes d’abord ; « en_retard » au-delà du délai d’alerte.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async ({ ex, contexte, appelant, instant }) =>
		(await aControler(ex, contexte, appelant.droits, instant)).map(versRequete)
});

export const requetesCompleterLigne = definirAction({
	nom: 'requetes.completer_ligne',
	description:
		'Précise une ligne en attente sans toucher à ce qui a été saisi : pour un relevé de stock, la ferme d’un lot non prévu (« ferme_id ») ou « en_perte »: true pour enregistrer l’écart en perte, avec un « motif ». Pour une perte d’un lot de courte durée, « charge » dit qui la porte (règle des 15 jours, voir « stock.pertes.proposer_charge ») ; si ce n’est pas la proposition du Cageot, « motif_charge » dit pourquoi. Réservé à qui contrôle, jamais à l’auteur.',
	niveau: 3,
	ecriture: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		ligne_id: { type: 'uuid', obligatoire: true, description: 'Ligne' },
		ferme_id: { type: 'uuid', description: 'Ferme du lot non prévu' },
		en_perte: { type: 'booleen', description: 'Vrai : l’écart sera enregistré en perte' },
		motif: { type: 'texte', longueurMax: 500, description: 'Motif (perte, recalage)' },
		charge: {
			type: 'liste',
			valeurs: CHARGES_PERTE,
			description: 'Perte d’un lot de courte durée : la ferme ou l’association (règle des 15 jours)'
		},
		motif_charge: {
			type: 'texte',
			longueurMax: 500,
			description: 'Pourquoi la proposition du Cageot est changée'
		}
	},
	exemple: { ligne_id: UUID_EXEMPLE, ferme_id: UUID_EXEMPLE },
	executer: async ({ ex, contexte, appelant, instant }, p) =>
		versRequete(
			await completerLigne(
				ex,
				contexte,
				appelant.droits,
				p.ligne_id,
				{
					...(p.ferme_id ? { ferme_id: p.ferme_id } : {}),
					...(p.en_perte === undefined ? {} : { en_perte: p.en_perte }),
					...(p.motif === undefined ? {} : { motif: p.motif }),
					...(p.charge === undefined ? {} : { charge: p.charge }),
					...(p.motif_charge === undefined ? {} : { motif_charge: p.motif_charge })
				},
				instant
			)
		)
});
