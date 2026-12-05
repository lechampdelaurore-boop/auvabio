import { describe, expect, it } from 'vitest';
import { ACTIONS, decrireCatalogue } from './catalogue';
import { lireParametres, ParametresInvalides } from './parametres';

describe('catalogue des actions (F25-R02, R27)', () => {
	it('chaque action a un nom unique, une description, un niveau et un exemple valable', () => {
		const noms = ACTIONS.map((a) => a.nom);
		expect(new Set(noms).size).toBe(noms.length);
		for (const action of ACTIONS) {
			expect(action.nom).toMatch(/^[a-z_]+(\.[a-z_]+)+$/);
			expect(action.description.length).toBeGreaterThan(20);
			expect([1, 2, 3, 4]).toContain(action.niveau);
			expect(action.roles.length).toBeGreaterThan(0);
			expect(() => lireParametres(action.parametres, action.exemple)).not.toThrow();
		}
	});

	it('toute action qui change des droits ou des accès est de niveau 4 (F25-R13)', () => {
		for (const action of ACTIONS.filter((a) =>
			/^(utilisateurs|acces_service|export)\./.test(a.nom)
		)) {
			// Les lectures de ces familles (la liste des accès, sans clé) restent réservées aux personnes.
			if (action.ecriture || action.nom === 'export.complet')
				expect(action.niveau, action.nom).toBe(4);
			else expect(action.personnesSeulement, action.nom).toBe(true);
		}
	});

	it('se décrit sans rien exécuter', () => {
		const description = decrireCatalogue();
		expect(description.map((a) => a.nom)).toContain('moi.lire');
		expect(JSON.stringify(description)).not.toContain('executer');
	});

	it('refuse un paramètre inconnu, manquant ou mal formé', () => {
		const schema = {
			id: { type: 'uuid', obligatoire: true, description: 'x' },
			n: { type: 'entier', min: 1, max: 3, description: 'x' }
		} as const;
		expect(() => lireParametres(schema, { id: 'pas-un-uuid' })).toThrow(ParametresInvalides);
		expect(() => lireParametres(schema, {})).toThrow(/obligatoire/);
		expect(() =>
			lireParametres(schema, { id: '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59', n: 4 })
		).toThrow(ParametresInvalides);
		expect(() =>
			lireParametres(schema, { id: '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59', autre: 1 })
		).toThrow(/inconnu/);
		expect(lireParametres(schema, { id: '6F1C2B0A-1D2E-4C3B-9A8F-0E1D2C3B4A59', n: 2 })).toEqual({
			id: '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59',
			n: 2
		});
	});
});
