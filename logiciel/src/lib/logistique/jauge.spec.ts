import { describe, expect, it } from 'vitest';
import { fraction } from './fraction';
import {
	calculerJauge,
	type CaisseJauge,
	type CapaciteJauge,
	type Charge,
	ChargeInvalide,
	type ProduitJauge,
	SEUILS_DE_DEPART,
	texteIncomplete
} from './jauge';

// Jeu fictif du lot 14 (docs/cahier-des-charges/scenarios/lot-14.md § 1).
const caisses = new Map<string, CaisseJauge>(
	(
		[
			['GH', fraction(1), 2000],
			['GB', fraction(2, 3), 1000],
			['PH', fraction(1, 2), 1000],
			['PB', fraction(1, 3), 500]
		] as const
	).map(([code, coefficient, poidsVideGrammes]) => [
		code,
		{ code, coefficient, poidsVideGrammes, placeVide: null }
	])
);
const produit = (
	ref: string,
	poidsColisGrammes: number | null,
	caisse: ProduitJauge['caisse']
): [string, ProduitJauge] => [ref, { ref, libelle: ref, poidsColisGrammes, caisse }];
const produits = new Map<string, ProduitJauge>([
	produit('P1 Carotte', 10_000, { nature: 'caisse', code: 'PH' }),
	produit('P2 Carotte', 5_000, { nature: 'caisse', code: 'PB' }),
	produit('P3 Poireau', 5_000, { nature: 'caisse', code: 'GB' }),
	produit('P4 Butternut', 10_000, { nature: 'caisse', code: 'GH' }),
	produit('P5 Pomme de terre', 25_000, { nature: 'sans_caisse', encombrement: fraction(1, 2) }),
	produit('P6 Laitue', 4_800, { nature: 'a_preciser' }),
	produit('GH 15 kg', 15_000, { nature: 'caisse', code: 'GH' }),
	produit('GB 10 kg', 10_000, { nature: 'caisse', code: 'GB' })
]);
const V1: CapaciteJauge = {
	volume: fraction(60),
	poidsGrammes: 900_000,
	reserveVolume: fraction(0),
	reservePoidsGrammes: 0
};
const V2: CapaciteJauge = { ...V1, volume: fraction(40), poidsGrammes: 600_000 };
const V3: CapaciteJauge = {
	volume: fraction(80),
	poidsGrammes: 1_200_000,
	reserveVolume: fraction(20),
	reservePoidsGrammes: 200_000
};
const V4: CapaciteJauge = { ...V1, volume: null, poidsGrammes: null };

const colis = (produitRef: string, n: number, charge = 0, depose = 1, transit = false): Charge => ({
	nature: 'colis',
	produitRef,
	colis: n,
	charge,
	depose,
	transit
});
const jauge = (charges: Charge[], capacite = V1, arrets = 0) =>
	calculerJauge({ arrets, charges, produits, caisses, capacite, seuils: SEUILS_DE_DEPART });

// S14-01 : 30 colis en GH et 30 en GB pesant 700 kg (net).
const s1401 = [colis('GH 15 kg', 20), colis('P4 Butternut', 10), colis('GB 10 kg', 30)];

