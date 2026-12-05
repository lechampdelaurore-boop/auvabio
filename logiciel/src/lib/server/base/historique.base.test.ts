import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { ContexteEcriture } from './contexte';
import { codeErreur, ouvrirBaseDeTest, sansBase } from './essais/base-de-test';
import { lireHistorique, tracer } from './historique';

describe.skipIf(sansBase)('historique non effaçable (M-04)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const coordination: ContexteEcriture = {
		auteur: { type: 'utilisateur', id: randomUUID() },
		voie: 'ecran',
		cleDemande: 'demande-essai-0001'
	};

	it("garde chaque écriture dans l'ordre, avec l'auteur et la voie", async () => {
		const objetId = randomUUID();
		await db.transaction(async (tx) => {
			await tracer(tx, coordination, {
				objetType: 'lot',
				objetId,
				action: 'creation',
				apres: { colis: 10 }
			});
			await tracer(tx, coordination, {
				objetType: 'lot',
				objetId,
				action: 'modification',
				avant: { colis: 10 },
				apres: { colis: 8 }
			});
		});
		const lignes = await lireHistorique(db, 'lot', objetId);
		expect(lignes.map((l) => l.action)).toEqual(['creation', 'modification']);
		expect(lignes[1]).toMatchObject({
			avant: { colis: 10 },
			apres: { colis: 8 },
			auteurType: 'utilisateur',
			auteurId: coordination.auteur.type === 'utilisateur' ? coordination.auteur.id : null,
			voie: 'ecran',
			cleDemande: 'demande-essai-0001'
		});
	});

	it('refuse toute modification, suppression ou vidage, même en accès direct à la base', async () => {
		const objetId = randomUUID();
		await tracer(db, coordination, { objetType: 'lot', objetId, action: 'creation' });
		const essais = [
			sql`UPDATE historique SET apres = '{"colis": 99}' WHERE objet_id = ${objetId}`,
			sql`DELETE FROM historique WHERE objet_id = ${objetId}`,
			sql`TRUNCATE historique`
		];
		for (const essai of essais) {
			const erreur: unknown = await essai.then(
				() => null,
				(e: unknown) => e
			);
			expect(codeErreur(erreur)).toBe('CG001');
		}
		expect(await lireHistorique(db, 'lot', objetId)).toHaveLength(1);
	});

	it("refuse un auteur incohérent (le système n'a pas d'identifiant)", async () => {
		const erreur: unknown = await sql`
			INSERT INTO historique (objet_type, objet_id, action, auteur_type, auteur_id, voie)
			VALUES ('lot', ${randomUUID()}, 'creation', 'systeme', ${randomUUID()}, 'systeme')`.then(
			() => null,
			(e: unknown) => e
		);
		expect(codeErreur(erreur)).toBe('23514');
	});
});
