// Jeu du lot 14 chargé par l'API dans une base neuve (scénarios lot-14.md § 1) : références fictives dans
// l'outil de vente, commandes du jeudi 17/12/2026 lues, véhicules V1 à V3, caisses, tournées types du jeudi.
import { JOUR_FICTIF, SourceFictive } from '../../logistique/source-fictive';
import type { Appelant } from '../api/action';
import type { BaseNeuve } from '../base/essais/base-neuve';
import { remplacerSourcePourEssais } from './commandes';

export async function chargerJeuLot14(b: BaseNeuve, claire: Appelant) {
	const ids = new Map<string, string>();
	const ok = async <T>(qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	// Références fictives dans l'outil de vente, puis lecture des commandes du jeudi 17/12.
	const produits = await ok<{ id: string; version: number }[]>(claire, 'produits.lister');
	for (const code of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']) {
		const p = produits.find((x) => x.id === b.jeu.ids[code])!;
		await ok(claire, 'produits.modifier', {
			id: p.id,
			version: p.version,
			ref_otf: `OTF-${code}`
		});
	}
	const fermes = await ok<{ id: string; version: number; nom_court: string }[]>(
		claire,
		'fermes.lister'
	);
	for (const f of fermes) {
		const ref = f.nom_court.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
		await ok(claire, 'fermes.modifier', {
			id: f.id,
			version: f.version,
			ref_otf: `OTF-F-${ref}`
		});
	}
	remplacerSourcePourEssais(new SourceFictive());
	await ok(claire, 'logistique.commandes.lire_source', { jour: JOUR_FICTIF });
	// Véhicules et caisses du jeu du lot 14 (valeurs fictives).
	for (const [nom, gh, kg, reserve] of [
		['V1', '60', 900, '0'],
		['V2', '40', 600, '0'],
		['V3', '80', 1200, '20']
	] as const) {
		const v = await ok<{ id: string }>(claire, 'logistique.vehicules.creer', { nom });
		ids.set(nom, v.id);
		await ok(claire, 'logistique.vehicules.capacite.fixer', {
			vehicule_id: v.id,
			valable_du: '2026-01-01',
			volume_gh: gh,
			charge_utile_grammes: kg * 1000,
			reserve_gh: reserve,
			reserve_grammes: reserve === '0' ? 0 : 200000
		});
	}
	for (const [code, coef, poids] of [
		['GH', '1', 2000],
		['GB', '2/3', 1000],
		['PH', '1/2', 1000],
		['PB', '1/3', 500]
	] as const) {
		await ok(claire, 'logistique.caisses.fixer', {
			code,
			valable_du: '2026-01-01',
			coefficient_gh: coef,
			poids_vide_grammes: poids
		});
	}
	// Tournées types du jeudi.
	const types: [string, string, string, Record<string, unknown>[]][] = [
		[
			'T-Sud',
			'63',
			'V1',
			['CLI-ALPHA', 'CLI-BETA', 'CLI-GAMMA', 'CLI-DELTA'].map((c) => ({ client_ref: c }))
		],
		[
			'T-Nord',
			'03',
			'V2',
			[
				{ client_ref: 'CLI-EPSILON' },
				{ client_ref: 'CLI-ZETA' },
				{
					collecte: 'Point de rendez-vous Nord',
					fermes: [b.jeu.ids.Alouettes, b.jeu.ids.Bouleau]
				}
			]
		],
		['T-Est', '63', 'V3', [{ client_ref: 'CLI-ETA' }]]
	];
	for (const [nom, zone, v, arrets] of types) {
		const t = await ok<{ id: string; version: number; arrets: { id: string }[] }>(
			claire,
			'logistique.tournees_types.creer',
			{ nom, jours: [4], zone, vehicule_id: ids.get(v) }
		);
		ids.set(nom, t.id);
		const apres = await ok<{ arrets: { id: string; collecte?: string }[]; version: number }>(
			claire,
			'logistique.tournees_types.arrets.ecrire',
			{ id: t.id, version: t.version, arrets }
		);
		if (nom === 'T-Nord') {
			const collecte = apres.arrets.find((a) => a.collecte)!;
			await ok(claire, 'logistique.tournees_types.arrets.ecrire', {
				id: t.id,
				version: apres.version,
				arrets: apres.arrets,
				chargements: [
					{
						libelle: 'caisses vides vers la plateforme principale',
						caisses: { code: 'GH', nombre: 20 },
						charge: collecte.id,
						depose: 'retour'
					}
				]
			});
		}
	}
	return ids;
}
