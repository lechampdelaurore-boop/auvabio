// Scénarios S14-28 à S14-33 (docs/cahier-des-charges/scenarios/lot-14.md § 2.4), partie calcul.
import { describe, expect, it } from 'vitest';
import {
	colisRestants,
	nonCochees,
	RefusPreparation,
	trier,
	TRIS,
	verifierAnomalie,
	vue,
	type LignePreparation
} from './preparation';

function l(
	ref: string,
	client: string,
	rang: number,
	produit: string,
	ferme: string,
	colis: number,
	provenance: 'stock' | 'apport_du_jour',
	transit: string | null = null
): LignePreparation {
	return {
		ref,
		clientRef: client,
		clientNom: `Client ${client}`,
		rang,
		produitRef: produit,
		produitLibelle: produit,
		fermeRef: ferme,
		fermeNom: ferme,
		colis,
		unites: colis * 10,
		provenance,
		caisse: 'GH',
		cochee: false,
		anomalies: [],
		transit
	};
}

// T-Sud du jeu fictif : Alpha, Bêta, Gamma, Delta.
const SUD = [
	l('L1', 'Alpha', 1, 'P1', 'Bouleau', 4, 'stock'),
	l('L2', 'Alpha', 1, 'P4', 'Dolmen', 2, 'stock'),
	l('L3', 'Alpha', 1, 'P3', 'Alouettes', 6, 'apport_du_jour', 'transit 03 vers 63'),
	l('L4', 'Bêta', 2, 'P1', 'Alouettes', 3, 'stock'),
	l('L5', 'Bêta', 2, 'P2', 'Bouleau', 9, 'apport_du_jour', 'transit 03 vers 63'),
	l('L6', 'Gamma', 3, 'P4', 'Dolmen', 3, 'stock'),
	l('L7', 'Gamma', 3, 'P3', 'Combe', 2, 'apport_du_jour'),
	l('L8', 'Gamma', 3, 'P6', 'Genêt', 3, 'apport_du_jour'),
	l('L9', 'Delta', 4, 'P5', 'Écureuils', 4, 'stock')
];

describe('Liste de préparation (S14-28, S14-29, S14-33)', () => {
	it('S14-28 : quatre tris, puis les unités : mêmes lignes, mêmes coches', () => {
		const cochees = new Set(['L1', 'L4', 'L6', 'L7', 'L9']);
		const lignes = SUD.map((x) => ({ ...x, cochee: cochees.has(x.ref) }));
		for (const tri of TRIS) {
			const v = vue(lignes, tri, {});
			const toutes = v.groupes.flatMap((g) => g.lignes);
			expect(toutes.map((x) => x.ref).sort()).toEqual(['L1', 'L2', 'L4', 'L6', 'L7', 'L8', 'L9']);
			expect(
				toutes
					.filter((x) => x.cochee)
					.map((x) => x.ref)
					.sort()
			).toEqual([...cochees].sort());
		}
		expect(vue(lignes, 'produit', {}).avancement).toEqual({ faites: 5, total: 7, colis: 21 });
		// Tri par client : ordre alphabétique (Alpha, Bêta, Delta, Gamma) ; par livraison : ordre de la tournée.
		expect(vue(lignes, 'client', {}).groupes.map((g) => g.titre)).toEqual([
			'Client Alpha',
			'Client Bêta',
			'Client Delta',
			'Client Gamma'
		]);
		expect(vue(lignes, 'livraison', {}).groupes.map((g) => g.titre)).toEqual([
			'1. Client Alpha',
			'2. Client Bêta',
			'3. Client Gamma',
			'4. Client Delta'
		]);
		expect(trier(lignes, 'fournisseur').map((x) => x.fermeNom)[0]).toBe('Alouettes');
	});

	it('S14-29 : filtre « apports du jour seulement » ; l’avancement compte tout', () => {
		const v = vue(SUD, 'produit', { provenance: 'apport_du_jour' });
		const visibles = v.groupes.flatMap((g) => g.lignes);
		expect(visibles.every((x) => x.provenance === 'apport_du_jour')).toBe(true);
		expect(visibles.map((x) => x.ref).sort()).toEqual(['L7', 'L8']);
		expect(v.avancement.total).toBe(7);
	});

	it('S14-33 : « stock seulement » : LISTE PARTIELLE, n lignes sur N ; transit à part, hors avancement', () => {
		const v = vue(SUD, 'livraison', { provenance: 'stock' });
		expect(v.partielle).toMatchObject({ filtre: 'stock seulement', lignes: 5, sur: 7 });
		expect(v.partielle!.texte).toBe(
			'LISTE PARTIELLE : stock seulement ; 5 lignes sur 7, 16 colis sur 21'
		);
		expect(
			vue(SUD, 'livraison', {})
				.transit.flatMap((g) => g.lignes)
				.map((x) => x.ref)
		).toEqual(['L3', 'L5']);
		expect(vue(SUD, 'livraison', {}).partielle).toBeNull();
		expect(nonCochees(SUD)).toBe(9);
	});
});

describe('Anomalies (S14-32)', () => {
	it('S14-32 : ligne de 6 colis : refus de 1, manque de 2, puis manque de 4 refusé', () => {
		const ligne = { colis: 6, anomalies: [] as LignePreparation['anomalies'] };
		verifierAnomalie(ligne, {
			nature: 'refuse_agreage',
			colis: 1,
			commentaire: null,
			lotRef: null
		});
		ligne.anomalies.push({ id: 'a', nature: 'refuse_agreage', colis: 1, etat: 'a_envoyer' });
		verifierAnomalie(ligne, { nature: 'manquant', colis: 2, commentaire: null, lotRef: null });
		ligne.anomalies.push({ id: 'b', nature: 'manquant', colis: 2, etat: 'a_envoyer' });
		expect(colisRestants(ligne)).toBe(3);
		expect(() =>
			verifierAnomalie(ligne, { nature: 'manquant', colis: 4, commentaire: null, lotRef: null })
		).toThrow('3 colis au plus');
		// Une anomalie retirée rend ses colis.
		ligne.anomalies[0].etat = 'retiree';
		expect(colisRestants(ligne)).toBe(4);
	});

	it('« autre » sans commentaire et « autre lot » sans lot sont refusés', () => {
		const ligne = { colis: 2, anomalies: [] };
		expect(() =>
			verifierAnomalie(ligne, { nature: 'autre', colis: 1, commentaire: ' ', lotRef: null })
		).toThrow(RefusPreparation);
		expect(() =>
			verifierAnomalie(ligne, { nature: 'autre_lot', colis: 1, commentaire: null, lotRef: null })
		).toThrow('donner le lot');
		expect(() =>
			verifierAnomalie(ligne, { nature: 'manquant', colis: 0, commentaire: null, lotRef: null })
		).toThrow('au moins 1');
	});
});
