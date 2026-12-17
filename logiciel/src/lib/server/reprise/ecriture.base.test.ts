import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { historique, ferme, produit, conditionnement } from '../base/schema';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { sansBase } from '../base/essais/base-de-test';
import { DECISIONS_S13_08, fichiersDuJeu, jeuR } from '../../reprise/essais/jeu-r';
import { empreinteDossier } from '../../reprise/rapport';
import { versEntier } from '../../reprise/simulation';
import { baseDEssai } from './ecriture';
import { ecrireDepuisDossier, simulerDansLaBase } from './lancer';
import { repriseOffre, reprisePlanification, repriseVenteMois } from './schema';

// Scénarios S13-12 à S13-20 du lot 13 (scenarios/lot-13.md) : jeu « R » repris dans une base d'essai qui
// contient déjà le jeu de base fictif. Données toutes inventées.
describe.skipIf(sansBase)('reprise de Zandoly : écriture dans une base d’essai (lot 13.3)', () => {
	const INSTANT = new Date('2026-12-17T10:00:00+01:00');
	let b: BaseNeuve;
	const jeu = jeuR();
	const dossier = () => {
		const f = fichiersDuJeu(jeu);
		f.set('decisions.csv', DECISIONS_S13_08);
		return f;
	};

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('reprise', INSTANT);
	});
	afterAll(async () => b?.fermer());

	it('S13-12 : sans l’empreinte de la simulation, ou après un changement des décisions, rien n’est écrit', async () => {
		const f = dossier();
		await expect(ecrireDepuisDossier(b.db, f, undefined)).rejects.toThrow(
			'faites d’abord la simulation'
		);
		const empreinte = empreinteDossier(f);
		f.set('decisions.csv', `${DECISIONS_S13_08}\nplanification;PLA-0001;ignorer;;`);
		await expect(ecrireDepuisDossier(b.db, f, empreinte)).rejects.toThrow(
			'faites d’abord la simulation'
		);
		expect(await b.db.select().from(reprisePlanification)).toHaveLength(0);
	});

	it('S13-13 : base d’essai seulement', () => {
		expect(baseDEssai('postgres://cageot@localhost:5432/cageot')).toBe(false);
		expect(baseDEssai('postgres://cageot@localhost:5432/cageot_essai_reprise')).toBe(true);
		expect(baseDEssai('postgres://cageot@localhost:5432/cageot_reprise_17')).toBe(true);
	});

	it('S13-14 à S13-16 : tout est repris, relu égal à l’attendu ; verdict « écart nul ou expliqué »', async () => {
		const f = dossier();
		const { rapport: simulation } = await simulerDansLaBase(b.db, f);
		expect(simulation.casOuverts).toBe(0);
		const r = await ecrireDepuisDossier(b.db, f, simulation.empreinte);
		expect(r.ecarts).toEqual([]);
		expect(r.verdict).toBe('écart nul ou expliqué');
		expect(r.obtenus!.nombres).toMatchObject({
			fermes: 30,
			produits_planifiables: 100,
			produits_planifiables_inactifs: 10,
			produits: 900,
			produits_inactifs: 140,
			campagnes: 3,
			planifications: 2000,
			offres: 300,
			lignes_offre: 1500,
			stocks_longue_conservation: 10,
			sorties_longue_conservation: 40,
			ventes_lignes: 3000
		});
		expect(r.creations).toMatchObject({
			fermes: 30,
			produits: 900,
			planifications: 2000,
			offres: 300
		});
		// S13-15 : la ferme, son nom court proposé, sa référence, et sa création tracée au nom du système.
		const [f07] = await b.db.select().from(ferme).where(eq(ferme.refZandoly, 'FERMER07'));
		expect(f07).toMatchObject({
			nom: "Ferme d'essai 07",
			nomCourt: "Ferme d'essai 07",
			etat: 'active'
		});
		const traces = await b.db
			.select()
			.from(historique)
			.where(and(eq(historique.objetType, 'ferme'), eq(historique.objetId, f07.id)));
		expect(traces).toEqual([
			expect.objectContaining({ action: 'creation', auteurType: 'systeme', voie: 'systeme' })
		]);
		// S13-16 : un article au kilo et un article à la pièce.
		const [r0010] = await b.db
			.select({ p: produit, c: conditionnement })
			.from(produit)
			.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
			.where(eq(produit.refZandoly, 'R0010'));
		expect(r0010.p).toMatchObject({
			uniteStock: 'kg',
			poidsColisGrammes: 1000,
			caisseAPreciser: true,
			emballageId: null
		});
		expect(r0010.c.nom.toLowerCase()).toBe('colis 1 kg');
		const [r0081] = await b.db
			.select({ p: produit, c: conditionnement })
			.from(produit)
			.innerJoin(conditionnement, eq(conditionnement.id, produit.conditionnementId))
			.where(eq(produit.refZandoly, 'R0081'));
		expect(r0081.p.uniteStock).toBe('piece');
		expect(r0081.c).toMatchObject({ nom: 'Botte (x6)', unitesParColis: 6 });
		const [annulee] = await b.db
			.select()
			.from(repriseOffre)
			.where(eq(repriseOffre.refZandoly, 'OFR-0280'));
		expect(annulee.etat).toBe('annulee');
	});

	it('S13-17 : relancée sur le même dossier, la reprise ne crée rien de plus', async () => {
		const f = dossier();
		const r = await ecrireDepuisDossier(b.db, f, empreinteDossier(f));
		expect(r.verdict).toBe('écart nul ou expliqué');
		expect(Object.values(r.creations!).every((n) => n === 0)).toBe(true);
		expect(r.differences).toEqual([]);
		expect(await b.db.select().from(reprisePlanification)).toHaveLength(2000);
	});

	it('S13-18 : un nom changé dans la source est signalé, jamais écrasé', async () => {
		const copie = structuredClone(jeu);
		copie.supplier[11].supplier_name = 'Ferme d’essai douze';
		const f = fichiersDuJeu(copie);
		f.set('decisions.csv', DECISIONS_S13_08);
		const r = await ecrireDepuisDossier(b.db, f, empreinteDossier(f));
		expect(r.differences).toEqual([
			{
				objet: 'ferme',
				ref: 'FERMER12',
				champ: 'nom',
				avant: "Ferme d'essai 12",
				source: 'Ferme d’essai douze'
			}
		]);
		const [f12] = await b.db.select().from(ferme).where(eq(ferme.refZandoly, 'FERMER12'));
		expect(f12.nom).toBe("Ferme d'essai 12");
	});

	it('S13-19 : ventes de juin relues identiques au fichier, par type de livraison', async () => {
		const ventes = await b.db
			.select()
			.from(repriseVenteMois)
			.where(eq(repriseVenteMois.mois, '2026-06-01'));
		const juin = jeu.commande.filter((c) => c.date.startsWith('2026-06'));
		for (const type of ['en transit', 'en direct', 'expédition stock']) {
			const source = juin.filter((c) => c.type_livraison === type);
			const lues = ventes.filter((v) => v.typeLivraison === type);
			expect(lues.reduce((s, v) => s + v.lignes, 0)).toBe(source.length);
			expect(lues.reduce((s, v) => s + v.montantCentimes, 0)).toBe(
				source.reduce((s, c) => s + versEntier(c.montant, 2), 0)
			);
			expect(lues.reduce((s, v) => s + v.poidsMilliemes, 0)).toBe(
				source.reduce((s, c) => s + versEntier(c.poids, 3), 0)
			);
		}
	});

	it('S13-20 : les lancements, pour l’administration ; refusés à une ferme', async () => {
		const adam = await b.personne('Adam Admin');
		const r = await b.agir(adam, 'reprise.lancements', {});
		expect(r.statut).toBe(200);
		const lancements = r.corps.resultat as {
			mode: string;
			verdict: string;
			resume: { creations: Record<string, number> };
		}[];
		expect(lancements).toHaveLength(3);
		expect(lancements.map((l) => l.verdict)).toEqual([
			'écart nul ou expliqué',
			'écart nul ou expliqué',
			'écart nul ou expliqué'
		]);
		expect(lancements[2].resume.creations.fermes).toBe(30);
		expect(lancements[0]).not.toHaveProperty('bilan');
		const anne = await b.personne('Anne Alouettes');
		expect((await b.agir(anne, 'reprise.lancements', {})).statut).toBe(403);
	});
});
