// Circuit commun « saisir, puis envoyer en contrôle » (cadre commun § 12, CTRL-01 à CTRL-12 ; D-059).
// Une requête ne change aucune donnée officielle tant qu'une personne qui contrôle n'a pas validé ses lignes ;
// personne ne valide sa propre saisie ; chaque geste est tracé.
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import { ligneRequete, requete, type Role } from '../base/schema';
import { aLeRole, peutVoirFerme, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';
import { typeRequete, type ReglageControle, type TypeRequete } from './types';

export type Requete = typeof requete.$inferSelect;
export type Ligne = typeof ligneRequete.$inferSelect;

export interface LigneSaisie {
	cible: string;
	quantite?: number;
	poidsGrammes?: number;
	nonTrouve?: boolean;
}

const MAX_LIGNES = 500;
/** Tolérance sur l'heure d'un appareil en avance. */
const AVANCE_PERMISE_MS = 5 * 60_000;

function exigerType(code: string): TypeRequete {
	const type = typeRequete(code);
	if (!type) throw new RegleNonRespectee(`type de requête inconnu : « ${code} »`);
	return type;
}

/** Réglage du contrôle en vigueur (CTRL-09) : celui du bureau s'il existe, sinon celui du type. */
export async function reglageControle(ex: Executant, type: TypeRequete, a = new Date()) {
	const regle = (await lireReglage(ex, `controle.${type.code}`, a)) as
		| Partial<{
				saisissent: Role[];
				controlent: Role[];
				seuil_ecart: number;
				delai_alerte_heures: number;
		  }>
		| undefined;
	const d = type.reglageParDefaut;
	return {
		saisissent: regle?.saisissent ?? d.saisissent,
		controlent: regle?.controlent ?? d.controlent,
		seuilEcart: regle?.seuil_ecart ?? d.seuilEcart,
		delaiAlerteHeures: regle?.delai_alerte_heures ?? d.delaiAlerteHeures
	} satisfies ReglageControle;
}

const peutSaisir = (droits: Droits, r: ReglageControle) =>
	droits.saisieControle || droits.roles.some((role) => r.saisissent.includes(role));
const peutControler = (droits: Droits, r: ReglageControle) =>
	droits.roles.some((role) => r.controlent.includes(role));

function auteurDe(contexte: ContexteEcriture) {
	if (contexte.auteur.type === 'systeme') throw new Refus('une requête a toujours un auteur');
	return { type: contexte.auteur.type, id: contexte.auteur.id };
}
const estAuteur = (q: Requete, contexte: ContexteEcriture) =>
	contexte.auteur.type === q.auteurType && contexte.auteur.id === q.auteurId;

/** Écart d'une ligne : saisie − théorique ; « non trouvé » compte pour zéro. */
export function ecartDe(l: Pick<Ligne, 'quantite' | 'nonTrouve' | 'theorique'>) {
	if (l.theorique === null) return null;
	return (l.nonTrouve ? 0 : (l.quantite ?? 0)) - l.theorique;
}

/** Couleur de l'écart (CTRL-03) : vert sans écart, orange dans le seuil, rouge au-delà. */
export function couleurDe(ecart: number | null, seuil: number) {
	if (ecart === null) return 'gris';
	if (ecart === 0) return 'vert';
	return Math.abs(ecart) <= seuil ? 'orange' : 'rouge';
}

/** État de la requête, déduit de ses lignes. */
function etatDeRequete(lignes: Pick<Ligne, 'etat'>[]): Requete['etat'] {
	if (lignes.some((l) => l.etat === 'renvoyee' || l.etat === 'a_refaire')) return 'renvoyee';
	if (lignes.every((l) => l.etat === 'validee')) return 'validee';
	if (lignes.some((l) => l.etat === 'validee')) return 'validee_en_partie';
	return 'envoyee';
}

async function verrouiller(ex: Executant, id: string, versionAttendue?: number) {
	const [q] = await ex.select().from(requete).where(eq(requete.id, id)).for('update');
	if (!q) throw new Introuvable('requête');
	if (versionAttendue !== undefined && q.version !== versionAttendue) throw new ConflitDeVersion(q);
	return q;
}

const lignesDe = (ex: Executant, id: string) =>
	ex
		.select()
		.from(ligneRequete)
		.where(eq(ligneRequete.requeteId, id))
		.orderBy(asc(ligneRequete.numero));

async function majRequete(ex: Executant, q: Requete, changements: Partial<Requete>) {
	const [apres] = await ex
		.update(requete)
		.set({ ...changements, modifieLe: new Date(), version: q.version + 1 })
		.where(eq(requete.id, q.id))
		.returning();
	return apres;
}

function verifierLignes(lignes: LigneSaisie[]) {
	if (lignes.length === 0) throw new RegleNonRespectee('une requête a au moins une ligne');
	if (lignes.length > MAX_LIGNES) throw new RegleNonRespectee(`${MAX_LIGNES} lignes au plus`);
	for (const l of lignes) {
		if (!l.nonTrouve && l.quantite === undefined) {
			throw new RegleNonRespectee(`« ${l.cible} » : nombre de colis ou « non trouvé » attendu`);
		}
	}
}

/** Crée une requête en brouillon. Rien d'officiel ne change (CTRL-01). Un renvoi de l'appareil ne crée pas de doublon. */
export async function creerBrouillon(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	demande: {
		type: string;
		fermeId?: string;
		zoneId?: string;
		saisieLe?: Date;
		cleAppareil?: string;
		commentaire?: string;
		lignes: LigneSaisie[];
	},
	instant = new Date()
) {
	const type = exigerType(demande.type);
	const auteur = auteurDe(contexte);
	if (!peutSaisir(droits, await reglageControle(ex, type, instant))) {
		throw new Refus(`vous ne pouvez pas saisir de requête « ${type.libelle} »`);
	}
	if (demande.fermeId && !peutVoirFerme(droits, demande.fermeId)) {
		throw new Refus('requête pour une autre ferme');
	}
	const saisieLe = demande.saisieLe ?? instant;
	if (saisieLe.getTime() > instant.getTime() + AVANCE_PERMISE_MS) {
		throw new RegleNonRespectee(
			'l’heure de saisie est dans le futur : vérifiez l’heure de l’appareil'
		);
	}
	verifierLignes(demande.lignes);
	if (demande.cleAppareil) {
		const [deja] = await ex
			.select()
			.from(requete)
			.where(eq(requete.cleAppareil, demande.cleAppareil));
		if (deja) {
			if (deja.auteurId !== auteur.id)
				throw new Refus('clé d’appareil déjà utilisée par une autre personne');
			return { requete: deja, lignes: await lignesDe(ex, deja.id), rejouee: true };
		}
	}
	for (const l of demande.lignes) await type.verifierCible?.(ex, l.cible);

	return ex.transaction(async (tx) => {
		const [q] = await tx
			.insert(requete)
			.values({
				type: type.code,
				auteurType: auteur.type,
				auteurId: auteur.id,
				fermeId: demande.fermeId ?? null,
				zoneId: demande.zoneId ?? null,
				saisieLe,
				recueLe: instant,
				cleAppareil: demande.cleAppareil ?? null,
				commentaire: demande.commentaire?.trim() || null
			})
			.returning();
		const lignes = await tx
			.insert(ligneRequete)
			.values(
				demande.lignes.map((l, i) => ({
					requeteId: q.id,
					numero: i + 1,
					cible: l.cible,
					quantite: l.nonTrouve ? null : (l.quantite ?? null),
					poidsGrammes: l.poidsGrammes ?? null,
					nonTrouve: l.nonTrouve ?? false,
					saisieLe
				}))
			)
			.returning();
		await tracer(tx, contexte, {
			objetType: 'requete',
			objetId: q.id,
			action: 'creation',
			apres: {
				type: q.type,
				saisie_le: saisieLe.toISOString(),
				lignes: lignes.map((l) => ({
					cible: l.cible,
					quantite: l.quantite,
					non_trouve: l.nonTrouve
				}))
			}
		});
		return { requete: q, lignes, rejouee: false };
	});
}

/** Remplace les lignes d'un brouillon (seule la personne qui saisit, avant l'envoi). */
export async function modifierBrouillon(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changements: { lignes?: LigneSaisie[]; commentaire?: string }
) {
	return ex.transaction(async (tx) => {
		const q = await verrouiller(tx, id, versionAttendue);
		if (!estAuteur(q, contexte))
			throw new Refus('seule la personne qui a saisi modifie son brouillon');
		if (q.etat !== 'brouillon') throw new RegleNonRespectee('seul un brouillon se modifie ainsi');
		const avant = await lignesDe(tx, id);
		if (changements.lignes) {
			verifierLignes(changements.lignes);
			const type = exigerType(q.type);
			for (const l of changements.lignes) await type.verifierCible?.(tx, l.cible);
			// Un brouillon n'a rien d'officiel : ses lignes se remplacent, l'historique garde l'avant.
			await tx.delete(ligneRequete).where(eq(ligneRequete.requeteId, id));
			await tx.insert(ligneRequete).values(
				changements.lignes.map((l, i) => ({
					requeteId: id,
					numero: i + 1,
					cible: l.cible,
					quantite: l.nonTrouve ? null : (l.quantite ?? null),
					poidsGrammes: l.poidsGrammes ?? null,
					nonTrouve: l.nonTrouve ?? false,
					saisieLe: q.saisieLe
				}))
			);
		}
		const apres = await majRequete(tx, q, {
			...(changements.commentaire !== undefined
				? { commentaire: changements.commentaire.trim() || null }
				: {})
		});
		const lignes = await lignesDe(tx, id);
		await tracer(tx, contexte, {
			objetType: 'requete',
			objetId: id,
			action: 'modification',
			avant: { lignes: avant.map((l) => ({ cible: l.cible, quantite: l.quantite })) },
			apres: { lignes: lignes.map((l) => ({ cible: l.cible, quantite: l.quantite })) }
		});
		return { requete: apres, lignes };
	});
}

/** Corrige une ligne renvoyée (ou à refaire), avant de la renvoyer en contrôle (CTRL-T03). */
export async function corrigerLigne(
	ex: Executant,
	contexte: ContexteEcriture,
	ligneId: string,
	correction: { quantite?: number; poidsGrammes?: number; nonTrouve?: boolean; saisieLe?: Date },
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const [l] = await tx
			.select()
			.from(ligneRequete)
			.where(eq(ligneRequete.id, ligneId))
			.for('update');
		if (!l) throw new Introuvable('ligne de requête');
		const q = await verrouiller(tx, l.requeteId);
		if (!estAuteur(q, contexte)) throw new Refus('seule la personne qui a saisi corrige sa ligne');
		if (l.etat !== 'renvoyee' && l.etat !== 'a_refaire') {
			throw new RegleNonRespectee('seule une ligne renvoyée ou à refaire se corrige');
		}
		if (!correction.nonTrouve && correction.quantite === undefined) {
			throw new RegleNonRespectee('nombre de colis ou « non trouvé » attendu');
		}
		const saisieLe = correction.saisieLe ?? instant;
		if (saisieLe.getTime() > instant.getTime() + AVANCE_PERMISE_MS) {
			throw new RegleNonRespectee(
				'l’heure de saisie est dans le futur : vérifiez l’heure de l’appareil'
			);
		}
		const [apres] = await tx
			.update(ligneRequete)
			.set({
				quantite: correction.nonTrouve ? null : (correction.quantite ?? null),
				poidsGrammes: correction.poidsGrammes ?? l.poidsGrammes,
				nonTrouve: correction.nonTrouve ?? false,
				saisieLe,
				theorique: null,
				version: l.version + 1
			})
			.where(eq(ligneRequete.id, ligneId))
			.returning();
		await majRequete(tx, q, {});
		await tracer(tx, contexte, {
			objetType: 'ligne_requete',
			objetId: ligneId,
			action: 'modification',
			avant: { quantite: l.quantite, non_trouve: l.nonTrouve },
			apres: { quantite: apres.quantite, non_trouve: apres.nonTrouve }
		});
		return apres;
	});
}

