import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FERMES, PERSONNES } from './jeu-de-base';

// F25-T11 : aucun nom du jeu de base n'est un nom réel. La liste des noms réels est tenue HORS DÉPÔT ;
// son chemin est donné par LISTE_NOMS_REELS (un nom par ligne). Sans elle, l'essai ne peut pas se faire.
const chemin = process.env.LISTE_NOMS_REELS;
const sansListe = !chemin || !existsSync(chemin);

/** Mots d'un nom, sans accents ni majuscules, sans les petits mots (« ferme », « du »…). */
const mots = (nom: string) =>
	nom
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter((m) => m.length > 2 && !['ferme', 'des', 'gaec', 'earl', 'les'].includes(m));

describe.skipIf(sansListe)(
	'F25-T11 : noms du jeu de base absents de la liste des noms réels',
	() => {
		it('aucun nom de ferme ni de personne fictive ne reprend un nom réel', () => {
			const reels = readFileSync(chemin!, 'utf8')
				.split(/\r?\n/)
				.map((l) => l.trim())
				.filter(Boolean);
			const motsReels = new Set(reels.flatMap(mots));
			const fictifs = [
				...FERMES.flatMap((f) => [f.nom, f.court]),
				...PERSONNES.map((p) => p.split(' ')[1])
			];
			const communs = fictifs.filter((n) => mots(n).some((m) => motsReels.has(m)));
			expect(communs).toEqual([]);
		});
	}
);
