import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, fermeFictive, personneFictive } from '../base/essais/fabrique';
import { lireHistorique } from '../base/historique';
import { droitsDe } from '../comptes/droits';

// Données fictives (jeu de base des scénarios, D-045) ; noms suffixés pour ne pas gêner les autres essais.
describe.skipIf(sansBase)('produits, conditionnements et caisses (lot 1.2)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 4);
	const S = s.toUpperCase();
	let claire: Appelant;
	let anne: Appelant;
	const cle = () => `cle-${randomUUID()}`;
	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) =>
		executerAction(db, qui, nom, { parametres, cleDemande: cle() });
	const resultat = <T>(r: { corps: Record<string, unknown> }) => r.corps.resultat as T;
	const creer = async (nom: string, parametres: Record<string, unknown>) => {
		const r = await agir(claire, nom, parametres);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return resultat<{ id: string; version: number }>(r);
	};
	type Produit = {
		id: string;
		version: number;
		libelle: string;
		caisse: string;
		famille: string;
		actif: boolean;
		caisse_a_preciser: boolean;
	};

	const ids: Record<string, string> = {};
	const p: Record<string, Produit> = {};

	beforeAll(async () => {
		const { adam } = await direction(db);
		const ferme = await fermeFictive(db, 'Ferme des Alouettes');
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		claire = await appelant(
			(await personneFictive(db, adam, 'Claire Coordination', { role: 'coordination' })).id
		);
		anne = await appelant(
			(await personneFictive(db, adam, 'Anne Ferme', { role: 'ferme', fermeId: ferme })).id
		);

		ids.racines = (await creer('familles.creer', { nom: `Racines ${s}`, ordre: 1 })).id;
		ids.tubercules = (await creer('familles.creer', { nom: `Tubercules ${s}`, ordre: 2 })).id;
		ids.carotte = (
			await creer('produits_planifiables.creer', {
				nom: `Carotte ${s}`,
				famille_id: ids.racines
			})
		).id;
		ids.pdt = (
			await creer('produits_planifiables.creer', {
				nom: `Pomme de terre ${s}`,
				famille_id: ids.tubercules
			})
		).id;
		ids.radis = (
			await creer('produits_planifiables.creer', {
				nom: `Radis ${s}`,
				famille_id: ids.racines,
				unite_planification: 'piece'
			})
		).id;
		for (const [cle, nom, poids] of [
			['c10', 'colis 10 kg', 10_000],
			['c5', 'colis 5 kg', 5_000],
			['c20', 'colis 20 kg', 20_000],
			['sac25', 'sac 25 kg', 25_000]
		] as const) {
			ids[cle] = (
				await creer('conditionnements.creer', { nom: `${nom} ${s}`, poids_net_grammes: poids })
			).id;
		}
		ids.botte = (
			await creer('conditionnements.creer', { nom: `botte de 12 ${s}`, unites_par_colis: 12 })
		).id;
		for (const code of ['PH', 'PB', 'GH']) {
			ids[code] = (
				await creer('emballages.creer', { code: `${code}${S}`, nom: `Caisse ${code}` })
			).id;
		}
		ids.rhd = (
			await creer('debouches.creer', {
				code: `restauration_${s}`,
				nom: `Restauration collective ${s}`
			})
		).id;

		const produit = async (nom: string, parametres: Record<string, unknown>) => {
			p[nom] = resultat<Produit>(await agir(claire, 'produits.creer', parametres));
		};
		await produit('P1', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c10,
			libelle: 'Carotte, colis 10 kg',
			poids_colis_grammes: 10_000,
			emballage_id: ids.PH
		});
		await produit('P2', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c5,
			libelle: 'Carotte, colis 5 kg',
			poids_colis_grammes: 5_000,
			emballage_id: ids.PB
		});
		await produit('P4', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c10,
			debouche_id: ids.rhd,
			libelle: 'Carotte, colis 10 kg, restauration collective',
			poids_colis_grammes: 10_000,
			emballage_id: ids.GH
		});
		await produit('P5', {
			produit_planifiable_id: ids.pdt,
			conditionnement_id: ids.sac25,
			libelle: 'Pomme de terre, sac 25 kg',
			poids_colis_grammes: 25_000
		});
		await produit('P6', {
			produit_planifiable_id: ids.radis,
			conditionnement_id: ids.botte,
			libelle: 'Radis, botte de 12',
			unite_stock: 'piece',
			caisse_a_preciser: true
		});
	});

	it('S1-01 : un produit qui existe déjà (même planifiable, conditionnement, débouché, libellé) est refusé, avec le lien vers le premier', async () => {
		// Le libellé est comparé sans tenir compte des majuscules ni des espaces autour (D-134).
		const r = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c10,
			libelle: ' carotte, Colis 10 kg ',
			poids_colis_grammes: 10_000
		});
		expect(r.statut).toBe(409);
		expect(r.corps.erreur).toMatchObject({ code: 'doublon', existant: { id: p.P1.id } });
		// Le même avec un débouché réservé existe aussi (P4) : refusé de même.
		const r2 = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c10,
			debouche_id: ids.rhd,
			libelle: 'Carotte, colis 10 kg, restauration collective',
			poids_colis_grammes: 10_000
		});
		expect(r2.corps.erreur).toMatchObject({ code: 'doublon', existant: { id: p.P4.id } });
	});

	it('S1-02 : « Carotte, colis 20 kg » est accepté et rangé sous Carotte, à côté des autres carottes', async () => {
		const r = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c20,
			libelle: 'Carotte, colis 20 kg',
			poids_colis_grammes: 20_000,
			emballage_id: ids.GH
		});
		expect(r.statut).toBe(200);
		const carottes = resultat<Produit[]>(
			await agir(claire, 'produits.lister', { produit_planifiable_id: ids.carotte })
		);
		expect(carottes.map((c) => c.libelle).sort()).toEqual([
			'Carotte, colis 10 kg',
			'Carotte, colis 10 kg, restauration collective',
			'Carotte, colis 20 kg',
			'Carotte, colis 5 kg'
		]);
	});

	it('S1-09 : une variante (calibre) sur le même planifiable, conditionnement et débouché est acceptée', async () => {
		const r = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.carotte,
			conditionnement_id: ids.c10,
			libelle: 'Carotte, colis 10 kg, gros calibre',
			poids_colis_grammes: 10_000,
			caisse_a_preciser: true
		});
		expect(r.statut).toBe(200);
		// Elle ne peut pas ensuite prendre le libellé exact de P1.
		const cree = resultat<Produit>(r);
		const r2 = await agir(claire, 'produits.modifier', {
			id: cree.id,
			version: cree.version,
			libelle: 'Carotte, colis 10 kg'
		});
		expect(r2.corps.erreur).toMatchObject({ code: 'doublon', existant: { id: p.P1.id } });
	});

	it('S1-06 : le type de caisse s’affiche : PH, PB, GH, « sans caisse », « caisse à préciser »', () => {
		expect(p.P1.caisse).toBe(`PH${S}`);
		expect(p.P2.caisse).toBe(`PB${S}`);
		expect(p.P4.caisse).toBe(`GH${S}`);
		expect(p.P5.caisse).toBe('sans caisse');
		expect(p.P6.caisse).toBe('caisse à préciser');
	});

	it('S1-04 : un produit désactivé sort des listes de saisie, reste lisible et tracé, et se réactive', async () => {
		const desactive = resultat<Produit>(
			await agir(claire, 'produits.desactiver', { id: p.P6.id, version: p.P6.version })
		);
		expect(desactive.actif).toBe(false);
		const actifs = resultat<Produit[]>(await agir(claire, 'produits.lister'));
		expect(actifs.map((x) => x.id)).not.toContain(p.P6.id);
		const tous = resultat<Produit[]>(await agir(claire, 'produits.lister', { tout: true }));
		expect(tous.map((x) => x.id)).toContain(p.P6.id);
		expect(resultat<Produit>(await agir(anne, 'produits.lire', { id: p.P6.id })).libelle).toBe(
			'Radis, botte de 12'
		);

		const reactive = resultat<Produit>(
			await agir(claire, 'produits.reactiver', { id: p.P6.id, version: desactive.version })
		);
		expect(reactive.actif).toBe(true);
		const histo = await lireHistorique(db, 'produit', p.P6.id);
		expect(histo.map((h) => h.action)).toEqual(['creation', 'archivage', 'desarchivage']);
		expect(histo[1]).toMatchObject({ avant: { actif: true }, apres: { actif: false } });
		p.P6 = reactive;
	});

	it('une réactivation qui recréerait un doublon actif est refusée, avec le produit actif', async () => {
		const p2 = resultat<Produit>(
			await agir(claire, 'produits.desactiver', { id: p.P2.id, version: p.P2.version })
		);
		const remplacant = resultat<Produit>(
			await agir(claire, 'produits.creer', {
				produit_planifiable_id: ids.carotte,
				conditionnement_id: ids.c5,
				// Même libellé que P2 (D-134) : la nouvelle fiche la remplace.
				libelle: 'Carotte, colis 5 kg',
				poids_colis_grammes: 5_000
			})
		);
		const r = await agir(claire, 'produits.reactiver', { id: p.P2.id, version: p2.version });
		expect(r.statut).toBe(409);
		expect(r.corps.erreur).toMatchObject({ code: 'doublon', existant: { id: remplacant.id } });
	});

	it('règles : poids par colis obligatoire au kilo ; type de caisse et « à préciser » incompatibles', async () => {
		const sansPoids = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.pdt,
			conditionnement_id: ids.c10,
			libelle: 'Pomme de terre, colis 10 kg'
		});
		expect(sansPoids.statut).toBe(422);
		expect(sansPoids.corps.erreur).toMatchObject({ code: 'regle' });
		const lesDeux = await agir(claire, 'produits.creer', {
			produit_planifiable_id: ids.pdt,
			conditionnement_id: ids.c10,
			libelle: 'Pomme de terre, colis 10 kg',
			poids_colis_grammes: 10_000,
			emballage_id: ids.PH,
			caisse_a_preciser: true
		});
		expect(lesDeux.statut).toBe(422);
	});

	it('E-06 : choisir le type de caisse d’un produit « à préciser » lève la mention', async () => {
		const modifie = resultat<Produit>(
			await agir(claire, 'produits.modifier', {
				id: p.P6.id,
				version: p.P6.version,
				emballage_id: ids.PB
			})
		);
		expect(modifie).toMatchObject({ caisse: `PB${S}`, caisse_a_preciser: false });
	});

	it('F01-T05 : renommer une famille change le nom affiché pour tous ses produits', async () => {
		const [racines] = resultat<{ id: string; version: number }[]>(
			await agir(claire, 'familles.lister')
		).filter((f) => f.id === ids.racines);
		await agir(claire, 'familles.modifier', {
			id: racines.id,
			version: racines.version,
			nom: `Légumes racines ${s}`
		});
		const carottes = resultat<Produit[]>(
			await agir(claire, 'produits.lister', { produit_planifiable_id: ids.carotte })
		);
		expect(new Set(carottes.map((c) => c.famille))).toEqual(new Set([`Légumes racines ${s}`]));
	});

	it('un nom de produit planifiable est unique parmi les actifs seulement', async () => {
		const r = await agir(claire, 'produits_planifiables.creer', {
			nom: `carotte ${s}`,
			famille_id: ids.racines
		});
		expect(r.corps.erreur).toMatchObject({ code: 'doublon', existant: { id: ids.carotte } });
		const radis = resultat<{ version: number }[]>(
			await agir(claire, 'produits_planifiables.lister')
		).find((x) => (x as unknown as { id: string }).id === ids.radis)!;
		await agir(claire, 'produits_planifiables.modifier', {
			id: ids.radis,
			version: radis.version,
			actif: false
		});
		const nouveau = await agir(claire, 'produits_planifiables.creer', {
			nom: `Radis ${s}`,
			famille_id: ids.racines
		});
		expect(nouveau.statut).toBe(200);
	});

	it('codes : un code de caisse en minuscules est refusé ; un code déjà pris aussi', async () => {
		const minuscules = await agir(claire, 'emballages.creer', { code: 'ph', nom: 'Petite haute' });
		expect(minuscules.statut).toBe(422);
		const double = await agir(claire, 'emballages.creer', { code: `PH${S}`, nom: 'Autre' });
		expect(double.corps.erreur).toMatchObject({ code: 'doublon' });
	});

	it('une fiche désignée qui n’existe pas est refusée clairement', async () => {
		const r = await agir(claire, 'produits.creer', {
			produit_planifiable_id: randomUUID(),
			conditionnement_id: ids.c10,
			libelle: 'Fantôme',
			poids_colis_grammes: 10_000
		});
		expect(r.statut).toBe(422);
	});

	it('S0-10 : une modification sur une version dépassée est refusée et montre la version actuelle', async () => {
		const [p5] = resultat<Produit[]>(
			await agir(claire, 'produits.lister', { produit_planifiable_id: ids.pdt })
		);
		await agir(claire, 'produits.modifier', {
			id: p5.id,
			version: p5.version,
			conservation_jours: 120
		});
		const r = await agir(claire, 'produits.modifier', {
			id: p5.id,
			version: p5.version,
			conservation_jours: 90
		});
		expect(r.statut).toBe(409);
		expect(r.corps.erreur).toMatchObject({
			code: 'conflit',
			actuelle: { conservationJours: 120, version: p5.version + 1 }
		});
	});

	it('une ferme lit les produits mais ne peut rien y changer', async () => {
		expect((await agir(anne, 'produits.lister')).statut).toBe(200);
		expect((await agir(anne, 'familles.lister')).statut).toBe(200);
		const r = await agir(anne, 'familles.creer', { nom: `Fruits ${s}` });
		expect(r.statut).toBe(403);
	});
});
