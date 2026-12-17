// Commandes de stock aux fermes (lot 8.2 ; F12-R08, F12-R24, F12-R25 ; modèle des données § 13, CST-01 à
// CST-13 ; D-122). La coordination prépare un brouillon (jour de livraison, lignes par ferme), puis l'envoie :
// l'heure limite de réponse et le rappel des horaires sont fixés à l'envoi. Chaque ferme voit ses lignes et
// répond une fois, avant l'heure limite ; la coordination est prévenue sans rien à accepter.
import { and, asc, desc, eq, gte, inArray, or } from 'drizzle-orm';
import {
	CODES_MOTIF_PARTIE,
	COLIS_MAX,
	heureLimite,
	horaires as horairesDuReglage,
	joursLivraison,
	LIBELLES_REPONSE,
	limiteParDefaut,
	MOTIFS_PARTIE,
	raisonJourInvalide,
	raisonLimiteInvalide,
	verifierPartie,
	type MotifPartie
} from '../../metier/commandes-stock';
import { ajouterJours, jourDeParis } from '../../metier/jours';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, exigerVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	commandeStock,
	conditionnement,
	ferme,
	ligneCommandeStock,
	produit,
	reponseCommandeStock,
	utilisateur,
	type PromesseCommandeStock,
	type SousMinimum
} from '../base/schema';
import { aLeRole, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';

type Commande = typeof commandeStock.$inferSelect;
export type ReponseCommande = (typeof reponseCommandeStock.$inferSelect)['reponse'];

/** Combien de jours en arrière une commande livrée reste dans les listes. */
const JOURS_GARDES_COORDINATION = 14;
const JOURS_GARDES_FERME = 7;

// ——— Réglages (CST-02, CST-04, CST-05) ———

export async function reglagesCommandes(ex: Executant, instant: Date) {
	const [jours, texte, heure] = await Promise.all([
		lireReglage(ex, 'stock.commande.jours_livraison', instant),
		lireReglage(ex, 'stock.commande.horaires', instant),
		lireReglage(ex, 'stock.commande.heure_limite', instant)
	]);
	return {
		jours_livraison: joursLivraison(jours),
		horaires: horairesDuReglage(texte),
		heure_limite: heureLimite(heure)
	};
}

// ——— Lecture ———

async function lignesDe(ex: Executant, commandeIds: string[], fermeIds?: string[]) {
	if (commandeIds.length === 0) return [];
	return ex
		.select({
			commandeId: ligneCommandeStock.commandeId,
			fermeId: ligneCommandeStock.fermeId,
			ferme: ferme.nomCourt,
			produitId: ligneCommandeStock.produitId,
			produit: produit.libelle,
			conditionnement: conditionnement.nom,
			colis: ligneCommandeStock.colis
		})
		.from(ligneCommandeStock)
		.innerJoin(ferme, eq(ferme.id, ligneCommandeStock.fermeId))
		.innerJoin(produit, eq(produit.id, ligneCommandeStock.produitId))
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.where(
			and(
				inArray(ligneCommandeStock.commandeId, commandeIds),
				fermeIds ? inArray(ligneCommandeStock.fermeId, fermeIds) : undefined
			)
		)
		.orderBy(asc(ferme.nomCourt), asc(produit.libelle));
}

async function reponsesDe(ex: Executant, commandeIds: string[]) {
	if (commandeIds.length === 0) return [];
	return ex
		.select({ reponse: reponseCommandeStock, par: utilisateur.nomAffiche })
		.from(reponseCommandeStock)
		.leftJoin(utilisateur, eq(utilisateur.id, reponseCommandeStock.reponduPar))
		.where(inArray(reponseCommandeStock.commandeId, commandeIds));
}

async function nomsDe(ex: Executant, ids: (string | null)[]) {
	const uniques = [...new Set(ids.filter((i): i is string => !!i))];
	if (uniques.length === 0) return new Map<string, string>();
	const lignes = await ex
		.select({ id: utilisateur.id, nom: utilisateur.nomAffiche })
		.from(utilisateur)
		.where(inArray(utilisateur.id, uniques));
	return new Map(lignes.map((l) => [l.id, l.nom]));
}

type Statut = 'brouillon' | 'attente' | 'sans_reponse' | ReponseCommande | 'annulee';

/** Les commandes vues par l'appelant, avec, par ferme, demandé, promis, manque et réponse (CST-06, CST-10). */
async function composer(
	ex: Executant,
	commandes: Commande[],
	instant: Date,
	fermesDeLAppelant?: string[]
) {
	const ids = commandes.map((c) => c.id);
	const [lignes, reponses] = await Promise.all([
		lignesDe(ex, ids, fermesDeLAppelant),
		reponsesDe(ex, ids)
	]);
	const noms = await nomsDe(
		ex,
		commandes.flatMap((c) => [c.creePar, c.envoyeePar, c.annuleePar])
	);
	return commandes.map((c) => {
		const limitePassee = c.limiteReponse !== null && instant.getTime() > c.limiteReponse.getTime();
		const parFerme = new Map<string, typeof lignes>();
		for (const l of lignes.filter((x) => x.commandeId === c.id)) {
			parFerme.set(l.fermeId, [...(parFerme.get(l.fermeId) ?? []), l]);
		}
		const manques = new Map<
			string,
			{ produit_id: string; produit: string; manque: number; non_confirme: number }
		>();
		const fermes = [...parFerme.entries()].map(([fermeId, ls]) => {
			const r = reponses.find(
				(x) => x.reponse.commandeId === c.id && x.reponse.fermeId === fermeId
			);
			const statut: Statut =
				c.etat === 'brouillon'
					? 'brouillon'
					: c.etat === 'annulee'
						? 'annulee'
						: r
							? r.reponse.reponse
							: limitePassee
								? 'sans_reponse'
								: 'attente';
			const vueLignes = ls.map((l) => {
				const promis =
					!r || c.etat !== 'envoyee'
						? null
						: r.reponse.reponse === 'livrerai'
							? l.colis
							: r.reponse.reponse === 'non'
								? 0
								: ((r.reponse.promis ?? []).find((p) => p.produit_id === l.produitId)?.promis ??
									l.colis);
				const manque = promis === null ? null : l.colis - promis;
				if (c.etat === 'envoyee') {
					const m = manques.get(l.produitId) ?? {
						produit_id: l.produitId,
						produit: l.produit,
						manque: 0,
						non_confirme: 0
					};
					if (manque !== null) m.manque += manque;
					else m.non_confirme += l.colis;
					manques.set(l.produitId, m);
				}
				return {
					produit_id: l.produitId,
					produit: l.produit,
					conditionnement: l.conditionnement,
					demande: l.colis,
					promis,
					manque
				};
			});
			const reponse = r
				? {
						reponse: r.reponse.reponse,
						libelle: LIBELLES_REPONSE[r.reponse.reponse],
						motif: r.reponse.motif,
						motif_libelle:
							r.reponse.reponse === 'partie'
								? (MOTIFS_PARTIE[r.reponse.motif as MotifPartie] ?? r.reponse.motif)
								: r.reponse.motif,
						mot: r.reponse.mot,
						repondu_le: r.reponse.reponduLe,
						repondu_par: r.par
					}
				: null;
			const somme = (k: 'demande' | 'promis' | 'manque') =>
				vueLignes.every((l) => l[k] !== null)
					? vueLignes.reduce((s, l) => s + (l[k] as number), 0)
					: null;
			return {
				ferme_id: fermeId,
				ferme: ls[0].ferme,
				statut,
				lignes: vueLignes,
				demande: somme('demande'),
				promis: somme('promis'),
				manque: somme('manque'),
				reponse,
				peut_repondre: c.etat === 'envoyee' && !r && !limitePassee
			};
		});
		return {
			id: c.id,
			numero: c.numero,
			jour_livraison: c.jourLivraison,
			etat: c.etat,
			limite_reponse: c.limiteReponse,
			limite_passee: limitePassee,
			horaires: c.horaires,
			cree_le: c.creeLe,
			cree_par: c.creePar ? (noms.get(c.creePar) ?? null) : null,
			envoyee_le: c.envoyeeLe,
			envoyee_par: c.envoyeePar ? (noms.get(c.envoyeePar) ?? null) : null,
			annulee_le: c.annuleeLe,
			annulee_par: c.annuleePar ? (noms.get(c.annuleePar) ?? null) : null,
			motif_annulation: c.motifAnnulation,
			version: c.version,
			fermes,
			// Le manque total par produit est pour la coordination et le bureau (une ferme voit ses lignes).
			manques: fermesDeLAppelant
				? []
				: [...manques.values()]
						.filter((m) => m.manque > 0 || m.non_confirme > 0)
						.sort((a, b) => a.produit.localeCompare(b.produit, 'fr'))
		};
	});
}

/**
 * Coordination et bureau : toutes les commandes (brouillons compris) des jours de livraison depuis deux semaines.
 * Ferme : ses commandes envoyées ou annulées depuis une semaine, ses lignes seulement (CST-06, CST-12).
 */
export async function listerCommandes(
	ex: Executant,
	droits: Droits,
	p: { commandeId?: string; du?: string },
	instant: Date
) {
	const commune = aLeRole(droits, 'coordination', 'bureau');
	const aujourdhui = jourDeParis(instant);
	const du =
		p.du ?? ajouterJours(aujourdhui, -(commune ? JOURS_GARDES_COORDINATION : JOURS_GARDES_FERME));
	let fermesVues: string[] | undefined;
	let commandes: Commande[];
	if (commune) {
		commandes = await ex
			.select()
			.from(commandeStock)
			.where(
				p.commandeId
					? eq(commandeStock.id, p.commandeId)
					: or(gte(commandeStock.jourLivraison, du), eq(commandeStock.etat, 'brouillon'))
			)
			.orderBy(desc(commandeStock.jourLivraison), desc(commandeStock.numero));
	} else {
		fermesVues = droits.fermes;
		if (fermesVues.length === 0) return [];
		const avecMesLignes = ex
			.selectDistinct({ id: ligneCommandeStock.commandeId })
			.from(ligneCommandeStock)
			.where(inArray(ligneCommandeStock.fermeId, fermesVues));
		commandes = await ex
			.select()
			.from(commandeStock)
			.where(
				and(
					inArray(commandeStock.id, avecMesLignes),
					inArray(commandeStock.etat, ['envoyee', 'annulee']),
					p.commandeId ? eq(commandeStock.id, p.commandeId) : gte(commandeStock.jourLivraison, du)
				)
			)
			.orderBy(asc(commandeStock.jourLivraison), asc(commandeStock.numero));
	}
	if (p.commandeId && commandes.length === 0) throw new Introuvable('commande de stock');
	return composer(ex, commandes, instant, fermesVues);
}

export async function lireCommande(ex: Executant, droits: Droits, id: string, instant: Date) {
	const [c] = await listerCommandes(ex, droits, { commandeId: id }, instant);
	return c;
}

// ——— Préparer un brouillon (CST-01 à CST-03) ———

export interface LigneDemandee {
	fermeId: string;
	produitId: string;
	colis: number;
}

async function verifierLignes(ex: Executant, lignes: LigneDemandee[]) {
	if (lignes.length === 0)
		throw new RegleNonRespectee('une commande de stock a au moins une ligne');
	if (lignes.length > 500) throw new RegleNonRespectee('500 lignes au plus');
	const fermes = await ex
		.select({ id: ferme.id, nom: ferme.nomCourt, etat: ferme.etat })
		.from(ferme)
		.where(
			inArray(
				ferme.id,
				lignes.map((l) => l.fermeId)
			)
		);
	const produits = await ex
		.select({ id: produit.id, nom: produit.libelle, actif: produit.actif })
		.from(produit)
		.where(
			inArray(
				produit.id,
				lignes.map((l) => l.produitId)
			)
		);
	const vues = new Set<string>();
	const erreurs: string[] = [];
	lignes.forEach((l, i) => {
		const f = fermes.find((x) => x.id === l.fermeId);
		const pr = produits.find((x) => x.id === l.produitId);
		const debut = `ligne ${i + 1}`;
		if (!f) erreurs.push(`${debut} : ferme introuvable`);
		else if (f.etat !== 'active') erreurs.push(`${debut} : la ferme ${f.nom} n’est plus active`);
		if (!pr) erreurs.push(`${debut} : produit introuvable`);
		else if (!pr.actif) erreurs.push(`${debut} : le produit ${pr.nom} est retiré`);
		if (!Number.isInteger(l.colis) || l.colis < 1 || l.colis > COLIS_MAX)
			erreurs.push(`${debut} : de 1 à ${COLIS_MAX} colis`);
		const cle = `${l.fermeId}|${l.produitId}`;
		if (vues.has(cle))
			erreurs.push(
				`${debut} : ${pr?.nom ?? 'ce produit'} est déjà demandé à ${f?.nom ?? 'cette ferme'}`
			);
		vues.add(cle);
	});
	if (erreurs.length > 0) throw new RegleNonRespectee(erreurs.join(' ; '));
}

async function verrouiller(ex: Executant, id: string) {
	const [c] = await ex.select().from(commandeStock).where(eq(commandeStock.id, id)).for('update');
	if (!c) throw new Introuvable('commande de stock');
	return c;
}

const vueTrace = (c: Commande, lignes?: LigneDemandee[]) => ({
	numero: c.numero,
	jour_livraison: c.jourLivraison,
	etat: c.etat,
	limite_reponse: c.limiteReponse,
	...(lignes
		? {
				lignes: lignes.map((l) => ({
					ferme_id: l.fermeId,
					produit_id: l.produitId,
					colis: l.colis
				}))
			}
		: {})
});

export async function preparerCommande(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: {
		commandeId?: string;
		version?: number;
		jourLivraison: string;
		lignes: LigneDemandee[];
		/** Aide aux entrées en stock (lot 10 bis, ENT-13) : fermes gardées sous leur minimum. */
		sousMinimum?: SousMinimum[];
	},
	instant: Date
) {
	const reglages = await reglagesCommandes(ex, instant);
	const raison = raisonJourInvalide(
		p.jourLivraison,
		jourDeParis(instant),
		reglages.jours_livraison
	);
	if (raison) throw new RegleNonRespectee(raison);
	await verifierLignes(ex, p.lignes);
	const auteur = auteurId(contexte);
	let commande: Commande;
	if (p.commandeId) {
		const avant = await verrouiller(ex, p.commandeId);
		if (avant.etat !== 'brouillon')
			throw new RegleNonRespectee(
				avant.etat === 'envoyee'
					? 'cette commande est déjà envoyée : elle ne se change plus'
					: 'cette commande est annulée'
			);
		if (p.version === undefined)
			throw new RegleNonRespectee('précisez la version vue (« version »)');
		exigerVersion(avant, p.version);
		const anciennes = await ex
			.select()
			.from(ligneCommandeStock)
			.where(eq(ligneCommandeStock.commandeId, avant.id));
		await ex.delete(ligneCommandeStock).where(eq(ligneCommandeStock.commandeId, avant.id));
		[commande] = await ex
			.update(commandeStock)
			.set({
				jourLivraison: p.jourLivraison,
				modifieLe: instant,
				modifiePar: auteur,
				version: avant.version + 1
			})
			.where(eq(commandeStock.id, avant.id))
			.returning();
		await ex
			.insert(ligneCommandeStock)
			.values(p.lignes.map((l) => ({ ...l, commandeId: avant.id })));
		await tracer(ex, contexte, {
			objetType: 'commande_stock',
			objetId: avant.id,
			action: 'modification',
			avant: vueTrace(
				avant,
				anciennes.map((l) => ({ fermeId: l.fermeId, produitId: l.produitId, colis: l.colis }))
			),
			apres: vueTrace(commande, p.lignes)
		});
	} else {
		[commande] = await ex
			.insert(commandeStock)
			.values({
				jourLivraison: p.jourLivraison,
				sousMinimum: p.sousMinimum?.length ? p.sousMinimum : null,
				creeLe: instant,
				creePar: auteur,
				modifieLe: instant,
				modifiePar: auteur
			})
			.returning();
		await ex
			.insert(ligneCommandeStock)
			.values(p.lignes.map((l) => ({ ...l, commandeId: commande.id })));
		await tracer(ex, contexte, {
			objetType: 'commande_stock',
			objetId: commande.id,
			action: 'creation',
			apres: {
				...vueTrace(commande, p.lignes),
				...(commande.sousMinimum ? { sous_minimum: commande.sousMinimum } : {})
			}
		});
	}
	return lireCommande(ex, droits, commande.id, instant);
}

// ——— Envoyer, annuler (CST-04, CST-05, CST-11) ———

export async function envoyerCommande(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { commandeId: string; version: number; limiteReponse?: Date },
	instant: Date
) {
	const avant = await verrouiller(ex, p.commandeId);
	exigerVersion(avant, p.version);
	if (avant.etat !== 'brouillon')
		throw new RegleNonRespectee(
			avant.etat === 'envoyee' ? 'cette commande est déjà envoyée' : 'cette commande est annulée'
		);
	const reglages = await reglagesCommandes(ex, instant);
	const raisonJour = raisonJourInvalide(
		avant.jourLivraison,
		jourDeParis(instant),
		reglages.jours_livraison
	);
	if (raisonJour) throw new RegleNonRespectee(raisonJour);
	const [uneLigne] = await ex
		.select({ id: ligneCommandeStock.id })
		.from(ligneCommandeStock)
		.where(eq(ligneCommandeStock.commandeId, avant.id))
		.limit(1);
	if (!uneLigne) throw new RegleNonRespectee('une commande de stock a au moins une ligne');
	const limite = p.limiteReponse ?? limiteParDefaut(instant, reglages.heure_limite);
	const raisonLimite = raisonLimiteInvalide(limite, instant, avant.jourLivraison);
	if (raisonLimite) throw new RegleNonRespectee(raisonLimite);
	const auteur = auteurId(contexte);
	const [apres] = await ex
		.update(commandeStock)
		.set({
			etat: 'envoyee',
			limiteReponse: limite,
			horaires: reglages.horaires,
			envoyeeLe: instant,
			envoyeePar: auteur,
			modifieLe: instant,
			modifiePar: auteur,
			version: avant.version + 1
		})
		.where(eq(commandeStock.id, avant.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'commande_stock',
		objetId: avant.id,
		action: 'modification',
		avant: vueTrace(avant),
		apres: { ...vueTrace(apres), horaires: apres.horaires }
	});
	return lireCommande(ex, droits, avant.id, instant);
}

export async function annulerCommande(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: { commandeId: string; version: number; motif: string },
	instant: Date
) {
	const motif = p.motif.trim();
	if (motif.length === 0) throw new RegleNonRespectee('donnez le motif de l’annulation');
	const avant = await verrouiller(ex, p.commandeId);
	exigerVersion(avant, p.version);
	if (avant.etat === 'annulee') throw new RegleNonRespectee('cette commande est déjà annulée');
	const auteur = auteurId(contexte);
	const [apres] = await ex
		.update(commandeStock)
		.set({
			etat: 'annulee',
			annuleeLe: instant,
			annuleePar: auteur,
			motifAnnulation: motif,
			modifieLe: instant,
			modifiePar: auteur,
			version: avant.version + 1
		})
		.where(eq(commandeStock.id, avant.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'commande_stock',
		objetId: avant.id,
		action: 'archivage',
		avant: vueTrace(avant),
		apres: { ...vueTrace(apres), motif }
	});
	return lireCommande(ex, droits, avant.id, instant);
}

// ——— Réponse d'une ferme (CST-07 à CST-09) ———

export interface Reponse {
	commandeId: string;
	fermeId: string;
	reponse: ReponseCommande;
	promis?: { produitId: string; colis: number }[];
	motif?: string;
	mot?: string;
}

export async function repondre(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: Reponse,
	instant: Date
) {
	if (!droits.fermes.includes(p.fermeId)) throw new Refus('cette ferme n’est pas la vôtre');
	const c = await verrouiller(ex, p.commandeId);
	const lignes = await ex
		.select()
		.from(ligneCommandeStock)
		.where(and(eq(ligneCommandeStock.commandeId, c.id), eq(ligneCommandeStock.fermeId, p.fermeId)));
	if (lignes.length === 0 || c.etat === 'brouillon') throw new Introuvable('commande de stock');
	if (c.etat === 'annulee')
		throw new RegleNonRespectee(`cette commande est annulée : ${c.motifAnnulation ?? ''}`.trim());
	const [deja] = await ex
		.select({ id: reponseCommandeStock.id })
		.from(reponseCommandeStock)
		.where(
			and(eq(reponseCommandeStock.commandeId, c.id), eq(reponseCommandeStock.fermeId, p.fermeId))
		);
	if (deja) throw new RegleNonRespectee('vous avez déjà répondu : appelez la coordination');
	if (c.limiteReponse && instant.getTime() > c.limiteReponse.getTime())
		throw new RegleNonRespectee('l’heure limite est passée : appelez la coordination');
	const mot = p.mot?.trim() || null;
	if (mot && mot.length > 500) throw new RegleNonRespectee('le mot fait 500 caractères au plus');
	let promis: PromesseCommandeStock[] | null = null;
	let motif: string | null = null;
	if (p.reponse === 'partie') {
		if (!p.motif || !(CODES_MOTIF_PARTIE as string[]).includes(p.motif))
			throw new RegleNonRespectee(
				`choisissez le motif : ${Object.values(MOTIFS_PARTIE).join(', ').toLowerCase()}`
			);
		motif = p.motif;
		try {
			promis = verifierPartie(
				lignes.map((l) => ({ produitId: l.produitId, colis: l.colis })),
				p.promis ?? []
			);
		} catch (e) {
			throw new RegleNonRespectee((e as Error).message);
		}
	} else if (p.reponse === 'non') {
		motif = p.motif?.trim() || null;
		if (!motif) throw new RegleNonRespectee('dites en quelques mots pourquoi (motif obligatoire)');
		if (motif.length > 500) throw new RegleNonRespectee('le motif fait 500 caractères au plus');
	}
	const [r] = await ex
		.insert(reponseCommandeStock)
		.values({
			commandeId: c.id,
			fermeId: p.fermeId,
			reponse: p.reponse,
			promis,
			motif,
			mot,
			reponduLe: instant,
			reponduPar: auteurId(contexte)
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'reponse_commande_stock',
		objetId: r.id,
		action: 'creation',
		apres: {
			commande: c.numero,
			ferme_id: p.fermeId,
			reponse: p.reponse,
			promis,
			motif,
			mot
		}
	});
	return lireCommande(ex, droits, c.id, instant);
}

// ——— « Ma journée » (CST-10) ———

type CommandeLue = Awaited<ReturnType<typeof listerCommandes>>[number];

/** Pour la coordination : réponses partielles, refus et fermes sans réponse des commandes à livrer. */
export function aVoirPourLaCoordination(commandes: CommandeLue[], aujourdhui: string) {
	return commandes
		.filter((c) => c.etat === 'envoyee' && c.jour_livraison >= aujourdhui)
		.flatMap((c) =>
			c.fermes
				.filter((f) => f.statut === 'partie' || f.statut === 'non' || f.statut === 'sans_reponse')
				.map((f) => ({
					commande_id: c.id,
					numero: c.numero,
					jour_livraison: c.jour_livraison,
					ferme: f.ferme,
					statut: f.statut,
					message:
						f.statut === 'partie'
							? `${f.ferme} livrera une partie : ${f.lignes
									.filter((l) => l.manque)
									.map((l) => `${l.produit} ${l.demande} → ${l.promis}`)
									.join(', ')} (${(f.reponse?.motif_libelle ?? '').toLowerCase()})`
							: f.statut === 'non'
								? `${f.ferme} ne peut pas livrer : ${f.reponse?.motif ?? ''}`
								: `${f.ferme} : pas de réponse`,
					manque: f.manque
				}))
		);
}

/** Pour une ferme : ses commandes de stock en attente de réponse. */
export function aRepondrePourLaFerme(commandes: CommandeLue[]) {
	return commandes.flatMap((c) =>
		c.fermes
			.filter((f) => f.peut_repondre)
			.map((f) => ({
				commande_id: c.id,
				numero: c.numero,
				jour_livraison: c.jour_livraison,
				limite_reponse: c.limite_reponse,
				ferme: f.ferme
			}))
	);
}
