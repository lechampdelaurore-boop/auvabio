import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JOUR_FICTIF, SourceFictive } from '../../logistique/source-fictive';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { remplacerSourcePourEssais } from './commandes';
import { chargerJeuLot14 } from './essais-lot14';

// Lot 14.6 : livraison, réserves, vente à la sauvette, caisses par client, fin de tournée (S14-34 à S14-40).
describe.skipIf(sansBase)('livraison et fin de tournée (lot 14.6)', () => {
	const INSTANT = new Date('2026-12-09T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;
	const tournees = new Map<string, { id: string; arrets: Map<string, string> }>();

	type Fiche = {
		etat: string;
		lignes: {
			ligne_ref: string;
			produit_id: string | null;
			colis: number;
			caisse_a_preciser: boolean;
		}[];
		caisses_deposees_proposees: Record<string, number>;
		caisses_a_preciser: { ligne_ref: string; colis: number }[];
		stock_caisses: Record<string, number>;
	};

	const ok = async <T>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		cle?: string
	) => {
		const r = await b.agir(qui, nom, parametres, new Date(), cle ? { cle } : {});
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
	const ou = (tournee: string, client: string) => ({
		tournee_id: tournees.get(tournee)!.id,
		arret_id: tournees.get(tournee)!.arrets.get(client)!
	});
	const fiche = (tournee: string, client: string) =>
		ok<Fiche>(bastien, 'logistique.livraisons.lire', ou(tournee, client));
	const ligneDe = async (tournee: string, client: string, produit: string) =>
		(await fiche(tournee, client)).lignes.find((l) => l.produit_id === b.jeu.ids[produit])!;
	const stock = async (client: string) =>
		(
			await ok<{ client_ref: string; caisses: Record<string, number> }[]>(
				claire,
				'logistique.caisses_clients.lister',
				{ clients: [client] }
			)
		)[0]?.caisses ?? {};
	const jpeg = () =>
		Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), randomBytes(1996)]).toString('base64');

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('logi_livr', INSTANT);
		claire = await b.personne('Claire Coordination');
		bastien = await b.personne('Bastien Bâtiment');
		beatrice = await b.personne('Béatrice Bureau');
		await chargerJeuLot14(b, claire);
		await ok(claire, 'logistique.tournees.preparer_jour', { jour: JOUR_FICTIF });
		await ok(claire, 'logistique.tournees.sortir_client', {
			jour: JOUR_FICTIF,
			client_ref: 'CLI-THETA',
			nature: 'transporteur'
		});
		await ok(claire, 'logistique.tournees.valider', { jour: JOUR_FICTIF });
		const jour = await ok<{
			tournees: { id: string; nom: string; arrets: { id: string; client_ref?: string }[] }[];
		}>(claire, 'logistique.tournees.lister', { jour: JOUR_FICTIF });
		for (const t of jour.tournees) {
			tournees.set(t.nom, {
				id: t.id,
				arrets: new Map(t.arrets.filter((a) => a.client_ref).map((a) => [a.client_ref!, a.id]))
			});
		}
		// Avant le départ, rien ne se note.
		const avant = await refus(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-ALPHA'),
			receptionnaire: 'gérant'
		});
		expect(avant.message).toContain('n’est pas partie');
		for (const nom of ['T-Sud', 'T-Nord']) {
			await ok(bastien, 'logistique.tournees.partir', { tournee_id: tournees.get(nom)!.id });
		}
	});
	afterAll(async () => {
		remplacerSourcePourEssais(new SourceFictive());
		await b?.fermer();
	});

	it('S14-34 : Gamma : 3 GH et 2 GB pré-remplies, type de P6 demandé ; caisses comptées une seule fois', async () => {
		const f = await fiche('T-Sud', 'CLI-GAMMA');
		expect(f.caisses_deposees_proposees).toEqual({ GH: 3, GB: 2 });
		expect(f.caisses_a_preciser).toHaveLength(1);
		expect(f.caisses_a_preciser[0].colis).toBe(3);
		const sans = await refus(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-GAMMA'),
			receptionnaire: 'gérant',
			caisses_reprises: { GH: 2 }
		});
		expect(sans.message).toContain('type de caisse à préciser');
		const parametres = {
			...ou('T-Sud', 'CLI-GAMMA'),
			receptionnaire: 'gérant',
			caisses_reprises: { GH: 2 },
			caisses_precises: { [f.caisses_a_preciser[0].ligne_ref]: 'PH' }
		};
		const r = await ok<{ etat: string; caisses_deposees: Record<string, number> }>(
			bastien,
			'logistique.livraisons.valider',
			parametres,
			'cle-livraison-gamma'
		);
		expect(r).toMatchObject({ etat: 'livree', caisses_deposees: { GH: 3, GB: 2, PH: 3 } });
		expect(await stock('CLI-GAMMA')).toEqual({ GH: 1, GB: 2, PH: 3 });
		// Rejouée (même clé) : même réponse, rien de compté deux fois ; nouvelle demande : refusée.
		await ok(bastien, 'logistique.livraisons.valider', parametres, 'cle-livraison-gamma');
		expect(await stock('CLI-GAMMA')).toEqual({ GH: 1, GB: 2, PH: 3 });
		const encore = await refus(bastien, 'logistique.livraisons.valider', parametres);
		expect(encore.message).toContain('déjà validée');
	});

	it('S14-35 : réserve de 3 colis sur une ligne de 2 ; « autre » sans commentaire ; manquant accepté', async () => {
		const p1 = await ligneDe('T-Nord', 'CLI-EPSILON', 'P1');
		expect(p1.colis).toBe(2);
		const trop = await refus(bastien, 'logistique.livraisons.reserver', {
			...ou('T-Nord', 'CLI-EPSILON'),
			ligne_ref: p1.ligne_ref,
			categorie: 'deteriore',
			colis: 3,
			repris: true
		});
		expect(trop.message).toContain('2 colis au plus');
		const autre = await refus(bastien, 'logistique.livraisons.reserver', {
			...ou('T-Nord', 'CLI-EPSILON'),
			ligne_ref: p1.ligne_ref,
			categorie: 'autre',
			colis: 1,
			repris: false
		});
		expect(autre.message).toContain('préciser dans le commentaire');
		await ok(bastien, 'logistique.livraisons.reserver', {
			...ou('T-Nord', 'CLI-EPSILON'),
			ligne_ref: p1.ligne_ref,
			categorie: 'manquant',
			colis: 1
		});
		// La caisse du colis manquant n'est pas comptée déposée.
		expect((await fiche('T-Nord', 'CLI-EPSILON')).caisses_deposees_proposees).toEqual({ PH: 1 });
	});

	it('S14-36 : client absent sans photo, refus ; avec la photo, livré', async () => {
		const sans = await refus(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-ALPHA'),
			client_absent: true
		});
		expect(sans.message).toBe('photo du dépôt obligatoire');
		const r = await ok<{ etat: string }>(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-ALPHA'),
			client_absent: true,
			photo: jpeg()
		});
		expect(r.etat).toBe('livree');
	});

	it('S14-37 : réserves sur T-Sud et T-Nord, toutes dans la liste de la coordination, avec la tournée', async () => {
		const p1 = await ligneDe('T-Sud', 'CLI-BETA', 'P1');
		await ok(bastien, 'logistique.livraisons.reserver', {
			...ou('T-Sud', 'CLI-BETA'),
			ligne_ref: p1.ligne_ref,
			categorie: 'agreage',
			colis: 1,
			repris: true,
			commentaire: 'feuilles jaunies',
			photo: jpeg()
		});
		await ok(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-BETA'),
			receptionnaire: 'gérant'
		});
		await ok(bastien, 'logistique.livraisons.valider', {
			...ou('T-Nord', 'CLI-EPSILON'),
			receptionnaire: 'gérant'
		});
		const aControler = await ok<{ type: string; commentaire: string; lignes?: unknown[] }[]>(
			claire,
			'requetes.a_controler'
		);
		const reserves = aControler.filter((q) => q.type === 'reserve_livraison');
		expect(reserves.map((q) => q.commentaire.split(' · ')[1]).sort()).toEqual(['T-Nord', 'T-Sud']);
		// Le livreur ne valide pas sa propre réserve.
		const [q] = reserves;
		const lue = await ok<{ id: string; version: number; lignes: { id: string }[] }>(
			claire,
			'requetes.lire',
			{ id: (q as unknown as { id: string }).id }
		);
		const lui = await refus(bastien, 'requetes.valider_lignes', {
			id: lue.id,
			version: lue.version,
			lignes: [lue.lignes[0].id]
		});
		expect(lui.statut).toBe(403);
		await ok(claire, 'requetes.valider_lignes', {
			id: lue.id,
			version: lue.version,
			lignes: [lue.lignes[0].id]
		});
	});

	it('S14-40 et S14-38 : vente à la sauvette de 2 colis de P1 à Delta ; 4 PH reprises : compte sous zéro', async () => {
		await ok(bastien, 'logistique.livraisons.vendre', {
			...ou('T-Sud', 'CLI-DELTA'),
			produit_id: b.jeu.ids.P1,
			ferme_id: b.jeu.ids.Alouettes,
			colis: 2
		});
		const f = await fiche('T-Sud', 'CLI-DELTA');
		// Delta reçoit P5 (sans caisse) et la vente : 2 PH déposées.
		expect(f.caisses_deposees_proposees).toEqual({ PH: 2 });
		const parametres = {
			...ou('T-Sud', 'CLI-DELTA'),
			receptionnaire: 'gérant',
			caisses_reprises: { PH: 4 }
		};
		const avertie = await refus(bastien, 'logistique.livraisons.valider', parametres);
		expect(avertie.statut).toBe(422);
		expect(avertie.message).toContain('PH : -2');
		const r = await ok<{ ventes_requete: string | null; ecart_requete: string | null }>(
			bastien,
			'logistique.livraisons.valider',
			{ ...parametres, confirmer: true }
		);
		expect(r.ventes_requete).not.toBeNull();
		expect(r.ecart_requete).not.toBeNull();
		expect(await stock('CLI-DELTA')).toEqual({ PH: -2 });
	});

	it('S14-39 : fin de tournée sans compteur, refus ; +96 km et 1 GH ramenée : écart ; rouvrir la refait', async () => {
		const tSud = tournees.get('T-Sud')!.id;
		const sans = await refus(bastien, 'logistique.tournees.finir', { tournee_id: tSud });
		expect(sans.message).toContain('noter le compteur du camion au retour');
		const fin = await ok<{ km: number; ecarts: unknown[]; ecart_requete: string | null }>(
			bastien,
			'logistique.tournees.finir',
			{
				tournee_id: tSud,
				compteur_depart: 12000,
				compteur_retour: 12096,
				caisses_ramenees: { GH: 1 }
			}
		);
		// Reprises de T-Sud : 2 GH chez Gamma et 4 PH chez Delta ; ramenées : 1 GH (et rien en PH).
		expect(fin.km).toBe(96);
		expect(fin.ecarts).toEqual([
			{ code: 'GH', ecart: -1 },
			{ code: 'PH', ecart: -4 }
		]);
		expect(fin.ecart_requete).not.toBeNull();
		const etat = async () =>
			(
				await ok<{ tournees: { nom: string; etat: string }[] }>(
					claire,
					'logistique.tournees.lister',
					{
						jour: JOUR_FICTIF
					}
				)
			).tournees.find((t) => t.nom === 'T-Sud')!.etat;
		expect(await etat()).toBe('terminee');
		// Rouvrir la livraison de Gamma : ses caisses s'annulent, la tournée repart, la fin est à refaire.
		await ok(bastien, 'logistique.livraisons.rouvrir', ou('T-Sud', 'CLI-GAMMA'));
		expect(await stock('CLI-GAMMA')).toEqual({});
		expect(await etat()).toBe('partie');
		const pasFini = await refus(bastien, 'logistique.tournees.finir', {
			tournee_id: tSud,
			compteur_retour: 12100
		});
		expect(pasFini.message).toContain('ni livré');
		const f = await fiche('T-Sud', 'CLI-GAMMA');
		await ok(bastien, 'logistique.livraisons.valider', {
			...ou('T-Sud', 'CLI-GAMMA'),
			receptionnaire: 'gérant',
			caisses_reprises: { GH: 2 },
			caisses_precises: { [f.caisses_a_preciser[0].ligne_ref]: 'PH' }
		});
		// Le compteur de départ est gardé.
		const refaite = await ok<{ km: number }>(bastien, 'logistique.tournees.finir', {
			tournee_id: tSud,
			compteur_retour: 12100,
			caisses_ramenees: { GH: 2, PH: 4 }
		});
		expect(refaite.km).toBe(100);
		// Un autre véhicule sans retour connu : le compteur de départ est demandé.
		const tNord = tournees.get('T-Nord')!.id;
		await ok(bastien, 'logistique.livraisons.valider', {
			...ou('T-Nord', 'CLI-ZETA'),
			receptionnaire: 'gérant'
		});
		const inconnu = await refus(bastien, 'logistique.tournees.finir', {
			tournee_id: tNord,
			compteur_retour: 500
		});
		expect(inconnu.message).toContain('compteur au départ inconnu');
	});

	it('« non livré » demande un motif et une confirmation', async () => {
		// T-Est n'est pas partie : on la fait partir pour Êta.
		await ok(bastien, 'logistique.tournees.partir', { tournee_id: tournees.get('T-Est')!.id });
		const sans = await refus(bastien, 'logistique.livraisons.non_livre', {
			...ou('T-Est', 'CLI-ETA'),
			motif: 'fermé'
		});
		expect(sans.message).toContain('reviennent à la plateforme');
		const r = await ok<{ etat: string }>(bastien, 'logistique.livraisons.non_livre', {
			...ou('T-Est', 'CLI-ETA'),
			motif: 'fermé',
			confirmer: true
		});
		expect(r.etat).toBe('non_livree');
		const fin = await ok<{ revient: { colis_non_livres: number } }>(
			bastien,
			'logistique.tournees.finir',
			{
				tournee_id: tournees.get('T-Est')!.id,
				compteur_depart: 3000,
				compteur_retour: 3040
			}
		);
		expect(fin.revient.colis_non_livres).toBe(1);
	});

	it('droits : le bureau lit le stock de caisses, ne valide pas de livraison', async () => {
		await ok(beatrice, 'logistique.caisses_clients.lister');
		const r = await b.agir(beatrice, 'logistique.livraisons.valider', {
			...ou('T-Nord', 'CLI-ZETA'),
			receptionnaire: 'x'
		});
		expect(r.statut).toBe(403);
	});
});
