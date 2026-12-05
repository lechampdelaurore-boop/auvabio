import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { lireHistorique } from '../base/historique';
import { accesService } from '../base/schema';
import { authentifierAcces } from '../comptes/acces-service';
import { droitsDe } from '../comptes/droits';
import { enregistrerTypeRequete } from './types';

// Type de requête d'essai (scénarios du lot 2) : un « comptage d'essai » dont les valeurs officielles sont
// tenues ici, avec leur date, pour essayer le circuit avant le vrai relevé de stock (lot 3).
const officiel = new Map<string, { depuis: Date; valeur: number }[]>();
const fixer = (cible: string, valeur: number, depuis = new Date(0)) =>
	officiel.set(cible, [...(officiel.get(cible) ?? []), { depuis, valeur }]);
const valeurA = (cible: string, a: Date) =>
	(officiel.get(cible) ?? []).filter((v) => v.depuis <= a).at(-1)?.valeur ?? null;

enregistrerTypeRequete({
	code: 'comptage_essai',
	libelle: 'Comptage d’essai',
	reglageParDefaut: {
		saisissent: ['batiment', 'coordination'],
		controlent: ['coordination'],
		seuilEcart: 0,
		delaiAlerteHeures: 24
	},
	theorique: (_ex, cible, a) => Promise.resolve(valeurA(cible, a)),
	appliquer: (_ex, _contexte, ligne, saisieLe) => {
		fixer(ligne.cible, ligne.nonTrouve ? 0 : (ligne.quantite ?? 0), saisieLe);
		return Promise.resolve();
	}
});

