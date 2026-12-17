// Aide aux entrées en stock (lot 10 bis ; modèle des données § 15, ENT-01 à ENT-15 ; D-124 ; F12-R19 à R23).
// Tout se compte en colis du conditionnement de référence du produit planifiable (ENT-02). L'écran propose, la
// coordination décide : « préparer » crée un brouillon de commande de stock du lot 8 (ENT-13).
import { and, asc, between, eq, inArray, isNull, max } from 'drizzle-orm';
import {
	COLIS_VENTE_MAX,
	estUnLundi,
	etatDuProduit,
	facteurVersReference,
	joursDeLaSemaine,
	lundiDe,
	partager,
	planifieDeLaSemaine,
	SEMAINES_MOYENNE_DEFAUT,
	semainesPrecedentes,
	texteEtat,
	ventesIncompletes,
	ventesPrevues
} from '../../metier/entrees';
import { estUnJour, jourDeParis } from '../../metier/jours';
import {
	anneeDeCampagne,
	uniteParColis,
	type UnitePlanification
} from '../../metier/planification';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { auteurId, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import {
	commandeStock,
	conditionnement,
	dateVente,
	ferme,
	ligneCommandeStock,
	ligneOffre,
	lot,
	offre,
	produit,
	produitPlanifiable,
	reponseCommandeStock,
	venteSemaine,
	type SousMinimum
} from '../base/schema';
import type { Droits } from '../comptes/droits';
import { preparerCommande } from '../commandes-stock/commandes-stock';
import { planifieDeLaCampagne } from '../planification/planification';
import { niveaux } from '../stock/stock';

const LIGNES_MAX = 2000;
const MOTIF_MAX = 300;

async function semainesMoyenne(ex: Executant, instant: Date) {
	const v = await lireReglage(ex, 'entrees.semaines_moyenne', instant);
	return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 12
		? v
		: SEMAINES_MOYENNE_DEFAUT;
}

// ——— Produits planifiables, produits et conversions (ENT-02) ———

type ProduitPlanifiableLu = {
	id: string;
	nom: string;
	unite: UnitePlanification;
	actif: boolean;
	referenceId: string | null;
	reference: string | null;
	parColis: number | null;
};

export async function referentiel(ex: Executant) {
	const pps = await ex
		.select({
			id: produitPlanifiable.id,
			nom: produitPlanifiable.nom,
			unite: produitPlanifiable.unitePlanification,
			actif: produitPlanifiable.actif,
			referenceId: produitPlanifiable.conditionnementReferenceId,
			reference: conditionnement.nom,
			poidsNetGrammes: conditionnement.poidsNetGrammes,
			unitesParColis: conditionnement.unitesParColis
		})
		.from(produitPlanifiable)
		.leftJoin(
			conditionnement,
			eq(conditionnement.id, produitPlanifiable.conditionnementReferenceId)
		)
		.orderBy(asc(produitPlanifiable.nom));
	const produits = await ex
		.select({
			id: produit.id,
			libelle: produit.libelle,
			actif: produit.actif,
			ppId: produit.produitPlanifiableId,
			conditionnementId: produit.conditionnementId,
			deboucheId: produit.deboucheId,
			poidsNetGrammes: conditionnement.poidsNetGrammes,
			unitesParColis: conditionnement.unitesParColis
		})
		.from(produit)
		.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
		.orderBy(asc(produit.libelle));
	const parPp = new Map<string, ProduitPlanifiableLu>(
		pps.map((p) => {
			const unite: UnitePlanification = p.unite;
			const parColis =
				p.referenceId === null
					? null
					: unite === 'colis'
						? 1
						: uniteParColis(unite, {
								poidsNetGrammes: p.poidsNetGrammes,
								unitesParColis: p.unitesParColis
							});
			return [
				p.id,
				{
					id: p.id,
					nom: p.nom,
					unite,
					actif: p.actif,
					referenceId: p.referenceId,
					reference: p.reference,
					parColis
				}
			];
		})
	);
	/** Facteur d'un colis du produit vers un colis de référence ; null : ne se convertit pas. */
	const facteur = new Map<string, number | null>();
	const ppDuProduit = new Map<string, string>();
	/** Quantité d'un colis du produit dans l'unité de son produit planifiable (RAP-05) ; null : ne se convertit pas. */
	const uniteDuProduit = new Map<string, number | null>();
	for (const pr of produits) {
		const pp = parPp.get(pr.ppId);
		ppDuProduit.set(pr.id, pr.ppId);
		uniteDuProduit.set(
			pr.id,
			!pp
				? null
				: pp.unite === 'colis'
					? pr.conditionnementId === pp.referenceId
						? 1
						: null
					: uniteParColis(pp.unite, {
							poidsNetGrammes: pr.poidsNetGrammes,
							unitesParColis: pr.unitesParColis
						})
		);
		if (!pp || pp.parColis === null) {
			facteur.set(pr.id, null);
			continue;
		}
		if (pr.conditionnementId === pp.referenceId) {
			facteur.set(pr.id, 1);
			continue;
		}
		facteur.set(
			pr.id,
			pp.unite === 'colis'
				? null
				: facteurVersReference(
						uniteParColis(pp.unite, {
							poidsNetGrammes: pr.poidsNetGrammes,
							unitesParColis: pr.unitesParColis
						}),
						pp.parColis
					)
		);
	}
	/** Produit de référence d'un produit planifiable (ENT-13) : actif, au conditionnement de référence. */
	const produitDeReference = (ppId: string) => {
		const pp = parPp.get(ppId);
		if (!pp?.referenceId) return null;
		const candidats = produits.filter(
			(p) => p.ppId === ppId && p.actif && p.conditionnementId === pp.referenceId
		);
		return candidats.find((p) => p.deboucheId === null) ?? candidats[0] ?? null;
	};
	return { parPp, facteur, ppDuProduit, uniteDuProduit, produitDeReference };
}

// ——— Lecture d'une semaine (ENT-04 à ENT-14) ———

const cle = (a: string, b: string) => `${a}|${b}`;
const ajouter = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
const dixieme = (n: number) => Math.round(n * 10) / 10;

export async function lireSemaine(ex: Executant, lundi: string, instant: Date) {
	if (!estUnJour(lundi) || !estUnLundi(lundi))
		throw new RegleNonRespectee('une semaine commence un lundi (« AAAA-MM-JJ »)');
	const n = await semainesMoyenne(ex, instant);
	const semaines = semainesPrecedentes(lundi, n);
	const jours = joursDeLaSemaine(lundi);
	const dimanche = jours[6];
	const ref = await referentiel(ex);

	const [ventes, derniere, offres, lotsStock, entres, commandes, fermes] = await Promise.all([
		ex.select().from(venteSemaine).where(inArray(venteSemaine.semaine, semaines)),
		ex.select({ a: max(venteSemaine.aJourAu) }).from(venteSemaine),
		ex
			.select({
				fermeId: offre.fermeId,
				produitId: ligneOffre.produitId,
				quantite: ligneOffre.quantite
			})
			.from(ligneOffre)
			.innerJoin(offre, eq(offre.id, ligneOffre.offreId))
			.innerJoin(dateVente, eq(dateVente.id, offre.dateVenteId))
			.where(
				and(
					between(dateVente.jour, lundi, dimanche),
					inArray(offre.etat, ['envoyee', 'validee']),
					isNull(ligneOffre.refuseeLe)
				)
			),
		ex
			.select({ id: lot.id, produitId: lot.produitId, typeStock: lot.typeStock })
			.from(lot)
			.where(inArray(lot.typeStock, ['courte_duree', 'achat_revente', 'longue_conservation'])),
		ex
			.select({ fermeId: lot.fermeId, produitId: lot.produitId, quantite: lot.quantiteInitiale })
			.from(lot)
			.where(
				and(
					between(lot.entreLe, lundi, dimanche),
					inArray(lot.typeStock, ['courte_duree', 'achat_revente', 'longue_conservation'])
				)
			),
		ex
			.select({
				commandeId: commandeStock.id,
				fermeId: ligneCommandeStock.fermeId,
				produitId: ligneCommandeStock.produitId,
				colis: ligneCommandeStock.colis
			})
			.from(ligneCommandeStock)
			.innerJoin(commandeStock, eq(commandeStock.id, ligneCommandeStock.commandeId))
			.where(
				and(
					eq(commandeStock.etat, 'envoyee'),
					between(commandeStock.jourLivraison, lundi, dimanche)
				)
			),
		ex
			.select({
				id: ferme.id,
				nom: ferme.nomCourt,
				etat: ferme.etat,
				minimum: ferme.minimumLivraisonColis
			})
			.from(ferme)
			.orderBy(asc(ferme.nomCourt))
	]);
	const reponses = commandes.length
		? await ex
				.select()
				.from(reponseCommandeStock)
				.where(
					inArray(reponseCommandeStock.commandeId, [...new Set(commandes.map((c) => c.commandeId))])
				)
		: [];
	const niveauDe = await niveaux(
		ex,
		lotsStock.map((l) => l.id),
		instant
	);
	const annees = [...new Set(jours.map(anneeDeCampagne))];
	const plans = new Map(
		await Promise.all(annees.map(async (a) => [a, await planifieDeLaCampagne(ex, a)] as const))
	);

	// Agrégats par produit planifiable (et par ferme), en colis de référence.
	const offert = new Map<string, number>();
	const nonConvertis = new Map<string, number>();
	const fermesAvecOffre = new Set<string>();
	for (const o of offres) {
		const pp = ref.ppDuProduit.get(o.produitId);
		if (!pp) continue;
		fermesAvecOffre.add(o.fermeId);
		const f = ref.facteur.get(o.produitId);
		if (f === null || f === undefined) ajouter(nonConvertis, pp, 1);
		else ajouter(offert, cle(pp, o.fermeId), o.quantite * f);
	}
	const stock = new Map<string, number>();
	const longue = new Map<string, number>();
	for (const l of lotsStock) {
		const pp = ref.ppDuProduit.get(l.produitId);
		const f = ref.facteur.get(l.produitId);
		const niveau = niveauDe.get(l.id) ?? 0;
		if (!pp || !niveau) continue;
		if (f === null || f === undefined) {
			ajouter(nonConvertis, pp, 1);
			continue;
		}
		ajouter(l.typeStock === 'longue_conservation' ? longue : stock, pp, niveau * f);
	}
	const entre = new Map<string, number>();
	for (const e of entres) {
		const pp = ref.ppDuProduit.get(e.produitId);
		const f = ref.facteur.get(e.produitId);
		if (pp && f) ajouter(entre, cle(pp, e.fermeId), e.quantite * f);
	}
	const demande = new Map<string, number>();
	const promis = new Map<string, number>();
	const reduit = new Set<string>();
	for (const c of commandes) {
		const pp = ref.ppDuProduit.get(c.produitId);
		const f = ref.facteur.get(c.produitId);
		if (!pp || !f) continue;
		const r = reponses.find((x) => x.commandeId === c.commandeId && x.fermeId === c.fermeId);
		let effectif = c.colis;
		if (r?.reponse === 'non') effectif = 0;
		if (r?.reponse === 'partie')
			effectif = r.promis?.find((x) => x.produit_id === c.produitId)?.promis ?? c.colis;
		if (effectif < c.colis) reduit.add(cle(pp, c.fermeId));
		ajouter(demande, cle(pp, c.fermeId), c.colis * f);
		ajouter(promis, cle(pp, c.fermeId), effectif * f);
	}
	const sansDispo = new Map<string, Date>();
	for (const p of plans.values())
		for (const a of p?.sansDisponibilite ?? [])
			sansDispo.set(cle(a.produit_planifiable_id, a.ferme_id), a.envoye_le);
	const planifieDe = (ppId: string, fermeId: string, parColis: number) => {
		const parCampagne = new Map<number, number[]>();
		for (const [annee, p] of plans) {
			const q = p?.parFerme.get(cle(fermeId, ppId));
			if (q) parCampagne.set(annee, q);
		}
		if (parCampagne.size === 0) return 0;
		return Math.round(planifieDeLaSemaine(lundi, parCampagne) / parColis);
	};

	const sansReference: { produit_planifiable_id: string; produit: string }[] = [];
	const aDesDonnees = (ppId: string) =>
		[offert, entre, demande].some((m) => [...m.keys()].some((k) => k.startsWith(`${ppId}|`))) ||
		stock.has(ppId) ||
		longue.has(ppId) ||
		nonConvertis.has(ppId) ||
		ventes.some((v) => v.produitPlanifiableId === ppId);
	const produits = [...ref.parPp.values()].flatMap((pp) => {
		const fermesPlanifiees = fermes.filter(
			(f) => pp.parColis && planifieDe(pp.id, f.id, pp.parColis)
		);
		if (pp.parColis === null) {
			const actif = fermes.some((f) =>
				[...plans.values()].some((p) => p?.parFerme.has(cle(f.id, pp.id)))
			);
			if (pp.actif && (aDesDonnees(pp.id) || actif))
				sansReference.push({ produit_planifiable_id: pp.id, produit: pp.nom });
			return [];
		}
		if (!aDesDonnees(pp.id) && fermesPlanifiees.length === 0) return [];
		const lignesVentes = semaines.map((s) => {
			const v = ventes.find((x) => x.produitPlanifiableId === pp.id && x.semaine === s);
			return {
				semaine: s,
				colis: v?.colis ?? null,
				a_jour_au: v?.aJourAu ?? null,
				incomplete: v ? ventesIncompletes(v.aJourAu, s) : false
			};
		});
		const prevues = ventesPrevues(lignesVentes.map((v) => v.colis));
		const lignes = fermes
			.map((f) => {
				const k = cle(pp.id, f.id);
				const planifie = planifieDe(pp.id, f.id, pp.parColis!);
				const of = dixieme(offert.get(k) ?? 0);
				const dem = dixieme(demande.get(k) ?? 0);
				const pro = dixieme(promis.get(k) ?? 0);
				const en = dixieme(entre.get(k) ?? 0);
				const sans = sansDispo.get(k) ?? null;
				const aReduit = reduit.has(k);
				const reste =
					f.etat === 'active' && !sans && !aReduit
						? Math.max(0, Math.floor(planifie - of - pro + 1e-9))
						: 0;
				return {
					ferme_id: f.id,
					ferme: f.nom,
					ferme_active: f.etat === 'active',
					planifie,
					offert: of,
					ecart: dixieme(of - planifie),
					commande_demande: dem,
					commande_promis: pro,
					entre: en,
					minimum: f.minimum,
					sans_disponibilite_depuis: sans,
					a_deja_reduit: aReduit,
					reste,
					propose: 0
				};
			})
			.filter(
				(l) =>
					l.planifie || l.offert || l.commande_demande || l.entre || l.sans_disponibilite_depuis
			);
		const totalOffert = dixieme(lignes.reduce((s, l) => s + l.offert, 0));
		const totalCommande = dixieme(lignes.reduce((s, l) => s + l.commande_promis, 0));
		const enStock = dixieme(stock.get(pp.id) ?? 0);
		const besoin =
			prevues === null
				? 0
				: Math.max(0, Math.ceil(prevues - totalOffert - enStock - totalCommande - 1e-9));
		const parts =
			prevues === null
				? lignes.map(() => 0)
				: partager(
						besoin,
						lignes.map((l) => l.reste)
					);
		lignes.forEach((l, i) => (l.propose = parts[i]));
		const capacite = lignes.reduce((s, l) => s + l.reste, 0);
		const manque = prevues === null ? 0 : Math.max(0, besoin - capacite);
		const etat = etatDuProduit({ prevues, besoin, manque });
		const pr = ref.produitDeReference(pp.id);
		return [
			{
				produit_planifiable_id: pp.id,
				produit: pp.nom,
				unite: pp.unite,
				conditionnement_reference: pp.reference,
				unite_par_colis: pp.parColis,
				produit_reference: pr ? { id: pr.id, libelle: pr.libelle } : null,
				ventes: lignesVentes,
				prevues,
				offres: totalOffert,
				stock: enStock,
				longue_conservation: dixieme(longue.get(pp.id) ?? 0),
				commande: totalCommande,
				besoin,
				capacite,
				a_faire_entrer: parts.reduce((s, v) => s + v, 0),
				manque,
				etat,
				etat_texte: texteEtat({ etat, besoin, manque }),
				non_convertis: nonConvertis.get(pp.id) ?? 0,
				fermes: lignes.map((l) => ({
					...l,
					signaux: [
						...(l.sans_disponibilite_depuis ? ['sans_disponibilite'] : []),
						...(l.a_deja_reduit ? ['a_deja_reduit'] : []),
						...(!l.ferme_active ? ['ferme_inactive'] : []),
						...(l.planifie > 0 && l.offert === 0 && !l.sans_disponibilite_depuis
							? ['planifiee_sans_offre']
							: []),
						...(l.offert > 0 && l.offert < l.planifie ? ['offre_sous_planifie'] : [])
					]
				}))
			}
		];
	});
	// Par ferme (ENT-11, ENT-12).
	const parFerme = fermes
		.map((f) => {
			const total = produits.reduce(
				(s, p) => s + (p.fermes.find((x) => x.ferme_id === f.id)?.propose ?? 0),
				0
			);
			const planifiee = produits.some((p) =>
				p.fermes.some((x) => x.ferme_id === f.id && x.planifie > 0 && !x.sans_disponibilite_depuis)
			);
			return {
				ferme_id: f.id,
				ferme: f.nom,
				minimum: f.minimum,
				total_propose: total,
				sous_minimum: f.minimum !== null && total > 0 && total < f.minimum,
				planifiee_sans_offre: f.etat === 'active' && planifiee && !fermesAvecOffre.has(f.id)
			};
		})
		.filter((f) => f.total_propose > 0 || f.planifiee_sans_offre);
	return {
		semaine: lundi,
		semaines_ventes: semaines,
		semaines_moyenne: n,
		ventes_a_jour_au: derniere[0]?.a ?? null,
		produits,
		sans_reference: sansReference,
		fermes: parFerme,
		compteurs: {
			a_faire_entrer: produits.filter((p) => p.besoin > 0).length,
			risques: produits.filter((p) => p.manque > 0).length,
			planifiees_sans_offre: parFerme.filter((f) => f.planifiee_sans_offre).length,
			sous_minimum: parFerme.filter((f) => f.sous_minimum).length
		}
	};
}
export type SemaineLue = Awaited<ReturnType<typeof lireSemaine>>;

// ——— Ventes (ENT-03) ———

export interface LigneVentes {
	produit_planifiable_id?: string;
	produit?: string;
	semaine: string;
	colis: number;
}

const normaliser = (s: string) => s.trim().toLocaleLowerCase('fr');

export async function enregistrerVentes(
	ex: Executant,
	contexte: ContexteEcriture,
	p: { aJourAu: Date; lignes: LigneVentes[] },
	instant: Date
) {
	if (p.lignes.length === 0) throw new RegleNonRespectee('aucune ligne de ventes');
	if (p.lignes.length > LIGNES_MAX) throw new RegleNonRespectee(`${LIGNES_MAX} lignes au plus`);
	if (p.aJourAu.getTime() > instant.getTime() + 5 * 60_000)
		throw new RegleNonRespectee('« à jour au » ne peut pas être dans le futur');
	const { parPp } = await referentiel(ex);
	const erreurs: string[] = [];
	const vues = new Set<string>();
	const valides: { pp: ProduitPlanifiableLu; semaine: string; colis: number }[] = [];
	p.lignes.forEach((l, i) => {
		const debut = `ligne ${i + 1}`;
		const pp = l.produit_planifiable_id
			? parPp.get(l.produit_planifiable_id)
			: [...parPp.values()].find((x) => normaliser(x.nom) === normaliser(l.produit ?? ''));
		if (!pp)
			erreurs.push(
				`${debut} : produit planifiable inconnu${l.produit ? ` (« ${l.produit.trim()} »)` : ''}`
			);
		else if (pp.parColis === null)
			erreurs.push(`${debut} : « ${pp.nom} » n’a pas de conditionnement de référence`);
		if (!estUnJour(l.semaine) || !estUnLundi(l.semaine))
			erreurs.push(`${debut} : une semaine commence un lundi (« AAAA-MM-JJ »)`);
		if (!Number.isInteger(l.colis) || l.colis < 0 || l.colis > COLIS_VENTE_MAX)
			erreurs.push(`${debut} : nombre de colis de 0 à ${COLIS_VENTE_MAX.toLocaleString('fr-FR')}`);
		if (pp) {
			const k = cle(pp.id, l.semaine);
			if (vues.has(k))
				erreurs.push(`${debut} : « ${pp.nom} », semaine du ${l.semaine}, déjà donnée plus haut`);
			vues.add(k);
			valides.push({ pp, semaine: l.semaine, colis: l.colis });
		}
	});
	if (erreurs.length) throw new RegleNonRespectee(erreurs.join(' ; '));
	const auteur = auteurId(contexte);
	let enregistrees = 0;
	let inchangees = 0;
	for (const v of valides) {
		const [avant] = await ex
			.select()
			.from(venteSemaine)
			.where(
				and(eq(venteSemaine.produitPlanifiableId, v.pp.id), eq(venteSemaine.semaine, v.semaine))
			)
			.for('update');
		const vue = (x: { colis: number; aJourAu: Date }) => ({
			produit_planifiable_id: v.pp.id,
			semaine: v.semaine,
			colis: x.colis,
			a_jour_au: x.aJourAu
		});
		if (avant) {
			if (avant.colis === v.colis && avant.aJourAu.getTime() === p.aJourAu.getTime()) {
				inchangees++;
				continue;
			}
			const [apres] = await ex
				.update(venteSemaine)
				.set({
					colis: v.colis,
					aJourAu: p.aJourAu,
					modifieLe: instant,
					modifiePar: auteur,
					version: avant.version + 1
				})
				.where(eq(venteSemaine.id, avant.id))
				.returning();
			await tracer(ex, contexte, {
				objetType: 'vente_semaine',
				objetId: avant.id,
				action: 'modification',
				avant: vue(avant),
				apres: vue(apres)
			});
		} else {
			const [cree] = await ex
				.insert(venteSemaine)
				.values({
					produitPlanifiableId: v.pp.id,
					semaine: v.semaine,
					colis: v.colis,
					aJourAu: p.aJourAu,
					creeLe: instant,
					creePar: auteur,
					modifieLe: instant,
					modifiePar: auteur
				})
				.returning();
			await tracer(ex, contexte, {
				objetType: 'vente_semaine',
				objetId: cree.id,
				action: 'creation',
				apres: vue(cree)
			});
		}
		enregistrees++;
	}
	return { enregistrees, inchangees, a_jour_au: p.aJourAu };
}

// ——— Préparer la commande de stock (ENT-12, ENT-13) ———

export interface LigneProposee {
	ferme_id: string;
	produit_planifiable_id: string;
	colis: number;
}

export async function preparer(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	p: {
		jourLivraison: string;
		lignes: LigneProposee[];
		motifs: { ferme_id: string; motif: string }[];
	},
	instant: Date
) {
	const { parPp, produitDeReference } = await referentiel(ex);
	const fermes = await ex
		.select({ id: ferme.id, nom: ferme.nomCourt, minimum: ferme.minimumLivraisonColis })
		.from(ferme);
	const erreurs: string[] = [];
	const vues = new Set<string>();
	const lignes: { fermeId: string; produitId: string; colis: number }[] = [];
	p.lignes.forEach((l, i) => {
		const debut = `ligne ${i + 1}`;
		if (!Number.isInteger(l.colis) || l.colis < 0 || l.colis > 10_000) {
			erreurs.push(`${debut} : de 0 à 10 000 colis`);
			return;
		}
		if (l.colis === 0) return;
		const pp = parPp.get(l.produit_planifiable_id);
		if (!pp) {
			erreurs.push(`${debut} : produit planifiable introuvable`);
			return;
		}
		if (pp.parColis === null) {
			erreurs.push(`« ${pp.nom} » n’a pas de conditionnement de référence`);
			return;
		}
		const pr = produitDeReference(pp.id);
		if (!pr) {
			erreurs.push(`« ${pp.nom} » n’a aucun produit actif au conditionnement de référence`);
			return;
		}
		const k = cle(l.ferme_id, pp.id);
		if (vues.has(k)) {
			erreurs.push(`${debut} : « ${pp.nom} » est déjà demandé à cette ferme`);
			return;
		}
		vues.add(k);
		lignes.push({ fermeId: l.ferme_id, produitId: pr.id, colis: l.colis });
	});
	if (erreurs.length) throw new RegleNonRespectee(erreurs.join(' ; '));
	if (lignes.length === 0)
		throw new RegleNonRespectee('rien à faire entrer : toutes les quantités sont à 0');
	const sousMinimum: SousMinimum[] = [];
	const totaux = new Map<string, number>();
	for (const l of lignes) ajouter(totaux, l.fermeId, l.colis);
	for (const [fermeId, total] of totaux) {
		const f = fermes.find((x) => x.id === fermeId);
		if (!f?.minimum || total >= f.minimum) continue;
		const motif = p.motifs.find((m) => m.ferme_id === fermeId)?.motif.trim() ?? '';
		if (!motif)
			erreurs.push(
				`${f.nom} : ${total} colis, sous son minimum de ${f.minimum} : donnez un motif pour la garder, ou passez-la à 0`
			);
		else if (motif.length > MOTIF_MAX)
			erreurs.push(`${f.nom} : motif de ${MOTIF_MAX} caractères au plus`);
		else sousMinimum.push({ ferme_id: fermeId, total, minimum: f.minimum, motif });
	}
	if (erreurs.length) throw new RegleNonRespectee(erreurs.join(' ; '));
	return preparerCommande(
		ex,
		contexte,
		droits,
		{ jourLivraison: p.jourLivraison, lignes, sousMinimum },
		instant
	);
}

// ——— « Ma journée » (ENT-11) ———

export async function aVoirPourLaCoordination(ex: Executant, instant: Date) {
	const s = await lireSemaine(ex, lundiDe(jourDeParis(instant)), instant);
	return {
		semaine: s.semaine,
		a_faire_entrer: s.compteurs.a_faire_entrer,
		risques: s.compteurs.risques
	};
}