describe('jauge des camions (lot 14.2)', () => {
	it('S14-01 : 50 GH (83 %) et 790 kg (88 %), en vert (F15-T06)', () => {
		const j = jauge(s1401);
		expect(j.volume.auPlusHaut).toEqual({ n: 50, d: 1 });
		expect(j.volume.pourcentage).toBe(83);
		expect(j.poids.auPlusHaut).toBe(790_000);
		expect(j.poids.pourcentage).toBe(88);
		expect(j.couleur).toBe('vert');
		expect(j.incomplete).toBe(false);
	});

	it('S14-02 : 4 colis de 10 kg en GH de plus : 54 GH (90 %), 838 kg (93 %), orange (F15-T07)', () => {
		const j = jauge([...s1401, colis('P4 Butternut', 4)]);
		expect(j.volume.auPlusHaut).toEqual({ n: 54, d: 1 });
		expect(j.volume.pourcentage).toBe(90);
		expect(j.poids.auPlusHaut).toBe(838_000);
		expect(j.poids.pourcentage).toBe(93);
		expect(j.volume.couleur).toBe('orange');
		expect(j.couleur).toBe('orange');
	});

	it('S14-03 : 3 colis « caisse à préciser » : incomplète, 3 colis non comptés, rien de deviné (F15-T08)', () => {
		const j = jauge([...s1401, colis('P6 Laitue', 3)]);
		expect(j.incomplete).toBe(true);
		expect(j.colisNonComptes).toBe(3);
		expect(j.manques).toEqual(['P6 Laitue : caisse à préciser']);
		expect(j.volume.auPlusHaut).toEqual({ n: 50, d: 1 });
		expect(texteIncomplete(j)).toBe(
			'incomplète : 3 colis non comptés (P6 Laitue : caisse à préciser)'
		);
	});

	it('S14-04 : véhicule sans capacité : totaux sans pourcentage ni couleur (F15-T09)', () => {
		const j = jauge(s1401, V4);
		expect(j.volume.auPlusHaut).toEqual({ n: 50, d: 1 });
		expect(j.poids.auPlusHaut).toBe(790_000);
		expect([j.volume.pourcentage, j.poids.pourcentage, j.couleur]).toEqual([null, null, null]);
	});

	it('S14-05 : collecte en route : le plus haut, 55 GH, est atteint au 2e arrêt (F15-T10)', () => {
		const j = jauge(
			[
				colis('P4 Butternut', 10, 0, 1),
				colis('P4 Butternut', 30, 0, 3),
				colis('P4 Butternut', 25, 2, 4)
			],
			V1,
			3
		);
		expect(j.profil.map((p) => p.volume.n)).toEqual([40, 30, 55, 25]);
		expect(j.volume.auPlusHaut).toEqual({ n: 55, d: 1 });
		expect(j.volume.point).toBe(2);
	});

	it('S14-07 : 9 PB, 2 PH, 3 GB font exactement 6 GH', () => {
		const j = jauge([colis('P2 Carotte', 9), colis('P1 Carotte', 2), colis('P3 Poireau', 3)]);
		expect(j.volume.auPlusHaut).toEqual({ n: 6, d: 1 });
	});

	it('S14-08 : la même tournée de 50 GH : 83 % avec V1, 125 % et rouge avec V2 (F15-T15)', () => {
		expect(jauge(s1401, V1).volume.pourcentage).toBe(83);
		const j = jauge(s1401, V2);
		expect(j.volume.pourcentage).toBe(125);
		expect(j.couleur).toBe('rouge');
	});

	it('S14-09 : réserve : 60 GH et 1 000 kg disponibles ; 57 GH = 95 %, orange ; réserve à part (F15-T16)', () => {
		const j = jauge(
			[colis('P4 Butternut', 57)].map((c) => ({ ...c })),
			V3
		);
		expect(j.volume.disponible).toEqual({ n: 60, d: 1 });
		expect(j.poids.disponible).toBe(1_000_000);
		expect(j.volume.pourcentage).toBe(95);
		expect(j.couleur).toBe('orange');
		expect(j.reserve).toEqual({ volume: { n: 20, d: 1 }, poidsGrammes: 200_000 });
	});

	it('S14-11 : chargement en plus (palettes vides) jusqu’à l’arrêt 2 (F15-T13)', () => {
		const palettes: Charge = {
			nature: 'libre',
			libelle: 'palettes vides',
			volume: fraction(4),
			poidsGrammes: 40_000,
			charge: 0,
			depose: 2
		};
		const j = jauge([colis('P4 Butternut', 10, 0, 3), palettes], V1, 3);
		expect(j.profil.map((p) => [p.volume.n, p.poidsGrammes])).toEqual([
			[14, 160_000],
			[14, 160_000],
			[10, 120_000],
			[0, 0]
		]);
	});

	it('S14-12 : 35 GH vides comptées à la place d’une GH vide, poids à vide compris (F15-T18)', () => {
		const j = jauge([{ nature: 'caisses_vides', code: 'GH', nombre: 35, charge: 0, depose: 1 }]);
		expect(j.volume.auPlusHaut).toEqual({ n: 35, d: 1 });
		expect(j.poids.auPlusHaut).toBe(70_000);
		const empilees = new Map(caisses);
		empilees.set('GH', { ...caisses.get('GH')!, placeVide: fraction(1, 2) });
		const j2 = calculerJauge({
			arrets: 0,
			charges: [{ nature: 'caisses_vides', code: 'GH', nombre: 35, charge: 0, depose: 1 }],
			produits,
			caisses: empilees,
			capacite: V1,
			seuils: SEUILS_DE_DEPART
		});
		expect(j2.volume.auPlusHaut).toEqual({ n: 35, d: 2 });
	});

	it('transit entre tournées montré à part, « dont transit » (F15-T12)', () => {
		const j = jauge([colis('P4 Butternut', 4, 0, 1), colis('P4 Butternut', 6, 1, 2, true)], V1, 1);
		expect(j.volume.auPlusHaut).toEqual({ n: 6, d: 1 });
		expect(j.volume.point).toBe(1);
		expect(j.volume.dontTransit).toEqual({ n: 6, d: 1 });
		expect(j.poids.dontTransit).toBe(72_000);
	});

	it('rien n’est deviné : produit inconnu, poids à vide inconnu, encombrement inconnu (LOG-05)', () => {
		const sansPoidsVide = new Map(caisses);
		sansPoidsVide.set('GB', { ...caisses.get('GB')!, poidsVideGrammes: null });
		const sansEncombrement = new Map(produits);
		sansEncombrement.set('P5 Pomme de terre', {
			...produits.get('P5 Pomme de terre')!,
			caisse: { nature: 'sans_caisse', encombrement: null }
		});
		const j = calculerJauge({
			arrets: 0,
			charges: [
				colis('P3 Poireau', 2),
				colis('P5 Pomme de terre', 4),
				{ ...colis('OTF-INCONNU', 1), libelle: 'Topinambour (OTF-INCONNU)' }
			],
			produits: sansEncombrement,
			caisses: sansPoidsVide,
			capacite: V1,
			seuils: SEUILS_DE_DEPART
		});
		expect(j.incomplete).toBe(true);
		expect(j.colisNonComptes).toBe(7);
		expect(j.manques).toEqual([
			'caisse GB : poids à vide inconnu',
			'P5 Pomme de terre : encombrement inconnu (produit sans caisse)',
			'Topinambour (OTF-INCONNU) : produit inconnu du Cageot'
		]);
		// Le volume des poireaux est compté, leur poids non ; le poids des pommes de terre est compté.
		expect(j.volume.auPlusHaut).toEqual({ n: 4, d: 3 });
		expect(j.poids.auPlusHaut).toBe(100_000);
	});

	it('refuse un trajet impossible ou une quantité négative', () => {
		expect(() => jauge([colis('P1 Carotte', 1, 1, 1)], V1, 2)).toThrow(ChargeInvalide);
		expect(() => jauge([colis('P1 Carotte', 1, 0, 5)], V1, 2)).toThrow(ChargeInvalide);
		expect(() => jauge([colis('P1 Carotte', -1)])).toThrow(ChargeInvalide);
	});

	it('une réserve égale à la capacité ne donne ni pourcentage ni couleur, et le dit', () => {
		const j = jauge([colis('P1 Carotte', 1)], { ...V1, reserveVolume: fraction(60) });
		expect(j.volume.pourcentage).toBeNull();
		expect(j.manques).toContain('réserve du véhicule égale ou supérieure à sa capacité en volume');
	});
});
