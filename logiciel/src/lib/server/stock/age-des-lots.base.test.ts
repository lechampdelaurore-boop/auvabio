import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { codeErreur, sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { alerte } from '../base/schema';
import { alerterAgeDesLots } from './age-des-lots';

// Alertes J+12 et J+15 des lots de courte durée (F12-R06, F24 ; D-085, D-108), sur le jeu de base fictif :
// L-1 (Alouettes, 6 jours), L-2 (Bouleau, 4 jours), L-3 (Combe, 3 jours), L-6 (Genêt, 1 jour) en courte durée ;
// L-4 et L-5 en longue conservation (aucune alerte) ; L-7 (Alouettes, 12 jours) déjà vidé.
describe.skipIf(sansBase)('âge des lots : alertes J+12 et J+15 (D-108)', () => {
	// Lundi 7/12/2026, 8 h à Paris : l'instant du jeu de base.
	const LUNDI = new Date('2026-12-07T08:00:00+01:00');
	const plus = (jours: number, heures = 0) =>
		new Date(LUNDI.getTime() + jours * 86_400_000 + heures * 3_600_000);
	let b: BaseNeuve;
	let claire: Appelant;
	let anne: Appelant;
	let bruno: Appelant;
	let beatrice: Appelant;

	type AlerteApi = { id: string; type: string; message: string; objet_id: string; etat: string };
	type LotApi = { id: string; numero: string; age_jours: number | null; seuil_age: string | null };
	const ok = async <T>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown>,
		a: Date
	) => {
		const r = await b.agir(qui, nom, parametres, a);
		if (r.statut !== 200) throw new Error(`${nom} : ${r.statut} ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	const alertesDe = async (qui: Appelant, a: Date) =>
		(await ok<AlerteApi[]>(qui, 'alertes.lister', { etat: 'ouverte' }, a)).filter((x) =>
			x.type.startsWith('lot_j')
		);
	const echec = async (demande: PromiseLike<unknown>) => {
		try {
			await demande;
			return 'acceptée';
		} catch (e) {
			return codeErreur(e);
		}
	};
	const lotsDuJeu = (...codes: string[]) => codes.map((c) => b.jeu.ids[c]);

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('age_lots', LUNDI);
		claire = await b.personne('Claire Coordination');
		anne = await b.personne('Anne Alouettes');
		bruno = await b.personne('Bruno Bouleau');
		beatrice = await b.personne('Béatrice Bureau');
	});
	afterAll(() => b.fermer());

	it('le jour du jeu : aucune alerte (L-7 a 12 jours mais il est vide ; la longue conservation ne compte pas)', async () => {
		expect(await alerterAgeDesLots(b.db, LUNDI)).toEqual({
			jour: '2026-12-07',
			creees: 0,
			fermees: 0
		});
	});

	it('J+12 : une alerte à la coordination et une à la ferme du lot, une seule fois', async () => {
		const mardi15 = plus(8);
		// L-1 a 14 jours, L-2 en a 12, L-3 seulement 11.
		expect(await alerterAgeDesLots(b.db, mardi15)).toMatchObject({ creees: 4, fermees: 0 });
		expect(await alerterAgeDesLots(b.db, plus(8, 1))).toMatchObject({ creees: 0, fermees: 0 });

		const coordination = await alertesDe(claire, mardi15);
		expect(coordination.map((a) => a.objet_id).sort()).toEqual(lotsDuJeu('L-1', 'L-2').sort());
		expect(coordination.every((a) => a.type === 'lot_j12')).toBe(true);
		const l1 = coordination.find((a) => a.objet_id === b.jeu.ids['L-1'])!;
		expect(l1.message).toContain('14 jours en stock');
		expect(l1.message).toContain('Le 16/12/2026');

		// Chaque ferme ne voit que l'alerte de son lot.
		expect((await alertesDe(anne, mardi15)).map((a) => a.objet_id)).toEqual(lotsDuJeu('L-1'));
		expect((await alertesDe(bruno, mardi15)).map((a) => a.objet_id)).toEqual(lotsDuJeu('L-2'));
		// Le bureau, suppléant, ne la voit qu'après le délai de remontée (4 heures).
		expect(await alertesDe(beatrice, mardi15)).toHaveLength(0);
		expect(await alertesDe(beatrice, plus(8, 5))).toHaveLength(2);
	});

	it('l’âge se lit dans la liste du stock, avec le seuil atteint', async () => {
		const lots = await ok<LotApi[]>(claire, 'stock.lots.lister', {}, plus(8));
		const par = (code: string) => lots.find((l) => l.id === b.jeu.ids[code])!;
		expect(par('L-1')).toMatchObject({ age_jours: 14, seuil_age: 'j12' });
		expect(par('L-3')).toMatchObject({ age_jours: 11, seuil_age: null });
		expect(par('L-4')).toMatchObject({ age_jours: null, seuil_age: null });
	});

	it('un lot vidé voit ses alertes se fermer seules', async () => {
		await ok(
			claire,
			'stock.mouvements.enregistrer',
			{ lot_id: b.jeu.ids['L-2'], type: 'sortie', quantite: 10, motif: 'expédition' },
			plus(8, 2)
		);
		expect(await alerterAgeDesLots(b.db, plus(8, 3))).toMatchObject({ creees: 0, fermees: 2 });
		const fermees = await b.db.select().from(alerte).where(eq(alerte.objetId, b.jeu.ids['L-2']));
		expect(fermees.map((a) => [a.etat, a.motif])).toEqual([
			['traitee', 'lot vide'],
			['traitee', 'lot vide']
		]);
		expect(await alertesDe(bruno, plus(8, 3))).toHaveLength(0);
	});

	it('J+15 : l’alerte J+15 remplace l’alerte J+12 du même lot', async () => {
		const mercredi16 = plus(9);
		// L-1 atteint 15 jours ; L-3 atteint 12 jours.
		expect(await alerterAgeDesLots(b.db, mercredi16)).toMatchObject({ creees: 4, fermees: 2 });
		const coordination = await alertesDe(claire, mercredi16);
		expect(coordination.map((a) => [a.objet_id, a.type]).sort()).toEqual(
			[
				[b.jeu.ids['L-1'], 'lot_j15'],
				[b.jeu.ids['L-3'], 'lot_j12']
			].sort()
		);
		const j15 = coordination.find((a) => a.type === 'lot_j15')!;
		expect(j15.message).toContain('à la charge de l’association');
		expect((await alertesDe(anne, mercredi16)).map((a) => a.type)).toEqual(['lot_j15']);
		const j12DeL1 = await b.db
			.select()
			.from(alerte)
			.where(and(eq(alerte.objetId, b.jeu.ids['L-1']), eq(alerte.type, 'lot_j12')));
		expect(j12DeL1.every((a) => a.motif === 'remplacée par l’alerte J+15')).toBe(true);
	});

	it('la base refuse une alerte destinée aux fermes sans la ferme concernée, et un doublon', async () => {
		const sansFerme = b.db.insert(alerte).values({
			type: 'lot_j12',
			message: 'essai',
			objetType: 'lot',
			objetId: b.jeu.ids['L-6'],
			destinataire: 'ferme',
			creeeLe: plus(9)
		});
		expect(await echec(sansFerme)).toBe('23514');
		const [existante] = await b.db
			.select()
			.from(alerte)
			.where(
				and(eq(alerte.objetId, b.jeu.ids['L-3']), inArray(alerte.destinataire, ['coordination']))
			);
		const doublon = b.db.insert(alerte).values({ ...existante, id: undefined });
		expect(await echec(doublon)).toBe('23505');
	});
});
