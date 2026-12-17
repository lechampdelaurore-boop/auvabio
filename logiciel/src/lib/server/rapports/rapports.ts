// Rapports (lot 10 ; modèle des données § 17, RAP-01 à RAP-10 ; D-128 ; F22-R01, F04-R02, F04-R06, F04-R15).
// « Planifié, offert, vendu » compte dans l'unité du produit planifiable (kg ou pièces), chaque quantité
// répartie jour par jour ; le vendu vient des ventes de la semaine du lot 10 bis, par produit seulement.
import { and, between, eq, inArray, isNull, max } from 'drizzle-orm';
import { ajouterJours, instantDeParis, jourDeParis } from '../../metier/jours';
import { lundiDe } from '../../metier/entrees';
import {
	anneeDeCampagne,
	equivalentColis,
	type UnitePlanification
} from '../../metier/planification';
import {
	joursDeLaPeriode,
	nombreCsv,
	nomDeFichier,
	planifieSurJours,
	raisonPeriodeInvalide,
	taux,
	venduSurJours,
	versCsv
} from '../../metier/rapports';
import type { Executant } from '../base/connexion';
import { RegleNonRespectee } from '../base/objets';
import { dateVente, ferme, ligneOffre, offre, venteSemaine } from '../base/schema';
import type { Droits } from '../comptes/droits';
import { referentiel } from '../entrees/entrees';
import { offresRecues as lireOffresRecues } from '../offres/offres';
import { lireCampagne, planifieDeLaCampagne } from '../planification/planification';
import { listerLots } from '../stock/stock';

const ajouter = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);

export type LigneFerme = {
	ferme_id: string;
	ferme: string;
	planifie: number;
	offert: number;
	taux_offre: number | null;
	sans_disponibilite: boolean;
};

export type LigneProduit = {
	produit_planifiable_id: string;
	produit_planifiable: string;
	unite: UnitePlanification;
	/** Unités dans un colis du conditionnement de référence ; null sans référence. */
	par_colis: number | null;
	planifie: number;
	offert: number;
	vendu: number;
	planifie_colis: number | null;
	offert_colis: number | null;
	vendu_colis: number | null;
	taux_realisation: number | null;
	taux_offre: number | null;
	lignes_non_comptees: number;
	fermes: LigneFerme[];
};

