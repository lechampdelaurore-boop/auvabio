import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COMMANDES_FICTIVES, JOUR_FICTIF, SourceFictive } from '../../logistique/source-fictive';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { alerte } from '../base/schema';
import { dateDeParis } from '../comptes/droits';
import { remplacerSourcePourEssais } from './commandes';
import { appelVente } from './schema';
import type { BilanLecture } from './commandes';

// Lot 14.3 : lecture des commandes dans une source fictive, sous le compteur d'appels (S14-13 à S14-17).
describe.skipIf(sansBase)('lecture des commandes (lot 14.3)', () => {
	const INSTANT = new Date('2026-12-09T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;
	let source: SourceFictive;

	const ok = async <T>(qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) => {
		const r = await b.agir(qui, nom, parametres, new Date());
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	const lire = () =>
		ok<BilanLecture>(claire, 'logistique.commandes.lire_source', { jour: JOUR_FICTIF });
	type CommandeApi = {
		ref: string;
		etat: string;
		changee_le: string | null;
		client: { nom: string | null; adresse: string | null };
		lignes: {
			ref: string;
			colis: number;
			produit_id: string | null;
			ferme_id: string | null;
			provenance: string;
		}[];
	};

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('logi_cmd', INSTANT);
		claire = await b.personne('Claire Coordination');
		bastien = await b.personne('Bastien Bâtiment');
		beatrice = await b.personne('Béatrice Bureau');
		// Références dans l'outil de vente (fictives) : « OTF-P1 »… pour les produits, « OTF-F-… » pour les fermes.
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
		source = new SourceFictive(undefined, undefined, 3);
		remplacerSourcePourEssais(source);
	});
	afterAll(async () => {
		remplacerSourcePourEssais(new SourceFictive());
		await b?.fermer();
	});

	it('S14-13 : 8 commandes, 13 lignes, 8 clients ; journal « complète » ; rien n’est écrit dans la source', async () => {
		const avant = structuredClone(source.commandes);
		const bilan = await lire();
		expect(bilan).toMatchObject({
			resultat: 'complete',
			commandes: 8,
			lignes: 13,
			clients: 8,
			produits_inconnus: [],
			fermes_inconnues: [],
			provenances_a_preciser: 0,
			clients_sans_adresse: ['CLI-ETA']
		});
		expect(bilan.nouvelles).toHaveLength(8);
		// Pages de 3 : 3 appels pour les commandes, 3 pour les clients.
		expect(bilan.appels).toBe(6);
		expect(source.commandes).toEqual(avant);
		const copie = await ok<CommandeApi[]>(claire, 'logistique.commandes.lister', {
			jour: JOUR_FICTIF
		});
		const c01 = copie.find((c) => c.ref === 'C-01')!;
		expect(c01.client.nom).toBe('Client Alpha');
		expect(c01.lignes.map((l) => [l.colis, l.provenance])).toEqual([
			[4, 'stock'],
			[2, 'stock'],
			[6, 'apport_du_jour']
		]);
		expect(c01.lignes.every((l) => l.produit_id && l.ferme_id)).toBe(true);
	});

	it('S14-16 : C-02 change dans la source (9 colis deviennent 7) : la copie dit 7, « changée »', async () => {
		source.commandes.find((c) => c.ref === 'C-02')!.lignes[1].colis = 7;
		const bilan = await lire();
		expect(bilan.changees).toEqual(['C-02']);
		expect(bilan.nouvelles).toEqual([]);
		const c02 = (
			await ok<CommandeApi[]>(claire, 'logistique.commandes.lister', { jour: JOUR_FICTIF })
		).find((c) => c.ref === 'C-02')!;
		expect(c02.lignes[1].colis).toBe(7);
		expect(c02.changee_le).not.toBeNull();
	});

	it('S14-17 : produit inconnu et provenance à préciser signalés, jamais devinés ; commande disparue « absente »', async () => {
		const c09 = structuredClone(COMMANDES_FICTIVES[0]);
		c09.ref = 'C-09';
		c09.lignes = [
			{ ...c09.lignes[0], ref: 'C-09-1', produitRefVente: 'OTF-P99', libelle: 'Topinambour' },
			{ ...c09.lignes[1], ref: 'C-09-2', provenance: 'a_preciser' }
		];
		source.commandes = source.commandes.filter((c) => c.ref !== 'C-08').concat(c09);
		const bilan = await lire();
		expect(bilan.produits_inconnus).toEqual(['Topinambour (OTF-P99)']);
		expect(bilan.provenances_a_preciser).toBe(1);
		expect(bilan.absentes).toEqual(['C-08']);
		const copie = await ok<CommandeApi[]>(claire, 'logistique.commandes.lister', {
			jour: JOUR_FICTIF
		});
		expect(copie.find((c) => c.ref === 'C-08')!.etat).toBe('absente');
		expect(copie.find((c) => c.ref === 'C-09')!.lignes[0].produit_id).toBeNull();
	});

	it('S14-15 : 89 appels déjà faits : le 90e passe, le suivant est arrêté ; alerte ; la copie ne change pas', async () => {
		const jour = dateDeParis(new Date());
		const faits = (await b.db.select({ id: appelVente.id }).from(appelVente)).length;
		const ancienne = new Date(Date.now() - 3_600_000);
		await b.db.insert(appelVente).values(
			Array.from({ length: 89 - faits }, () => ({
				instant: ancienne,
				jour,
				nature: 'referentiels' as const,
				source: 'fictive'
			}))
		);
		source.commandes.find((c) => c.ref === 'C-02')!.lignes[1].colis = 5;
		const bilan = await lire();
		expect(bilan.resultat).toBe('arretee_quota');
		expect(bilan.appels).toBe(1);
		expect(bilan.message).toMatch(/rien n’est changé/);
		const c02 = (
			await ok<CommandeApi[]>(claire, 'logistique.commandes.lister', { jour: JOUR_FICTIF })
		).find((c) => c.ref === 'C-02')!;
		expect(c02.lignes[1].colis).toBe(7);
		const etat = await ok<{ total: number; plafond_du_jour: number }>(
			claire,
			'logistique.appels.etat'
		);
		expect(etat).toMatchObject({ total: 90, plafond_du_jour: 90 });
		const alertes = await b.db.select().from(alerte);
		expect(
			alertes.some((a) => a.type === 'quota_outil_de_vente' && a.destinataire === 'coordination')
		).toBe(true);
		// L'appel fait reste compté même si l'action s'arrête : le compteur est écrit hors de sa transaction.
		expect((await b.db.select({ id: appelVente.id }).from(appelVente)).length).toBe(90);
	});

	it('droits : le chauffeur-livreur lit la copie ; le bureau voit le compteur mais pas les coordonnées', async () => {
		expect(
			(await b.agir(bastien, 'logistique.commandes.lister', { jour: JOUR_FICTIF })).statut
		).toBe(200);
		expect(
			(await b.agir(bastien, 'logistique.commandes.lire_source', { jour: JOUR_FICTIF })).statut
		).toBe(403);
		expect(
			(await b.agir(beatrice, 'logistique.commandes.lister', { jour: JOUR_FICTIF })).statut
		).toBe(403);
		expect((await b.agir(beatrice, 'logistique.appels.etat')).statut).toBe(200);
	});
});
