// Écriture de la reprise de Zandoly dans un Cageot d'essai (lot 13.3 ; REP-05 à REP-12, D-133).
// Les référentiels passent par les mêmes fonctions que les actions de l'API (mêmes refus, même historique),
// au nom du système ; les copies en lecture sont écrites en bloc. Tout se fait dans une seule transaction :
// une erreur imprévue n'écrit rien. Puis tout est relu et comparé aux totaux attendus.
import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm';
import type { Base, Executant } from '../base/connexion';
import { SYSTEME } from '../base/contexte';
import { tracer } from '../base/historique';
import { Doublon, RegleNonRespectee } from '../base/objets';
import {
	campagnePlanification,
	conditionnement,
	debouche,
	emballage,
	famille,
	ferme,
	produit,
	produitPlanifiable,
	site,
	zone
} from '../base/schema';
import { creerFerme } from '../referentiels/fermes';
import {
	conditionnements as fichesConditionnements,
	debouches as fichesDebouches,
	emballages as fichesEmballages,
	familles as fichesFamilles,
	produits as fichesProduits,
	produitsPlanifiables as fichesPlanifiables
} from '../referentiels/produits';
import { sites as fichesSites, zones as fichesZones } from '../referentiels/sites';
import { creerCampagne } from '../planification/planification';
import {
	A_PRECISER,
	calculerTotaux,
	SANS_CAISSE,
	type Existant,
	type PlanReprise
} from '../../reprise/simulation';
import { comparerTotaux, type Rapport, type Verdict } from '../../reprise/rapport';
import {
	repriseLancement,
	repriseOffre,
	repriseOffreLigne,
	reprisePeriode,
	reprisePlanification,
	repriseStockLong,
	repriseVenteMois
} from './schema';