/** Rapport « Planifié, offert, vendu » d'une période (RAP-02 à RAP-08). */
export async function planifieOffertVendu(ex: Executant, du: string, au: string) {
	const raison = raisonPeriodeInvalide(du, au);
	if (raison) throw new RegleNonRespectee(raison);
	const jours = joursDeLaPeriode(du, au);
	const ref = await referentiel(ex);
	const annees = [...new Set(jours.map(anneeDeCampagne))];
	const lundis = [...new Set(jours.map(lundiDe))];

	const [plans, offres, ventes, derniere, fermes] = await Promise.all([
		Promise.all(annees.map(async (a) => [a, await planifieDeLaCampagne(ex, a)] as const)),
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
					between(dateVente.jour, du, au),
					inArray(offre.etat, ['envoyee', 'validee']),
					isNull(ligneOffre.refuseeLe)
				)
			),
		ex.select().from(venteSemaine).where(inArray(venteSemaine.semaine, lundis)),
		ex.select({ a: max(venteSemaine.aJourAu) }).from(venteSemaine),
		ex.select({ id: ferme.id, nom: ferme.nomCourt }).from(ferme)
	]);
	const nomFerme = new Map(fermes.map((f) => [f.id, f.nom]));

	// Planifié par ferme et produit planifiable : douze mois par campagne, puis jour par jour.
	const planParCle = new Map<string, Map<number, number[]>>();
	const sansDispo = new Set<string>();
	for (const [annee, plan] of plans) {
		if (!plan) continue;
		for (const [cle, mois] of plan.parFerme) {
			const m = planParCle.get(cle) ?? new Map<number, number[]>();
			m.set(annee, mois);
			planParCle.set(cle, m);
		}
		for (const s of plan.sansDisponibilite)
			sansDispo.add(`${s.ferme_id}|${s.produit_planifiable_id}`);
	}
	const planifie = new Map<string, number>();
	for (const [cle, parCampagne] of planParCle) {
		const q = planifieSurJours(jours, parCampagne);
		if (q > 0) planifie.set(cle, q);
	}

	const offert = new Map<string, number>();
	const nonComptees = new Map<string, number>();
	for (const o of offres) {
		const pp = ref.ppDuProduit.get(o.produitId);
		if (!pp) continue;
		const u = ref.uniteDuProduit.get(o.produitId);
		if (u === null || u === undefined) ajouter(nonComptees, pp, 1);
		else ajouter(offert, `${o.fermeId}|${pp}`, o.quantite * u);
	}

	// Vendu : colis de référence convertis dans l'unité, puis jour par jour (÷ 7).
	const ventesParPp = new Map<string, Map<string, number>>();
	for (const v of ventes) {
		const pp = ref.parPp.get(v.produitPlanifiableId);
		if (!pp?.parColis) continue;
		const m = ventesParPp.get(pp.id) ?? new Map<string, number>();
		m.set(v.semaine, v.colis * pp.parColis);
		ventesParPp.set(pp.id, m);
	}
	const vendu = new Map<string, number>();
	for (const [pp, parLundi] of ventesParPp) {
		const q = venduSurJours(jours, parLundi);
		if (q > 0) vendu.set(pp, q);
	}

	const ppIds = new Set<string>([
		...[...planifie.keys(), ...offert.keys()].map((k) => k.split('|')[1]),
		...vendu.keys(),
		...nonComptees.keys()
	]);
	const produits: LigneProduit[] = [];
	for (const id of ppIds) {
		const pp = ref.parPp.get(id);
		if (!pp) continue;
		const fermeIds = new Set(
			[...planifie.keys(), ...offert.keys()]
				.filter((k) => k.endsWith(`|${id}`))
				.map((k) => k.split('|')[0])
		);
		const lignes: LigneFerme[] = [...fermeIds]
			.map((f) => {
				const p = planifie.get(`${f}|${id}`) ?? 0;
				const o = offert.get(`${f}|${id}`) ?? 0;
				return {
					ferme_id: f,
					ferme: nomFerme.get(f) ?? '',
					planifie: p,
					offert: o,
					taux_offre: taux(o, p),
					sans_disponibilite: sansDispo.has(`${f}|${id}`)
				};
			})
			.sort((a, b) => a.ferme.localeCompare(b.ferme, 'fr'));
		const p = lignes.reduce((s, l) => s + l.planifie, 0);
		const o = lignes.reduce((s, l) => s + l.offert, 0);
		const v = vendu.get(id) ?? 0;
		const enColis = (q: number) =>
			pp.unite === 'colis' ? Math.round(q) : equivalentColis(q, pp.parColis);
		produits.push({
			produit_planifiable_id: id,
			produit_planifiable: pp.nom,
			unite: pp.unite,
			par_colis: pp.parColis,
			planifie: p,
			offert: o,
			vendu: v,
			planifie_colis: enColis(p),
			offert_colis: enColis(o),
			vendu_colis: enColis(v),
			taux_realisation: taux(v, p),
			taux_offre: taux(o, p),
			lignes_non_comptees: nonComptees.get(id) ?? 0,
			fermes: lignes
		});
	}
	produits.sort((a, b) => a.produit_planifiable.localeCompare(b.produit_planifiable, 'fr'));

	const aJourAu = derniere[0]?.a ?? null;
	const finDePeriode = instantDeParis(ajouterJours(au, 1), '00:00');
	return {
		du,
		au,
		ventes_a_jour_au: aJourAu,
		incomplete: aJourAu === null || aJourAu < finDePeriode,
		produits
	};
}

// ——— Exports CSV (RAP-09) ———

export const TABLEAUX = ['offres', 'planification', 'planifie_offert_vendu', 'stock'] as const;
export type Tableau = (typeof TABLEAUX)[number];

const UNITES: Record<UnitePlanification, string> = { kg: 'kg', piece: 'pièces', colis: 'colis' };
const TYPES_STOCK: Record<string, string> = {
	courte_duree: 'courte durée',
	longue_conservation: 'longue conservation',
	achat_revente: 'achat-revente',
	depot_vente: 'dépôt-vente',
	transit: 'transit'
};

export type Export = { nom_fichier: string; csv: string; lignes: number };

