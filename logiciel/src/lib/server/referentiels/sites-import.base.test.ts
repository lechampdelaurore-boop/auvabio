import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { lireHistorique } from '../base/historique';
import { droitsDe } from '../comptes/droits';

// Jeu de base des scénarios (D-045), en données fictives, suffixé pour ne pas gêner les autres essais.
describe.skipIf(sansBase)('sites, zones et import de produits (lot 1.3)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 4);
	const S = s.toUpperCase();
	let claire: Appelant;
	let ugo: Appelant;
	let adam: Appelant;
	const agir = (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		simulation = false
	) => executerAction(db, qui, nom, { parametres, cleDemande: `cle-${randomUUID()}`, simulation });
	const resultat = <T>(r: { corps: Record<string, unknown> }) => r.corps.resultat as T;
	const creer = async (nom: string, parametres: Record<string, unknown>) => {
		const r = await agir(claire, nom, parametres);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return resultat<{ id: string; version: number }>(r);
	};
	const ids: Record<string, string> = {};
	let p1: { id: string; version: number };
	let fichier: string;

	beforeAll(async () => {
		const { adam: a } = await direction(db);
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		adam = await appelant(a.id);
		claire = await appelant(
			(await personneFictive(db, a, 'Claire Coordination', { role: 'coordination' })).id
		);
		ugo = await appelant(
			(await personneFictive(db, a, 'Ugo Coordination', { role: 'coordination' })).id
		);

		ids.site = (await creer('sites.creer', { nom: `Plateforme principale ${s}` })).id;
		for (const [cle, nom, ordre] of [
			['froide', 'Chambre froide', 1],
			['chaude', 'Chambre chaude', 2],
			['entrepot', 'Entrepôt', 3]
		] as const) {
			ids[cle] = (
				await creer('zones.creer', { site_id: ids.site, nom: `${nom} ${s}`, ordre_releve: ordre })
			).id;
		}
		const racines = (await creer('familles.creer', { nom: `Racines ${s}` })).id;
		for (const nom of ['Carotte', 'Poireau', 'Courge butternut', 'Pomme de terre', 'Laitue']) {
			ids[nom] = (
				await creer('produits_planifiables.creer', { nom: `${nom} ${s}`, famille_id: racines })
			).id;
		}
		for (const nom of ['colis 10 kg', 'colis 5 kg', 'sac 25 kg', 'colis de 12 pièces']) {
			ids[nom] = (await creer('conditionnements.creer', { nom: `${nom} ${s}` })).id;
		}
		for (const code of ['PB', 'PH', 'GB', 'GH']) {
			await creer('emballages.creer', { code: `${code}${S}`, nom: `Caisse ${code}` });
		}
		await creer('debouches.creer', { code: `restauration_${s}`, nom: `Restauration ${s}` });
		p1 = await creer('produits.creer', {
			produit_planifiable_id: ids.Carotte,
			conditionnement_id: ids['colis 10 kg'],
			libelle: 'Carotte, colis 10 kg',
			poids_colis_grammes: 10_000,
			zone_defaut_id: ids.froide
		});
		fichier = (
			await readFile(
				new URL('../../../../essais/donnees/produits-fictifs.csv', import.meta.url),
				'utf8'
			)
		)
			.replaceAll('{s}', s)
			.replaceAll('{S}', S);
	});

	it('zones : rangées dans l’ordre du relevé ; un nom de zone unique dans son site', async () => {
		const zones = resultat<{ nom: string; site_id: string }[]>(await agir(claire, 'zones.lister'))
			.filter((z) => z.site_id === ids.site)
			.map((z) => z.nom);
		expect(zones).toEqual([`Chambre froide ${s}`, `Chambre chaude ${s}`, `Entrepôt ${s}`]);
		const double = await agir(claire, 'zones.creer', {
			site_id: ids.site,
			nom: `chambre FROIDE ${s}`
		});
		expect(double.corps.erreur).toMatchObject({ code: 'doublon' });
	});

	it('S0-06 : changer la zone par défaut est tracé (avant, après, auteur, voie) et la trace ne s’efface pas', async () => {
		const r = await agir(claire, 'produits.modifier', {
			id: p1.id,
			version: p1.version,
			zone_defaut_id: ids.entrepot
		});
		expect(resultat<{ zone_defaut: string }>(r).zone_defaut).toBe(`Entrepôt ${s}`);
		const [, changement] = await lireHistorique(db, 'produit', p1.id);
		expect(changement).toMatchObject({
			action: 'modification',
			avant: { zone_defaut_id: ids.froide },
			apres: { zone_defaut_id: ids.entrepot },
			auteurType: 'utilisateur',
			auteurId: claire.id,
			voie: 'ecran'
		});
		expect(changement.instant).toBeInstanceOf(Date);
		const effacement: unknown =
			await sql`DELETE FROM historique WHERE numero = ${changement.numero}`.then(
				() => null,
				(e: unknown) => e
			);
		expect((effacement as { code?: string }).code).toBe('CG001');
	});

	it('S1-08 : la simulation de l’import annonce 8 créations et 2 cas à trancher, sans rien écrire', async () => {
		const avant = resultat<unknown[]>(await agir(claire, 'produits.lister', { tout: true })).length;
		const r = await agir(claire, 'produits.importer', { csv: fichier }, true);
		expect(r.statut).toBe(200);
		expect(r.corps.simulation).toBe(true);
		const bilan = resultat<{
			lignes: number;
			creations: unknown[];
			a_trancher: { ligne: number; motif: string; existant?: { id: string } }[];
			empreinte: string;
		}>(r);
		expect(bilan.lignes).toBe(10);
		expect(bilan.creations).toHaveLength(8);
		expect(bilan.a_trancher[0]).toMatchObject({ ligne: 2, existant: { id: p1.id } });
		expect(bilan.a_trancher).toEqual([
			expect.objectContaining({ ligne: 2 }),
			expect.objectContaining({
				ligne: 11,
				motif: `produit planifiable inconnu : « Topinambour ${s} »`
			})
		]);
		const apres = resultat<unknown[]>(await agir(claire, 'produits.lister', { tout: true })).length;
		expect(apres).toBe(avant);
	});

	it('S1-08 : l’import réel exige l’empreinte de la simulation du même fichier, puis crée les 8 produits', async () => {
		const sansSimulation = await agir(claire, 'produits.importer', { csv: fichier });
		expect(sansSimulation.statut).toBe(422);
		const simulation = resultat<{ empreinte: string }>(
			await agir(claire, 'produits.importer', { csv: fichier }, true)
		);
		const autreFichier = await agir(claire, 'produits.importer', {
			csv: fichier.replace('Poireau, colis 5 kg', 'Poireau, colis 5 kg (modifié)'),
			empreinte: simulation.empreinte
		});
		expect(autreFichier.statut).toBe(422);

		// Un formulaire web renvoie le fichier avec d'autres fins de ligne : c'est toujours le même fichier.
		const r = await agir(claire, 'produits.importer', {
			csv: fichier.replace(/\n/g, '\r\n'),
			empreinte: simulation.empreinte
		});
		expect(r.statut).toBe(200);
		const bilan = resultat<{ creations: { libelle: string }[]; a_trancher: unknown[] }>(r);
		expect(bilan.creations).toHaveLength(8);
		expect(bilan.a_trancher).toHaveLength(2);

		type Produit = {
			libelle: string;
			caisse: string;
			zone_defaut: string;
			poids_colis_grammes: number;
		};
		const importes = resultat<Produit[]>(await agir(claire, 'produits.lister')).filter((p) =>
			[ids.Laitue, ids['Pomme de terre']].includes(
				(p as unknown as { produit_planifiable_id: string }).produit_planifiable_id
			)
		);
		expect(importes).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					libelle: 'Laitue, colis de 12 pièces',
					caisse: 'caisse à préciser',
					poids_colis_grammes: 4_800,
					zone_defaut: `Chambre froide ${s}`
				}),
				expect.objectContaining({
					libelle: 'Pomme de terre, sac 25 kg',
					caisse: 'sans caisse',
					zone_defaut: `Entrepôt ${s}`
				})
			])
		);
	});

	it('l’import refuse un fichier aux colonnes inconnues, et reste réservé à la coordination et à l’administration', async () => {
		const r = await agir(claire, 'produits.importer', { csv: 'nom;prix\nx;1' }, true);
		expect(r.statut).toBe(422);
		expect(JSON.stringify(r.corps)).toContain('colonnes inconnues');
		expect((await agir(adam, 'produits.importer', { csv: fichier }, true)).statut).toBe(200);
	});

	it('S0-10 : deux personnes modifient la même zone ; la seconde reçoit un conflit', async () => {
		const [zone] = resultat<{ id: string; version: number }[]>(
			await agir(claire, 'zones.lister')
		).filter((z) => z.id === ids.chaude);
		await agir(claire, 'zones.modifier', { id: zone.id, version: zone.version, ordre_releve: 5 });
		const r = await agir(ugo, 'zones.modifier', {
			id: zone.id,
			version: zone.version,
			ordre_releve: 6
		});
		expect(r.corps.erreur).toMatchObject({ code: 'conflit', actuelle: { ordreReleve: 5 } });
	});
});
