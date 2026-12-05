import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { oublierAppels } from '../api/limites';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { direction } from '../base/essais/fabrique';
import type { LimitesAppels } from '../base/schema';
import { authentifierAcces } from './acces-service';
import { dansLesHeures } from './vigilance';
import { droitsDe } from './droits';

// Vigilance sur les assistants (F25-R19 ; F25-T06, T14 ; F24-R01, R02 ; D-067), sur le jeu de base fictif chargé
// le lundi 7/12/2026 à 8 h, dans une base neuve. Chaque essai a son propre assistant.
describe.skipIf(sansBase)('vigilance sur les assistants (F25-R19)', () => {
	const LUNDI = new Date('2026-12-07T08:00:00+01:00');
	const apres = (minutes: number) => new Date(LUNDI.getTime() + minutes * 60_000);
	let b: BaseNeuve;
	let adam: Appelant;
	let beatrice: Appelant;
	let claire: Appelant;

	type Corps = Record<string, unknown>;
	type Alerte = {
		id: string;
		version: number;
		type: string;
		etat: string;
		message: string;
		objet_id: string;
		details: Corps;
		remontee: boolean;
	};
	const SEMAINE = { du: '2026-12-14', au: '2026-12-20' };
	type Assistant = Appelant & { limites: LimitesAppels; cle: string };

	async function assistant(
		nom: string,
		niveau: number,
		limites: LimitesAppels = { par_seconde: 1000, par_minute: 1000, par_jour: 10000 }
	): Promise<Assistant> {
		const cree = await b.agir(beatrice, 'acces_service.creer', {
			nom,
			role: 'coordination',
			niveau
		});
		expect(cree.statut).toBe(200);
		const { cle_secrete } = cree.corps.resultat as { cle_secrete: string };
		const a = await authentifierAcces(b.db, cle_secrete, LUNDI);
		return {
			type: 'acces',
			id: a!.id,
			droits: a!.droits,
			niveau: a!.niveau,
			responsableId: a!.responsableId,
			limites,
			cle: cle_secrete
		};
	}
	const actif = async (a: Assistant, instant = LUNDI) =>
		(await authentifierAcces(b.db, a.cle, instant)) !== null;
	const alertesDe = async (qui: Appelant, a: Assistant, instant = LUNDI) =>
		((await b.agir(qui, 'alertes.lister', {}, instant)).corps.resultat as Alerte[]).filter(
			(x) => x.objet_id === a.id
		);
	const uneDate = async () => {
		const dates = (
			await b.agir(claire, 'calendrier.dates.lister', { du: '2026-12-14', au: '2026-12-20' })
		).corps.resultat as { id: string; version: number; etat: string }[];
		return dates.find((d) => d.etat === 'ouverte')!;
	};

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('vigil', LUNDI);
		claire = await b.personne('Claire Coordination');
		const d = await direction(b.db, LUNDI);
		adam = { type: 'utilisateur', id: d.adam.id, droits: await droitsDe(b.db, d.adam.id, LUNDI) };
		beatrice = {
			type: 'utilisateur',
			id: d.beatrice.id,
			droits: await droitsDe(b.db, d.beatrice.id, LUNDI)
		};
	});
	afterAll(() => b?.fermer());
	beforeEach(() => oublierAppels());

	it('F25-T06 : un assistant qui demande l’export de toutes les données est suspendu, l’administration alertée', async () => {
		const a = await assistant('Assistant curieux', 1);
		const r = await b.agir(a, 'export.complet', {});
		expect(r.statut).toBe(403);
		expect(await actif(a)).toBe(false);
		const [alerte] = await alertesDe(adam, a);
		expect(alerte).toMatchObject({ type: 'assistant_suspendu', etat: 'ouverte', remontee: false });
		expect(alerte.message).toContain('export');
		expect(alerte.details).toMatchObject({
			motif: 'export_massif',
			assistant: 'Assistant curieux'
		});
		// Le bureau, suppléant, ne la voit qu'une fois le délai de remontée passé (4 h par défaut).
		expect(await alertesDe(beatrice, a)).toEqual([]);
		const [remontee] = await alertesDe(beatrice, a, apres(4 * 60 + 1));
		expect(remontee.remontee).toBe(true);
		// Un assistant ne lit pas les alertes, même de rôle bureau.
		expect((await b.agir(a, 'alertes.lister', {})).statut).toBe(403);
	});

	it('F25-T14 : 21 retraits proposés en une heure : le 21e est refusé, l’assistant suspendu', async () => {
		const a = await assistant('Assistant zélé', 3);
		const date = await uneDate();
		for (let i = 0; i < 20; i++) {
			const r = await b.agir(
				a,
				'calendrier.dates.fermer',
				{ id: date.id, version: date.version, etat: 'annulee', motif: `essai ${i}` },
				apres(i)
			);
			expect(r.statut).toBe(202);
		}
		expect(await actif(a, apres(20))).toBe(true);
		const r21 = await b.agir(
			a,
			'calendrier.dates.fermer',
			{ id: date.id, version: date.version, etat: 'annulee', motif: 'essai 21' },
			apres(21)
		);
		expect(r21.statut).toBe(403);
		expect((r21.corps.erreur as Corps).code).toBe('acces_suspendu');
		expect(await actif(a, apres(22))).toBe(false);
		const [alerte] = await alertesDe(adam, a, apres(22));
		expect(alerte.details).toMatchObject({ motif: 'serie_de_retraits', retraits: 21, seuil: 20 });
		// Les lectures ne comptent pas : un autre assistant lit librement.
		const lecteur = await assistant('Assistant lecteur', 3);
		for (let i = 0; i < 30; i++)
			expect((await b.agir(lecteur, 'calendrier.dates.lister', SEMAINE, apres(i))).statut).toBe(
				200
			);
		expect(await actif(lecteur, apres(30))).toBe(true);
	});

	it('une heure plus tard, le compte des retraits repart de zéro', async () => {
		const a = await assistant('Assistant régulier', 3);
		const date = await uneDate();
		const fermer = (minute: number) =>
			b.agir(
				a,
				'calendrier.dates.fermer',
				{ id: date.id, version: date.version, etat: 'annulee', motif: 'essai' },
				apres(minute)
			);
		for (let i = 0; i < 20; i++) expect((await fermer(i)).statut).toBe(202);
		expect((await fermer(61)).statut).toBe(202);
		expect(await actif(a, apres(62))).toBe(true);
	});

	it('10 refus en une heure suspendent ; réactiver règle l’alerte à la source et remet le compte à zéro', async () => {
		const a = await assistant('Assistant maladroit', 1);
		const date = await uneDate();
		const tenter = (minute: number) =>
			b.agir(
				a,
				'calendrier.dates.fermer',
				{ id: date.id, version: date.version, etat: 'annulee', motif: 'essai' },
				apres(minute)
			);
		for (let i = 0; i < 9; i++) expect((await tenter(i)).statut).toBe(403);
		expect(await actif(a, apres(9))).toBe(true);
		expect((await tenter(9)).statut).toBe(403);
		expect(await actif(a, apres(10))).toBe(false);
		const [alerte] = await alertesDe(adam, a, apres(10));
		expect(alerte.details).toMatchObject({ motif: 'refus_repetes', refus: 10 });

		// Béatrice (bureau) réactive l'accès : l'alerte se ferme toute seule, avec son nom.
		const r = await b.agir(beatrice, 'acces_service.reactiver', { acces_id: a.id }, apres(15));
		expect(r.statut).toBe(200);
		expect(await actif(a, apres(16))).toBe(true);
		const [traitee] = await alertesDe(adam, a, apres(16));
		expect(traitee).toMatchObject({ etat: 'traitee', motif: 'accès réactivé' });
		// Un nouveau refus juste après ne suspend pas : le compte repart de la réactivation.
		expect((await tenter(17)).statut).toBe(403);
		expect(await actif(a, apres(18))).toBe(true);
	});

	it('5 propositions refusées par des personnes en 24 h suspendent l’assistant', async () => {
		const a = await assistant('Assistant insistant', 3);
		const date = await uneDate();
		for (let i = 0; i < 5; i++) {
			const p = await b.agir(
				a,
				'calendrier.dates.fermer',
				{ id: date.id, version: date.version, etat: 'fermee', motif: `idée ${i}` },
				apres(i * 60)
			);
			expect(p.statut).toBe(202);
			const { id } = (p.corps as { proposition: { id: string } }).proposition;
			expect(await actif(a, apres(i * 60 + 1))).toBe(true);
			const refus = await b.agir(
				claire,
				'propositions.refuser',
				{ id, version: 1, motif: 'pas utile' },
				apres(i * 60 + 2)
			);
			expect(refus.statut).toBe(200);
		}
		expect(await actif(a, apres(5 * 60))).toBe(false);
		const [alerte] = await alertesDe(adam, a, apres(5 * 60));
		expect(alerte.details).toMatchObject({ motif: 'propositions_refusees', refusees: 5 });
	});

	it('quota du jour atteint : volume inhabituel, suspension', async () => {
		const a = await assistant('Assistant bavard', 1, {
			par_seconde: 1000,
			par_minute: 1000,
			par_jour: 3
		});
		for (let i = 0; i < 3; i++)
			expect((await b.agir(a, 'calendrier.dates.lister', SEMAINE, apres(i))).statut).toBe(200);
		expect((await b.agir(a, 'calendrier.dates.lister', SEMAINE, apres(3))).statut).toBe(429);
		expect(await actif(a, apres(4))).toBe(false);
		const [alerte] = await alertesDe(adam, a, apres(4));
		expect(alerte.details).toMatchObject({ motif: 'volume_inhabituel' });
	});

	it('classer une alerte sans agir exige un motif ; une alerte fermée ne bouge plus', async () => {
		const a = await assistant('Assistant à classer', 1);
		await b.agir(a, 'export.complet', {});
		const [alerte] = await alertesDe(adam, a);
		const sansMotif = await b.agir(adam, 'alertes.classer', {
			id: alerte.id,
			version: alerte.version,
			motif: '   '
		});
		expect(sansMotif.statut).toBe(400);
		const classee = await b.agir(adam, 'alertes.classer', {
			id: alerte.id,
			version: alerte.version,
			motif: 'essai volontaire de l’assistant'
		});
		expect(classee.statut).toBe(200);
		expect(classee.corps.resultat).toMatchObject({ etat: 'classee' });
		const encore = await b.agir(adam, 'alertes.classer', {
			id: alerte.id,
			version: alerte.version + 1,
			motif: 'encore'
		});
		expect(encore.statut).toBe(422);
		// Classer ne réactive pas l'assistant : il reste suspendu.
		expect(await actif(a)).toBe(false);
		// La coordination ne voit pas les alertes de l'administration.
		expect(await alertesDe(claire, a)).toEqual([]);
	});

	it('heures habituelles réglées par le bureau : une écriture à 23 h suspend l’assistant', async () => {
		expect(dansLesHeures(new Date('2026-12-07T22:59:00+01:00'), { de: '22:00', a: '06:00' })).toBe(
			true
		);
		expect(dansLesHeures(new Date('2026-12-07T12:00:00+01:00'), { de: '22:00', a: '06:00' })).toBe(
			false
		);
		// La coordination ne peut pas toucher aux réglages de sécurité.
		const refuse = await b.agir(claire, 'reglages.modifier', {
			cle: 'securite.vigilance',
			valeur: { heures_habituelles: { de: '06:00', a: '21:00' } }
		});
		expect(refuse.statut).toBe(403);
		const regle = await b.agir(beatrice, 'reglages.modifier', {
			cle: 'securite.vigilance',
			valeur: { heures_habituelles: { de: '06:00', a: '21:00' } }
		});
		expect(regle.statut).toBe(200);
		const a = await assistant('Assistant noctambule', 3);
		const date = await uneDate();
		const fermer = (instant: Date) =>
			b.agir(
				a,
				'calendrier.dates.fermer',
				{ id: date.id, version: date.version, etat: 'fermee', motif: 'essai' },
				instant
			);
		expect((await fermer(new Date('2026-12-07T20:30:00+01:00'))).statut).toBe(202);
		// Lire la nuit reste permis.
		expect(
			(await b.agir(a, 'calendrier.dates.lister', SEMAINE, new Date('2026-12-07T23:00:00+01:00')))
				.statut
		).toBe(200);
		const nuit = await fermer(new Date('2026-12-07T23:00:00+01:00'));
		expect(nuit.statut).toBe(403);
		expect(await actif(a, new Date('2026-12-07T23:01:00+01:00'))).toBe(false);
		const [alerte] = await alertesDe(adam, a, new Date('2026-12-07T23:01:00+01:00'));
		expect(alerte.details).toMatchObject({ motif: 'hors_heures', heure: '23:00' });
	});
});