/** Envoie en contrôle : calcule la valeur officielle à l'heure de la saisie de chaque ligne (CTRL-03). */
export async function envoyer(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const q = await verrouiller(tx, id, versionAttendue);
		if (!estAuteur(q, contexte)) throw new Refus('seule la personne qui a saisi envoie sa requête');
		if (q.etat !== 'brouillon' && q.etat !== 'renvoyee') {
			throw new RegleNonRespectee('rien à envoyer : la requête est déjà en contrôle ou close');
		}
		const type = exigerType(q.type);
		const lignes = await lignesDe(tx, id);
		const aEnvoyer = lignes.filter(
			(l) => q.etat === 'brouillon' || l.etat === 'renvoyee' || l.etat === 'a_refaire'
		);
		for (const l of aEnvoyer) {
			const theorique = await type.theorique(tx, l.cible, l.saisieLe);
			await tx
				.update(ligneRequete)
				.set({ theorique, etat: 'en_attente', commentaireControle: l.commentaireControle })
				.where(eq(ligneRequete.id, l.id));
		}
		const toutes = await lignesDe(tx, id);
		const apres = await majRequete(tx, q, { etat: etatDeRequete(toutes), envoyeeLe: instant });
		await tracer(tx, contexte, {
			objetType: 'requete',
			objetId: id,
			action: 'modification',
			avant: { etat: q.etat },
			apres: { etat: apres.etat, lignes_envoyees: aEnvoyer.length }
		});
		return { requete: apres, lignes: toutes };
	});
}