describe.skipIf(sansBase)('circuit des requêtes (lot 2)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 6);
	const L = (n: number) => `L-${s}-${n}`;
	let claire: Appelant;
	let ugo: Appelant;
	let bastien: Appelant;
	let beatrice: Appelant;
	let adam: Appelant;
	let zoe: Appelant;

	const agir = (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant = new Date()
	) => executerAction(db, qui, nom, { parametres, cleDemande: `cle-${randomUUID()}` }, instant);
	const ok = async (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant?: Date
	) => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as Requete;
	};
	type LigneR = {
		id: string;
		numero: number;
		quantite: number | null;
		theorique: number | null;
		ecart: number | null;
		couleur: string;
		etat: string;
		commentaire_controle: string | null;
	};
	type Requete = {
		id: string;
		version: number;
		etat: string;
		en_retard: boolean;
		lignes: LigneR[];
		validees: number[];
		restantes: number[];
		rejouee: boolean;
	};

	const saisir = async (qui: Appelant, valeurs: number[], cles = [L(1), L(2), L(3)]) => {
		const brouillon = await ok(qui, 'requetes.creer_brouillon', {
			type: 'comptage_essai',
			lignes: valeurs.map((quantite, i) => ({ cible: cles[i], quantite }))
		});
		return ok(qui, 'requetes.envoyer', { id: brouillon.id, version: brouillon.version });
	};

	beforeAll(async () => {
		const d = await direction(db);
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		adam = await appelant(d.adam.id);
		beatrice = await appelant(d.beatrice.id);
		claire = await appelant(
			(await personneFictive(db, d.adam, 'Claire Coordination', { role: 'coordination' })).id
		);
		ugo = await appelant(
			(await personneFictive(db, d.adam, 'Ugo Coordination', { role: 'coordination' })).id
		);
		bastien = await appelant(
			(await personneFictive(db, d.adam, 'Bastien Bâtiment', { role: 'batiment' })).id
		);
		zoe = await appelant(
			(await personneFictive(db, d.adam, 'Zoé Témoin', { role: 'batiment' })).id
		);
	});

	const remettre = () => {
		fixer(L(1), 6);
		fixer(L(2), 10);
		fixer(L(3), 8);
	};

	let requeteS2: Requete;

	it('S2-01 : la saisie envoyée attend le contrôle, avec l’écart en rouge ; rien d’officiel ne change', async () => {
		remettre();
		requeteS2 = await saisir(bastien, [6, 9, 8]);
		expect(requeteS2.etat).toBe('envoyee');
		const aControler = (await ok(claire, 'requetes.a_controler')) as unknown as Requete[];
		const vue = aControler.find((q) => q.id === requeteS2.id)!;
		expect(vue.lignes.map((l) => [l.theorique, l.ecart, l.couleur])).toEqual([
			[6, 0, 'vert'],
			[10, -1, 'rouge'],
			[8, 0, 'vert']
		]);
		// Ugo, suppléant, la voit aussi (CTRL-02).
		const pourUgo = (await ok(ugo, 'requetes.a_controler')) as unknown as Requete[];
		expect(pourUgo.map((q) => q.id)).toContain(requeteS2.id);
		expect(valeurA(L(2), new Date())).toBe(10);
	});

	it('S2-04 : Bastien ne peut pas valider sa propre requête ; il n’a d’ailleurs pas le rôle de contrôle', async () => {
		const r = await agir(bastien, 'requetes.valider_lignes', {
			id: requeteS2.id,
			version: requeteS2.version,
			sans_ecart: true
		});
		expect(r.statut).toBe(403);
	});

	it('S2-02 : « toutes les lignes sans écart » valide les lignes 1 et 3 ; la ligne 2 reste en attente', async () => {
		const r = await ok(claire, 'requetes.valider_lignes', {
			id: requeteS2.id,
			version: requeteS2.version,
			sans_ecart: true
		});
		expect(r.validees).toEqual([1, 3]);
		expect(r.restantes).toEqual([2]);
		expect(r.etat).toBe('validee_en_partie');
		requeteS2 = r;
	});

	it('S2-03 : renvoi avec commentaire, correction à 10, nouvel envoi, validation ; l’historique garde 9 puis 10', async () => {
		const ligne2 = requeteS2.lignes.find((l) => l.numero === 2)!;
		const renvoyee = await ok(claire, 'requetes.renvoyer_ligne', {
			ligne_id: ligne2.id,
			commentaire: 'recompte'
		});
		expect(renvoyee.etat).toBe('renvoyee');
		const miennes = (await ok(bastien, 'requetes.lister_miennes')) as unknown as Requete[];
		const vue = miennes.find((q) => q.id === requeteS2.id)!;
		expect(vue.lignes.find((l) => l.numero === 2)).toMatchObject({
			etat: 'renvoyee',
			commentaire_controle: 'recompte'
		});

		await ok(bastien, 'requetes.corriger_ligne', { ligne_id: ligne2.id, quantite: 10 });
		const lue = await ok(bastien, 'requetes.lire', { id: requeteS2.id });
		const renvoi = await ok(bastien, 'requetes.envoyer', { id: lue.id, version: lue.version });
		const fin = await ok(claire, 'requetes.valider_lignes', {
			id: renvoi.id,
			version: renvoi.version,
			sans_ecart: true
		});
		expect(fin.etat).toBe('validee');
		expect(valeurA(L(2), new Date())).toBe(10);

		const histo = await lireHistorique(db, 'ligne_requete', ligne2.id);
		expect(histo.map((h) => h.action)).toEqual(['refus', 'modification', 'validation']);
		expect(histo[1]).toMatchObject({ avant: { quantite: 9 }, apres: { quantite: 10 } });
		expect(histo[0].auteurId).toBe(claire.id);
		expect(histo[2].auteurId).toBe(claire.id);
	});

	it('S2-05 : Claire saisit elle-même : elle ne peut pas valider ; Ugo, suppléant, valide', async () => {
		remettre();
		const q = await saisir(claire, [6, 10, 8]);
		const refus = await agir(claire, 'requetes.valider_lignes', {
			id: q.id,
			version: q.version,
			sans_ecart: true
		});
		expect(refus.statut).toBe(403);
		expect(JSON.stringify(refus.corps)).toContain('personne ne valide sa propre saisie');
		const pourClaire = (await ok(claire, 'requetes.a_controler')) as unknown as Requete[];
		expect(pourClaire.map((r) => r.id)).not.toContain(q.id);
		const valide = await ok(ugo, 'requetes.valider_lignes', {
			id: q.id,
			version: q.version,
			sans_ecart: true
		});
		expect(valide.etat).toBe('validee');
	});

	it('S2-06 : une requête sans contrôle depuis plus de 24 h est signalée en retard à Claire et à Ugo', async () => {
		remettre();
		const q = await saisir(bastien, [6, 10, 7]);
		const dans25h = new Date(Date.now() + 25 * 3_600_000);
		for (const qui of [claire, ugo]) {
			const liste = (await ok(qui, 'requetes.a_controler', {}, dans25h)) as unknown as Requete[];
			expect(liste.find((r) => r.id === q.id)?.en_retard).toBe(true);
		}
		const maintenant = (await ok(claire, 'requetes.a_controler')) as unknown as Requete[];
		expect(maintenant.find((r) => r.id === q.id)?.en_retard).toBe(false);
		await ok(bastien, 'requetes.annuler', { id: q.id, version: q.version });
	});

	it('S2-07 : le bureau règle le seuil d’écart à 1 colis : 6, 9, 8 se valident en un geste', async () => {
		const parCoordination = await agir(claire, 'reglages.modifier', {
			cle: 'controle.comptage_essai',
			valeur: { seuil_ecart: 1 }
		});
		expect(parCoordination.statut).toBe(403);
		await ok(beatrice, 'reglages.modifier', {
			cle: 'controle.comptage_essai',
			valeur: { seuil_ecart: 1 }
		});
		remettre();
		const q = await saisir(bastien, [6, 9, 8]);
		expect(q.lignes.map((l) => l.couleur)).toEqual(['vert', 'orange', 'vert']);
		const r = await ok(claire, 'requetes.valider_lignes', {
			id: q.id,
			version: q.version,
			sans_ecart: true
		});
		expect(r.validees).toEqual([1, 2, 3]);
		await ok(beatrice, 'reglages.modifier', {
			cle: 'controle.comptage_essai',
			valeur: { seuil_ecart: 0 }
		});
	});

	it('CTRL-07 : si la valeur officielle bouge entre l’envoi et le contrôle, la ligne passe « à refaire »', async () => {
		remettre();
		const q = await saisir(bastien, [6, 10, 8]);
		// Une sortie datée d'avant la saisie arrive après l'envoi : la ligne 1 ne correspond plus.
		fixer(L(1), 4, new Date(Date.now() - 1_000));
		const r = await ok(claire, 'requetes.valider_lignes', {
			id: q.id,
			version: q.version,
			sans_ecart: true
		});
		expect(r).toMatchObject({ validees: [2, 3], a_refaire: [1], etat: 'renvoyee' });
		expect(valeurA(L(1), new Date())).toBe(4);
	});

	it('E-30 : la même saisie renvoyée par l’appareil après une coupure ne crée pas de doublon', async () => {
		const cle = `appareil-${randomUUID()}`;
		const demande = {
			type: 'comptage_essai',
			lignes: [{ cible: L(1), quantite: 3 }],
			cle_appareil: cle,
			saisie_le: new Date(Date.now() - 3_600_000).toISOString()
		};
		const premier = await ok(bastien, 'requetes.creer_brouillon', demande);
		const second = await ok(bastien, 'requetes.creer_brouillon', demande);
		expect(second.id).toBe(premier.id);
		expect(second.rejouee).toBe(true);
		const futur = await agir(bastien, 'requetes.creer_brouillon', {
			...demande,
			cle_appareil: `appareil-${randomUUID()}`,
			saisie_le: new Date(Date.now() + 3_600_000).toISOString()
		});
		expect(futur.statut).toBe(422);
	});

	it('S2-08 : l’assistant au niveau 1 ne peut rien saisir ; au niveau 2, il saisit mais ne valide pas', async () => {
		const cree = await ok(adam, 'acces_service.creer', {
			nom: `Assistant A ${s}`,
			role: 'coordination',
			niveau: 1
		});
		const { acces_id, cle_secrete } = cree as unknown as { acces_id: string; cle_secrete: string };
		const assistant = async (): Promise<Appelant> => {
			const a = (await authentifierAcces(db, cle_secrete))!;
			return {
				type: 'acces',
				id: a.id,
				droits: a.droits,
				niveau: a.niveau,
				responsableId: a.responsableId
			};
		};
		const demande = { type: 'comptage_essai', lignes: [{ cible: L(3), quantite: 8 }] };
		expect((await agir(await assistant(), 'requetes.creer_brouillon', demande)).statut).toBe(403);

		await db.update(accesService).set({ niveau: 2 }).where(eq(accesService.id, acces_id));
		const brouillon = await ok(await assistant(), 'requetes.creer_brouillon', demande);
		const envoyee = await ok(await assistant(), 'requetes.envoyer', {
			id: brouillon.id,
			version: brouillon.version
		});
		const validation = await agir(await assistant(), 'requetes.valider_lignes', {
			id: envoyee.id,
			version: envoyee.version,
			sans_ecart: true
		});
		expect(validation.statut).toBe(403);
		// La proposition de l'assistant est une requête comme une autre, contrôlée par une personne (CTRL-10).
		remettre();
		const parClaire = await ok(claire, 'requetes.valider_lignes', {
			id: envoyee.id,
			version: envoyee.version,
			sans_ecart: true
		});
		expect(parClaire.etat).toBe('validee');
	});

	it('une autre personne du bâtiment ne lit pas la requête de Bastien ; un type inconnu est refusé', async () => {
		const r = await agir(bastien, 'requetes.creer_brouillon', {
			type: 'inconnu',
			lignes: [{ cible: 'x', quantite: 1 }]
		});
		expect(r.statut).toBe(422);
		expect((await agir(bastien, 'requetes.lire', { id: requeteS2.id })).statut).toBe(200);
		expect((await agir(zoe, 'requetes.lire', { id: requeteS2.id })).statut).toBe(403);
		expect((await agir(beatrice, 'requetes.lire', { id: requeteS2.id })).statut).toBe(200);
	});
});
