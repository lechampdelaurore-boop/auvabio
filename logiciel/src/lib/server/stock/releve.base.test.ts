import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { droitsDe } from '../comptes/droits';

// Relevé de stock en requête (lot 3.2a) : S3-04 (sans la photo), S3-05 à S3-09, S3-10 (sans la photo ni le
// justificatif), S3-15 ; F12-T09 ; D-035 (le relevé validé recale le stock).
describe.skipIf(sansBase)('relevé de stock en requête (lot 3.2)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 6);
	const deux = (n: number) => String(n).padStart(2, '0');
	const le = (jour: number, h: number, min = 0) =>
		new Date(`2026-12-${deux(jour)}T${deux(h)}:${deux(min)}:00+01:00`);

	let claire: Appelant;
	let bastien: Appelant;
	const ids: Record<string, string> = {};
	const lots: Record<string, { id: string; numero: string }> = {};

	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown>, instant: Date) =>
		executerAction(
			db,
			qui,
			nom,
			{
				parametres: JSON.parse(JSON.stringify(parametres)) as Record<string, unknown>,
				cleDemande: `cle-${randomUUID()}`
			},
			instant
		);
	const ok = async <T = Record<string, unknown> & { id: string; version: number }>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown>,
		instant: Date
	) => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	type Ligne = {
		id: string;
		numero: number;
		cible: string;
		libelle: string;
		theorique: number | null;
		ecart: number | null;
		couleur: string;
		etat: string;
		autres_saisies: number;
	};
	type Requete = { id: string; version: number; etat: string; lignes: Ligne[]; rejouee?: boolean };
	type Mouvement = {
		type: string;
		quantite: number;
		prend_effet_le: string;
		motif: string | null;
		ligne_requete_id: string | null;
	};

	const niveau = async (cle: string, a: Date) =>
		(await ok<{ id: string; niveau: number }[]>(claire, 'stock.lots.lister', { a }, a)).find(
			(l) => l.id === lots[cle].id
		)?.niveau;
	const mouvements = async (cle: string, instant: Date) =>
		(
			await ok<{ mouvements: Mouvement[] }>(
				claire,
				'stock.lots.tracer',
				{ lot: lots[cle].numero },
				instant
			)
		).mouvements;
	const ligneDe = (q: Requete, cible: string) => {
		const l = q.lignes.find((x) => x.cible === cible);
		if (!l) throw new Error(`ligne ${cible} absente`);
		return l;
	};
	const releve = async (
		lignes: Record<string, unknown>[],
		saisieLe: Date,
		envoiLe: Date,
		cle = `tel-${randomUUID()}`
	) => {
		const b = await ok<Requete>(
			bastien,
			'requetes.creer_brouillon',
			{ type: 'releve_stock', lignes, zone_id: ids.froide, saisie_le: saisieLe, cle_appareil: cle },
			envoiLe
		);
		return ok<Requete>(bastien, 'requetes.envoyer', { id: b.id, version: b.version }, envoiLe);
	};

	beforeAll(async () => {
		const d = await direction(db);
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		claire = await appelant(
			(await personneFictive(db, d.adam, 'Claire Coordination', { role: 'coordination' })).id
		);
		bastien = await appelant(
			(await personneFictive(db, d.adam, 'Bastien Bâtiment', { role: 'batiment' })).id
		);
		const t0 = le(1, 9);
		const secteur = await ok(claire, 'secteurs.creer', { nom: `Sud ${s}` }, t0);
		for (const court of ['Alouettes', 'Bouleau', 'Combe', 'Genêt']) {
			ids[court] = (
				await ok(
					claire,
					'fermes.creer',
					{ nom: `Ferme ${court} ${s}`, nom_court: `${court} ${s}`, secteur_id: secteur.id },
					t0
				)
			).id;
		}
		const site = await ok(
			claire,
			'sites.creer',
			{ nom: `Plateforme ${s}`, role: 'principale' },
			t0
		);
		ids.froide = (
			await ok(
				claire,
				'zones.creer',
				{ site_id: site.id, nom: 'Chambre froide', ordre_releve: 1 },
				t0
			)
		).id;
		const famille = await ok(claire, 'familles.creer', { nom: `Légumes ${s}` }, t0);
		const colis = await ok(
			claire,
			'conditionnements.creer',
			{ nom: `colis 5 kg ${s}`, poids_net_grammes: 5_000 },
			t0
		);
		for (const [code, nom] of [
			['P1', 'Carotte'],
			['P3', 'Poireau'],
			['P6', 'Laitue']
		]) {
			const planifiable = await ok(
				claire,
				'produits_planifiables.creer',
				{ nom: `${nom} ${s}`, famille_id: famille.id },
				t0
			);
			ids[code] = (
				await ok(
					claire,
					'produits.creer',
					{
						produit_planifiable_id: planifiable.id,
						conditionnement_id: colis.id,
						libelle: `${code} ${nom} ${s}`,
						unite_stock: 'kg',
						poids_colis_grammes: 5_000,
						zone_defaut_id: ids.froide,
						caisse_a_preciser: true
					},
					t0
				)
			).id;
		}
		const entrer = async (
			cle: string,
			produit: string,
			ferme: string,
			jour: Date,
			quantite: number
		) => {
			lots[cle] = await ok(
				claire,
				'stock.lots.creer',
				{ produit_id: ids[produit], ferme_id: ids[ferme], quantite, prend_effet_le: jour },
				jour
			);
		};
		await entrer('L1', 'P1', 'Alouettes', le(1, 9), 6);
		await entrer('L2', 'P1', 'Bouleau', le(3, 9), 10);
		await entrer('L3', 'P3', 'Combe', le(4, 9), 8);
		await entrer('L6', 'P6', 'Genêt', le(6, 9), 4);
		// S3-02, lundi 9 h : 4 colis de L2 sortent.
		await ok(
			claire,
			'stock.mouvements.enregistrer',
			{ lot_id: lots.L2.id, type: 'sortie', quantite: 4, motif: 'expédition' },
			le(7, 9)
		);
	});

	let mardi: Requete;
	const nouveauP3 = () => `nouveau:${ids.P3}`;

	it('S3-04 et S3-05 : le relevé hors ligne arrive une seule fois, daté de la saisie ; F12-T09 : rien ne bouge', async () => {
		const lignes = [
			{ cible: lots.L1.numero, quantite: 6 },
			{ cible: lots.L2.numero, quantite: 5 },
			{ cible: lots.L3.numero, non_trouve: true },
			{ cible: lots.L6.numero, quantite: 4 },
			{ cible: nouveauP3(), quantite: 3 }
		];
		const cle = `telephone-${s}-0001`;
		const parametres = {
			type: 'releve_stock',
			lignes,
			zone_id: ids.froide,
			saisie_le: le(8, 7, 30),
			cle_appareil: cle
		};
		const premier = await ok<Requete>(
			bastien,
			'requetes.creer_brouillon',
			parametres,
			le(8, 7, 50)
		);
		const rejoue = await ok<Requete>(bastien, 'requetes.creer_brouillon', parametres, le(8, 7, 51));
		expect(rejoue.id).toBe(premier.id);
		expect(rejoue.rejouee).toBe(true);
		mardi = await ok<Requete>(
			bastien,
			'requetes.envoyer',
			{ id: premier.id, version: premier.version },
			le(8, 7, 51)
		);
		expect(ligneDe(mardi, lots.L2.numero)).toMatchObject({
			theorique: 6,
			ecart: -1,
			couleur: 'rouge'
		});
		expect(ligneDe(mardi, nouveauP3()).libelle).toContain('ferme à identifier');
		expect(ligneDe(mardi, lots.L1.numero).libelle).toBe(
			`${lots.L1.numero} · P1 Carotte ${s} · Alouettes ${s}`
		);
		// Rien d'officiel ne change avant la validation.
		expect(await niveau('L2', le(8, 8))).toBe(6);
	});

	it('refuse une cible qui n’est ni un lot connu ni un lot non prévu', async () => {
		const r = await agir(
			bastien,
			'requetes.creer_brouillon',
			{ type: 'releve_stock', lignes: [{ cible: 'L-26-99999999', quantite: 1 }] },
			le(8, 8)
		);
		expect(r.statut).toBe(422);
		const r2 = await agir(
			bastien,
			'requetes.creer_brouillon',
			{ type: 'releve_stock', lignes: [{ cible: 'carottes', quantite: 1 }] },
			le(8, 8)
		);
		expect(r2.statut).toBe(422);
	});

	it('S3-06 : la comparaison se fait à l’heure de la saisie ; S3-07 : l’écart validé recale le lot', async () => {
		await ok(
			claire,
			'stock.mouvements.enregistrer',
			{ lot_id: lots.L1.id, type: 'sortie', quantite: 1, motif: 'expédition' },
			le(8, 8, 40)
		);
		const a9h = await ok<Requete[]>(claire, 'requetes.a_controler', {}, le(8, 9));
		const q = a9h.find((x) => x.id === mardi.id);
		if (!q) throw new Error('relevé absent de « À contrôler »');
		expect(ligneDe(q, lots.L1.numero)).toMatchObject({ theorique: 6, ecart: 0, couleur: 'vert' });
		const fait = await ok<Requete & { validees: number[] }>(
			claire,
			'requetes.valider_lignes',
			{ id: q.id, version: q.version, sans_ecart: true },
			le(8, 9)
		);
		// L1 (6 = 6) et L6 (4 = 4) ; ni l'écart de L2, ni le non trouvé, ni le lot non prévu.
		expect(fait.validees.sort()).toEqual([1, 4]);
		expect(await niveau('L1', le(8, 9))).toBe(5);
		expect((await mouvements('L1', le(8, 9))).map((m) => m.type)).toEqual(['entree', 'sortie']);

		const lue = await ok<Requete>(claire, 'requetes.lire', { id: q.id }, le(8, 9, 5));
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: q.id, version: lue.version, lignes: [ligneDe(lue, lots.L2.numero).id] },
			le(8, 9, 5)
		);
		expect(await niveau('L2', le(8, 9, 5))).toBe(5);
		const recalage = (await mouvements('L2', le(8, 9, 5))).at(-1);
		expect(recalage).toMatchObject({
			type: 'recalage',
			quantite: -1,
			motif: 'recalage par relevé',
			ligne_requete_id: ligneDe(lue, lots.L2.numero).id
		});
		expect(new Date(recalage?.prend_effet_le ?? 0).getTime()).toBe(le(8, 7, 30).getTime());
	});

	it('S3-08 : un « non trouvé » renvoyé puis retrouvé se valide sans mouvement', async () => {
		const lue = await ok<Requete>(claire, 'requetes.lire', { id: mardi.id }, le(8, 9, 10));
		const ligne = ligneDe(lue, lots.L3.numero);
		await ok(
			claire,
			'requetes.renvoyer_ligne',
			{ ligne_id: ligne.id, commentaire: 'derrière la palette ?' },
			le(8, 9, 10)
		);
		await ok(bastien, 'requetes.corriger_ligne', { ligne_id: ligne.id, quantite: 8 }, le(8, 9, 30));
		const avant = await ok<Requete>(bastien, 'requetes.lire', { id: mardi.id }, le(8, 9, 31));
		await ok(bastien, 'requetes.envoyer', { id: mardi.id, version: avant.version }, le(8, 9, 31));
		const renvoyee = await ok<Requete>(claire, 'requetes.lire', { id: mardi.id }, le(8, 9, 40));
		expect(ligneDe(renvoyee, lots.L3.numero)).toMatchObject({ ecart: 0, etat: 'en_attente' });
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: mardi.id, version: renvoyee.version, lignes: [ligne.id] },
			le(8, 9, 40)
		);
		expect(await niveau('L3', le(8, 9, 40))).toBe(8);
		expect((await mouvements('L3', le(8, 9, 40))).map((m) => m.type)).toEqual(['entree']);
	});

	it('S3-09 : le lot non prévu n’entre qu’une fois sa ferme choisie, avec l’origine « trouvé au relevé »', async () => {
		const lue = await ok<Requete>(claire, 'requetes.lire', { id: mardi.id }, le(8, 9, 50));
		const ligne = ligneDe(lue, nouveauP3());
		const sansFerme = await agir(
			claire,
			'requetes.valider_lignes',
			{ id: mardi.id, version: lue.version, lignes: [ligne.id] },
			le(8, 9, 50)
		);
		expect(sansFerme.statut).toBe(422);
		expect(JSON.stringify(sansFerme.corps)).toContain('choisissez la ferme');
		// L'auteur ne précise pas sa propre saisie.
		expect(
			(
				await agir(
					bastien,
					'requetes.completer_ligne',
					{ ligne_id: ligne.id, ferme_id: ids.Combe },
					le(8, 9, 50)
				)
			).statut
		).toBe(403);
		const precise = await ok<Requete>(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne.id, ferme_id: ids.Combe },
			le(8, 9, 51)
		);
		expect(ligneDe(precise, nouveauP3()).cible).toBe(nouveauP3());
		const r = await ok<Requete>(claire, 'requetes.lire', { id: mardi.id }, le(8, 9, 52));
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: mardi.id, version: r.version, lignes: [ligne.id] },
			le(8, 9, 52)
		);
		const combe = await ok<
			{ id: string; numero: string; niveau: number; zone_id: string; origine: string }[]
		>(claire, 'stock.lots.lister', { ferme_id: ids.Combe, produit_id: ids.P3 }, le(8, 10));
		const nouveau = combe.find((l) => l.id !== lots.L3.id);
		expect(nouveau).toMatchObject({ niveau: 3, zone_id: ids.froide, origine: 'trouve_au_releve' });
		const trace = await ok<{
			mouvements: Mouvement[];
			historique: { apres: Record<string, unknown> }[];
		}>(claire, 'stock.lots.tracer', { lot: nouveau?.numero }, le(8, 10));
		expect(trace.mouvements[0]).toMatchObject({
			type: 'entree',
			quantite: 3,
			ligne_requete_id: ligne.id
		});
		expect(trace.historique[0].apres.ligne_requete_id).toBe(ligne.id);
		const finie = await ok<Requete>(claire, 'requetes.lire', { id: mardi.id }, le(8, 10));
		expect(finie.etat).toBe('validee');
	});

	it('S3-10 : l’écart validé en perte, avec son motif', async () => {
		const mercredi = await releve(
			[{ cible: lots.L6.numero, quantite: 2 }],
			le(9, 7, 30),
			le(9, 7, 40)
		);
		const ligne = ligneDe(mercredi, lots.L6.numero);
		expect(ligne.ecart).toBe(-2);
		await ok(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne.id, en_perte: true, motif: 'feuilles pourries', charge: 'ferme' },
			le(9, 8)
		);
		const r = await ok<Requete>(claire, 'requetes.lire', { id: mercredi.id }, le(9, 8));
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: mercredi.id, version: r.version, lignes: [ligne.id] },
			le(9, 8)
		);
		expect(await niveau('L6', le(9, 8))).toBe(2);
		expect((await mouvements('L6', le(9, 8))).at(-1)).toMatchObject({
			type: 'perte',
			quantite: -2,
			motif: 'feuilles pourries',
			ligne_requete_id: ligne.id
		});
		// Un lot existant ne change pas de ferme au relevé.
		const autre = await releve([{ cible: lots.L6.numero, quantite: 2 }], le(9, 9), le(9, 9));
		const refus = await agir(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligneDe(autre, lots.L6.numero).id, ferme_id: ids.Combe },
			le(9, 9)
		);
		expect(refus.statut).toBe(422);
	});

	it('S3-15 : deux relevés du même lot en attente sont signalés à la personne qui contrôle', async () => {
		await releve([{ cible: lots.L2.numero, quantite: 5 }], le(10, 7, 30), le(10, 7, 40));
		await releve([{ cible: lots.L2.numero, quantite: 4 }], le(10, 7, 35), le(10, 7, 45));
		const liste = await ok<Requete[]>(claire, 'requetes.a_controler', {}, le(10, 8));
		const lignesL2 = liste
			.flatMap((q) => q.lignes)
			.filter((l) => l.cible === lots.L2.numero && l.etat === 'en_attente');
		expect(lignesL2).toHaveLength(2);
		expect(lignesL2.every((l) => l.autres_saisies === 1)).toBe(true);
	});
});