/** Le tableau demandé en CSV (RAP-09). L'inscription au journal des accès est faite par l'action. */
export async function exporter(
	ex: Executant,
	droits: Droits,
	tableau: Tableau,
	p: { du?: string; au?: string; date_vente_id?: string; campagne_id?: string },
	instant: Date
): Promise<Export> {
	if (tableau === 'planifie_offert_vendu') {
		if (!p.du || !p.au) throw new RegleNonRespectee('« du » et « au » attendus');
		const r = await planifieOffertVendu(ex, p.du, p.au);
		const lignes: (string | number | null)[][] = [];
		for (const pr of r.produits) {
			const unite = UNITES[pr.unite];
			for (const f of pr.fermes)
				lignes.push([
					pr.produit_planifiable,
					f.ferme,
					unite,
					f.planifie,
					f.offert,
					null,
					f.taux_offre,
					null,
					f.sans_disponibilite ? 'oui' : 'non'
				]);
			lignes.push([
				pr.produit_planifiable,
				'Total',
				unite,
				pr.planifie,
				pr.offert,
				pr.vendu,
				pr.taux_offre,
				pr.taux_realisation,
				null
			]);
		}
		return {
			nom_fichier: nomDeFichier(['planifie-offert-vendu', p.du, p.au]),
			csv: versCsv(
				[
					'Produit planifiable',
					'Ferme',
					'Unité',
					'Planifié',
					'Offert',
					'Vendu',
					"Taux d'offre (%)",
					'Taux de réalisation (%)',
					'Sans disponibilité'
				],
				lignes
			),
			lignes: lignes.length
		};
	}
	if (tableau === 'stock') {
		const lots = await listerLots(ex, droits, { a: instant, masquerVides: true });
		const jour = jourDeParis(instant);
		const age = (entre: string) =>
			Math.round((Date.parse(`${jour}T00:00:00Z`) - Date.parse(`${entre}T00:00:00Z`)) / 86_400_000);
		const lignes = lots.map((l) => [
			l.numero,
			l.produit,
			l.ferme,
			TYPES_STOCK[l.typeStock] ?? l.typeStock,
			l.zone,
			l.niveau,
			l.entreLe,
			age(l.entreLe),
			l.limiteLe
		]);
		return {
			nom_fichier: nomDeFichier(['stock', jour]),
			csv: versCsv(
				['Lot', 'Produit', 'Ferme', 'Type', 'Zone', 'Colis', 'Entré le', 'Âge (jours)', 'DLC'],
				lignes
			),
			lignes: lignes.length
		};
	}
	if (tableau === 'offres') {
		if (!p.date_vente_id) throw new RegleNonRespectee('« date_vente_id » attendu');
		const r = (await lireOffresRecues(ex, p.date_vente_id, instant)) as unknown as RecuesPourCsv;
		const lignes: (string | number | null)[][] = [];
		for (const o of r.recues)
			for (const l of o.lignes)
				lignes.push([o.ferme.nom_court, l.produit, l.quantite, l.refusee ? 'refusée' : o.etat]);
		return {
			nom_fichier: nomDeFichier(['offres', r.rappel.livraison_clients, r.rappel.debouche]),
			csv: versCsv(['Ferme', 'Produit', 'Colis', 'État'], lignes),
			lignes: lignes.length
		};
	}
	if (!p.campagne_id) throw new RegleNonRespectee('« campagne_id » attendu');
	const c = (await lireCampagne(ex, droits, p.campagne_id, instant)) as unknown as CampagnePourCsv;
	const lignes: (string | number | null)[][] = [];
	for (const f of c.planification)
		for (const l of f.lignes)
			lignes.push([
				f.ferme,
				l.produit,
				l.debouche ?? 'tous',
				UNITES[l.unite],
				...l.quantites,
				l.total
			]);
	return {
		nom_fichier: nomDeFichier(['planification', c.libelle]),
		csv: versCsv(
			['Ferme', 'Produit planifiable', 'Débouché', 'Unité', ...MOIS_CSV, 'Total'],
			lignes
		),
		lignes: lignes.length
	};
}

const MOIS_CSV = [
	'mai',
	'juin',
	'juillet',
	'août',
	'septembre',
	'octobre',
	'novembre',
	'décembre',
	'janvier',
	'février',
	'mars',
	'avril'
];

type RecuesPourCsv = {
	rappel: { livraison_clients: string; debouche: string };
	recues: {
		ferme: { nom_court: string };
		etat: string;
		lignes: { produit: string; quantite: number; refusee: boolean }[];
	}[];
};
type CampagnePourCsv = {
	libelle: string;
	planification: {
		ferme: string;
		lignes: {
			produit: string;
			unite: UnitePlanification;
			debouche: string | null;
			quantites: number[];
			total: number;
		}[];
	}[];
};

export { nombreCsv };
