import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../../../../scripts/migrations.js';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../bac-a-sable/jeu-de-base';
import { creerBase, type Base } from '../base/connexion';
import { adresseTest, sansBase } from '../base/essais/base-de-test';
import { droitsDe } from '../comptes/droits';
import { deplacer, genererDates } from './calendrier';
import { genererSiBesoin } from './planification';

// Scénarios du lot 4 (scénarios, lots 0 à 4) : S4-01 à S4-06 ; F03-T01, T03, T04 ; E-22.
// Point de départ : le jeu de base chargé le lundi 7/12/2026 à 8 h, dans une base neuve (le calendrier est
// commun à toute l'installation : une base à part évite toute rencontre avec les autres essais).
describe.skipIf(sansBase)('calendrier des ventes en réglages (lot 4)', () => {
	const nomBase = `cageot_essai_cal_${randomUUID().slice(0, 8)}`;
	let admin: postgres.Sql | undefined;
	let base: ReturnType<typeof creerBase> | undefined;
	let db: Base;
	let jeu: JeuDeBase;

	const LUNDI = new Date('2026-12-07T08:00:00+01:00');

	const agir = async (
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant = LUNDI
	) =>
		executerAction(
			db,
			qui,
			nom,
			{
				parametres: JSON.parse(JSON.stringify(parametres)) as Record<string, unknown>,
				cleDemande: `cle-${randomUUID()}`
			},
			instant
		);
	const ok = async <T = Record<string, unknown> & { id: string; version: number }>(
		qui: Appelant,
		nom: string,
		parametres: Record<string, unknown> = {},
		instant = LUNDI
	) => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		// Comme un appel réel : la réponse voyage en JSON (les instants en texte ISO).
		return JSON.parse(JSON.stringify(r.corps.resultat)) as T;
	};

	type DateListee = {
		id: string;
		version: number;
		jour: string;
		jour_prevu: string;
		tournee: string;
		tournee_id: string;
		debouche: string;
		limite_offres: string;
		bon_commande: string;
		etat: string;
		offres_ouvertes: boolean;
		indisponible?: boolean;
		livraisons: { secteur: string; jour: string; debut: string; fin: string; site: string }[];
	};
	const dates = (qui: Appelant, du = '2026-12-08', au = '2027-01-04', instant = LUNDI) =>
		ok<DateListee[]>(qui, 'calendrier.dates.lister', { du, au }, instant);

	const appelant = async (nom: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id: jeu.ids[nom],
		droits: await droitsDe(db, jeu.ids[nom], LUNDI)
	});
	let claire: Appelant;

	beforeAll(async () => {
		admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
		await admin.unsafe(`CREATE DATABASE ${nomBase}`);
		const adresse = new URL(adresseTest);
		adresse.pathname = `/${nomBase}`;
		base = creerBase(adresse.toString(), { connexionsMax: 2 });
		db = base.db;
		await appliquerMigrations(
			base.sql,
			new URL('../../../../migrations', import.meta.url).pathname
		);
		jeu = await chargerJeuDeBase(db, LUNDI);
		claire = await appelant('Claire Coordination');
	});

	afterAll(async () => {
		await base?.sql.end();
		await admin?.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
		await admin?.end();
	});

	it('S4-01 : 20 dates engendrées du 8/12 au 4/1 (T-LUN 4, T-MER 8, T-JEU 8)', async () => {
		const liste = await dates(claire);
		expect(liste).toHaveLength(20);
		const compte = (t: string) => liste.filter((d) => d.tournee === t).length;
		expect([compte('T-LUN'), compte('T-MER'), compte('T-JEU')]).toEqual([4, 8, 8]);
		expect(liste.filter((d) => d.tournee === 'T-LUN').map((d) => d.debouche)).toEqual(
			Array(4).fill('Magasin')
		);
		expect(new Set(liste.filter((d) => d.tournee === 'T-MER').map((d) => d.debouche))).toEqual(
			new Set(['Magasin', 'Restauration collective'])
		);
		expect(liste[0].jour).toBe('2026-12-09');
		expect(liste.at(-1)?.jour).toBe('2027-01-04');
		// Une seconde génération ne crée rien et ne touche rien.
		const r = await ok<{ creees: unknown[] }>(claire, 'calendrier.dates.generer');
		expect(r.creees).toHaveLength(0);
		expect(await dates(claire)).toEqual(liste);
	});

	it('S4-02 : T-MER du 16/12, limites du lundi, livraison des fermes selon leur secteur (E-22)', async () => {
		const anne = await appelant('Anne Alouettes');
		const chloe = await appelant('Chloé Combe');
		const [pourAnne] = (await dates(anne, '2026-12-16', '2026-12-16')).filter(
			(d) => d.tournee === 'T-MER' && d.debouche === 'Magasin'
		);
		expect(pourAnne.limite_offres).toBe('2026-12-14T11:00:00.000Z'); // lundi 14/12, 12 h à Paris
		expect(pourAnne.bon_commande).toBe('2026-12-14T17:00:00.000Z'); // lundi 14/12, 18 h
		expect(pourAnne.livraisons).toEqual([
			{
				secteur_id: jeu.ids.Nord,
				secteur: 'Nord',
				jour: '2026-12-16',
				debut: '07:00',
				fin: '09:00',
				site: 'Plateforme principale'
			}
		]);
		const [pourChloe] = (await dates(chloe, '2026-12-16', '2026-12-16')).filter(
			(d) => d.tournee === 'T-MER' && d.debouche === 'Magasin'
		);
		expect(pourChloe.livraisons.map((l) => [l.secteur, l.jour, l.debut, l.fin])).toEqual([
			['Sud', '2026-12-15', '14:00', '17:00']
		]);
		// La coordination voit les trois secteurs.
		const [pourClaire] = (await dates(claire, '2026-12-16', '2026-12-16')).filter(
			(d) => d.tournee === 'T-MER' && d.debouche === 'Magasin'
		);
		expect(pourClaire.livraisons.map((l) => l.secteur).sort()).toEqual(['Est', 'Nord', 'Sud']);
	});

	it('S4-03 : fériés du 25/12 et du 1/1 : la limite des offres T-LUN avance au jeudi, 10 h', async () => {
		const feries = await ok<{ jour: string; regle: string }[]>(
			claire,
			'calendrier.jours_feries.lister',
			{ du: '2026-12-01', au: '2027-01-31' }
		);
		expect(feries.map((f) => `${f.jour}:${f.regle}`)).toEqual([
			'2026-12-25:avancer',
			'2027-01-01:avancer'
		]);
		const lun = (await dates(claire)).filter((d) => d.tournee === 'T-LUN');
		const limite = (jour: string) => lun.find((d) => d.jour === jour)?.limite_offres;
		expect(limite('2026-12-28')).toBe('2026-12-24T09:00:00.000Z');
		expect(limite('2027-01-04')).toBe('2026-12-31T09:00:00.000Z');
		expect(limite('2026-12-21')).toBe('2026-12-18T09:00:00.000Z'); // vendredi ordinaire
		// La règle « reculer » et la règle « supprimer » d'une livraison.
		const f = new Map([['2026-12-25', 'reculer' as const]]);
		expect(deplacer('2026-12-25', f)).toBe('2026-12-26');
		expect(deplacer('2026-12-25', new Map([['2026-12-25', 'supprimer' as const]]))).toBeNull();
		expect(deplacer('2026-12-25', new Map([['2026-12-25', 'supprimer' as const]]), true)).toBe(
			'2026-12-24'
		);
		// Un samedi férié qui recule saute le dimanche.
		expect(deplacer('2027-05-08', new Map([['2027-05-08', 'reculer' as const]]))).toBe(
			'2027-05-10'
		);
	});

	it('S4-04 : Gaëlle déclare le Genêt indisponible du 21/12 au 3/1', async () => {
		const gaelle = await appelant('Gaëlle Genêt');
		const indispo = await ok(gaelle, 'calendrier.indisponibilites.declarer', {
			ferme_id: jeu.ids['Genêt'],
			du: '2026-12-21',
			au: '2027-01-03',
			motif: 'congés'
		});
		// Une ferme ne le fait que pour elle-même.
		const refus = await agir(gaelle, 'calendrier.indisponibilites.declarer', {
			ferme_id: jeu.ids.Alouettes,
			du: '2026-12-21',
			au: '2026-12-22'
		});
		expect(refus.statut).toBe(403);
		const liste = await dates(claire);
		const disponibles = async (jour: string) => {
			const d = liste.find((x) => x.jour === jour);
			const r = await ok<{ disponibles: { nom: string }[]; indisponibles: { nom: string }[] }>(
				claire,
				'calendrier.dates.fermes_disponibles',
				{ id: d?.id }
			);
			return r;
		};
		const pendant = await disponibles('2026-12-23');
		expect(pendant.disponibles.map((f) => f.nom)).not.toContain('Genêt');
		expect(pendant.indisponibles.map((f) => f.nom)).toEqual(['Genêt']);
		// Seules les fermes actives : ni Houx (suspendue) ni Iris (sortie).
		expect(pendant.disponibles).toHaveLength(5);
		expect((await disponibles('2026-12-17')).disponibles.map((f) => f.nom)).toContain('Genêt');
		expect((await disponibles('2027-01-04')).disponibles.map((f) => f.nom)).toContain('Genêt');
		// Gaëlle voit son indisponibilité sur ses dates.
		const siennes = await dates(gaelle);
		expect(siennes.find((d) => d.jour === '2026-12-28')?.indisponible).toBe(true);
		expect(siennes.find((d) => d.jour === '2026-12-17')?.indisponible).toBe(false);
		// Anne ne voit pas l'indisponibilité du Genêt.
		expect(
			await ok<unknown[]>(await appelant('Anne Alouettes'), 'calendrier.indisponibilites.lister')
		).toHaveLength(0);
		// Retirée, le Genêt redevient disponible ; elle reste dans l'historique.
		await ok(gaelle, 'calendrier.indisponibilites.retirer', {
			id: indispo.id,
			version: indispo.version
		});
		expect((await disponibles('2026-12-23')).disponibles.map((f) => f.nom)).toContain('Genêt');
		await ok(gaelle, 'calendrier.indisponibilites.declarer', {
			ferme_id: jeu.ids['Genêt'],
			du: '2026-12-21',
			au: '2027-01-03'
		});
	});

	it('S4-05 : à partir du 1/1, la limite des offres T-JEU passe au mardi 10 h ; le passé garde 12 h', async () => {
		const [tjeu] = (
			await ok<{ id: string; nom: string; version: number }[]>(claire, 'calendrier.tournees.lister')
		).filter((t) => t.nom === 'T-JEU');
		await ok(claire, 'calendrier.tournees.changer_regle', {
			id: tjeu.id,
			version: tjeu.version,
			valable_du: '2027-01-01',
			jour_livraison: 4,
			limite_offres_jours: 2,
			limite_offres_heure: '10:00',
			bon_commande_jours: 2,
			bon_commande_heure: '18:00',
			debouches: [jeu.ids.magasin, jeu.ids.transformation],
			livraisons: [
				{
					secteur_id: jeu.ids.Nord,
					jour_relatif: 0,
					debut: '07:00',
					fin: '09:00',
					site_id: jeu.ids.site
				},
				{
					secteur_id: jeu.ids.Est,
					jour_relatif: 0,
					debut: '07:00',
					fin: '09:00',
					site_id: jeu.ids.site
				},
				{
					secteur_id: jeu.ids.Sud,
					jour_relatif: -1,
					debut: '14:00',
					fin: '17:00',
					site_id: jeu.ids.site
				}
			]
		});
		// Une semaine plus tard, le 7/1 est engendré avec la nouvelle règle.
		const lundi14 = new Date('2026-12-14T08:00:00+01:00');
		await ok(claire, 'calendrier.dates.generer', {}, lundi14);
		const jeu_ = (await dates(claire, '2026-12-31', '2027-01-07', lundi14)).filter(
			(d) => d.tournee === 'T-JEU' && d.debouche === 'Magasin'
		);
		expect(jeu_.map((d) => [d.jour, d.limite_offres])).toEqual([
			['2026-12-31', '2026-12-29T11:00:00.000Z'], // mardi 29/12, 12 h : inchangé
			['2027-01-07', '2027-01-05T09:00:00.000Z'] // mardi 5/1, 10 h
		]);
		// Historisé : l'ancienne règle et la nouvelle restent lisibles.
		const [apres] = (
			await ok<{ nom: string; regles: { valable_du: string; limite_offres_heure: string }[] }[]>(
				claire,
				'calendrier.tournees.lister'
			)
		).filter((t) => t.nom === 'T-JEU');
		expect(apres.regles.map((r) => `${r.valable_du} ${r.limite_offres_heure}`)).toEqual([
			'2027-01-01 10:00',
			'2026-12-07 12:00'
		]);
		const historique = await base!.sql<{ action: string }[]>`
			select action from historique where objet_type = 'tournee_type' and objet_id = ${tjeu.id}`;
		expect(historique.length).toBeGreaterThanOrEqual(3); // création, première règle, changement
		// Une règle ne se modifie jamais en base.
		await expect(
			base!
				.sql`update tournee_regle set limite_offres_heure = '09:00' where tournee_id = ${tjeu.id}`
		).rejects.toThrow();
		// Le même jour de départ deux fois : refus clair.
		const doublon = await agir(claire, 'calendrier.tournees.changer_regle', {
			id: tjeu.id,
			version: tjeu.version + 1,
			valable_du: '2027-01-01',
			jour_livraison: 4,
			limite_offres_jours: 2,
			limite_offres_heure: '10:00',
			bon_commande_jours: 2,
			bon_commande_heure: '18:00',
			debouches: [jeu.ids.magasin]
		});
		expect(doublon.statut).toBe(409);
	});

	it('S4-06 : après la limite (vendredi 11/12, 10 h 05), la date T-LUN du 14/12 est fermée aux offres', async () => {
		const avant = new Date('2026-12-11T09:55:00+01:00');
		const apres = new Date('2026-12-11T10:05:00+01:00');
		const t = async (instant: Date) =>
			(await dates(claire, '2026-12-14', '2026-12-14', instant)).find((d) => d.tournee === 'T-LUN');
		expect((await t(avant))?.offres_ouvertes).toBe(true);
		expect((await t(apres))?.offres_ouvertes).toBe(false);
	});

	it('fermer ou annuler une date demande un motif ; elle se rouvre ; tracé', async () => {
		const d = (await dates(claire)).find((x) => x.tournee === 'T-MER' && x.jour === '2026-12-30');
		const sansMotif = await agir(claire, 'calendrier.dates.fermer', {
			id: d?.id,
			version: d?.version,
			etat: 'annulee',
			motif: '  '
		});
		expect(sansMotif.statut).toBe(400);
		const fermee = await ok<{ date: { etat: string; version: number }; a_prevenir: unknown }>(
			claire,
			'calendrier.dates.fermer',
			{ id: d?.id, version: d?.version, etat: 'annulee', motif: 'route coupée' }
		);
		expect(fermee.date.etat).toBe('annulee');
		expect(fermee.a_prevenir).toEqual({ fermes: [], clients: [] });
		const encore = (await dates(claire)).find((x) => x.id === d?.id);
		expect(encore?.offres_ouvertes).toBe(false);
		// Une ferme ne peut pas fermer une date.
		expect(
			(
				await agir(await appelant('Anne Alouettes'), 'calendrier.dates.fermer', {
					id: d?.id,
					version: fermee.date.version,
					etat: 'fermee',
					motif: 'x'
				})
			).statut
		).toBe(403);
		const rouverte = await ok<{ etat: string; motif: string | null }>(
			claire,
			'calendrier.dates.rouvrir',
			{
				id: d?.id,
				version: fermee.date.version
			}
		);
		expect([rouverte.etat, rouverte.motif]).toEqual(['ouverte', null]);
	});

	it('refuse une règle incohérente ; une tournée en pause n’engendre plus de dates', async () => {
		const regle = {
			valable_du: '2026-12-07',
			jour_livraison: 5,
			limite_offres_jours: 2,
			limite_offres_heure: '18:00',
			bon_commande_jours: 2,
			bon_commande_heure: '12:00',
			debouches: [jeu.ids.magasin]
		};
		const r = await agir(claire, 'calendrier.tournees.creer', { nom: 'T-VEN', ...regle });
		expect(r.statut).toBe(422);
		expect(JSON.stringify(r.corps)).toContain('bon de commande');
		expect(
			(
				await agir(claire, 'calendrier.tournees.creer', {
					nom: 'T-VEN',
					...regle,
					limite_offres_heure: '25:00'
				})
			).statut
		).toBe(422);
		expect(
			(
				await agir(claire, 'calendrier.tournees.creer', {
					nom: 't-lun',
					...regle,
					bon_commande_heure: '20:00'
				})
			).statut
		).toBe(409);
		const ven = await ok(claire, 'calendrier.tournees.creer', {
			nom: 'T-VEN',
			...regle,
			bon_commande_heure: '20:00'
		});
		await ok(claire, 'calendrier.tournees.modifier', {
			id: ven.id,
			version: ven.version,
			actif: false
		});
		const r2 = await genererDates(db, { auteur: { type: 'systeme' }, voie: 'systeme' }, LUNDI);
		expect(r2.creees.filter((c) => c.tourneeId === ven.id)).toHaveLength(0);
		// Une ferme ne règle pas le calendrier.
		expect(
			(
				await agir(await appelant('Anne Alouettes'), 'calendrier.tournees.creer', {
					nom: 'T-SAM',
					...regle
				})
			).statut
		).toBe(403);
	});

	it('la génération automatique ne tourne qu’une fois par heure et ne bloque rien', async () => {
		const instant = new Date('2026-12-21T08:00:00+01:00');
		await genererSiBesoin(db, instant);
		const apres = await dates(claire, '2027-01-05', '2027-01-18', instant);
		expect(apres.some((d) => d.jour === '2027-01-18')).toBe(true);
		expect(genererSiBesoin(db, new Date(instant.getTime() + 60_000))).toBeNull();
	});
});
