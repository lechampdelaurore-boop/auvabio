import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive, type PersonneFictive } from '../base/essais/fabrique';
import { lireHistorique } from '../base/historique';
import { droitsDe } from '../comptes/droits';

describe.skipIf(sansBase)('fermes et secteurs (lot 1.1)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const suffixe = randomUUID().slice(0, 4);
	let claire: Appelant;
	let ugo: Appelant;
	let adam: PersonneFictive;
	const appelant = async (p: PersonneFictive): Promise<Appelant> => ({
		type: 'utilisateur',
		id: p.id,
		droits: await droitsDe(db, p.id, new Date())
	});
	const cle = () => `cle-${randomUUID()}`;
	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown> = {}) =>
		executerAction(db, qui, nom, { parametres, cleDemande: cle() });
	const resultat = <T>(r: { corps: Record<string, unknown> }) => r.corps.resultat as T;
	type Ferme = { id: string; nom_court: string; version: number; etat: string; nom: string };

	let nord: string;
	let alouettes: Ferme;
	let bouleau: Ferme;

	beforeAll(async () => {
		({ adam } = await direction(db));
		claire = await appelant(
			await personneFictive(db, adam, 'Claire Coordination', { role: 'coordination' })
		);
		ugo = await appelant(
			await personneFictive(db, adam, 'Ugo Coordination', { role: 'coordination' })
		);
		nord = resultat<{ id: string }>(
			await agir(claire, 'secteurs.creer', { nom: `Nord ${suffixe}` })
		).id;
		alouettes = resultat<Ferme>(
			await agir(claire, 'fermes.creer', {
				nom: 'Ferme des Alouettes',
				nom_court: `Alouettes${suffixe}`,
				secteur_id: nord
			})
		);
		bouleau = resultat<Ferme>(
			await agir(claire, 'fermes.creer', {
				nom: 'Ferme du Bouleau',
				nom_court: `Bouleau${suffixe}`,
				secteur_id: nord
			})
		);
	});

	it('S1-05 : un nom court déjà pris est refusé, quelle que soit la casse, avec la ferme existante', async () => {
		const reponse = await agir(claire, 'fermes.creer', {
			nom: 'Ferme des Alouettes du Haut',
			nom_court: `alouettes${suffixe}`.toUpperCase()
		});
		expect(reponse.statut).toBe(409);
		expect(reponse.corps.erreur).toMatchObject({
			code: 'doublon',
			message: 'nom court déjà pris par une autre ferme',
			existant: { id: alouettes.id }
		});
	});

	it('refuse un nom court de plus de 20 caractères et une référence Zandoly en double', async () => {
		expect(
			(await agir(claire, 'fermes.creer', { nom: 'X', nom_court: 'N'.repeat(21) })).statut
		).toBe(400);
		await agir(claire, 'fermes.modifier', {
			id: alouettes.id,
			version: 1,
			ref_zandoly: `Z-${suffixe}`
		});
		const doublon = await agir(claire, 'fermes.modifier', {
			id: bouleau.id,
			version: 1,
			ref_zandoly: `Z-${suffixe}`
		});
		expect(doublon.corps.erreur).toMatchObject({ code: 'doublon' });
		alouettes = resultat<Ferme>(await agir(claire, 'fermes.lire', { id: alouettes.id }));
	});

	it('S0-01 : un membre de ferme ne voit que sa ferme, et ne lit pas la fiche d’une autre', async () => {
		const anne = await appelant(
			await personneFictive(db, adam, 'Anne Alouettes', { role: 'ferme', fermeId: alouettes.id })
		);
		const liste = resultat<Ferme[]>(await executerAction(db, anne, 'fermes.lister', {}));
		expect(liste.map((f) => f.id)).toEqual([alouettes.id]);
		expect(
			(await executerAction(db, anne, 'fermes.lire', { parametres: { id: bouleau.id } })).statut
		).toBe(403);
		expect(
			(
				await agir(anne, 'fermes.modifier', {
					id: alouettes.id,
					version: alouettes.version,
					nom: 'X'
				})
			).statut
		).toBe(403);
		const tout = resultat<Ferme[]>(await executerAction(db, claire, 'fermes.lister', {}));
		expect(tout.map((f) => f.id)).toEqual(expect.arrayContaining([alouettes.id, bouleau.id]));
	});

	it('S0-10 : deux modifications de la même version : la seconde reçoit un conflit, rien n’est écrasé', async () => {
		const lue = resultat<Ferme>(await agir(claire, 'fermes.lire', { id: bouleau.id }));
		const premiere = await agir(claire, 'fermes.modifier', {
			id: bouleau.id,
			version: lue.version,
			nom: 'Ferme du Grand Bouleau'
		});
		expect(premiere.statut).toBe(200);
		const seconde = await agir(ugo, 'fermes.modifier', {
			id: bouleau.id,
			version: lue.version,
			nom: 'Ferme du Petit Bouleau'
		});
		expect(seconde.statut).toBe(409);
		expect(seconde.corps.erreur).toMatchObject({
			code: 'conflit',
			actuelle: { nom: 'Ferme du Grand Bouleau' }
		});
		const finale = resultat<Ferme>(await agir(claire, 'fermes.lire', { id: bouleau.id }));
		expect(finale).toMatchObject({ nom: 'Ferme du Grand Bouleau', version: lue.version + 1 });
	});

	it('F01-R08 : états active, suspendue, sortie ; chaque changement est tracé avec avant et après', async () => {
		let fiche = resultat<Ferme>(await agir(claire, 'fermes.lire', { id: alouettes.id }));
		fiche = resultat<Ferme>(
			await agir(claire, 'fermes.changer_etat', {
				id: fiche.id,
				version: fiche.version,
				etat: 'suspendue'
			})
		);
		expect(fiche.etat).toBe('suspendue');
		fiche = resultat<Ferme>(
			await agir(claire, 'fermes.changer_etat', {
				id: fiche.id,
				version: fiche.version,
				etat: 'sortie'
			})
		);
		const traces = await lireHistorique(db, 'ferme', alouettes.id);
		expect(traces.at(-2)).toMatchObject({
			action: 'modification',
			avant: { etat: 'active' },
			apres: { etat: 'suspendue' }
		});
		expect(traces.at(-1)).toMatchObject({
			action: 'archivage',
			avant: { etat: 'suspendue' },
			apres: { etat: 'sortie' },
			voie: 'ecran'
		});
		expect(traces[0]).toMatchObject({ action: 'creation', auteurId: claire.id });
		await agir(claire, 'fermes.changer_etat', {
			id: fiche.id,
			version: fiche.version,
			etat: 'active'
		});
	});

	it('la coordination seule crée les fermes et les secteurs ; un secteur en double est refusé', async () => {
		const bureau = await appelant((await direction(db)).beatrice);
		expect(
			(await agir(bureau, 'fermes.creer', { nom: 'X', nom_court: `X${suffixe}` })).statut
		).toBe(403);
		expect(
			(await agir(claire, 'secteurs.creer', { nom: `nord ${suffixe}` })).corps.erreur
		).toMatchObject({ code: 'doublon' });
		const secteurs = resultat<{ id: string }[]>(
			await executerAction(db, claire, 'secteurs.lister', {})
		);
		expect(secteurs.map((s) => s.id)).toContain(nord);
	});

	it('une ferme inconnue répond « introuvable »', async () => {
		expect((await agir(claire, 'fermes.lire', { id: randomUUID() })).statut).toBe(404);
	});
});
