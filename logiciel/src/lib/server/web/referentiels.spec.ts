import { describe, expect, it } from 'vitest';
import { trouverAction } from '../api/catalogue';
import { ECRANS, LIENS, parametresDuFormulaire } from './referentiels';

describe('écrans des référentiels (lot 1.4)', () => {
	it('S0-13 : chaque bouton des écrans correspond à une action du catalogue, avec un niveau', () => {
		const actions = Object.values(ECRANS).flatMap((e) => [
			e.lister,
			e.creer,
			e.modifier,
			...(e.boutons ?? []).map((b) => b.action)
		]);
		for (const nom of [...actions, ...Object.values(LIENS).map((l) => l.lister)]) {
			const action = trouverAction(nom);
			expect(action, nom).toBeDefined();
			expect([1, 2, 3, 4]).toContain(action!.niveau);
		}
	});

	it('lit un formulaire selon les paramètres de l’action : nombres, oui / non, champs vides ignorés', () => {
		const donnees = new FormData();
		donnees.set('nom', ' Racines ');
		donnees.set('ordre', '3');
		donnees.set('actif', 'non');
		donnees.set('inconnu', 'x');
		expect(parametresDuFormulaire('familles.modifier', donnees)).toEqual({
			nom: 'Racines',
			ordre: 3,
			actif: false
		});
		const vide = new FormData();
		vide.set('nom', '');
		expect(parametresDuFormulaire('familles.creer', vide)).toEqual({});
	});

	it('S0-13 : les boutons de l’écran des requêtes correspondent aussi à des actions du catalogue', () => {
		for (const nom of [
			'requetes.a_controler',
			'requetes.lister_miennes',
			'requetes.valider_lignes',
			'requetes.renvoyer_ligne',
			'requetes.corriger_ligne',
			'requetes.envoyer',
			'requetes.annuler'
		]) {
			expect(trouverAction(nom), nom).toBeDefined();
		}
	});
});
