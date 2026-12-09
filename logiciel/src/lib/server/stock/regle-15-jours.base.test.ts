import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { codeErreur, ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { droitsDe } from '../comptes/droits';

// Règle des 15 jours / 7 jours (D-081, E-20, Q-011), en données fictives : Le Cageot propose qui porte une perte
// d'un lot de courte durée d'après son âge ; la coordination confirme ou change avec un motif ; tout est tracé ;
// la ferme voit la charge retenue et son délai de 7 jours.
describe.skipIf(sansBase)('règle des 15 jours (D-081)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 6);
	const deux = (n: number) => String(n).padStart(2, '0');
	const le = (jour: number, h = 9, mois = 12) =>
		new Date(`2026-${deux(mois)}-${deux(jour)}T${deux(h)}:00:00+01:00`);

	let claire: Appelant;
	let anne: Appelant;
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
	type Charge = {
		id: string;
		mouvement_id: string;
		age_jours: number;
		proposee: string;
		retenue: string;
		motif_changement: string | null;
		recuperable_jusqu_au: string | null;
		texte: string;
		outil_de_vente: string;
	};
	type Trace = {
		mouvements: { id: string; type: string; quantite: number }[];
		charges: Charge[];
		historique: { apres: Record<string, unknown> | null }[];
	};
	const tracer = (qui: Appelant, cle: string, instant: Date) =>
		ok<Trace>(qui, 'stock.lots.tracer', { lot: lots[cle].numero }, instant);
	const niveau = async (cle: string, a: Date) =>
		(await ok<{ id: string; niveau: number }[]>(claire, 'stock.lots.lister', { a }, a)).find(
			(l) => l.id === lots[cle].id
		)?.niveau;
	const perte = (cle: string, instant: Date, autres: Record<string, unknown> = {}) =>
		agir(
			claire,
			'stock.mouvements.enregistrer',
			{ lot_id: lots[cle].id, type: 'perte', quantite: 1, motif: 'feuilles abîmées', ...autres },
			instant
		);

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
		const t0 = le(1, 8);
		const secteur = await ok(claire, 'secteurs.creer', { nom: `Est ${s}` }, t0);
		for (const court of ['Alouettes', 'Bouleau']) {
			ids[court] = (
				await ok(
					claire,
					'fermes.creer',
					{ nom: `Ferme ${court} ${s}`, nom_court: `${court} ${s}`, secteur_id: secteur.id },
					t0
				)
			).id;
		}
		anne = await appelant(
			(
				await personneFictive(db, d.adam, 'Anne Alouettes', {
					role: 'ferme',
					fermeId: ids.Alouettes
				})
			).id
		);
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
		const planifiable = await ok(
			claire,
			'produits_planifiables.creer',
			{ nom: `Salade ${s}`, famille_id: famille.id },
			t0
		);
		ids.P1 = (
			await ok(
				claire,
				'produits.creer',
				{
					produit_planifiable_id: planifiable.id,
					conditionnement_id: colis.id,
					libelle: `P1 Salade ${s}`,
					unite_stock: 'kg',
					poids_colis_grammes: 5_000,
					zone_defaut_id: ids.froide,
					caisse_a_preciser: true
				},
				t0
			)
		).id;
		const entrer = async (cle: string, ferme: string, jour: Date, autres = {}) => {
			lots[cle] = await ok(
				claire,
				'stock.lots.creer',
				{
					produit_id: ids.P1,
					ferme_id: ids[ferme],
					quantite: 10,
					prend_effet_le: jour,
					...autres
				},
				jour
			);
		};
		// Lots entrés le mardi 1er décembre 2026.
		await entrer('A', 'Alouettes', le(1));
		await entrer('B', 'Bouleau', le(1));
		await entrer('LC', 'Alouettes', le(1), { type_stock: 'longue_conservation' });
		await entrer('DV', 'Alouettes', le(1), { type_stock: 'depot_vente' });
		await entrer('R', 'Bouleau', le(1));
	});

	it('propose la ferme avant 15 jours, l’association à partir du 15e jour, sans rien écrire', async () => {
		const j14 = await ok(claire, 'stock.pertes.proposer_charge', { lot: lots.A.numero }, le(15));
		expect(j14).toMatchObject({
			applicable: true,
			entre_le: '2026-12-01',
			sortie_le: '2026-12-15',
			age_jours: 14,
			proposee: 'ferme',
			recuperable_jusqu_au: '2026-12-22'
		});
		expect(j14.texte).toContain('colis non payés');
		expect(j14.outil_de_vente).toContain('prix à 0 €');
		const j15 = await ok(claire, 'stock.pertes.proposer_charge', { lot: lots.A.id }, le(16, 1));
		expect(j15).toMatchObject({
			age_jours: 15,
			proposee: 'association',
			recuperable_jusqu_au: null
		});
		// Une date passée donne la proposition de ce jour-là.
		const avant = await ok(
			claire,
			'stock.pertes.proposer_charge',
			{ lot: lots.A.numero, le: le(3) },
			le(16)
		);
		expect(avant).toMatchObject({ age_jours: 2, proposee: 'ferme' });
		expect(await niveau('A', le(16))).toBe(10);
	});

	it('ne s’applique pas aux autres types de stock', async () => {
		const lc = await ok(claire, 'stock.pertes.proposer_charge', { lot: lots.LC.numero }, le(20));
		expect(lc).toMatchObject({ applicable: false });
		const dv = await ok(claire, 'stock.pertes.proposer_charge', { lot: lots.DV.numero }, le(20));
		expect(dv.texte).toContain('dépôt-vente');
		// Une perte de longue conservation s'enregistre sans charge ; en donner une est refusé.
		expect((await perte('LC', le(20), { charge: 'association' })).statut).toBe(422);
		const r = await perte('LC', le(20));
		expect(r.statut).toBe(200);
		expect(r.corps.resultat).toMatchObject({ type: 'perte', charge: null });
		expect((await tracer(claire, 'LC', le(20))).charges).toEqual([]);
	});

	it('rien n’est appliqué sans la confirmation de qui porte la perte', async () => {
		const sans = await perte('A', le(15));
		expect(sans.statut).toBe(422);
		const message = JSON.stringify(sans.corps);
		expect(message).toContain('règle des 15 jours');
		expect(message).toContain('il a 14 jours');
		expect(message).toContain('à la charge de la ferme');
		expect(await niveau('A', le(15))).toBe(10);
		const inconnue = await perte('A', le(15), { charge: 'cooperative' });
		expect(inconnue.statut).toBe(400);
	});

	it('J14 : la coordination confirme la proposition ; la ferme a 7 jours pour récupérer ses colis', async () => {
		const r = await perte('A', le(15), { charge: 'ferme' });
		expect(r.statut).toBe(200);
		const m = r.corps.resultat as { id: string; charge: Charge };
		expect(m.charge).toMatchObject({
			mouvement_id: m.id,
			age_jours: 14,
			proposee: 'ferme',
			retenue: 'ferme',
			motif_changement: null,
			recuperable_jusqu_au: '2026-12-22',
			confirmee_par_type: 'utilisateur',
			confirmee_par: claire.id
		});
		expect(await niveau('A', le(15))).toBe(9);
		// Tracé dans l'historique du lot.
		const trace = await tracer(claire, 'A', le(15));
		expect(
			trace.historique.some(
				(h) => (h.apres?.regle_15_jours as { retenue?: string } | undefined)?.retenue === 'ferme'
			)
		).toBe(true);
	});

	it('J15 : changer la proposition exige un motif, gardé et tracé', async () => {
		const sansMotif = await perte('B', le(16), { charge: 'ferme' });
		expect(sansMotif.statut).toBe(422);
		expect(JSON.stringify(sansMotif.corps)).toContain('motif du changement');
		expect(await niveau('B', le(16))).toBe(10);
		const r = await perte('B', le(16), {
			charge: 'ferme',
			motif_charge: 'colis abîmés dès la livraison'
		});
		expect(r.statut).toBe(200);
		expect((r.corps.resultat as { charge: Charge }).charge).toMatchObject({
			age_jours: 15,
			proposee: 'association',
			retenue: 'ferme',
			motif_changement: 'colis abîmés dès la livraison',
			recuperable_jusqu_au: '2026-12-23'
		});
		// Confirmer à J15 : l'association porte la perte, pas de délai.
		const asso = await perte('B', le(17), { charge: 'association' });
		expect((asso.corps.resultat as { charge: Charge }).charge).toMatchObject({
			proposee: 'association',
			retenue: 'association',
			recuperable_jusqu_au: null
		});
	});

	it('la ferme voit la charge retenue et son délai, pas le motif ni qui a confirmé', async () => {
		const pourClaire = await tracer(claire, 'A', le(16));
		expect(pourClaire.charges).toHaveLength(1);
		const pourAnne = await tracer(anne, 'A', le(16));
		expect(pourAnne.charges[0]).toMatchObject({
			retenue: 'ferme',
			recuperable_jusqu_au: '2026-12-22',
			motif_changement: null,
			confirmee_par: null
		});
		expect(pourAnne.charges[0].texte).toContain('jusqu’au 22/12/2026');
		// Le lot de l'autre ferme reste invisible pour elle.
		expect((await agir(anne, 'stock.lots.tracer', { lot: lots.B.numero }, le(16))).statut).toBe(
			404
		);
		const pourClaireB = await tracer(claire, 'B', le(17));
		expect(pourClaireB.charges[0].motif_changement).toBe('colis abîmés dès la livraison');
	});

	it('une charge ne se modifie ni ne s’efface ; la base refuse une proposition contraire à la règle', async () => {
		const [c] = await sql<{ id: string; mouvement_id: string }[]>`
			select id, mouvement_id from charge_perte where lot_id = ${lots.A.id}`;
		await expect(
			sql`update charge_perte set retenue = 'association' where id = ${c.id}`
		).rejects.toSatisfy((e) => codeErreur(e) === 'CG001');
		await expect(sql`delete from charge_perte where id = ${c.id}`).rejects.toSatisfy(
			(e) => codeErreur(e) === 'CG001'
		);
		const [m] = await sql<{ id: string }[]>`
			select id from mouvement_stock where lot_id = ${lots.LC.id} and type = 'perte'`;
		await expect(
			sql`insert into charge_perte (mouvement_id, lot_id, ferme_id, entre_le, sortie_le, age_jours,
				proposee, retenue, recuperable_jusqu_au, confirmee_par_type)
				values (${m.id}, ${lots.LC.id}, ${ids.Alouettes}, '2026-12-01', '2026-12-20', 19,
				'ferme', 'ferme', '2026-12-27', 'systeme')`
		).rejects.toSatisfy((e) => codeErreur(e) === '23514');
	});

	it('relevé validé en perte : la charge se confirme avec la ligne, sinon la validation est refusée', async () => {
		const brouillon = await ok<{ id: string; version: number }>(
			bastien,
			'requetes.creer_brouillon',
			{
				type: 'releve_stock',
				lignes: [{ cible: lots.R.numero, quantite: 7 }],
				zone_id: ids.froide,
				saisie_le: le(18, 7),
				cle_appareil: `tel-${randomUUID()}`
			},
			le(18, 7)
		);
		const q = await ok<{ id: string; version: number; lignes: { id: string }[] }>(
			bastien,
			'requetes.envoyer',
			{ id: brouillon.id, version: brouillon.version },
			le(18, 7)
		);
		const ligne = q.lignes[0].id;
		const valider = async () => {
			const r = await ok<{ id: string; version: number }>(
				claire,
				'requetes.lire',
				{ id: q.id },
				le(18, 8)
			);
			return agir(
				claire,
				'requetes.valider_lignes',
				{ id: r.id, version: r.version, lignes: [ligne] },
				le(18, 8)
			);
		};
		await ok(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne, en_perte: true, motif: 'pourri' },
			le(18, 8)
		);
		const refus = await valider();
		expect(refus.statut).toBe(422);
		expect(JSON.stringify(refus.corps)).toContain('règle des 15 jours');
		expect(await niveau('R', le(18, 8))).toBe(10);
		// Lot de 17 jours : l'association est proposée ; la coordination la change, avec son motif.
		await ok(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne, charge: 'ferme', motif_charge: 'défaut signalé par la ferme' },
			le(18, 8)
		);
		expect((await valider()).statut).toBe(200);
		expect(await niveau('R', le(18, 8))).toBe(7);
		const trace = await tracer(claire, 'R', le(18, 8));
		expect(trace.charges[0]).toMatchObject({
			age_jours: 17,
			proposee: 'association',
			retenue: 'ferme',
			motif_changement: 'défaut signalé par la ferme',
			recuperable_jusqu_au: '2026-12-25'
		});
		const perteR = trace.mouvements.find((m) => m.type === 'perte');
		expect(perteR?.quantite).toBe(-3);
		expect(trace.charges[0].mouvement_id).toBe(perteR?.id);
	});
});