async function exigerControleur(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	q: Requete,
	instant: Date
) {
	const type = exigerType(q.type);
	const reglage = await reglageControle(ex, type, instant);
	if (!peutControler(droits, reglage)) throw new Refus('vous ne contrôlez pas ce type de requête');
	if (estAuteur(q, contexte)) throw new Refus('personne ne valide sa propre saisie');
	return { type, reglage };
}

/**
 * Valide des lignes en attente : toutes celles sans écart (au-delà du seuil) en un geste, ou celles désignées.
 * Une ligne dont la valeur officielle a changé depuis l'envoi est marquée « à refaire », jamais appliquée (CTRL-07).
 */
export async function validerLignes(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	id: string,
	versionAttendue: number,
	choix: { sansEcart: true } | { lignes: string[] },
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const q = await verrouiller(tx, id, versionAttendue);
		const { type, reglage } = await exigerControleur(tx, contexte, droits, q, instant);
		const lignes = await lignesDe(tx, id);
		const enAttente = lignes.filter((l) => l.etat === 'en_attente');
		let choisies: Ligne[];
		if ('sansEcart' in choix) {
			choisies = enAttente.filter((l) => {
				const e = ecartDe(l);
				return e !== null && Math.abs(e) <= reglage.seuilEcart;
			});
		} else {
			choisies = enAttente.filter((l) => choix.lignes.includes(l.id));
			if (choisies.length !== new Set(choix.lignes).size) {
				throw new RegleNonRespectee('seules les lignes en attente de cette requête se valident');
			}
		}
		const validees: number[] = [];
		const aRefaire: number[] = [];
		const parQui = contexte.auteur.type === 'systeme' ? null : contexte.auteur;
		for (const l of choisies) {
			const maintenant = await type.theorique(tx, l.cible, l.saisieLe);
			if (maintenant !== l.theorique) {
				await tx
					.update(ligneRequete)
					.set({
						etat: 'a_refaire',
						commentaireControle: 'la valeur officielle a changé depuis l’envoi : à refaire',
						version: l.version + 1
					})
					.where(eq(ligneRequete.id, l.id));
				aRefaire.push(l.numero);
				continue;
			}
			await type.appliquer(tx, contexte, l, l.saisieLe, q);
			await tx
				.update(ligneRequete)
				.set({
					etat: 'validee',
					controleeParType: parQui?.type ?? null,
					controleePar: parQui?.id ?? null,
					controleeLe: instant,
					version: l.version + 1
				})
				.where(eq(ligneRequete.id, l.id));
			await tracer(tx, contexte, {
				objetType: 'ligne_requete',
				objetId: l.id,
				action: 'validation',
				apres: { requete_id: id, numero: l.numero, quantite: l.quantite, theorique: l.theorique }
			});
			validees.push(l.numero);
		}
		const toutes = await lignesDe(tx, id);
		const apres = await majRequete(tx, q, { etat: etatDeRequete(toutes) });
		return {
			requete: apres,
			lignes: toutes,
			validees,
			a_refaire: aRefaire,
			restantes: toutes.filter((l) => l.etat === 'en_attente').map((l) => l.numero)
		};
	});
}

