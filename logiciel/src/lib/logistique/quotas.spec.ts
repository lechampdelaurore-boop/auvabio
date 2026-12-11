import { describe, expect, it } from 'vitest';
import {
	decider,
	type EtatAppels,
	LIMITES_DE_DEPART,
	type LimitesAppels,
	LimitesInvalides,
	type NatureAppel,
	plafondDeLaNature,
	plafondDuJour,
	verifierLimites
} from './quotas';

/** Fait passer `n` appels sur une horloge d'essai : chaque refus « attendre » avance l'horloge d'autant. */
function simuler(limites: LimitesAppels, n: number, nature: NatureAppel = 'commandes') {
	let maintenant = 0;
	const passes: number[] = [];
	const duJour = { commandes: 0, referentiels: 0 };
	let arret: string | null = null;
	while (passes.length < n && !arret) {
		const etat: EtatAppels = {
			derniereMinute: passes.filter((t) => t > maintenant - 60_000),
			duJour
		};
		const d = decider(limites, etat, nature, maintenant);
		if (d.permis) {
			passes.push(maintenant);
			duJour[nature]++;
		} else if ('attendreMs' in d) {
			expect(d.attendreMs).toBeGreaterThan(0);
			maintenant += d.attendreMs;
		} else arret = d.raison;
	}
	return { passes, arret };
}

const auPlusDans = (instants: number[], fenetreMs: number) => {
	let max = 0;
	for (const t of instants)
		max = Math.max(max, instants.filter((u) => u >= t && u < t + fenetreMs).length);
	return max;
};

describe('compteur d’appels à l’outil de vente (F21-R05, F21-R06)', () => {
	it('S14-14 : 1 000 appels demandés : jamais plus de 8 par seconde ni 30 par minute (F21-T01)', () => {
		const { passes, arret } = simuler({ ...LIMITES_DE_DEPART, parJour: 100_000 }, 1000);
		expect(arret).toBeNull();
		expect(passes).toHaveLength(1000);
		expect(auPlusDans(passes, 1_000)).toBeLessThanOrEqual(8);
		expect(auPlusDans(passes, 60_000)).toBeLessThanOrEqual(30);
		// Et le compteur ne traîne pas : 30 par minute, à peu près 34 minutes pour 1 000 appels.
		expect(passes[999]).toBeLessThan(34 * 60_000);
	});

	it('par seconde : 8 au plus, même quand la minute le permettrait', () => {
		const { passes } = simuler({ ...LIMITES_DE_DEPART, parMinute: 10_000, parJour: 100_000 }, 40);
		expect(auPlusDans(passes, 1_000)).toBe(8);
	});

	it('S14-15 : budget de 100 : 89 faits, le 90e passe, le 91e est arrêté (F21-T02)', () => {
		const etat = (commandes: number, referentiels: number): EtatAppels => ({
			derniereMinute: [],
			duJour: { commandes, referentiels }
		});
		expect(plafondDuJour(LIMITES_DE_DEPART)).toBe(90);
		expect(decider(LIMITES_DE_DEPART, etat(70, 19), 'referentiels', 0)).toEqual({ permis: true });
		expect(decider(LIMITES_DE_DEPART, etat(70, 20), 'referentiels', 0)).toEqual({
			permis: false,
			arret: true,
			raison: 'budget_du_jour'
		});
	});

	it('parts : 60 % commandes, 20 % clients et produits, 20 % de réserve commune', () => {
		expect(plafondDeLaNature(LIMITES_DE_DEPART, 'commandes')).toBe(80);
		expect(plafondDeLaNature(LIMITES_DE_DEPART, 'referentiels')).toBe(40);
		const { passes, arret } = simuler(LIMITES_DE_DEPART, 1000, 'referentiels');
		expect(passes).toHaveLength(40);
		expect(arret).toBe('part_epuisee');
		const etat = (commandes: number, referentiels: number): EtatAppels => ({
			derniereMinute: [],
			duJour: { commandes, referentiels }
		});
		// Les commandes ont pris leurs 60 et toute la réserve : 80, il reste 10 appels aux clients et produits.
		expect(decider(LIMITES_DE_DEPART, etat(80, 5), 'commandes', 0)).toEqual({
			permis: false,
			arret: true,
			raison: 'part_epuisee'
		});
		expect(decider(LIMITES_DE_DEPART, etat(80, 5), 'referentiels', 0)).toEqual({ permis: true });
		// Les clients ont pris 5 appels sur la réserve : il en reste 75 aux commandes.
		expect(decider(LIMITES_DE_DEPART, etat(74, 25), 'commandes', 0).permis).toBe(false);
		expect(decider(LIMITES_DE_DEPART, etat(60, 25), 'commandes', 0)).toEqual({ permis: true });
	});

	it('limites réglables, mais jamais plus de 8 par seconde', () => {
		expect(() => verifierLimites(LIMITES_DE_DEPART)).not.toThrow();
		expect(() => verifierLimites({ ...LIMITES_DE_DEPART, parSeconde: 9 })).toThrow(
			LimitesInvalides
		);
		expect(() =>
			verifierLimites({ ...LIMITES_DE_DEPART, parts: { commandes: 90, referentiels: 20 } })
		).toThrow(LimitesInvalides);
	});
});
