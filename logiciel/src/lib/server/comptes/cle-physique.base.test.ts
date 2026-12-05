import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { cleLogicielle, type CleLogicielle } from '../base/essais/cle-logicielle';
import {
	CLE_ESSAI,
	codeMaintenant,
	direction,
	MOT_DE_PASSE,
	type PersonneFictive
} from '../base/essais/fabrique';
import {
	cleAttendue,
	confirmerParCle,
	etatSecondFacteur,
	preparerConnexionParCle,
	preparerEnregistrement,
	terminerEnregistrement,
	type Site
} from './cle-physique';
import { confirmerSecondFacteur, connecter, lireSession } from './connexion';
import { droitsDe } from './droits';

// Clé physique (F02-R04 ; D-068), avec une clé imitée en logiciel, sur une base neuve (le réglage des rôles vaut
// pour toute l'installation). Chaque connexion se fait à une minute différente : un code ne sert qu'une fois.
describe.skipIf(sansBase)('clé physique (F02-R04)', () => {
	const DEBUT = new Date('2026-12-07T08:00:00+01:00');
	const SITE: Site = { rpID: 'cageot.essai', origine: 'https://cageot.essai' };
	let minute = 0;
	const ensuite = () => new Date(DEBUT.getTime() + ++minute * 60_000);
	let b: BaseNeuve;
	let adam: PersonneFictive;
	let beatrice: PersonneFictive;
	let cle: CleLogicielle;

	const appelant = async (p: PersonneFictive): Promise<Appelant> => ({
		type: 'utilisateur',
		id: p.id,
		droits: await droitsDe(b.db, p.id, DEBUT)
	});
	/** Premier temps de la connexion : le jeton de l'étape « second facteur ». */
	async function premierTemps(p: PersonneFictive, instant: Date) {
		const r = await connecter(b.db, p.adresse, MOT_DE_PASSE, instant);
		if (r.statut !== 'second_facteur') throw new Error(r.statut);
		return r.jeton;
	}
	async function parCode(p: PersonneFictive) {
		const instant = ensuite();
		const jeton = await premierTemps(p, instant);
		const r = await confirmerSecondFacteur(
			b.db,
			jeton,
			codeMaintenant(p, instant),
			CLE_ESSAI,
			instant
		);
		return { ...r, jeton };
	}
	async function parCle(p: PersonneFictive, compteur?: number) {
		const instant = ensuite();
		const jeton = await premierTemps(p, instant);
		const options = await preparerConnexionParCle(b.db, jeton, SITE, instant);
		expect(options).not.toBeNull();
		const reponse = cle.signer(options!, SITE.origine, compteur);
		return { r: await confirmerParCle(b.db, jeton, reponse, SITE, instant), jeton, instant };
	}

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('cle', DEBUT);
		({ adam, beatrice } = await direction(b.db, DEBUT));
		cle = cleLogicielle();
	});
	afterAll(() => b?.fermer());

	it('Adam ajoute une clé depuis sa session ; seule la clé publique est gardée', async () => {
		const { jeton } = await parCode(adam);
		const instant = ensuite();
		const options = await preparerEnregistrement(b.db, jeton, SITE, instant);
		expect(options.rp.id).toBe('cageot.essai');
		const reponse = cle.enregistrer(options, SITE.origine);
		const ajoutee = await terminerEnregistrement(
			b.db,
			jeton,
			{ nom: 'clé bleue', reponse },
			SITE,
			instant
		);
		expect(ajoutee.nom).toBe('clé bleue');
		// Le défi ne sert qu'une fois : rejouer la même réponse est refusé.
		await expect(
			terminerEnregistrement(b.db, jeton, { nom: 'encore', reponse }, SITE, instant)
		).rejects.toThrow(/délai dépassé/);
		const liste = await b.agir(await appelant(adam), 'cles_physiques.lister', {});
		expect(liste.corps.resultat).toEqual([
			expect.objectContaining({ nom: 'clé bleue', derniere_utilisation: null })
		]);
		expect(JSON.stringify(liste.corps.resultat)).not.toContain('cle_publique');
	});

	it('la clé ouvre la session ; une signature au compteur rejoué ou venue d’un autre site est refusée', async () => {
		const { r, jeton, instant } = await parCle(adam);
		expect(r.statut).toBe('ouverte');
		expect((await lireSession(b.db, jeton, instant))?.utilisateur.id).toBe(adam.id);

		// Clé copiée : le compteur ne monte plus.
		const copie = await parCle(adam, cle.compteur);
		expect(copie.r.statut).toBe('refus');
		expect(await lireSession(b.db, copie.jeton, copie.instant)).toBeNull();

		// Faux site : l'origine ne correspond pas.
		const i = ensuite();
		const jeton2 = await premierTemps(adam, i);
		const options = await preparerConnexionParCle(b.db, jeton2, SITE, i);
		const piege = cle.signer(options!, 'https://cageot-faux.essai');
		expect((await confirmerParCle(b.db, jeton2, piege, SITE, i)).statut).toBe('refus');
	});

	it('sans réglage, le code reste permis ; le bureau rend la clé obligatoire pour l’administration', async () => {
		expect((await parCode(adam)).statut).toBe('ouverte');
		const regle = await b.agir(await appelant(beatrice), 'reglages.modifier', {
			cle: 'securite.cle_physique_roles',
			valeur: ['bureau', 'administration'],
			valable_a_partir_de: DEBUT.toISOString()
		});
		expect(regle.statut).toBe(200);
		const i = ensuite();
		const jeton = await premierTemps(adam, i);
		expect(await etatSecondFacteur(b.db, jeton, i)).toEqual({ cles: 1, exigee: true });
		const refus = await confirmerSecondFacteur(b.db, jeton, codeMaintenant(adam, i), CLE_ESSAI, i);
		expect(refus.statut).toBe('cle_exigee');
		expect((await parCle(adam)).r.statut).toBe('ouverte');

		// Béatrice (bureau) n'a pas encore de clé : son code reste accepté, avec un rappel.
		expect((await parCode(beatrice)).statut).toBe('ouverte');
		expect(await cleAttendue(b.db, await droitsDe(b.db, beatrice.id, DEBUT), ensuite())).toBe(true);
	});

	it('clé perdue : le bureau la retire, Adam se reconnecte par son code ; nul autre ne retire la clé d’autrui', async () => {
		const [laCle] = (await b.agir(await appelant(adam), 'cles_physiques.lister', {})).corps
			.resultat as { id: string }[];
		const claire = await b.personne('Claire Coordination');
		const refuse = await b.agir(claire, 'cles_physiques.retirer', { id: laCle.id });
		expect(refuse.statut).toBe(403);
		const voir = await b.agir(claire, 'cles_physiques.lister', { utilisateur_id: adam.id });
		expect(voir.statut).toBe(403);

		const retiree = await b.agir(await appelant(beatrice), 'cles_physiques.retirer', {
			id: laCle.id
		});
		expect(retiree.statut).toBe(200);
		expect((await parCode(adam)).statut).toBe('ouverte');
		const i = ensuite();
		const jeton = await premierTemps(adam, i);
		expect(await preparerConnexionParCle(b.db, jeton, SITE, i)).toBeNull();
	});

	it('un assistant ne voit ni ne retire les clés', async () => {
		const cree = await b.agir(await appelant(beatrice), 'acces_service.creer', {
			nom: 'Assistant',
			role: 'bureau',
			niveau: 3
		});
		expect(cree.statut).toBe(200);
		const { acces_id } = cree.corps.resultat as { acces_id: string };
		const assistant: Appelant = {
			type: 'acces',
			id: acces_id,
			droits: { utilisateurId: acces_id, roles: ['bureau'], fermes: [], saisieControle: false },
			niveau: 3,
			responsableId: beatrice.id
		};
		expect((await b.agir(assistant, 'cles_physiques.lister', {})).statut).toBe(403);
	});
});