/** Renvoie une ligne à la personne qui a saisi, avec un commentaire (CTRL-04, CTRL-T03). */
export async function renvoyerLigne(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	ligneId: string,
	commentaire: string,
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const [l] = await tx
			.select()
			.from(ligneRequete)
			.where(eq(ligneRequete.id, ligneId))
			.for('update');
		if (!l) throw new Introuvable('ligne de requête');
		const q = await verrouiller(tx, l.requeteId);
		await exigerControleur(tx, contexte, droits, q, instant);
		if (l.etat !== 'en_attente')
			throw new RegleNonRespectee('seule une ligne en attente se renvoie');
		const parQui = contexte.auteur.type === 'systeme' ? null : contexte.auteur;
		await tx
			.update(ligneRequete)
			.set({
				etat: 'renvoyee',
				commentaireControle: commentaire.trim(),
				controleeParType: parQui?.type ?? null,
				controleePar: parQui?.id ?? null,
				controleeLe: instant,
				version: l.version + 1
			})
			.where(eq(ligneRequete.id, ligneId));
		await tracer(tx, contexte, {
			objetType: 'ligne_requete',
			objetId: ligneId,
			action: 'refus',
			apres: { requete_id: q.id, numero: l.numero, commentaire: commentaire.trim() }
		});
		const toutes = await lignesDe(tx, q.id);
		return { requete: await majRequete(tx, q, { etat: etatDeRequete(toutes) }), lignes: toutes };
	});
}

