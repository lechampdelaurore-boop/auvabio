// Calendrier des relevés du bâtiment (lot 9.2, D-125 ; modèle des données § 16, INV-01 à INV-05) : jours de
// relevé, zones à relever aujourd'hui, dernier relevé de chaque zone, zones en retard. Lecture seule.
import { and, eq, inArray, isNotNull, lte, notInArray, sql } from 'drizzle-orm';
import { jourDeParis, jourDeSemaine } from '../../metier/jours';
import {
	alerteJours,
	joursDeReleve,
	joursDepuis,
	prochainJourDeReleve,
	zonesParJour
} from '../../metier/releve';
import type { Executant } from '../base/connexion';
import { lireReglage } from '../base/reglages';
import { lot, mouvementStock, requete, utilisateur, zone } from '../base/schema';

export const TYPE_RELEVE = 'releve_stock';

export async function reglagesReleve(ex: Executant, instant: Date) {
	const [jours, parJour, alerte] = await Promise.all([
		lireReglage(ex, 'stock.releve.jours', instant),
		lireReglage(ex, 'stock.releve.zones_par_jour', instant),
		lireReglage(ex, 'stock.releve.alerte_jours', instant)
	]);
	return {
		jours: joursDeReleve(jours),
		zonesParJour: zonesParJour(parJour),
		alerteJours: alerteJours(alerte)
	};
}

export async function calendrierDesReleves(ex: Executant, instant: Date) {
	const reglages = await reglagesReleve(ex, instant);
	const jour = jourDeParis(instant);
	const jds = jourDeSemaine(jour);
	const jourDeReleve = reglages.jours.includes(jds);

	// INV-02 : zones actives qui ont au moins un lot non vide, dans leur ordre de relevé.
	const zones = await ex
		.select({ id: zone.id, nom: zone.nom, ordre: zone.ordreReleve })
		.from(zone)
		.where(eq(zone.actif, true));
	const lotsPleins = await ex
		.select({ zoneId: lot.zoneId })
		.from(lot)
		.innerJoin(mouvementStock, eq(mouvementStock.lotId, lot.id))
		.where(and(isNotNull(lot.zoneId), lte(mouvementStock.prendEffetLe, instant)))
		.groupBy(lot.id, lot.zoneId)
		.having(sql`sum(${mouvementStock.quantite}) > 0`);
	const avecStock = new Set(lotsPleins.map((l) => l.zoneId));
	const retenues = zones
		.filter((z) => avecStock.has(z.id))
		.sort((a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, 'fr'));

	// INV-03 : dernier relevé envoyé et non annulé, par instant de saisie.
	const releves = retenues.length
		? await ex
				.select({
					zoneId: requete.zoneId,
					saisieLe: requete.saisieLe,
					etat: requete.etat,
					auteurType: requete.auteurType,
					auteurId: requete.auteurId
				})
				.from(requete)
				.where(
					and(
						eq(requete.type, TYPE_RELEVE),
						inArray(
							requete.zoneId,
							retenues.map((z) => z.id)
						),
						notInArray(requete.etat, ['brouillon', 'annulee']),
						lte(requete.saisieLe, instant)
					)
				)
		: [];
	const dernier = new Map<string, (typeof releves)[number]>();
	for (const r of releves) {
		if (!r.zoneId) continue;
		const d = dernier.get(r.zoneId);
		if (!d || r.saisieLe > d.saisieLe) dernier.set(r.zoneId, r);
	}
	const auteurs = [...dernier.values()]
		.filter((r) => r.auteurType === 'utilisateur')
		.map((r) => r.auteurId);
	const noms = new Map(
		(auteurs.length
			? await ex
					.select({ id: utilisateur.id, nom: utilisateur.nomAffiche })
					.from(utilisateur)
					.where(inArray(utilisateur.id, auteurs))
			: []
		).map((u) => [u.id, u.nom])
	);

	const duJour = reglages.zonesParJour.get(jds);
	const sortie = retenues.map((z) => {
		const d = dernier.get(z.id);
		const jourDernier = d ? jourDeParis(d.saisieLe) : null;
		const depuis = jourDernier ? joursDepuis(jourDernier, jour) : null;
		const releveeAujourdhui = jourDernier === jour;
		const aRelever = jourDeReleve && (!duJour || duJour.includes(z.id));
		return {
			zone_id: z.id,
			zone: z.nom,
			dernier_releve: d
				? {
						saisie_le: d.saisieLe,
						etat: d.etat,
						par: d.auteurType === 'utilisateur' ? (noms.get(d.auteurId) ?? null) : null
					}
				: null,
			jours_depuis: depuis,
			a_relever_aujourdhui: aRelever && !releveeAujourdhui,
			relevee_aujourdhui: releveeAujourdhui,
			en_retard: depuis === null || depuis > reglages.alerteJours
		};
	});
	return {
		jour,
		jour_de_releve: jourDeReleve,
		prochain_jour: prochainJourDeReleve(jour, reglages.jours),
		jours: reglages.jours,
		alerte_jours: reglages.alerteJours,
		zones: sortie
	};
}
export type CalendrierReleves = Awaited<ReturnType<typeof calendrierDesReleves>>;

/** « Ma journée » (INV-04, INV-05) : à relever pour le bâtiment, zones en retard pour la coordination et le bureau. */
export function releveAVoir(c: CalendrierReleves, pourLeBatiment: boolean) {
	return pourLeBatiment
		? {
				jour_de_releve: c.jour_de_releve,
				a_relever: c.zones.filter((z) => z.a_relever_aujourdhui).map((z) => z.zone),
				prochain_jour: c.prochain_jour
			}
		: {
				alerte_jours: c.alerte_jours,
				zones_en_retard: c.zones
					.filter((z) => z.en_retard)
					.map((z) => ({ zone: z.zone, jours_depuis: z.jours_depuis }))
			};
}
