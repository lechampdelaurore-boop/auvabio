import { randomBytes } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JOUR_FICTIF, SourceFictive } from '../../logistique/source-fictive';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { alerte } from '../base/schema';
import { remplacerSourcePourEssais } from './commandes';
import { chargerJeuLot14 } from './essais-lot14';
import { anomalie } from './schema';

// Lot 14.5 : liste de préparation, coches, anomalies envoyées en une requête (S14-28 à S14-33).
describe.skipIf(sansBase)('liste de préparation (lot 14.5)', () => {
	const INSTANT = new Date('2026-12-09T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;
	let sud: string;

	type LigneApi = {
		ligne_ref: string;
		produit: string;
		produit_id: string | null;
		client: string;
		quantite: number | null;
		colis: number;
		provenance: string;
		signe: string;
		transit: string | null;
		cochee: boolean;
		anomalies: { id: string; nature: string; colis: number; etat: string }[];
	};
	type Liste = {
		etat: string;
		figee: boolean;
		avancement: { faites: number; total: number };
		partielle: { texte: string } | null;
		groupes: { titre: string; lignes: LigneApi[] }[];
		transit: { titre: string; lignes: LigneApi[] }[];
	};

	const ok = async <T>(qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	const refus = async (qui: Appelant, nom: string, parametres: Record<string, unknown>) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		return {
			statut: r.statut,
			message: ((r.corps.erreur ?? {}) as { message?: string }).message ?? ''
		};
	};
	const liste = (p: Record<string, unknown> = {}) =>
		ok<Liste>(bastien, 'logistique.preparation.lire', { tournee_id: sud, ...p });
	const toutes = (l: Liste) => [...l.groupes, ...l.transit].flatMap((g) => g.lignes);
	const ligneDe = async (client: string, produit: string) =>
		toutes(await liste()).find((x) => x.client === client && x.produit_id === b.jeu.ids[produit])!;

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('logi_prep', INSTANT);
		claire = await b.personne('Claire Coordination');
		bastien = await b.personne('Bastien Bâtiment');
		beatrice = await b.personne('Béatrice Bureau');
		await chargerJeuLot14(b, claire);
		await ok(claire, 'logistique.tournees.preparer_jour', { jour: JOUR_FICTIF });
		const jour = await ok<{ tournees: { id: string; nom: string }[] }>(
			claire,
			'logistique.tournees.lister',
			{ jour: JOUR_FICTIF }
		);
		sud = jour.tournees.find((t) => t.nom === 'T-Sud')!.id;
	});
	afterAll(async () => {
		remplacerSourcePourEssais(new SourceFictive());
		await b?.fermer();
	});

	it('S14-28 : quatre tris puis les unités, avec 5 coches : mêmes lignes, mêmes coches', async () => {
		const depart = await liste();
		expect(depart.groupes.flatMap((g) => g.lignes)).toHaveLength(7);
		const aCocher = depart.groupes.flatMap((g) => g.lignes).slice(0, 5);
		for (const x of aCocher) {
			await ok(bastien, 'logistique.preparation.cocher', {
				tournee_id: sud,
				ligne_ref: x.ligne_ref
			});
		}
		const attendues = aCocher.map((x) => x.ligne_ref).sort();
		for (const tri of ['produit', 'client', 'livraison', 'fournisseur']) {
			for (const unite of ['colis', 'unites']) {
				const l = await liste({ tri, unite });
				const lignes = l.groupes.flatMap((g) => g.lignes);
				expect(lignes).toHaveLength(7);
				expect(
					lignes
						.filter((x) => x.cochee)
						.map((x) => x.ligne_ref)
						.sort()
				).toEqual(attendues);
			}
		}
		expect((await liste({ tri: 'client' })).groupes.map((g) => g.titre)).toEqual([
			'Client Alpha',
			'Client Bêta',
			'Client Delta',
			'Client Gamma'
		]);
		expect((await liste()).avancement).toMatchObject({ faites: 5, total: 7 });
		// Décocher d'un geste, recocher.
		await ok(bastien, 'logistique.preparation.decocher', {
			tournee_id: sud,
			ligne_ref: attendues[0]
		});
		expect((await liste()).avancement.faites).toBe(4);
		await ok(bastien, 'logistique.preparation.cocher', {
			tournee_id: sud,
			ligne_ref: attendues[0]
		});
	});

	it('S14-29 : provenance de chaque ligne ; filtre « apports du jour » ; l’avancement compte tout', async () => {
		const l = await liste();
		for (const x of toutes(l)) {
			expect(['stock', 'apport_du_jour']).toContain(x.provenance);
			expect(x.signe).toBe(x.provenance === 'stock' ? 'S' : 'T');
		}
		const apports = await liste({ provenance: 'apport_du_jour' });
		const visibles = apports.groupes.flatMap((g) => g.lignes);
		expect(visibles.map((x) => x.client).sort()).toEqual(['Client Gamma', 'Client Gamma']);
		expect(apports.avancement).toMatchObject({ faites: 5, total: 7 });
		// Le transit 03 vers 63 est à part : Alpha (P3 d'Alouettes) et Bêta (P2 de Bouleau).
		expect(l.transit.flatMap((g) => g.lignes).map((x) => [x.client, x.transit])).toEqual(
			expect.arrayContaining([
				['Client Alpha', 'transit 03 vers 63'],
				['Client Bêta', 'transit 03 vers 63']
			])
		);
	});

	it('S14-32 : ligne de 6 colis : refus de 1, manque de 2 acceptés ; manque de 4 refusé', async () => {
		const p3 = toutes(await liste()).find((x) => x.client === 'Client Alpha' && x.colis === 6)!;
		await ok(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: p3.ligne_ref,
			nature: 'refuse_agreage',
			colis: 1,
			commentaire: 'caisse abîmée'
		});
		await ok(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: p3.ligne_ref,
			nature: 'manquant',
			colis: 2
		});
		const trop = await refus(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: p3.ligne_ref,
			nature: 'manquant',
			colis: 4
		});
		expect(trop.statut).toBe(422);
		expect(trop.message).toContain('3 colis au plus');
		const sansCommentaire = await refus(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: p3.ligne_ref,
			nature: 'autre',
			colis: 1
		});
		expect(sansCommentaire.message).toContain('préciser dans le commentaire');
		// Une anomalie notée puis retirée avant l'envoi rend ses colis.
		const a = await ok<{ id: string }>(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: p3.ligne_ref,
			nature: 'quantite_modifiee',
			colis: 3
		});
		await ok(bastien, 'logistique.preparation.retirer_anomalie', { anomalie_id: a.id });
		expect((await ligneDe('Client Alpha', 'P3')).anomalies.map((x) => x.nature)).toEqual([
			'refuse_agreage',
			'manquant'
		]);
	});

	it('S14-31 et S14-30 : « terminée » avec 3 lignes non cochées ; une requête, deux lignes ; figée', async () => {
		// 5 coches sur 9 lignes (transit compris) : on en coche une de plus.
		const libre = toutes(await liste()).find((x) => !x.cochee && x.transit === null)!;
		await ok(bastien, 'logistique.preparation.cocher', {
			tournee_id: sud,
			ligne_ref: libre.ligne_ref
		});
		const sans = await refus(bastien, 'logistique.preparation.terminer', { tournee_id: sud });
		expect(sans.statut).toBe(422);
		expect(sans.message).toContain('3 lignes ne sont pas cochées');
		const fin = await ok<{
			etat: string;
			envoi: { requete_id: string; lignes: { id: string; anomalie_id: string }[] };
		}>(bastien, 'logistique.preparation.terminer', { tournee_id: sud, confirmer: true });
		expect(fin.etat).toBe('terminee');
		expect(fin.envoi.lignes).toHaveLength(2);
		const requete = await ok<{ type: string; etat: string; lignes: unknown[] }>(
			claire,
			'requetes.lire',
			{ id: fin.envoi.requete_id }
		);
		expect(requete).toMatchObject({ type: 'anomalie_preparation', etat: 'envoyee' });
		expect(requete.lignes).toHaveLength(2);
		// Figée : plus de coche ni d'anomalie.
		const figee = await refus(bastien, 'logistique.preparation.decocher', {
			tournee_id: sud,
			ligne_ref: libre.ligne_ref
		});
		expect(figee.message).toContain('figée');
		expect((await liste()).figee).toBe(true);
	});

	it('photo du refus jointe à la ligne de requête ; personne ne valide sa propre saisie ; manque validé', async () => {
		const p3 = await ligneDe('Client Alpha', 'P3');
		const refusAgreage = p3.anomalies.find((x) => x.nature === 'refuse_agreage')!;
		const manque = p3.anomalies.find((x) => x.nature === 'manquant')!;
		expect([refusAgreage.etat, manque.etat]).toEqual(['envoyee', 'envoyee']);
		// La requête et ses lignes se retrouvent par les anomalies.
		const [ligneManque] = await b.db
			.select({ id: anomalie.ligneRequeteId, requeteId: anomalie.requeteId })
			.from(anomalie)
			.where(eq(anomalie.id, manque.id));
		const [ligneRefus] = await b.db
			.select({ id: anomalie.ligneRequeteId })
			.from(anomalie)
			.where(eq(anomalie.id, refusAgreage.id));
		const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), randomBytes(1996)]).toString(
			'base64'
		);
		await ok(bastien, 'stock.photos.ajouter', { ligne_id: ligneRefus.id!, contenu: jpeg });
		const q = await ok<{ version: number }>(claire, 'requetes.lire', {
			id: ligneManque.requeteId!
		});
		const lui = await refus(bastien, 'requetes.valider_lignes', {
			id: ligneManque.requeteId!,
			version: q.version,
			lignes: [ligneManque.id!]
		});
		expect(lui.statut).toBe(403);
		const jaugeAvant = await ok<{
			tournees: { nom: string; jauge: { volume_gh: { au_plus_haut: string } } }[];
		}>(claire, 'logistique.tournees.lire', { jour: JOUR_FICTIF });
		await ok(claire, 'requetes.valider_lignes', {
			id: ligneManque.requeteId!,
			version: q.version,
			lignes: [ligneManque.id!]
		});
		expect(
			(await ligneDe('Client Alpha', 'P3')).anomalies.find((x) => x.id === manque.id)!.etat
		).toBe('validee');
		// Le manque de 2 validé : 4 colis prévus pour Alpha sur cette ligne, « modifié à la préparation ».
		const synthese = await ok<{
			lignes: { nom: string; colis: number; modifie_a_la_preparation: boolean }[];
		}>(claire, 'logistique.tournees.synthese', { tournee_id: sud });
		expect(synthese.lignes[0]).toMatchObject({
			nom: 'Client Alpha',
			colis: 10,
			modifie_a_la_preparation: true
		});
		const jaugeApres = await ok<typeof jaugeAvant>(claire, 'logistique.tournees.lire', {
			jour: JOUR_FICTIF
		});
		const vol = (j: typeof jaugeAvant) =>
			j.tournees.find((t) => t.nom === 'T-Sud')!.jauge.volume_gh.au_plus_haut;
		expect(vol(jaugeApres)).not.toBe(vol(jaugeAvant));
	});

	it('rouvrir prévient la coordination ; un nouvel envoi ne porte que le nouveau', async () => {
		await ok(bastien, 'logistique.preparation.rouvrir', { tournee_id: sud });
		const alertes = await b.db
			.select()
			.from(alerte)
			.where(and(eq(alerte.type, 'preparation_rouverte'), eq(alerte.destinataire, 'coordination')));
		expect(alertes).toHaveLength(1);
		const bêta = await ligneDe('Client Bêta', 'P1');
		await ok(bastien, 'logistique.preparation.noter_anomalie', {
			tournee_id: sud,
			ligne_ref: bêta.ligne_ref,
			nature: 'autre_lot',
			colis: 1,
			lot: 'L-26-00012'
		});
		const fin = await ok<{ envoi: { lignes: unknown[] } }>(
			bastien,
			'logistique.preparation.terminer',
			{
				tournee_id: sud,
				confirmer: true
			}
		);
		expect(fin.envoi.lignes).toHaveLength(1);
	});

	it('S14-33 : bon papier « stock seulement » : LISTE PARTIELLE, n lignes sur N ; transit à part', async () => {
		const bon = await ok<{
			en_tete: string;
			pied: string;
			blocs: { titre: string; total: string }[];
			transit: { lignes: { client: string; transit: string }[] }[];
			fini_a: string | null;
		}>(bastien, 'logistique.preparation.bon_papier', {
			tournee_id: sud,
			tri: 'livraison',
			provenance: 'stock'
		});
		expect(bon.en_tete).toBe('LISTE PARTIELLE : stock seulement ; 5 lignes sur 7, 16 colis sur 21');
		expect(bon.pied).toBe(bon.en_tete);
		expect(bon.blocs.map((x) => x.titre)).toEqual([
			'1. Client Alpha',
			'2. Client Bêta',
			'3. Client Gamma',
			'4. Client Delta'
		]);
		// Le transit reste dans son bloc, quel que soit le filtre de provenance.
		const transit = bon.transit.flatMap((g) => g.lignes);
		expect(transit.map((x) => x.client).sort()).toEqual(['Client Alpha', 'Client Bêta']);
		expect(transit.every((x) => x.transit === 'transit 03 vers 63')).toBe(true);
		expect(bon.fini_a).not.toBeNull();
	});

	it('droits : le bureau lit, ne coche pas', async () => {
		await ok(beatrice, 'logistique.preparation.lire', { tournee_id: sud });
		const r = await b.agir(beatrice, 'logistique.preparation.rouvrir', { tournee_id: sud });
		expect(r.statut).toBe(403);
	});
});