/**
 * Précise une ligne en attente sans toucher à la saisie (D-061) : la ferme d'un lot non prévu, ou « valider
 * l'écart en perte ». Réservé à qui contrôle (jamais l'auteur) ; tracé avec l'avant et l'après.
 */
export async function completerLigne(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	ligneId: string,
	complement: Record<string, unknown>,
	instant = new Date()
) {
	return ex.transaction(async (tx) => {
		const [l] = await tx
			.select()
			.from(ligneRequete)
			.where(eq(ligneRequete.id, ligneId))
			.for('update');
		if (!l) throw new Introuvable('ligne de requête');
		const q = await verrouiller(tx, l.requeteId);
		const { type } = await exigerControleur(tx, contexte, droits, q, instant);
		if (l.etat !== 'en_attente')
			throw new RegleNonRespectee('seule une ligne en attente se précise');
		if (!type.verifierComplement) {
			throw new RegleNonRespectee('ce type de requête ne se précise pas');
		}
		const nouveau = await type.verifierComplement(tx, l, {
			...(l.complement ?? {}),
			...complement
		});
		await tx
			.update(ligneRequete)
			.set({ complement: nouveau, version: l.version + 1 })
			.where(eq(ligneRequete.id, ligneId));
		await tracer(tx, contexte, {
			objetType: 'ligne_requete',
			objetId: ligneId,
			action: 'modification',
			avant: { complement: l.complement },
			apres: { requete_id: q.id, numero: l.numero, complement: nouveau }
		});
		return decrire(q, await lignesDe(tx, q.id), await reglageControle(tx, type, instant), instant);
	});
}

/** Annule une requête dont aucune ligne n'a été validée (seule la personne qui a saisi). */
export async function annuler(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number
) {
	return ex.transaction(async (tx) => {
		const q = await verrouiller(tx, id, versionAttendue);
		if (!estAuteur(q, contexte)) throw new Refus('seule la personne qui a saisi annule sa requête');
		const lignes = await lignesDe(tx, id);
		if (q.etat === 'annulee' || lignes.some((l) => l.etat === 'validee')) {
			throw new RegleNonRespectee('une requête déjà annulée ou en partie validée ne s’annule plus');
		}
		const apres = await majRequete(tx, q, { etat: 'annulee' });
		await tracer(tx, contexte, {
			objetType: 'requete',
			objetId: id,
			action: 'archivage',
			avant: { etat: q.etat },
			apres: { etat: 'annulee' }
		});
		return apres;
	});
}

/** Une requête et ses lignes, avec l'écart et sa couleur, pour qui a le droit de la voir. */
export async function lireRequete(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	id: string,
	instant = new Date()
) {
	const [q] = await ex.select().from(requete).where(eq(requete.id, id));
	if (!q) throw new Introuvable('requête');
	const type = exigerType(q.type);
	const reglage = await reglageControle(ex, type, instant);
	const voit =
		estAuteur(q, contexte) ||
		peutControler(droits, reglage) ||
		aLeRole(droits, 'bureau', 'administration') ||
		(q.fermeId !== null && peutVoirFerme(droits, q.fermeId));
	if (!voit) throw new Refus('requête d’une autre personne');
	const lignes = await lignesDe(ex, id);
	return decrire(
		q,
		lignes,
		reglage,
		instant,
		await libellesDe(
			ex,
			q.type,
			lignes.map((l) => l.cible)
		),
		await enAttenteAilleurs(ex, q.type, lignes)
	);
}

