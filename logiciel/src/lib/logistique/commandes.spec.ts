import { describe, expect, it } from 'vitest';
import { empreinteCommande, SourceInvalide, verifierCommande } from './commandes';
import { CLIENTS_FICTIFS, COMMANDES_FICTIVES, JOUR_FICTIF, SourceFictive } from './source-fictive';

describe('commandes lues, format neutre (D-105)', () => {
	it('le jeu fictif du 17/12 : 8 commandes, 13 lignes, 8 clients, tous cohérents', () => {
		expect(COMMANDES_FICTIVES).toHaveLength(8);
		expect(COMMANDES_FICTIVES.flatMap((c) => c.lignes)).toHaveLength(13);
		expect(new Set(COMMANDES_FICTIVES.map((c) => c.clientRef)).size).toBe(8);
		for (const c of COMMANDES_FICTIVES) verifierCommande(c, JOUR_FICTIF);
		expect(CLIENTS_FICTIFS.find((c) => c.nom === 'Client Êta')?.adresse).toBeNull();
	});

	it('refuse ce qui est incohérent : mauvais jour, colis négatif, ligne en double, provenance inconnue', () => {
		const c = structuredClone(COMMANDES_FICTIVES[0]);
		expect(() => verifierCommande(c, '2026-12-18')).toThrow(SourceInvalide);
		const negatif = structuredClone(c);
		negatif.lignes[0].colis = -1;
		expect(() => verifierCommande(negatif, JOUR_FICTIF)).toThrow(/colis/);
		const double = structuredClone(c);
		double.lignes[1].ref = double.lignes[0].ref;
		expect(() => verifierCommande(double, JOUR_FICTIF)).toThrow(/double/);
		const inconnue = structuredClone(c) as unknown as { lignes: { provenance: string }[] };
		inconnue.lignes[0].provenance = 'transit';
		expect(() => verifierCommande(inconnue as never, JOUR_FICTIF)).toThrow(/provenance/);
	});

	it('l’empreinte change quand une quantité change, pas quand l’ordre des lignes change (S14-16)', () => {
		const c = structuredClone(COMMANDES_FICTIVES[1]);
		const avant = empreinteCommande(c);
		expect(empreinteCommande({ ...c, lignes: [...c.lignes].reverse() })).toBe(avant);
		c.lignes[1].colis = 7;
		expect(empreinteCommande(c)).not.toBe(avant);
	});

	it('la source fictive se lit par pages, reprise par « identifiant supérieur à », un appel par page', async () => {
		const source = new SourceFictive(undefined, undefined, 3);
		const refs: string[] = [];
		let apres: string | null = null;
		do {
			const page = await source.commandesDuJour(JOUR_FICTIF, apres);
			refs.push(...page.elements.map((c) => c.ref));
			apres = page.suivant;
		} while (apres);
		expect(refs).toEqual(['C-01', 'C-02', 'C-03', 'C-04', 'C-05', 'C-06', 'C-07', 'C-08']);
		expect(source.appels).toBe(3);
		expect((await source.commandesDuJour('2026-12-18', null)).elements).toEqual([]);
	});
});
