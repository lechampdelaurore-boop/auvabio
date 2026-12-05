import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { ContexteEcriture } from './contexte';
import { codeErreur, ouvrirBaseDeTest, sansBase } from './essais/base-de-test';
import { lireHistorique } from './historique';
import { changerReglage, CleDeReglageInvalide, lireReglage } from './reglages';

describe.skipIf(sansBase)('réglages datés (M-09, F03-R11)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const coordination: ContexteEcriture = {
		auteur: { type: 'utilisateur', id: randomUUID() },
		voie: 'ecran'
	};
	const cleUnique = () => `essai.controle_${randomUUID().slice(0, 8)}.seuil_ecart`;

	it('renvoie undefined pour un réglage jamais posé', async () => {
		expect(await lireReglage(db, cleUnique())).toBeUndefined();
	});

	it("garde l'ancienne valeur et trace chaque changement", async () => {
		const cle = cleUnique();
		const premier = await db.transaction((tx) =>
			changerReglage(tx, coordination, cle, { pourcent: 10 })
		);
		const second = await db.transaction((tx) =>
			changerReglage(tx, coordination, cle, { pourcent: 15 })
		);
		expect(await lireReglage(db, cle)).toEqual({ pourcent: 15 });

		const lignes = await sql`SELECT count(*)::int AS n FROM reglage WHERE cle = ${cle}`;
		expect(lignes[0].n).toBe(2);
		const [creation] = await lireHistorique(db, 'reglage', premier);
		expect(creation).toMatchObject({ action: 'creation', avant: null });
		const [modification] = await lireHistorique(db, 'reglage', second);
		expect(modification).toMatchObject({
			action: 'modification',
			avant: { cle, valeur: { pourcent: 10 } }
		});
	});

	it("n'applique une valeur datée dans le futur qu'à partir de sa date", async () => {
		const cle = cleUnique();
		const demain = new Date(Date.now() + 24 * 3600 * 1000);
		await db.transaction(async (tx) => {
			await changerReglage(tx, coordination, cle, 'avant');
			await changerReglage(tx, coordination, cle, 'après', demain);
		});
		expect(await lireReglage(db, cle)).toBe('avant');
		expect(await lireReglage(db, cle, new Date(demain.getTime() + 1000))).toBe('après');
	});

	it('refuse une clé mal formée, avant même la base', async () => {
		await expect(changerReglage(db, coordination, 'Contrôle.Seuil', 1)).rejects.toBeInstanceOf(
			CleDeReglageInvalide
		);
	});

	it('refuse de réécrire une ligne de réglage', async () => {
		const cle = cleUnique();
		await db.transaction((tx) => changerReglage(tx, coordination, cle, 1));
		const erreur: unknown = await sql`UPDATE reglage SET valeur = '2' WHERE cle = ${cle}`.then(
			() => null,
			(e: unknown) => e
		);
		expect(codeErreur(erreur)).toBe('CG001');
	});
});
