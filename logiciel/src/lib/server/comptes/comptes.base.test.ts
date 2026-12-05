import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import { creerBase } from '../base/connexion';
import { adresseTest, codeErreur, ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import {
	CLE_ESSAI,
	codeMaintenant,
	direction,
	fermeFictive,
	MOT_DE_PASSE,
	personneFictive,
	seConnecter,
	type PersonneFictive
} from '../base/essais/fabrique';
import { lireHistorique } from '../base/historique';
import { journalAcces, utilisateur } from '../base/schema';
import { attribuerRole, creerPremierCompte, inviter, retirerAcces } from './comptes';
import {
	confirmerSecondFacteur,
	connecter,
	deconnecter,
	lireSession,
	preparerActivation,
	SECURITE,
	terminerActivation
} from './connexion';
import { fermesVisibles, peutVoirFerme } from './droits';
import { Refus } from './erreurs';

describe.skipIf(sansBase)('comptes, rôles et connexion (lot 0.3)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	let alouettes: string;
	let bouleau: string;
	let adam: PersonneFictive;
	let beatrice: PersonneFictive;
	let claire: PersonneFictive;
	let anne: PersonneFictive;
	let paul: PersonneFictive;

	beforeAll(async () => {
		({ adam, beatrice } = await direction(db));
		alouettes = await fermeFictive(db, 'Ferme des Alouettes');
		bouleau = await fermeFictive(db, 'Ferme du Bouleau');
		claire = await personneFictive(db, adam, 'Claire Coordination', { role: 'coordination' });
		anne = await personneFictive(db, adam, 'Anne Alouettes', { role: 'ferme', fermeId: alouettes });
		paul = await personneFictive(db, adam, 'Paul Alouettes', { role: 'ferme', fermeId: alouettes });
	});

	const journal = (utilisateurId: string) =>
		db.select().from(journalAcces).where(eq(journalAcces.utilisateurId, utilisateurId));

	it('S0-01, S0-02 : chaque membre de ferme a son compte et ne voit que sa ferme', async () => {
		const sessionAnne = await lireSession(db, await seConnecter(db, anne));
		const sessionPaul = await lireSession(db, await seConnecter(db, paul));
		expect(sessionAnne?.utilisateur.id).not.toBe(sessionPaul?.utilisateur.id);
		for (const ouverte of [sessionAnne, sessionPaul]) {
			expect(fermesVisibles(ouverte!.droits)).toEqual([alouettes]);
			expect(peutVoirFerme(ouverte!.droits, alouettes)).toBe(true);
			expect(peutVoirFerme(ouverte!.droits, bouleau)).toBe(false);
		}
		const sessionClaire = await lireSession(db, await seConnecter(db, claire));
		expect(fermesVisibles(sessionClaire!.droits)).toBe('toutes');
	});

	it('S0-03 : la coordination ne donne jamais « bureau », ni « coordination »', async () => {
		await expect(
			attribuerRole(db, claire.contexte, anne.id, { role: 'bureau' })
		).rejects.toBeInstanceOf(Refus);
		await expect(
			inviter(
				db,
				claire.contexte,
				{ nomAffiche: 'Ugo', adresse: 'ugo@exemple.invalid' },
				{ role: 'coordination' }
			)
		).rejects.toBeInstanceOf(Refus);
		const [ugo] = await db
			.select()
			.from(utilisateur)
			.where(eq(utilisateur.adresse, 'ugo@exemple.invalid'));
		expect(ugo).toBeUndefined();
	});

	it('la coordination invite les membres de ferme et du bâtiment, sans droit S, et peut les retirer', async () => {
		const denis = await personneFictive(db, claire, 'Denis Dolmen', {
			role: 'ferme',
			fermeId: bouleau
		});
		await expect(
			attribuerRole(db, claire.contexte, denis.id, { role: 'batiment', droitSaisieControle: true })
		).rejects.toBeInstanceOf(Refus);
		await retirerAcces(db, claire.contexte, denis.id);
		await expect(retirerAcces(db, claire.contexte, adam.id)).rejects.toBeInstanceOf(Refus);
	});

	it("F02-R06, R13 : l'administration ne donne ni « bureau » ni le droit S ; le bureau, oui", async () => {
		await expect(
			attribuerRole(db, adam.contexte, claire.id, { role: 'bureau' })
		).rejects.toBeInstanceOf(Refus);
		await expect(
			attribuerRole(db, adam.contexte, claire.id, { role: 'batiment', droitSaisieControle: true })
		).rejects.toBeInstanceOf(Refus);
		await expect(
			attribuerRole(db, beatrice.contexte, claire.id, { role: 'administration' })
		).rejects.toBeInstanceOf(Refus);
		const bastien = await personneFictive(db, beatrice, 'Bastien Bâtiment', {
			role: 'batiment',
			droitSaisieControle: true
		});
		const ouverte = await lireSession(db, await seConnecter(db, bastien));
		expect(ouverte!.droits).toMatchObject({ roles: ['batiment'], saisieControle: true });
	});

	it('le rôle « ferme » exige une ferme, et lui seul', async () => {
		await expect(
			attribuerRole(db, adam.contexte, claire.id, { role: 'ferme' })
		).rejects.toBeInstanceOf(Refus);
		await expect(
			attribuerRole(db, adam.contexte, claire.id, { role: 'coordination', fermeId: alouettes })
		).rejects.toBeInstanceOf(Refus);
	});

	it('S0-05 : le bon mot de passe sans second facteur ne connecte pas', async () => {
		const premier = await connecter(db, claire.adresse, MOT_DE_PASSE);
		expect(premier.statut).toBe('second_facteur');
		const jeton = premier.statut === 'second_facteur' ? premier.jeton : '';
		expect(await lireSession(db, jeton)).toBeNull();
		expect(await confirmerSecondFacteur(db, jeton, '000000', CLE_ESSAI)).toEqual({
			statut: 'refus'
		});
		expect(await lireSession(db, jeton)).toBeNull();
	});

	it('refuse un mauvais mot de passe, une adresse inconnue, et un code déjà servi', async () => {
		expect(await connecter(db, claire.adresse, 'mauvais-mot-de-passe-1')).toEqual({
			statut: 'refus'
		});
		expect(await connecter(db, 'personne@exemple.invalid', MOT_DE_PASSE)).toEqual({
			statut: 'refus'
		});
		const instant = new Date(Date.now() + 120_000);
		const premier = await connecter(db, anne.adresse, MOT_DE_PASSE, instant);
		const jeton = premier.statut === 'second_facteur' ? premier.jeton : '';
		const code = codeMaintenant(anne, instant);
		expect(await confirmerSecondFacteur(db, jeton, code, CLE_ESSAI, instant)).toEqual({
			statut: 'ouverte'
		});
		const autre = await connecter(db, anne.adresse, MOT_DE_PASSE, instant);
		const jetonAutre = autre.statut === 'second_facteur' ? autre.jeton : '';
		expect(await confirmerSecondFacteur(db, jetonAutre, code, CLE_ESSAI, instant)).toEqual({
			statut: 'refus'
		});
	});

	it(`bloque après ${SECURITE.echecsAvantBlocage} échecs en ${SECURITE.fenetreBlocageMinutes} minutes, même avec le bon mot de passe`, async () => {
		const gaelle = await personneFictive(db, adam, 'Gaëlle Genêt', {
			role: 'ferme',
			fermeId: await fermeFictive(db)
		});
		for (let i = 0; i < SECURITE.echecsAvantBlocage; i++) {
			expect(await connecter(db, gaelle.adresse, `essai-incorrect-${i}-xx`)).toEqual({
				statut: 'refus'
			});
		}
		expect(await connecter(db, gaelle.adresse, MOT_DE_PASSE)).toEqual({ statut: 'bloque' });
		const plusTard = new Date(Date.now() + (SECURITE.fenetreBlocageMinutes + 1) * 60_000);
		expect((await connecter(db, gaelle.adresse, MOT_DE_PASSE, plusTard)).statut).toBe(
			'second_facteur'
		);
	});

	it('une session expire après la durée prévue ou une longue inactivité, et se ferme à la déconnexion', async () => {
		const maintenant = new Date();
		const jeton = await seConnecter(db, claire, new Date(maintenant.getTime() + 240_000));
		const jour = 86_400_000;
		expect(await lireSession(db, jeton, new Date(maintenant.getTime() + 300_000))).not.toBeNull();
		expect(
			await lireSession(
				db,
				jeton,
				new Date(maintenant.getTime() + (SECURITE.inactiviteMaxJours + 1) * jour)
			)
		).toBeNull();
		await deconnecter(db, jeton);
		expect(await lireSession(db, jeton, new Date(maintenant.getTime() + 360_000))).toBeNull();
	});

	it('S0-04 : le retrait des accès coupe tout de suite et laisse une trace', async () => {
		const bastien = await personneFictive(db, adam, 'Bastien Retrait', { role: 'batiment' });
		const jeton = await seConnecter(db, bastien);
		expect(await lireSession(db, jeton)).not.toBeNull();
		await expect(retirerAcces(db, anne.contexte, bastien.id)).rejects.toBeInstanceOf(Refus);
		await retirerAcces(db, adam.contexte, bastien.id);
		expect(await lireSession(db, jeton)).toBeNull();
		expect(await connecter(db, bastien.adresse, MOT_DE_PASSE)).toEqual({ statut: 'refus' });
		expect((await journal(bastien.id)).map((l) => l.action)).toContain('retrait_acces');
		const traces = await lireHistorique(db, 'utilisateur', bastien.id);
		expect(traces.at(-1)).toMatchObject({
			action: 'archivage',
			auteurId: adam.id,
			apres: { etat: 'retire' }
		});
		await expect(retirerAcces(db, adam.contexte, adam.id)).rejects.toBeInstanceOf(Refus);
	});

	it("l'invitation sert une fois, expire, et le journal des accès ne garde ni adresse ni mot de passe", async () => {
		const adresse = `iris.${randomUUID().slice(0, 8)}@exemple.invalid`;
		const { utilisateurId, jeton } = await inviter(
			db,
			adam.contexte,
			{ nomAffiche: 'Iris', adresse },
			{ role: 'ferme', fermeId: await fermeFictive(db) }
		);
		const dans8Jours = new Date(Date.now() + 8 * 86_400_000);
		await expect(
			preparerActivation(db, jeton, MOT_DE_PASSE, CLE_ESSAI, dans8Jours)
		).rejects.toBeInstanceOf(Refus);
		const { secret } = await preparerActivation(db, jeton, MOT_DE_PASSE, CLE_ESSAI);
		expect(secret).toMatch(/^[A-Z2-7]{32}$/);
		await expect(terminerActivation(db, jeton, '000000', CLE_ESSAI)).rejects.toBeInstanceOf(Refus);
		const iris = { id: utilisateurId, adresse, secret, contexte: adam.contexte };
		await terminerActivation(db, jeton, codeMaintenant(iris), CLE_ESSAI);
		await expect(preparerActivation(db, jeton, MOT_DE_PASSE, CLE_ESSAI)).rejects.toBeInstanceOf(
			Refus
		);
		const texte = JSON.stringify(await journal(utilisateurId));
		expect(texte).not.toContain(adresse);
		expect(texte).not.toContain(MOT_DE_PASSE);
		const [fiche] = await db.select().from(utilisateur).where(eq(utilisateur.id, utilisateurId));
		expect(fiche.motDePasse).not.toContain(MOT_DE_PASSE);
		expect(fiche.secondFacteurChiffre).not.toContain(secret);
	});

	it('le journal des accès ne se modifie ni ne s’efface', async () => {
		const erreur: unknown =
			await sql`DELETE FROM journal_acces WHERE utilisateur_id = ${anne.id}`.then(
				() => null,
				(e: unknown) => e
			);
		expect(codeErreur(erreur)).toBe('CG001');
	});
});