/** REP-05 : la répétition n'écrit que dans une base d'essai. */
export function baseDEssai(adresse: string) {
	const nom = new URL(adresse).pathname.replace(/^\//, '');
	return /essai|reprise/.test(nom);
}

const cle = (t: string) => t.trim().toLowerCase();

export async function lireExistant(ex: Executant): Promise<Existant> {
	const [f, d, z, e, fe, pp, c, p, ca] = await Promise.all([
		ex.select({ nom: famille.nom }).from(famille),
		ex.select({ code: debouche.code, nom: debouche.nom }).from(debouche),
		ex
			.select({ site: site.nom, nom: zone.nom })
			.from(zone)
			.innerJoin(site, eq(site.id, zone.siteId)),
		ex.select({ code: emballage.code }).from(emballage),
		ex.select({ ref: ferme.refZandoly, nomCourt: ferme.nomCourt }).from(ferme),
		ex
			.select({
				ref: produitPlanifiable.refZandoly,
				nom: produitPlanifiable.nom,
				actif: produitPlanifiable.actif
			})
			.from(produitPlanifiable),
		ex.select({ nom: conditionnement.nom }).from(conditionnement),
		ex.select({ ref: produit.refZandoly }).from(produit),
		ex.select({ annee: campagnePlanification.annee }).from(campagnePlanification)
	]);
	return {
		familles: f.map((x) => x.nom),
		debouches: d,
		zones: z,
		emballages: e.map((x) => x.code),
		fermes: fe,
		planifiables: pp,
		conditionnements: c.map((x) => x.nom),
		produits: p,
		campagnes: ca.map((x) => x.annee)
	};
}

type Difference = Rapport['differences'][number];

/** Insère par paquets, sans rien changer à une ligne déjà reprise (même référence). */
async function inserer<T>(ecrire: (paquet: T[]) => Promise<unknown>, lignes: T[]) {
	for (let i = 0; i < lignes.length; i += 1000) await ecrire(lignes.slice(i, i + 1000));
}

/**
 * Écrit le plan dans la base (déjà vérifiée comme base d'essai par l'appelant) et rend le rapport,
 * avec les totaux relus. Le plan vient de `simuler` sur l'état actuel de la base (lireExistant).
 */
export async function ecrireReprise(
	db: Base,
	plan: PlanReprise,
	empreinte: string,
	debut = new Date()
): Promise<Rapport> {
	const ctx = SYSTEME;
	const creations: Record<string, number> = {};
	const compter = (quoi: string) => (creations[quoi] = (creations[quoi] ?? 0) + 1);
	const refus: PlanReprise['cas'] = [];
	const differences: Difference[] = [];

	/** Une création refusée par Le Cageot devient un cas, sans arrêter la reprise. */
	async function essayer<T>(
		objet: PlanReprise['cas'][number]['objet'],
		ref: string,
		faire: () => Promise<T>
	) {
		try {
			return await faire();
		} catch (e) {
			if (e instanceof Doublon || e instanceof RegleNonRespectee) {
				refus.push({ objet, ref, motif: `refusé par Le Cageot : ${e.message}` });
				return null;
			}
			throw e;
		}
	}

	return db.transaction(async (tx) => {
		const [lancement] = await tx
			.insert(repriseLancement)
			.values({ debut, fin: debut, mode: 'ecriture', empreinte, verdict: 'en cours', bilan: {} })
			.returning({ id: repriseLancement.id });

		// Référentiels, dans l'ordre du plan de reprise (§ 3).
		const idFamille = new Map((await tx.select().from(famille)).map((f) => [cle(f.nom), f.id]));
		for (const [i, f] of plan.familles.entries()) {
			if (idFamille.has(cle(f.nom))) continue;
			const c = await essayer('produit', f.nom, () =>
				fichesFamilles.creer(tx, ctx, { nom: f.nom, ordre: i + 1 })
			);
			if (c) {
				idFamille.set(cle(f.nom), c.id);
				compter('familles');
			}
		}
		const idDebouche = new Map((await tx.select().from(debouche)).map((d) => [d.code, d.id]));
		for (const [i, d] of plan.debouches.entries()) {
			if (idDebouche.has(d.code)) continue;
			const c = await essayer('debouche', d.libelle, () =>
				fichesDebouches.creer(tx, ctx, { code: d.code, nom: d.nom, ordre: i + 1 })
			);
			if (c) {
				idDebouche.set(d.code, c.id);
				compter('debouches');
			}
		}
		const idEmballage = new Map((await tx.select().from(emballage)).map((e) => [e.code, e.id]));
		for (const e of plan.emballages) {
			if (idEmballage.has(e.code)) continue;
			const c = await essayer('produit', e.code, () =>
				fichesEmballages.creer(tx, ctx, { code: e.code, nom: e.nom })
			);
			if (c) {
				idEmballage.set(e.code, c.id);
				compter('emballages');
			}
		}
		const idSite = new Map((await tx.select().from(site)).map((s) => [cle(s.nom), s.id]));
		const idZone = new Map(
			(
				await tx
					.select({ id: zone.id, nom: zone.nom, site: site.nom })
					.from(zone)
					.innerJoin(site, eq(site.id, zone.siteId))
			).map((z) => [`${cle(z.site)}/${cle(z.nom)}`, z.id])
		);
		for (const z of plan.zones) {
			let siteId = idSite.get(cle(z.site));
			if (!siteId) {
				const c = await essayer('entrepot', z.entrepot, () =>
					fichesSites.creer(tx, ctx, { nom: z.site })
				);
				if (!c) continue;
				siteId = c.id;
				idSite.set(cle(z.site), siteId);
				compter('sites');
			}
			const k = `${cle(z.site)}/${cle(z.zone)}`;
			if (idZone.has(k)) continue;
			const sid = siteId;
			const c = await essayer('entrepot', z.entrepot, () =>
				fichesZones.creer(tx, ctx, { siteId: sid, nom: z.zone })
			);
			if (c) {
				idZone.set(k, c.id);
				compter('zones');
			}
		}
		const zoneDe = (texte: string | null) => {
			if (!texte) return null;
			const [s, z] = texte.split('/').map((x) => x.trim());
			return idZone.get(`${cle(s)}/${cle(z)}`) ?? null;
		};

		const fermesLues = await tx.select().from(ferme).where(isNotNull(ferme.refZandoly));
		const idFerme = new Map(fermesLues.map((f) => [f.refZandoly!, f.id]));
		for (const f of plan.fermes) {
			const deja = fermesLues.find((x) => x.refZandoly === f.ref);
			if (deja) {
				if (deja.nom !== f.nom)
					differences.push({
						objet: 'ferme',
						ref: f.ref,
						champ: 'nom',
						avant: deja.nom,
						source: f.nom
					});
				continue;
			}
			const c = await essayer('fournisseur', f.ref, () =>
				creerFerme(tx, ctx, { nom: f.nom, nomCourt: f.nomCourt, refZandoly: f.ref })
			);
			if (c) {
				idFerme.set(f.ref, c.id);
				compter('fermes');
			}
		}

		const ppLus = await tx
			.select()
			.from(produitPlanifiable)
			.where(isNotNull(produitPlanifiable.refZandoly));
		const idPlanifiable = new Map(ppLus.map((p) => [p.refZandoly!, p.id]));
		for (const p of plan.planifiables) {
			const deja = ppLus.find((x) => x.refZandoly === p.ref);
			if (deja) {
				if (deja.nom !== p.nom)
					differences.push({
						objet: 'produit_planifiable',
						ref: p.ref,
						champ: 'nom',
						avant: deja.nom,
						source: p.nom
					});
				if (deja.actif !== p.actif)
					differences.push({
						objet: 'produit_planifiable',
						ref: p.ref,
						champ: 'actif',
						avant: deja.actif,
						source: p.actif
					});
				continue;
			}
			const familleId = idFamille.get(cle(p.famille));
			if (!familleId) {
				refus.push({ objet: 'produit', ref: p.ref, motif: `famille non créée « ${p.famille} »` });
				continue;
			}
			const c = await essayer('produit', p.ref, () =>
				fichesPlanifiables.creer(tx, ctx, {
					nom: p.nom,
					familleId,
					unitePlanification: p.unite,
					actif: p.actif,
					refZandoly: p.ref
				})
			);
			if (c) {
				idPlanifiable.set(p.ref, c.id);
				compter('produits_planifiables');
			}
		}

		const idConditionnement = new Map(
			(await tx.select().from(conditionnement)).map((c) => [cle(c.nom), c.id])
		);
		for (const c of plan.conditionnements) {
			if (idConditionnement.has(cle(c.nom))) continue;
			const cree = await essayer('produit', c.nom, () =>
				fichesConditionnements.creer(tx, ctx, {
					nom: c.nom,
					unitesParColis: c.unitesParColis,
					poidsNetGrammes: c.poidsNetGrammes
				})
			);
			if (cree) {
				idConditionnement.set(cle(c.nom), cree.id);
				compter('conditionnements');
			}
		}

		const produitsLus = await tx.select().from(produit).where(isNotNull(produit.refZandoly));
		const idProduit = new Map(produitsLus.map((p) => [p.refZandoly!, p.id]));
		for (const p of plan.produits) {
			const deja = produitsLus.find((x) => x.refZandoly === p.ref);
			if (deja) {
				if (deja.libelle !== p.libelle)
					differences.push({
						objet: 'produit',
						ref: p.ref,
						champ: 'libellé',
						avant: deja.libelle,
						source: p.libelle
					});
				if (deja.actif !== p.actif)
					differences.push({
						objet: 'produit',
						ref: p.ref,
						champ: 'actif',
						avant: deja.actif,
						source: p.actif
					});
				continue;
			}
			const planifiableId = idPlanifiable.get(p.planifiable);
			const conditionnementId = idConditionnement.get(cle(p.conditionnement));
			if (!planifiableId || !conditionnementId || (p.debouche && !idDebouche.has(p.debouche))) {
				refus.push({
					objet: 'produit',
					ref: p.ref,
					motif: 'produit planifiable, conditionnement ou débouché réservé non créé'
				});
				continue;
			}
			const emballageId =
				p.caisse === A_PRECISER || p.caisse === SANS_CAISSE
					? null
					: (idEmballage.get(p.caisse) ?? null);
			const c = await essayer('produit', p.ref, () =>
				fichesProduits.creer(tx, ctx, {
					produitPlanifiableId: planifiableId,
					conditionnementId,
					deboucheId: p.debouche ? (idDebouche.get(p.debouche) ?? null) : null,
					libelle: p.libelle,
					uniteStock: p.uniteStock,
					poidsColisGrammes: p.poidsColisGrammes,
					emballageId,
					caisseAPreciser: p.caisse === A_PRECISER || (p.caisse !== SANS_CAISSE && !emballageId),
					actif: p.actif,
					refZandoly: p.ref
				})
			);
			if (c) {
				idProduit.set(p.ref, c.id);
				compter('produits');
			}
		}

		const campagnesLues = new Set(
			(await tx.select().from(campagnePlanification)).map((c) => c.annee)
		);
		for (const c of plan.campagnes) {
			if (campagnesLues.has(c.annee)) continue;
			const cree = await essayer('planification', c.ref, () =>
				creerCampagne(tx, ctx, c.annee, debut)
			);
			if (cree) {
				campagnesLues.add(c.annee);
				compter('campagnes');
			}
		}

		// Copies en lecture (§ 19.3) : une ligne déjà reprise n'est jamais réécrite (REP-10).
		const signatures = <R>(lignes: R[], signer: (r: R) => [string, string]) =>
			new Map(lignes.map(signer));
		const planifsLues = signatures(await tx.select().from(reprisePlanification), (r) => [
			r.refZandoly,
			`${r.annee}|${r.quantiteTotaleMilliemes}|${r.saisie}`
		]);
		const aEcrire = plan.planifications.filter((p) => {
			const avant = planifsLues.get(p.ref);
			const source = `${p.annee}|${p.totalMilliemes}|${p.saisie}`;
			if (avant !== undefined && avant !== source)
				differences.push({
					objet: 'planification',
					ref: p.ref,
					champ: 'campagne, quantité, saisie',
					avant,
					source
				});
			return avant === undefined && idFerme.has(p.ferme) && idPlanifiable.has(p.planifiable);
		});
		await inserer(
			(paquet) =>
				tx.insert(reprisePlanification).values(
					paquet.map((p) => ({
						refZandoly: p.ref,
						annee: p.annee,
						fermeId: idFerme.get(p.ferme)!,
						produitPlanifiableId: idPlanifiable.get(p.planifiable)!,
						deboucheId: p.debouche ? (idDebouche.get(p.debouche) ?? null) : null,
						unite: p.unite,
						saisie: p.saisie,
						quantiteTotaleMilliemes: p.totalMilliemes,
						lancementId: lancement.id
					}))
				),
			aEcrire
		);
		creations.planifications = aEcrire.length;
		const idPlanification = new Map(
			(
				await tx
					.select({ id: reprisePlanification.id, ref: reprisePlanification.refZandoly })
					.from(reprisePlanification)
			).map((r) => [r.ref, r.id])
		);
		const nouvellesPeriodes = aEcrire.flatMap((p) =>
			p.periodes.map((q) => ({ ...q, planification: p.ref }))
		);
		await inserer(
			(paquet) =>
				tx
					.insert(reprisePeriode)
					.values(
						paquet.map((q) => ({
							refZandoly: q.ref,
							planificationId: idPlanification.get(q.planification)!,
							periode: q.periode,
							date: q.date,
							quantiteMilliemes: q.quantiteMilliemes
						}))
					)
					.onConflictDoNothing(),
			nouvellesPeriodes
		);

		const offresLues = signatures(await tx.select().from(repriseOffre), (r) => [
			r.refZandoly,
			`${r.dateLivraison}|${r.etat}`
		]);
		const offresAEcrire = plan.offres.filter((o) => {
			const avant = offresLues.get(o.ref);
			const source = `${o.date}|${o.etat}`;
			if (avant !== undefined && avant !== source)
				differences.push({ objet: 'offre', ref: o.ref, champ: 'date, état', avant, source });
			return avant === undefined && idFerme.has(o.ferme) && idDebouche.has(o.debouche);
		});
		await inserer(
			(paquet) =>
				tx.insert(repriseOffre).values(
					paquet.map((o) => ({
						refZandoly: o.ref,
						fermeId: idFerme.get(o.ferme)!,
						dateLivraison: o.date,
						deboucheId: idDebouche.get(o.debouche)!,
						etat: o.etat,
						amendeRef: o.amende,
						lancementId: lancement.id
					}))
				),
			offresAEcrire
		);
		creations.offres = offresAEcrire.length;
		const idOffre = new Map(
			(
				await tx.select({ id: repriseOffre.id, ref: repriseOffre.refZandoly }).from(repriseOffre)
			).map((r) => [r.ref, r.id])
		);
		const lignesLues = signatures(await tx.select().from(repriseOffreLigne), (r) => [
			r.refZandoly,
			String(r.quantiteMilliemes)
		]);
		const lignesAEcrire = plan.lignesOffre.filter((l) => {
			const avant = lignesLues.get(l.ref);
			if (avant !== undefined && avant !== String(l.quantiteMilliemes)) {
				differences.push({
					objet: 'ligne_offre',
					ref: l.ref,
					champ: 'quantité',
					avant,
					source: l.quantiteMilliemes
				});
			}
			return avant === undefined && idOffre.has(l.offre);
		});
		await inserer(
			(paquet) =>
				tx.insert(repriseOffreLigne).values(
					paquet.map((l) => ({
						refZandoly: l.ref,
						offreId: idOffre.get(l.offre)!,
						produitId: idProduit.get(l.produit) ?? null,
						produitRef: l.produit,
						quantiteMilliemes: l.quantiteMilliemes,
						unite: l.unite,
						facteurMilliemes: l.facteurMilliemes
					}))
				),
			lignesAEcrire
		);
		creations.lignes_offre = lignesAEcrire.length;

		const stocksLus = signatures(await tx.select().from(repriseStockLong), (r) => [
			r.refZandoly,
			`${r.initialeMilliemes}|${r.sortiesMilliemes}|${r.restanteMilliemes}`
		]);
		const stocksAEcrire = plan.stocks.filter((s) => {
			const avant = stocksLus.get(s.ref);
			const source = `${s.initialeMilliemes}|${s.sortiesMilliemes}|${s.restanteMilliemes}`;
			if (avant !== undefined && avant !== source)
				differences.push({ objet: 'stock_long', ref: s.ref, champ: 'quantités', avant, source });
			return avant === undefined && idFerme.has(s.ferme);
		});
		await inserer(
			(paquet) =>
				tx.insert(repriseStockLong).values(
					paquet.map((s) => ({
						refZandoly: s.ref,
						fermeId: idFerme.get(s.ferme)!,
						produitRef: s.produit,
						annee: s.annee,
						date: s.date,
						zoneId: zoneDe(s.zone),
						initialeMilliemes: s.initialeMilliemes,
						sortiesMilliemes: s.sortiesMilliemes,
						nombreSorties: s.nombreSorties,
						restanteMilliemes: s.restanteMilliemes,
						ecart: s.ecart,
						explication: s.explication,
						lancementId: lancement.id
					}))
				),
			stocksAEcrire
		);
		creations.stocks_longue_conservation = stocksAEcrire.length;

		const cleVente = (f: string, p: string, m: string, t: string) =>
			`${f}|${p}|${m.slice(0, 7)}|${t}`;
		const ventesLues = signatures(await tx.select().from(repriseVenteMois), (r) => [
			cleVente(r.fermeRef, r.produitRef, r.mois, r.typeLivraison),
			`${r.lignes}|${r.quantiteMilliemes}|${r.poidsMilliemes}|${r.montantCentimes}`
		]);
		const ventesAEcrire = plan.ventes.filter((v) => {
			const k = cleVente(v.ferme, v.produit, v.mois, v.type);
			const avant = ventesLues.get(k);
			const source = `${v.lignes}|${v.quantiteMilliemes}|${v.poidsMilliemes}|${v.montantCentimes}`;
			if (avant !== undefined && avant !== source)
				differences.push({
					objet: 'ventes',
					ref: k,
					champ: 'lignes, quantité, poids, montant',
					avant,
					source
				});
			return avant === undefined;
		});
		await inserer(
			(paquet) =>
				tx.insert(repriseVenteMois).values(
					paquet.map((v) => ({
						fermeRef: v.ferme,
						fermeId: idFerme.get(v.ferme) ?? null,
						produitRef: v.produit,
						produitId: idProduit.get(v.produit) ?? null,
						mois: `${v.mois}-01`,
						typeLivraison: v.type,
						lignes: v.lignes,
						quantiteMilliemes: v.quantiteMilliemes,
						poidsMilliemes: v.poidsMilliemes,
						montantCentimes: v.montantCentimes,
						lancementId: lancement.id
					}))
				),
			ventesAEcrire
		);
		creations.ventes_par_mois = ventesAEcrire.length;

		// Relecture (REP-11) : ce que Le Cageot contient pour les références du plan.
		const obtenus = await relire(tx, plan);
		const ecarts = comparerTotaux(plan.totaux, obtenus);
		const cas = [...plan.cas, ...refus];
		const casOuverts = cas.filter((c) => !c.decision).length;
		const verdict: Verdict = casOuverts
			? 'cas sans décision'
			: ecarts.length
				? 'écarts'
				: 'écart nul ou expliqué';
		const rapport: Rapport = {
			mode: 'ecriture',
			empreinte,
			verdict,
			bilans: plan.bilans,
			attendus: plan.totaux,
			obtenus,
			ecarts,
			casOuverts,
			casEnAttente: cas.filter((c) => !c.decision && c.attend).length,
			casTranches: cas.length - casOuverts,
			cas,
			propositions: plan.propositions.length,
			ignorees: plan.ignorees,
			differences,
			creations
		};
		await tx
			.update(repriseLancement)
			.set({ fin: new Date(), verdict, bilan: rapport })
			.where(eq(repriseLancement.id, lancement.id));
		await tracer(tx, ctx, {
			objetType: 'reprise_lancement',
			objetId: lancement.id,
			action: 'creation',
			apres: {
				empreinte,
				verdict,
				creations,
				ecarts: ecarts.length,
				differences: differences.length
			}
		});
		return rapport;
	});
}

/** Totaux et nombres relus en base, pour les références du plan, calculés comme ceux du plan. */
export async function relire(ex: Executant, plan: PlanReprise) {
	const refsFermes = plan.fermes.map((f) => f.ref);
	const parRef = <T>(lignes: T[], ref: (t: T) => string | null) =>
		new Map(lignes.map((l) => [ref(l)!, l]));
	const fermesLues = refsFermes.length
		? await ex
				.select({ id: ferme.id, ref: ferme.refZandoly })
				.from(ferme)
				.where(inArray(ferme.refZandoly, refsFermes))
		: [];
	const refFerme = new Map(fermesLues.map((f) => [f.id, f.ref!]));
	const planifiablesLus = await ex
		.select({
			id: produitPlanifiable.id,
			ref: produitPlanifiable.refZandoly,
			actif: produitPlanifiable.actif
		})
		.from(produitPlanifiable)
		.where(isNotNull(produitPlanifiable.refZandoly));
	const refPlanifiable = new Map(planifiablesLus.map((p) => [p.id, p.ref!]));
	const produitsLus = await ex
		.select({ ref: produit.refZandoly, actif: produit.actif })
		.from(produit)
		.where(isNotNull(produit.refZandoly));
	const debouchesLus = await ex.select({ id: debouche.id, code: debouche.code }).from(debouche);
	const codeDebouche = new Map(debouchesLus.map((d) => [d.id, d.code]));

	const planifs = await ex.select().from(reprisePlanification);
	const periodes = await ex.select().from(reprisePeriode);
	const periodesDe = new Map<string, typeof periodes>();
	for (const q of periodes)
		periodesDe.set(q.planificationId, [...(periodesDe.get(q.planificationId) ?? []), q]);
	const offres = await ex.select().from(repriseOffre);
	const refOffre = new Map(offres.map((o) => [o.id, o.refZandoly]));
	const lignes = await ex.select().from(repriseOffreLigne);
	const stocks = await ex.select().from(repriseStockLong);
	const ventes = await ex.select().from(repriseVenteMois);

	const refsPlan = {
		planifications: new Set(plan.planifications.map((p) => p.ref)),
		offres: new Set(plan.offres.map((o) => o.ref)),
		lignes: new Set(plan.lignesOffre.map((l) => l.ref)),
		stocks: new Set(plan.stocks.map((s) => s.ref)),
		ventes: new Set(plan.ventes.map((v) => `${v.ferme}|${v.produit}|${v.mois}|${v.type}`))
	};
	const totaux = calculerTotaux({
		planifications: planifs
			.filter((p) => refsPlan.planifications.has(p.refZandoly))
			.map((p) => ({
				ref: p.refZandoly,
				annee: p.annee,
				ferme: refFerme.get(p.fermeId) ?? '',
				planifiable: refPlanifiable.get(p.produitPlanifiableId) ?? '',
				debouche: p.deboucheId ? (codeDebouche.get(p.deboucheId) ?? null) : null,
				unite: p.unite,
				saisie: p.saisie,
				totalMilliemes: p.quantiteTotaleMilliemes,
				periodes: (periodesDe.get(p.id) ?? []).map((q) => ({
					ref: q.refZandoly,
					periode: q.periode,
					date: q.date,
					quantiteMilliemes: q.quantiteMilliemes
				}))
			})),
		offres: offres
			.filter((o) => refsPlan.offres.has(o.refZandoly))
			.map((o) => ({
				ref: o.refZandoly,
				ferme: refFerme.get(o.fermeId) ?? '',
				date: o.dateLivraison,
				debouche: codeDebouche.get(o.deboucheId) ?? '',
				etat: o.etat,
				amende: o.amendeRef
			})),
		lignesOffre: lignes
			.filter((l) => refsPlan.lignes.has(l.refZandoly))
			.map((l) => ({
				ref: l.refZandoly,
				offre: refOffre.get(l.offreId) ?? '',
				produit: l.produitRef,
				produitRepris: l.produitId !== null,
				quantiteMilliemes: l.quantiteMilliemes,
				unite: l.unite,
				facteurMilliemes: l.facteurMilliemes
			})),
		stocks: stocks
			.filter((s) => refsPlan.stocks.has(s.refZandoly))
			.map((s) => ({
				ref: s.refZandoly,
				ferme: refFerme.get(s.fermeId) ?? '',
				produit: s.produitRef,
				annee: s.annee,
				date: s.date,
				zone: null,
				initialeMilliemes: s.initialeMilliemes,
				sortiesMilliemes: s.sortiesMilliemes,
				restanteMilliemes: s.restanteMilliemes,
				nombreSorties: s.nombreSorties,
				ecart: s.ecart,
				explication: s.explication
			})),
		ventes: ventes
			.map((v) => ({
				ferme: v.fermeRef,
				produit: v.produitRef,
				mois: v.mois.slice(0, 7),
				type: v.typeLivraison,
				lignes: v.lignes,
				quantiteMilliemes: v.quantiteMilliemes,
				poidsMilliemes: v.poidsMilliemes,
				montantCentimes: v.montantCentimes
			}))
			.filter((v) => refsPlan.ventes.has(`${v.ferme}|${v.produit}|${v.mois}|${v.type}`))
	});
	totaux.planificationsSommeDifferente = planifs
		.filter((p) => refsPlan.planifications.has(p.refZandoly))
		.filter(
			(p) =>
				(periodesDe.get(p.id) ?? []).reduce((s, q) => s + q.quantiteMilliemes, 0) !==
				p.quantiteTotaleMilliemes
		)
		.map((p) => p.refZandoly);

	// Nombres des référentiels : fiches du Cageot qui répondent aux noms, codes et références du plan.
	const familles = new Set(
		(await ex.select({ nom: famille.nom }).from(famille)).map((f) => cle(f.nom))
	);
	const codes = new Set(debouchesLus.map((d) => d.code));
	const zones = new Set(
		(
			await ex
				.select({ nom: zone.nom, site: site.nom })
				.from(zone)
				.innerJoin(site, eq(site.id, zone.siteId))
		).map((z) => `${cle(z.site)}/${cle(z.nom)}`)
	);
	const emballages = new Set(
		(await ex.select({ code: emballage.code }).from(emballage)).map((e) => e.code)
	);
	const conditionnements = new Set(
		(await ex.select({ nom: conditionnement.nom }).from(conditionnement)).map((c) => cle(c.nom))
	);
	const campagnes = new Set(
		(await ex.select({ annee: campagnePlanification.annee }).from(campagnePlanification)).map(
			(c) => c.annee
		)
	);
	const ppParRef = parRef(planifiablesLus, (p) => p.ref);
	const produitsParRef = parRef(produitsLus, (p) => p.ref);
	Object.assign(totaux.nombres, {
		familles: plan.familles.filter((f) => familles.has(cle(f.nom))).length,
		debouches: plan.debouches.filter((d) => codes.has(d.code)).length,
		zones: plan.zones.filter((z) => zones.has(`${cle(z.site)}/${cle(z.zone)}`)).length,
		emballages: plan.emballages.filter((e) => emballages.has(e.code)).length,
		fermes: fermesLues.length,
		produits_planifiables: plan.planifiables.filter((p) => ppParRef.has(p.ref)).length,
		produits_planifiables_inactifs: plan.planifiables.filter(
			(p) => ppParRef.get(p.ref)?.actif === false
		).length,
		conditionnements: plan.conditionnements.filter((c) => conditionnements.has(cle(c.nom))).length,
		produits: plan.produits.filter((p) => produitsParRef.has(p.ref)).length,
		produits_inactifs: plan.produits.filter((p) => produitsParRef.get(p.ref)?.actif === false)
			.length,
		campagnes: plan.campagnes.filter((c) => campagnes.has(c.annee)).length
	});
	return totaux;
}

/** Lancements de reprise, du plus récent au plus ancien (action reprise.lancements). */
export async function listerLancements(ex: Executant, limite = 20) {
	const lignes = await ex
		.select()
		.from(repriseLancement)
		.where(and(isNotNull(repriseLancement.id)))
		.orderBy(desc(repriseLancement.debut))
		.limit(limite);
	return lignes.map((l) => ({
		id: l.id,
		debut: l.debut.toISOString(),
		fin: l.fin.toISOString(),
		mode: l.mode,
		empreinte: l.empreinte,
		verdict: l.verdict,
		bilan: l.bilan
	}));
}
