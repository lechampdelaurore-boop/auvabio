// Sites et zones de stockage (F01-R11, R12 ; D-056).
import { asc, eq } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { site, zone } from '../base/schema';
import { fiche } from './fiche';

export const sites = fiche(site, {
	type: 'site',
	libelle: 'site',
	doublons: { site_nom: 'un site porte déjà ce nom' },
	pourHistorique: (s) => ({ nom: s.nom, role: s.role, actif: s.actif })
});

export const zones = fiche(zone, {
	type: 'zone',
	libelle: 'zone',
	doublons: { zone_nom: 'ce site a déjà une zone de ce nom' },
	pourHistorique: (z) => ({
		site_id: z.siteId,
		nom: z.nom,
		ordre_releve: z.ordreReleve,
		actif: z.actif
	})
});

export const listerSites = (ex: Executant, tout = false) =>
	ex
		.select()
		.from(site)
		.where(tout ? undefined : eq(site.actif, true))
		.orderBy(asc(site.nom));

/** Zones dans l'ordre du relevé de stock, site par site. */
export const listerZones = (ex: Executant, tout = false) =>
	ex
		.select({
			id: zone.id,
			siteId: zone.siteId,
			site: site.nom,
			nom: zone.nom,
			ordreReleve: zone.ordreReleve,
			actif: zone.actif,
			version: zone.version
		})
		.from(zone)
		.innerJoin(site, eq(site.id, zone.siteId))
		.where(tout ? undefined : eq(zone.actif, true))
		.orderBy(asc(site.nom), asc(zone.ordreReleve), asc(zone.nom));