describe.skipIf(sansBase)('premier compte d’une installation neuve', () => {
	const nomBase = `cageot_installation_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	it('crée un compte administration et bureau, une seule fois', async () => {
		admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
		await admin.unsafe(`CREATE DATABASE ${nomBase}`);
		const adresse = new URL(adresseTest);
		adresse.pathname = `/${nomBase}`;
		base = creerBase(adresse.toString(), { connexionsMax: 2 });
		await appliquerMigrations(
			base.sql,
			new URL('../../../../migrations', import.meta.url).pathname
		);

		const premier = await creerPremierCompte(base.db, {
			nomAffiche: 'Adam',
			adresse: 'adam@exemple.invalid'
		});
		const { secret } = await preparerActivation(base.db, premier.jeton, MOT_DE_PASSE, CLE_ESSAI);
		const personne = {
			id: premier.utilisateurId,
			adresse: 'adam@exemple.invalid',
			secret,
			contexte: { auteur: { type: 'systeme' as const }, voie: 'systeme' as const }
		};
		await terminerActivation(
			base.db,
			premier.jeton,
			codeMaintenant(personne, new Date(), -1),
			CLE_ESSAI
		);
		const jeton = await seConnecter(base.db, personne);
		const ouverte = await lireSession(base.db, jeton);
		expect(ouverte!.droits.roles.sort()).toEqual(['administration', 'bureau']);
		await expect(
			creerPremierCompte(base.db, { nomAffiche: 'Intrus', adresse: 'intrus@exemple.invalid' })
		).rejects.toBeInstanceOf(Refus);
	});
});
