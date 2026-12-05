import { randomUUID } from 'node:crypto';
import { and, eq, like } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import {
	direction,
	fermeFictive,
	personneFictive,
	type PersonneFictive
} from '../base/essais/fabrique';
import {
	accesService,
	cleDemande,
	journalAcces,
	reglage,
	utilisateur,
	type LimitesAppels
} from '../base/schema';
import { authentifierAcces } from '../comptes/acces-service';
import { retirerAcces } from '../comptes/comptes';
import { droitsDe } from '../comptes/droits';
import type { Appelant } from './action';
import { executerAction } from './executer';
import { oublierAppels } from './limites';

describe.skipIf(sansBase)('API d’abord (lot 0.4)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());
	beforeEach(() => oublierAppels());

	let adam: PersonneFictive;
	let beatrice: PersonneFictive;
	let claire: PersonneFictive;
	let alouettes: string;

	const personne = async (p: PersonneFictive): Promise<Appelant> => ({
		type: 'utilisateur',
		id: p.id,
		droits: await droitsDe(db, p.id, new Date())
	});
	const cle = () => `cle-${randomUUID()}`;

	/** Crée un accès de service par l'API, comme le ferait le bureau dans l'écran, et s'authentifie avec. */
	async function assistant(parametres: Record<string, unknown>, par: PersonneFictive = beatrice) {
		const cree = await executerAction(db, await personne(par), 'acces_service.creer', {
			parametres,
			cleDemande: cle()
		});
		expect(cree.statut).toBe(200);
		const { acces_id, cle_secrete } = cree.corps.resultat as {
			acces_id: string;
			cle_secrete: string;
		};
		const acces = await authentifierAcces(db, cle_secrete);
		expect(acces).not.toBeNull();
		const appelant: Appelant & { limites: LimitesAppels } = {
			type: 'acces',
			id: acces!.id,
			droits: acces!.droits,
			niveau: acces!.niveau,
			responsableId: acces!.responsableId,
			limites: acces!.limites
		};
		return { id: acces_id, secret: cle_secrete, appelant };
	}

	beforeAll(async () => {
		({ adam, beatrice } = await direction(db));
		alouettes = await fermeFictive(db, 'Ferme des Alouettes');
		claire = await personneFictive(db, adam, 'Claire Coordination', { role: 'coordination' });
	});

	it('S0-07 : une écriture rejouée avec la même clé n’a d’effet qu’une fois, même réponse', async () => {
		const reglageCle = `essai.api_${randomUUID().slice(0, 8)}`;
		const demande = { parametres: { cle: reglageCle, valeur: 3 }, cleDemande: cle() };
		const premiere = await executerAction(db, await personne(claire), 'reglages.modifier', demande);
		const seconde = await executerAction(db, await personne(claire), 'reglages.modifier', demande);
		expect(premiere.statut).toBe(200);
		expect(seconde.corps).toEqual({ resultat: premiere.corps.resultat, rejouee: true });
		expect(await db.select().from(reglage).where(eq(reglage.cle, reglageCle))).toHaveLength(1);
	});

	it('S0-08 : la simulation décrit le résultat sans rien enregistrer, ni montrer de secret', async () => {
		const adresse = `saule.${randomUUID().slice(0, 8)}@exemple.invalid`;
		const reponse = await executerAction(db, await personne(claire), 'utilisateurs.inviter', {
			parametres: { nom_affiche: 'Ferme du Saule', adresse, role: 'ferme', ferme_id: alouettes },
			simulation: true
		});
		expect(reponse.statut).toBe(200);
		expect(reponse.corps).toMatchObject({ simulation: true, resultat: { lien_activation: null } });
		expect(
			await db.select().from(utilisateur).where(eq(utilisateur.adresse, adresse))
		).toHaveLength(0);
	});

	it('S0-09, F25-T13 : un assistant de niveau 1 qui tente d’écrire est refusé, et le refus est tracé à son nom', async () => {
		const lecteur = await assistant({ nom: 'Assistant A', role: 'coordination' });
		const reponse = await executerAction(db, lecteur.appelant, 'reglages.modifier', {
			parametres: { cle: 'essai.refus', valeur: 1 },
			cleDemande: cle()
		});
		expect(reponse.statut).toBe(403);
		const traces = await db
			.select()
			.from(journalAcces)
			.where(and(eq(journalAcces.accesId, lecteur.id), eq(journalAcces.action, 'refus_action')));
		expect(traces).toHaveLength(1);
		expect(traces[0].resultat).toMatch(/reglages\.modifier/);
		const [ligne] = await db.select().from(accesService).where(eq(accesService.id, lecteur.id));
		expect(ligne.responsableId).toBe(beatrice.id);
		// La lecture, elle, est libre dans le périmètre du rôle.
		expect((await executerAction(db, lecteur.appelant, 'moi.lire', {})).statut).toBe(200);
	});

	it('F25-R13 : même de niveau 3, un assistant ne fait jamais une action de niveau 4', async () => {
		const valideur = await assistant({ nom: 'Assistant B', role: 'coordination', niveau: 3 });
		const reponse = await executerAction(db, valideur.appelant, 'utilisateurs.inviter', {
			parametres: { nom_affiche: 'X', adresse: 'x@exemple.invalid', role: 'batiment' },
			cleDemande: cle()
		});
		expect(reponse.statut).toBe(403);
		expect(JSON.stringify(reponse.corps)).toMatch(/F25-R13/);
	});

	it('F25-T05, F25-R17 : un assistant de ferme ne voit que sa ferme et rien des autres', async () => {
		const deFerme = await assistant(
			{ nom: 'Assistant Alouettes', role: 'ferme', ferme_id: alouettes },
			adam
		);
		const moi = await executerAction(db, deFerme.appelant, 'moi.lire', {});
		expect(moi.corps.resultat).toMatchObject({ roles: ['ferme'], fermes: [alouettes], niveau: 1 });
		const historique = await executerAction(db, deFerme.appelant, 'historique.lire', {
			parametres: { objet_type: 'reglage', objet_id: randomUUID() }
		});
		expect(historique.statut).toBe(403);
	});

	it('refuse une écriture sans clé de demande, un paramètre faux, une action inconnue', async () => {
		const claireAppelant = await personne(claire);
		expect(
			(
				await executerAction(db, claireAppelant, 'reglages.modifier', {
					parametres: { cle: 'essai.x', valeur: 1 }
				})
			).statut
		).toBe(400);
		expect(
			(
				await executerAction(db, claireAppelant, 'historique.lire', {
					parametres: { objet_type: 'reglage', objet_id: 'x' }
				})
			).statut
		).toBe(400);
		expect((await executerAction(db, claireAppelant, 'stock.inventer', {})).statut).toBe(404);
	});

	it('F25-R18 : au-delà de la limite par seconde, l’assistant doit attendre', async () => {
		const bavard = await assistant({ nom: 'Assistant bavard', role: 'coordination' });
		const instant = new Date();
		const statuts = [];
		for (let i = 0; i < 6; i++)
			statuts.push((await executerAction(db, bavard.appelant, 'moi.lire', {}, instant)).statut);
		expect(statuts).toEqual([200, 200, 200, 200, 200, 429]);
		expect(
			(
				await executerAction(
					db,
					bavard.appelant,
					'moi.lire',
					{},
					new Date(instant.getTime() + 1100)
				)
			).statut
		).toBe(200);
	});

	it('la clé secrète n’est gardée nulle part, et l’accès tombe avec son état ou sa personne responsable', async () => {
		const accesClaire = await assistant({ nom: 'Assistant C', role: 'batiment' }, adam);
		const [ligne] = await db.select().from(accesService).where(eq(accesService.id, accesClaire.id));
		expect(JSON.stringify(ligne)).not.toContain(accesClaire.secret.slice(7));
		const gardees = await db
			.select()
			.from(cleDemande)
			.where(like(cleDemande.action, 'acces_service.%'));
		expect(JSON.stringify(gardees)).not.toContain(accesClaire.secret.slice(7));

		const adamAppelant = await personne(adam);
		await executerAction(db, adamAppelant, 'acces_service.suspendre', {
			parametres: { acces_id: accesClaire.id },
			cleDemande: cle()
		});
		expect(await authentifierAcces(db, accesClaire.secret)).toBeNull();
		await executerAction(db, adamAppelant, 'acces_service.reactiver', {
			parametres: { acces_id: accesClaire.id },
			cleDemande: cle()
		});
		expect(await authentifierAcces(db, accesClaire.secret)).not.toBeNull();

		const ugo = await personneFictive(db, adam, 'Ugo Administration', { role: 'administration' });
		const deUgo = await assistant({ nom: 'Assistant d’Ugo', role: 'batiment' }, ugo);
		await retirerAcces(db, adam.contexte, ugo.id);
		expect(await authentifierAcces(db, deUgo.secret)).toBeNull();

		await executerAction(db, adamAppelant, 'acces_service.revoquer', {
			parametres: { acces_id: accesClaire.id },
			cleDemande: cle()
		});
		expect(await authentifierAcces(db, accesClaire.secret)).toBeNull();
		const rouvrir = await executerAction(db, adamAppelant, 'acces_service.reactiver', {
			parametres: { acces_id: accesClaire.id },
			cleDemande: cle()
		});
		expect(rouvrir.statut).toBe(403);
	});

	it('la coordination ne crée pas d’accès de service ; un réglage de sécurité lui est fermé', async () => {
		const claireAppelant = await personne(claire);
		const creation = await executerAction(db, claireAppelant, 'acces_service.creer', {
			parametres: { nom: 'X', role: 'coordination' },
			cleDemande: cle()
		});
		expect(creation.statut).toBe(403);
		const securite = await executerAction(db, claireAppelant, 'reglages.modifier', {
			parametres: { cle: 'securite.essai', valeur: 1 },
			cleDemande: cle()
		});
		expect(securite.statut).toBe(403);
	});
});
