import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { CleDejaUtilisee, executerUneFois } from './demandes';
import { ouvrirBaseDeTest, sansBase } from './essais/base-de-test';

describe.skipIf(sansBase)('clé unique par demande (M-10)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const demande = (contenu: unknown = { lot: 'L-26-00001', colis: 2 }) => ({
		auteurId: randomUUID(),
		cle: `cle-${randomUUID()}`,
		action: 'stock.relever',
		contenu
	});

	it("n'exécute qu'une fois une demande rejouée (double appui, réseau coupé)", async () => {
		const d = demande();
		const executer = vi.fn(() => Promise.resolve({ statut: 201, reponse: { numero: 7 } }));
		const premiere = await executerUneFois(db, d, executer);
		const seconde = await executerUneFois(db, d, executer);
		expect(executer).toHaveBeenCalledTimes(1);
		expect(premiere).toEqual({ statut: 201, reponse: { numero: 7 }, rejouee: false });
		expect(seconde).toEqual({ statut: 201, reponse: { numero: 7 }, rejouee: true });
	});

	it('refuse la même clé pour un autre contenu', async () => {
		const d = demande();
		await executerUneFois(db, d, () => Promise.resolve({ statut: 201, reponse: null }));
		await expect(
			executerUneFois(db, { ...d, contenu: { lot: 'L-26-00001', colis: 3 } }, () =>
				Promise.resolve({ statut: 201, reponse: null })
			)
		).rejects.toBeInstanceOf(CleDejaUtilisee);
	});

	it("ne garde rien d'une demande qui a échoué : elle peut être rejouée", async () => {
		const d = demande();
		await expect(executerUneFois(db, d, () => Promise.reject(new Error('panne')))).rejects.toThrow(
			'panne'
		);
		const reprise = await executerUneFois(db, d, () =>
			Promise.resolve({ statut: 201, reponse: 'ok' })
		);
		expect(reprise.rejouee).toBe(false);
	});

	it("n'exécute qu'une fois deux envois simultanés de la même demande", async () => {
		const d = demande();
		const executer = vi.fn(async () => {
			await new Promise((fin) => setTimeout(fin, 100));
			return { statut: 201, reponse: 'fait' };
		});
		const resultats = await Promise.all([
			executerUneFois(db, d, executer),
			executerUneFois(db, d, executer)
		]);
		expect(executer).toHaveBeenCalledTimes(1);
		expect(resultats.map((r) => r.rejouee).sort()).toEqual([false, true]);
	});
});
