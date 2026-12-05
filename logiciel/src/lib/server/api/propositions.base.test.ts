import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { direction } from '../base/essais/fabrique';
import { historique, type LimitesAppels } from '../base/schema';
import { droitsDe } from '../comptes/droits';
import { authentifierAcces } from '../comptes/acces-service';
import type { Appelant } from './action';
import { oublierAppels } from './limites';

// Propositions à confirmer (F25-R12, R16, R21 ; F25-T02, T03, T04, T09 ; D-065), sur le jeu de base fictif
// chargé le lundi 7/12/2026 à 8 h, dans une base neuve.
describe.skipIf(sansBase)('propositions à confirmer (F25-R12)', () => {
	const LUNDI = new Date('2026-12-07T08:00:00+01:00');
	let b: BaseNeuve;
	let claire: Appelant;
	let ugo: Appelant;
	let anne: Appelant;
	let beatrice: Appelant;

	type Corps = Record<string, unknown>;
	type Prop = { id: string; version: number; etat: string; motif: string | null };

	/** Un accès d'assistant créé par Béatrice (bureau), avec la clé qu'elle saisirait elle-même. */
	async function assistant(nom: string, niveau: number, role = 'coordination') {
		const cree = await b.agir(beatrice, 'acces_service.creer', { nom, role, niveau });
		expect(cree.statut).toBe(200);
		const { cle_secrete } = cree.corps.resultat as { cle_secrete: string };
		const acces = await authentifierAcces(b.db, cle_secrete);
		const appelant: Appelant & { limites: LimitesAppels } = {
			type: 'acces',
			id: acces!.id,
			droits: acces!.droits,
			niveau: acces!.niveau,
			responsableId: acces!.responsableId,
			limites: { par_seconde: 50, par_minute: 1000, par_jour: 10000 }
		};
		return appelant;
	}
	const datesDu = async (jour: string) =>
		(await b.agir(claire, 'calendrier.dates.lister', { du: jour, au: jour })).corps.resultat as {
			id: string;
			version: number;
			etat: string;
			tournee: string;
			debouche: string;
		}[];
	const enAttente = async (qui: Appelant, instant = LUNDI) =>
		(await b.agir(qui, 'propositions.lister', { etat: 'proposee' }, instant)).corps
			.resultat as (Prop & {
			action: string;
			assistant: string;
			simulation: Corps;
			raison: string;
		})[];

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('prop', LUNDI);
		claire = await b.personne('Claire Coordination');
		ugo = await b.personne('Ugo Coordination');
		anne = await b.personne('Anne Alouettes');
		// Un accès ne vaut que si sa personne responsable est active : une Béatrice au compte activé.
		const { beatrice: active } = await direction(b.db);
		beatrice = {
			type: 'utilisateur',
			id: active.id,
			droits: await droitsDe(b.db, active.id, LUNDI)
		};
	});
	afterAll(() => b?.fermer());
	beforeEach(() => oublierAppels());

	it('F25-T03 : l’assistant propose d’annuler une date ; rien ne change avant que Claire confirme', async () => {
		const a = await assistant('Assistant valideur', 3);
		const [date] = (await datesDu('2026-12-16')).filter((d) => d.tournee === 'T-MER');
		const r = await b.agir(
			a,
			'calendrier.dates.fermer',
			{ id: date.id, version: date.version, etat: 'annulee', motif: 'neige annoncée' },
			LUNDI,
			{ raison: 'La météo annonce 30 cm de neige mercredi.' }
		);
		expect(r.statut).toBe(202);
		expect(r.corps.message).toMatch(/une personne autorisée doit la confirmer/);
		expect(r.corps.effet_attendu).toMatchObject({ date: { etat: 'annulee' } });
		// Rien n'a changé.
		expect((await datesDu('2026-12-16')).find((d) => d.id === date.id)?.etat).toBe('ouverte');
		// Claire la voit, en clair : action, paramètres, raison (une donnée), effet attendu.
		const [p] = await enAttente(claire);
		expect(p).toMatchObject({
			action: 'calendrier.dates.fermer',
			assistant: 'Assistant valideur',
			raison: 'La météo annonce 30 cm de neige mercredi.',
			etat: 'proposee'
		});
		expect(p.simulation).toMatchObject({ date: { etat: 'annulee', motif: 'neige annoncée' } });
		// L'assistant ne confirme pas lui-même (F25-R16, F25-T09).
		const seul = await b.agir(a, 'propositions.confirmer', { id: p.id, version: p.version });
		expect(seul.statut).toBe(403);
		expect(JSON.stringify(seul.corps)).toMatch(/F25-R16/);
		// Anne (ferme) ne la voit pas et ne peut pas la décider.
		expect(await enAttente(anne)).toHaveLength(0);
		expect(
			(await b.agir(anne, 'propositions.confirmer', { id: p.id, version: p.version })).statut
		).toBe(403);
		// Claire confirme : la date est annulée, au nom de l'assistant, confirmé par Claire (F25-R21).
		const confirme = await b.agir(claire, 'propositions.confirmer', {
			id: p.id,
			version: p.version
		});
		expect(confirme.statut).toBe(200);
		expect(confirme.corps.resultat).toMatchObject({ etat: 'confirmee', decidee_par: claire.id });
		expect((await datesDu('2026-12-16')).find((d) => d.id === date.id)?.etat).toBe('annulee');
		const [trace] = await b.db
			.select()
			.from(historique)
			.where(eq(historique.objetId, date.id))
			.orderBy(historique.numero);
		const derniere = (
			await b.db.select().from(historique).where(eq(historique.objetId, date.id))
		).at(-1);
		expect(trace).toBeDefined();
		expect(derniere).toMatchObject({
			auteurType: 'acces',
			auteurId: a.id,
			confirmePar: claire.id,
			voie: 'assistant',
			cleDemande: `proposition:${p.id}`
		});
		// Une proposition décidée ne se décide pas deux fois.
		expect(
			(await b.agir(ugo, 'propositions.confirmer', { id: p.id, version: p.version + 1 })).statut
		).toBe(422);
	});

	it('F25-T04 : une proposition refusée ne change rien ; le motif est obligatoire', async () => {
		const a = await assistant('Assistant refusé', 3);
		const [date] = (await datesDu('2026-12-17')).filter((d) => d.debouche === 'Magasin');
		const r = await b.agir(a, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'fermee',
			motif: 'essai'
		});
		expect(r.statut).toBe(202);
		const id = (r.corps.proposition as { id: string }).id;
		expect(
			(await b.agir(claire, 'propositions.refuser', { id, version: 1, motif: '   ' })).statut
		).toBe(400);
		const refus = await b.agir(claire, 'propositions.refuser', {
			id,
			version: 1,
			motif: 'Pas de raison de fermer'
		});
		expect(refus.corps.resultat).toMatchObject({
			etat: 'refusee',
			motif: 'Pas de raison de fermer'
		});
		expect((await datesDu('2026-12-17')).find((d) => d.id === date.id)?.etat).toBe('ouverte');
		// L'assistant suit ses propositions.
		const siennes = (await b.agir(a, 'propositions.lister')).corps.resultat as Prop[];
		expect(siennes.map((s) => s.etat)).toEqual(['refusee']);
	});

	it('données changées avant la confirmation : « à refaire », jamais appliquée sur autre chose', async () => {
		const a = await assistant('Assistant en retard', 3);
		const [date] = (await datesDu('2026-12-23')).filter((d) => d.tournee === 'T-MER');
		const r = await b.agir(a, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'annulee',
			motif: 'route'
		});
		const id = (r.corps.proposition as { id: string }).id;
		// Entre-temps, Ugo ferme lui-même la date, puis la rouvre.
		const fermee = await b.agir(ugo, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'fermee',
			motif: 'vérification'
		});
		await b.agir(ugo, 'calendrier.dates.rouvrir', {
			id: date.id,
			version: (fermee.corps.resultat as { date: { version: number } }).date.version
		});
		const c = await b.agir(claire, 'propositions.confirmer', { id, version: 1 });
		expect(c.statut).toBe(200);
		expect(c.corps.resultat).toMatchObject({ etat: 'a_refaire' });
		expect((c.corps.resultat as Prop).motif).toMatch(/les données ont changé/);
		expect((await datesDu('2026-12-23')).find((d) => d.id === date.id)?.etat).toBe('ouverte');
	});

	it('expire après 24 h ; un accès suspendu rend ses propositions « à refaire »', async () => {
		const a = await assistant('Assistant lent', 3);
		const [date] = (await datesDu('2026-12-30')).filter((d) => d.debouche === 'Magasin');
		const r = await b.agir(a, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'fermee',
			motif: 'x'
		});
		const id = (r.corps.proposition as { id: string }).id;
		const lendemain = new Date(LUNDI.getTime() + 25 * 3_600_000);
		const lues = (await b.agir(claire, 'propositions.lister', { id }, lendemain)).corps
			.resultat as Prop[];
		expect(lues[0].etat).toBe('expiree');
		const tard = await b.agir(claire, 'propositions.confirmer', { id, version: 1 }, lendemain);
		expect(tard.statut).toBe(422);
		expect(JSON.stringify(tard.corps)).toMatch(/expirée/);

		const b2 = await assistant('Assistant suspendu', 3);
		const r2 = await b.agir(b2, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'fermee',
			motif: 'y'
		});
		const id2 = (r2.corps.proposition as { id: string }).id;
		expect((await b.agir(beatrice, 'acces_service.suspendre', { acces_id: b2.id })).statut).toBe(
			200
		);
		const c = await b.agir(claire, 'propositions.confirmer', { id: id2, version: 1 });
		expect(c.corps.resultat).toMatchObject({
			etat: 'a_refaire',
			motif: 'l’accès de l’assistant n’est plus actif'
		});
	});

	it('niveaux : un assistant de niveau 2 ne propose pas une action de niveau 3 ; la simulation reste directe', async () => {
		const a2 = await assistant('Assistant préparateur', 2);
		const [date] = (await datesDu('2027-01-04')).filter((d) => d.tournee === 'T-LUN');
		const refus = await b.agir(a2, 'calendrier.dates.fermer', {
			id: date.id,
			version: date.version,
			etat: 'fermee',
			motif: 'x'
		});
		expect(refus.statut).toBe(403);
		const a3 = await assistant('Assistant curieux', 3);
		const simulation = await b.agir(
			a3,
			'calendrier.dates.fermer',
			{ id: date.id, version: date.version, etat: 'fermee', motif: 'x' },
			LUNDI,
			{ simulation: true }
		);
		expect(simulation.statut).toBe(200);
		expect(simulation.corps.simulation).toBe(true);
		expect(
			(await enAttente(claire)).filter(
				(p) => (p as unknown as { parametres: { id: string } }).parametres.id === date.id
			)
		).toHaveLength(0);
		// Une même demande rejouée (même clé) ne crée qu'une proposition.
		const cle = 'cle-rejeu-proposition-1';
		const p1 = await b.agir(
			a3,
			'calendrier.dates.fermer',
			{ id: date.id, version: date.version, etat: 'fermee', motif: 'x' },
			LUNDI,
			{ cle }
		);
		const p2 = await b.agir(
			a3,
			'calendrier.dates.fermer',
			{ id: date.id, version: date.version, etat: 'fermee', motif: 'x' },
			LUNDI,
			{ cle }
		);
		expect(p2.statut).toBe(202);
		expect(p2.corps.rejouee).toBe(true);
		expect((p2.corps.proposition as { id: string }).id).toBe(
			(p1.corps.proposition as { id: string }).id
		);
		// Une proposition d'une action qui échouerait n'est pas enregistrée : l'erreur revient tout de suite.
		const faux = await b.agir(a3, 'calendrier.dates.fermer', {
			id: date.id,
			version: 99,
			etat: 'fermee',
			motif: 'x'
		});
		expect(faux.statut).toBe(409);
	});

	it('le catalogue dit à l’assistant ce qu’il obtient pour chaque action', async () => {
		const r = await b.agir(claire, 'moi.lire');
		expect(r.statut).toBe(200);
		const { decrireCatalogue } = await import('./catalogue');
		const parNom = new Map(decrireCatalogue().map((a) => [a.nom, a.pour_un_assistant]));
		expect(parNom.get('calendrier.dates.fermer')).toMatch(/proposition/);
		expect(parNom.get('propositions.confirmer')).toMatch(/réservé à une personne/);
		expect(parNom.get('stock.justificatifs.envoyer')).toMatch(/dans l’écran/);
		expect(parNom.get('stock.lots.lister')).toBe('lecture');
	});
});
