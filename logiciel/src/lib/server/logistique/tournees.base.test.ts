import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JOUR_FICTIF, SourceFictive } from '../../logistique/source-fictive';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { historique } from '../base/schema';
import { remplacerSourcePourEssais } from './commandes';
import { tourneeJour } from './schema';

// Lot 14.4 : tournées du jour et garde-fous, par l'API (S14-18 à S14-27 ; F15-R24 à R26 ; D-101).
describe.skipIf(sansBase)('tournées du jour (lot 14.4)', () => {
	const INSTANT = new Date('2026-12-09T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;

	type Arret = {
		id: string;
		nature: string;
		client_ref?: string;
		collecte?: string;
		hors_tournee_type?: boolean;
		etat: string;
	};
	type Tournee = {
		id: string;
		version: number;
		nom: string;
		etat: string;
		arrets: Arret[];
		chargements: { id: string; libelle: string; a_confirmer: boolean }[];
		avis_livreur: { texte: string; acquitte: boolean }[];
		jauge_depart: unknown;
		jauge: {
			volume_gh: { au_plus_haut: string; dont_transit: string; couleur: string | null };
			origine_reserve: string;
			reserve: { volume_gh: string };
		} | null;
		jauge_restant: unknown;
	};
	type Jour = {
		etat: string;
		tournees: Tournee[];
		a_placer: string[];
		transits: { client_ref: string; de: string; vers: string | null; sens: string | null }[];
		doublons_des_types: unknown[];
	};

	const ok = async <T>(qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	const refus = async (qui: Appelant, nom: string, parametres: Record<string, unknown>) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		const erreur = (r.corps.erreur ?? {}) as { message?: string };
		return { statut: r.statut, message: erreur.message ?? '' };
	};
	const lire = () => ok<Jour>(claire, 'logistique.tournees.lire', { jour: JOUR_FICTIF });
	const tournee = async (nom: string) => (await lire()).tournees.find((t) => t.nom === nom)!;
	const arret = (t: Tournee, client: string) => t.arrets.find((a) => a.client_ref === client)!;
	const clients = (t: Tournee) => t.arrets.map((a) => a.client_ref ?? `collecte:${a.collecte}`);
	const ids = new Map<string, string>();

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('logi_trn', INSTANT);
		claire = await b.personne('Claire Coordination');
		bastien = await b.personne('Bastien Bâtiment');
		beatrice = await b.personne('Béatrice Bureau');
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
	});
	afterAll(async () => {
		remplacerSourcePourEssais(new SourceFictive());
		await b?.fermer();
	});

	it('S14-18 : préparer le jeudi 17/12 ; Thêta à placer ; validation impossible', async () => {
		expect(await ok(claire, 'logistique.tournees.preparer_jour', { jour: JOUR_FICTIF })).toEqual({
			creees: 3,
			deja_preparees: 0
		});
		const j = await lire();
		const nom = (n: string) => j.tournees.find((t) => t.nom === n)!;
		expect(clients(nom('T-Sud'))).toEqual(['CLI-ALPHA', 'CLI-BETA', 'CLI-GAMMA', 'CLI-DELTA']);
		expect(clients(nom('T-Nord'))).toEqual([
			'CLI-EPSILON',
			'CLI-ZETA',
			'collecte:Point de rendez-vous Nord'
		]);
		expect(clients(nom('T-Est'))).toEqual(['CLI-ETA']);
		expect(j.a_placer).toEqual(['CLI-THETA']);
		expect(j.transits.map((t) => [t.client_ref, t.de, t.vers, t.sens])).toEqual([
			['CLI-ALPHA', 'T-Nord', 'T-Sud', 'transit 03 vers 63'],
			['CLI-BETA', 'T-Nord', 'T-Sud', 'transit 03 vers 63']
		]);
		// Le transit (6 GB = 4 GH, 9 PB = 3 GH) monte à la collecte de T-Nord.
		expect(nom('T-Nord').jauge!.volume_gh.dont_transit).toBe('7');
		expect(nom('T-Nord').chargements[0]).toMatchObject({ a_confirmer: true });
		const v = await refus(claire, 'logistique.tournees.valider', { jour: JOUR_FICTIF });
		expect(v.statut).toBe(422);
		expect(v.message).toContain('1 client reste « à placer »');
		// Relancer ne refait rien.
		expect(await ok(claire, 'logistique.tournees.preparer_jour', { jour: JOUR_FICTIF })).toEqual({
			creees: 0,
			deja_preparees: 3
		});
	});

	it('S14-19 : Thêta ajouté à T-Sud, « hors tournée type » ; un client déjà placé est refusé', async () => {
		const sud = await tournee('T-Sud');
		const apres = await ok<Tournee>(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: sud.id,
			client_ref: 'CLI-THETA'
		});
		expect(apres.arrets).toHaveLength(5);
		expect(arret(apres, 'CLI-THETA')).toMatchObject({ hors_tournee_type: true, etat: 'a_livrer' });
		expect(arret(apres, 'CLI-ALPHA').hors_tournee_type).toBe(false);
		const doublon = await refus(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: sud.id,
			client_ref: 'CLI-EPSILON'
		});
		expect(doublon).toMatchObject({ statut: 422 });
		expect(doublon.message).toContain('déjà dans une tournée');
		const sansCommande = await refus(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: sud.id,
			client_ref: 'CLI-INCONNU'
		});
		expect(sansCommande.message).toContain('pas de commande');
	});

	it('S14-20 : sorties (report avec motif, transporteur), validation, puis « à valider de nouveau »', async () => {
		let sud = await tournee('T-Sud');
		await ok(claire, 'logistique.tournees.retirer_arret', {
			tournee_id: sud.id,
			arret_id: arret(sud, 'CLI-THETA').id
		});
		expect((await lire()).a_placer).toEqual(['CLI-THETA']);
		const sansMotif = await refus(claire, 'logistique.tournees.sortir_client', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-THETA',
			nature: 'report'
		});
		expect(sansMotif.statut).toBe(422);
		await ok(claire, 'logistique.tournees.sortir_client', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-THETA',
			nature: 'report',
			motif: 'client fermé'
		});
		// Un client dans une tournée ne se sort pas sans en être retiré.
		const dansTournee = await refus(claire, 'logistique.tournees.sortir_client', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-DELTA',
			nature: 'transporteur'
		});
		expect(dansTournee.message).toContain('l’en retirer d’abord');
		sud = await tournee('T-Sud');
		await ok(claire, 'logistique.tournees.retirer_arret', {
			tournee_id: sud.id,
			arret_id: arret(sud, 'CLI-DELTA').id
		});
		await ok(claire, 'logistique.tournees.sortir_client', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-DELTA',
			nature: 'transporteur'
		});
		expect(await ok(claire, 'logistique.tournees.valider', { jour: JOUR_FICTIF })).toMatchObject({
			etat: 'validee'
		});
		expect((await lire()).tournees.every((t) => t.etat === 'validee')).toBe(true);
		// Un déplacement ensuite remet le jour « à valider de nouveau ».
		sud = await tournee('T-Sud');
		const est = await tournee('T-Est');
		await ok(claire, 'logistique.tournees.deplacer_arret', {
			tournee_id: sud.id,
			arret_id: arret(sud, 'CLI-GAMMA').id,
			vers_tournee_id: est.id
		});
		const j = await lire();
		expect(j.etat).toBe('a_valider_de_nouveau');
		expect(j.tournees.find((t) => t.nom === 'T-Sud')!.etat).toBe('a_valider');
		expect(
			arret(
				j.tournees.find((t) => t.nom === 'T-Est')!,
				'CLI-GAMMA'
			).hors_tournee_type
		).toBe(true);
		// Le report se défait : Delta redevient à placer.
		await ok(claire, 'logistique.tournees.remettre_a_placer', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-DELTA'
		});
		expect((await lire()).a_placer).toEqual(['CLI-DELTA']);
		await ok(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: sud.id,
			client_ref: 'CLI-DELTA'
		});
	});

	it('S14-22 et S14-27 : tournée ponctuelle T9, Gamma déplacé en premier ; suppression avec confirmation', async () => {
		const t9 = await ok<Tournee>(claire, 'logistique.tournees.creer_ponctuelle', {
			jour: JOUR_FICTIF,
			nom: 'T9',
			zone: '63',
			vehicule_id: ids.get('V2')
		});
		const est = await tournee('T-Est');
		// Thêta est sorti (report) : il ne s'ajoute pas tant qu'il n'est pas remis à placer.
		const sorti = await refus(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: t9.id,
			client_ref: 'CLI-THETA'
		});
		expect(sorti.message).toContain('remettre à placer');
		await ok(claire, 'logistique.tournees.deplacer_arret', {
			tournee_id: est.id,
			arret_id: arret(est, 'CLI-GAMMA').id,
			vers_tournee_id: t9.id,
			rang: 1
		});
		const j = await lire();
		expect(clients(j.tournees.find((t) => t.nom === 'T9')!)).toEqual(['CLI-GAMMA']);
		expect(clients(j.tournees.find((t) => t.nom === 'T-Est')!)).toEqual(['CLI-ETA']);
		const types = await ok<{
			tournees_types: { nom: string; arrets: { client_ref?: string }[] }[];
		}>(claire, 'logistique.tournees_types.lister');
		expect(
			types.tournees_types.find((t) => t.nom === 'T-Sud')!.arrets.map((a) => a.client_ref)
		).toContain('CLI-GAMMA');
		// S14-27 : la suppression d'une tournée qui a des clients demande confirmation.
		const sans = await refus(claire, 'logistique.tournees.supprimer', { tournee_id: t9.id });
		expect(sans.message).toContain('confirmation demandée : 1 client retournera « à placer »');
		await ok(claire, 'logistique.tournees.supprimer', { tournee_id: t9.id, confirmer: true });
		const apres = await lire();
		expect(apres.tournees.map((t) => t.nom)).not.toContain('T9');
		expect(apres.a_placer).toEqual(['CLI-GAMMA']);
		const sud = await tournee('T-Sud');
		await ok(claire, 'logistique.tournees.ajouter_arret', {
			tournee_id: sud.id,
			client_ref: 'CLI-GAMMA',
			rang: 3
		});
		expect(clients(await tournee('T-Sud'))).toEqual([
			'CLI-ALPHA',
			'CLI-BETA',
			'CLI-GAMMA',
			'CLI-DELTA'
		]);
		expect(arret(await tournee('T-Sud'), 'CLI-GAMMA').hors_tournee_type).toBe(false);
	});

	it('réserve du jour avec motif ; chargement récurrent confirmé ; version périmée refusée', async () => {
		const est = await tournee('T-Est');
		expect(est.jauge!.origine_reserve).toBe('defaut');
		const sansMotif = await refus(claire, 'logistique.tournees.changer_reserve', {
			tournee_id: est.id,
			volume_gh: '30',
			poids_grammes: 200000
		});
		expect(sansMotif.statut).toBe(422);
		await ok(claire, 'logistique.tournees.changer_reserve', {
			tournee_id: est.id,
			volume_gh: '30',
			poids_grammes: 200000,
			motif: 'palettes à rapporter'
		});
		const apres = await tournee('T-Est');
		expect(apres.jauge!.origine_reserve).toBe('jour');
		expect(apres.jauge!.reserve.volume_gh).toBe('30');

		const nord = await tournee('T-Nord');
		const avant = nord.jauge!.volume_gh.au_plus_haut;
		const c = nord.chargements[0] as unknown as Record<string, unknown>;
		await ok(claire, 'logistique.chargements.fixer', {
			tournee_id: nord.id,
			chargement: { ...c, a_confirmer: false }
		});
		const confirme = await tournee('T-Nord');
		expect(confirme.chargements[0].a_confirmer).toBe(false);
		// 20 GH vides en plus, de la collecte au retour.
		expect(Number(confirme.jauge!.volume_gh.au_plus_haut)).toBe(Number(avant) + 20);

		const perime = await b.agir(claire, 'logistique.tournees.ordonner', {
			tournee_id: nord.id,
			ordre: nord.arrets.map((a) => a.id),
			version: nord.version
		});
		expect(perime.statut).toBe(409);
	});

	it('S14-23 et S14-24 : T-Sud partie, Alpha livré ; garde-fous, avis au livreur, ce qui reste à bord', async () => {
		await ok(claire, 'logistique.tournees.valider', { jour: JOUR_FICTIF });
		let sud = await tournee('T-Sud');
		const parti = await ok<Tournee>(bastien, 'logistique.tournees.partir', { tournee_id: sud.id });
		expect(parti.etat).toBe('partie');
		expect(parti.jauge_depart).toMatchObject({ volume_gh: expect.any(Object) as unknown });
		// La livraison d'un arrêt est du lot 14.6 : ici, on la pose directement.
		const arrets = (sud.arrets as unknown as Record<string, unknown>[]).map((a, i) => ({
			id: a.id,
			nature: 'client',
			clientRef: a.client_ref,
			horsType: a.hors_tournee_type,
			etat: i === 0 ? 'livre' : 'a_livrer'
		}));
		await b.db.update(tourneeJour).set({ arrets }).where(eq(tourneeJour.id, sud.id));
		sud = await tournee('T-Sud');
		const alpha = arret(sud, 'CLI-ALPHA').id;
		expect(
			(
				await refus(claire, 'logistique.tournees.retirer_arret', {
					tournee_id: sud.id,
					arret_id: alpha
				})
			).message
		).toContain('déjà livré');
		const est = await tournee('T-Est');
		expect(
			(
				await refus(claire, 'logistique.tournees.deplacer_arret', {
					tournee_id: sud.id,
					arret_id: alpha,
					vers_tournee_id: est.id
				})
			).message
		).toContain('déjà livré');
		const [a, bb, g, d] = sud.arrets.map((x) => x.id);
		expect(
			(
				await refus(claire, 'logistique.tournees.ordonner', {
					tournee_id: sud.id,
					ordre: [bb, a, g, d]
				})
			).message
		).toContain('garde son rang');
		// Le chauffeur-livreur change l'ordre de ce qui reste : accepté, tracé, avis.
		const ordonnee = await ok<Tournee>(bastien, 'logistique.tournees.ordonner', {
			tournee_id: sud.id,
			ordre: [a, d, bb, g]
		});
		expect(clients(ordonnee)).toEqual(['CLI-ALPHA', 'CLI-DELTA', 'CLI-BETA', 'CLI-GAMMA']);
		expect(ordonnee.etat).toBe('partie');
		expect(ordonnee.avis_livreur).toEqual([
			expect.objectContaining({ texte: 'ordre des arrêts changé', acquitte: false })
		]);
		const traces = await b.db
			.select()
			.from(historique)
			.where(
				and(eq(historique.objetType, 'logistique_tournee_jour'), eq(historique.objetId, sud.id))
			);
		expect(traces.some((t) => t.auteurId === bastien.id && t.action === 'modification')).toBe(true);
		const lu = await ok<Tournee>(bastien, 'logistique.tournees.avis.acquitter', {
			tournee_id: sud.id
		});
		expect(lu.avis_livreur.every((x) => x.acquitte)).toBe(true);
		const j = await lire();
		expect(j.etat).toBe('validee'); // un changement sur une tournée partie ne dévalide pas le jour
		expect(j.tournees.find((t) => t.nom === 'T-Sud')!.jauge_restant).not.toBeNull();
		// Le livreur ne change pas les tournées autrement.
		expect(
			(
				await refus(bastien, 'logistique.tournees.retirer_arret', {
					tournee_id: sud.id,
					arret_id: d
				})
			).statut
		).toBe(403);
	});

	it('S14-25 : synthèse transporteur ; Êta sans adresse signalé ; ni jauge ni réserve', async () => {
		type Synthese = {
			lignes: {
				ordre: number;
				nom: string;
				adresse: string | null;
				colis: number;
				poids_grammes: number | null;
			}[];
			total_colis: number;
			a_regler: { client_ref: string; manque: string[] }[];
		};
		const est = await ok<Synthese>(claire, 'logistique.tournees.synthese', {
			tournee_id: (await tournee('T-Est')).id
		});
		expect(est.a_regler).toEqual([{ client_ref: 'CLI-ETA', manque: ['adresse'] }]);
		const sud = await ok<Synthese>(bastien, 'logistique.tournees.synthese', {
			tournee_id: (await tournee('T-Sud')).id
		});
		expect(sud.lignes.map((l) => [l.ordre, l.nom])).toEqual([
			[1, 'Client Alpha'],
			[2, 'Client Delta'],
			[3, 'Client Bêta'],
			[4, 'Client Gamma']
		]);
		expect(sud.lignes[0].adresse).toContain('Fictiville');
		expect(sud.total_colis).toBe(36);
		const texte = JSON.stringify(sud);
		expect(texte).not.toContain('jauge');
		expect(texte).not.toContain('reserve');
		expect(texte).not.toContain('chargement');
	});

	it('S14-26 : Delta inscrit dans T-Sud et T-Est le jeudi est signalé', async () => {
		const types = await ok<{
			tournees_types: {
				id: string;
				nom: string;
				version: number;
				arrets: { id: string; client_ref?: string }[];
			}[];
		}>(claire, 'logistique.tournees_types.lister');
		const est = types.tournees_types.find((t) => t.nom === 'T-Est')!;
		await ok(claire, 'logistique.tournees_types.arrets.ecrire', {
			id: est.id,
			version: est.version,
			arrets: [...est.arrets, { client_ref: 'CLI-DELTA' }]
		});
		const apres = await ok<{ doublons: unknown[] }>(claire, 'logistique.tournees_types.lister');
		expect(apres.doublons).toEqual([
			{ clientRef: 'CLI-DELTA', jour: 4, tournees: ['T-Est', 'T-Sud'] }
		]);
		expect((await lire()).doublons_des_types).toHaveLength(1);
	});

	it('droits : le bureau lit, ne prépare pas ; une ferme ne voit rien', async () => {
		await ok(beatrice, 'logistique.tournees.lister', { jour: JOUR_FICTIF });
		expect(
			(await b.agir(beatrice, 'logistique.tournees.preparer_jour', { jour: JOUR_FICTIF })).statut
		).toBe(403);
		const anne = await b.personne('Anne Alouettes');
		expect((await b.agir(anne, 'logistique.tournees.lister', { jour: JOUR_FICTIF })).statut).toBe(
			403
		);
	});
});
