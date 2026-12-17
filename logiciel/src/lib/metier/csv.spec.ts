import { describe, expect, it } from 'vitest';
import { CsvInvalide, lireCsv, lireTableau, versCsv } from './csv';
import { lireKilos, QuantiteInvalide } from './quantites';

describe('lireCsv', () => {
	it('lit un fichier de tableur français : point-virgule, guillemets, BOM, lignes vides', () => {
		const texte = '\uFEFFa;b\r\n"x;y";"il a dit ""oui"""\n\n1;\n';
		expect(lireCsv(texte)).toEqual([
			['a', 'b'],
			['x;y', 'il a dit "oui"'],
			['1', '']
		]);
	});

	it('accepte la virgule quand l’en-tête n’a pas de point-virgule', () => {
		expect(lireCsv('a,b\n1,2')).toEqual([
			['a', 'b'],
			['1', '2']
		]);
	});

	it('refuse un guillemet jamais fermé', () => {
		expect(() => lireCsv('a;b\n"x;y')).toThrow(CsvInvalide);
	});
});

describe('lireTableau', () => {
	const colonnes = { obligatoires: ['nom'], facultatives: ['poids'] } as const;

	it('donne des fiches numérotées comme dans le tableur', () => {
		expect(lireTableau('Nom;Poids\nCarotte;10\nPoireau;', colonnes)).toEqual([
			{ numero: 2, valeurs: { nom: 'Carotte', poids: '10' } },
			{ numero: 3, valeurs: { nom: 'Poireau' } }
		]);
	});

	it('refuse une colonne inconnue ou une colonne obligatoire absente', () => {
		expect(() => lireTableau('nom;prix\nx;1', colonnes)).toThrow('colonnes inconnues : prix');
		expect(() => lireTableau('poids\n1', colonnes)).toThrow('colonnes manquantes : nom');
	});
});

describe('lireKilos', () => {
	it('lit des kilos à la française en grammes entiers', () => {
		expect(lireKilos('4,8')).toBe(4_800);
		expect(lireKilos('10')).toBe(10_000);
		expect(lireKilos('0.25')).toBe(250);
		expect(lireKilos(' 1,05 ')).toBe(1_050);
	});

	it('refuse ce qui n’est pas un poids', () => {
		expect(() => lireKilos('dix')).toThrow(QuantiteInvalide);
		expect(() => lireKilos('-2')).toThrow(QuantiteInvalide);
		expect(() => lireKilos('1,2345')).toThrow(QuantiteInvalide);
	});
});

describe('versCsv', () => {
	it('écrit un tableau que lireCsv relit à l’identique', () => {
		const entete = ['Produit', 'Prix'];
		const lignes = [
			['Carotte; colis "10 kg"', '12,00'],
			['Laitue\npièce', '11,40']
		];
		const texte = versCsv(entete, lignes);
		expect(texte.startsWith('\uFEFFProduit;Prix\r\n')).toBe(true);
		expect(lireCsv(texte)).toEqual([entete, ...lignes]);
	});
});