/** Nombre de lignes en attente, toutes requêtes du même type confondues, pour chaque cible des lignes données. */
async function enAttenteAilleurs(ex: Executant, code: string, lignes: Ligne[]) {
	const cibles = [...new Set(lignes.filter((l) => l.etat === 'en_attente').map((l) => l.cible))];
	if (cibles.length === 0) return new Map<string, number>();
	const comptes = await ex
		.select({ cible: ligneRequete.cible, n: sql<number>`count(*)::int` })
		.from(ligneRequete)
		.innerJoin(requete, eq(requete.id, ligneRequete.requeteId))
		.where(
			and(
				eq(requete.type, code),
				eq(ligneRequete.etat, 'en_attente'),
				inArray(ligneRequete.cible, cibles)
			)
		)
		.groupBy(ligneRequete.cible);
	return new Map(comptes.map((c) => [`${code}|${c.cible}`, c.n]));
}

/** Libellés en clair des cibles, quand le type sait les donner ; sinon la cible elle-même. */
async function libellesDe(ex: Executant, code: string, cibles: string[]) {
	const type = typeRequete(code);
	if (!type?.decrireCibles || cibles.length === 0) return new Map<string, string>();
	return type.decrireCibles(ex, [...new Set(cibles)]);
}

function decrire(
	q: Requete,
	lignes: Ligne[],
	reglage: ReglageControle,
	instant: Date,
	libelles = new Map<string, string>(),
	autres = new Map<string, number>()
) {
	const enRetard =
		q.envoyeeLe !== null &&
		lignes.some((l) => l.etat === 'en_attente') &&
		instant.getTime() - q.envoyeeLe.getTime() > reglage.delaiAlerteHeures * 3_600_000;
	return {
		...q,
		enRetard,
		lignes: lignes.map((l) => {
			const ecart = ecartDe(l);
			return {
				...l,
				libelle: libelles.get(l.cible) ?? l.cible,
				ecart,
				couleur: couleurDe(ecart, reglage.seuilEcart),
				// Même cible en attente dans une autre requête (deux relevés du même lot, E-30) : à départager.
				autresSaisies: l.etat === 'en_attente' ? (autres.get(`${q.type}|${l.cible}`) ?? 1) - 1 : 0
			};
		})
	};
}

/** « Mes requêtes » (CTRL-12) : celles que la personne ou l'assistant a saisies, les plus récentes d'abord. */
export async function mesRequetes(ex: Executant, contexte: ContexteEcriture, instant = new Date()) {
	const auteur = auteurDe(contexte);
	const liste = await ex
		.select()
		.from(requete)
		.where(and(eq(requete.auteurType, auteur.type), eq(requete.auteurId, auteur.id)))
		.orderBy(desc(requete.saisieLe))
		.limit(200);
	return decrireListe(ex, liste, instant);
}

/**
 * « À contrôler » (CTRL-12) : les requêtes qui ont des lignes en attente, des types que la personne contrôle,
 * sauf les siennes ; « en retard » au-delà du délai d'alerte (CTRL-02).
 */
export async function aControler(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	instant = new Date()
) {
	const liste = await ex
		.select()
		.from(requete)
		.where(
			sql`exists (select 1 from ligne_requete l where l.requete_id = ${requete.id} and l.etat = 'en_attente')`
		)
		.orderBy(asc(requete.envoyeeLe))
		.limit(500);
	const visibles: Requete[] = [];
	for (const q of liste) {
		const type = typeRequete(q.type);
		if (!type || estAuteur(q, contexte)) continue;
		if (peutControler(droits, await reglageControle(ex, type, instant))) visibles.push(q);
	}
	return decrireListe(ex, visibles, instant);
}

async function decrireListe(ex: Executant, liste: Requete[], instant: Date) {
	if (liste.length === 0) return [];
	const lignes = await ex
		.select()
		.from(ligneRequete)
		.where(
			inArray(
				ligneRequete.requeteId,
				liste.map((q) => q.id)
			)
		)
		.orderBy(asc(ligneRequete.numero));
	const resultat = [];
	for (const q of liste) {
		const type = typeRequete(q.type);
		const reglage = type ? await reglageControle(ex, type, instant) : null;
		const siennes = lignes.filter((l) => l.requeteId === q.id);
		resultat.push(
			reglage
				? decrire(
						q,
						siennes,
						reglage,
						instant,
						await libellesDe(
							ex,
							q.type,
							siennes.map((l) => l.cible)
						),
						await enAttenteAilleurs(ex, q.type, siennes)
					)
				: {
						...q,
						enRetard: false,
						lignes: siennes.map((l) => ({
							...l,
							libelle: l.cible,
							ecart: null,
							couleur: 'gris',
							autresSaisies: 0
						}))
					}
		);
	}
	return resultat;
}
