import { randomBytes, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import { codeErreur, ouvrirBaseDeTest, sansBase } from '../base/essais/base-de-test';
import { direction, personneFictive } from '../base/essais/fabrique';
import { accesService } from '../base/schema';
import { authentifierAcces } from '../comptes/acces-service';
import { droitsDe } from '../comptes/droits';
import { lirePhoto } from './photos';

// Photos du relevé et justificatif de perte (lot 3.2b) : S3-04 (photo d'un lot non prévu), S3-09 (photo dans
// l'historique du lot), S3-10 (photo, justificatif en brouillon), S3-11 (rien ne part sans la personne), S3-12.
describe.skipIf(sansBase)('photos du relevé et justificatif de perte (lot 3.2b)', () => {
	const { sql, db } = ouvrirBaseDeTest();
	afterAll(() => sql.end());

	const s = randomUUID().slice(0, 6);
	const deux = (n: number) => String(n).padStart(2, '0');
	const le = (jour: number, h: number, min = 0) =>
		new Date(`2026-12-${deux(jour)}T${deux(h)}:${deux(min)}:00+01:00`);
	/** Une « photo » JPEG fictive : l'en-tête suffit à la reconnaître. */
	const jpeg = (taille = 2_000) =>
		Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), randomBytes(taille - 4)]).toString(
			'base64'
		);

	let adam: Appelant;
	let claire: Appelant;
	let bastien: Appelant;
	let gaelle: Appelant;
	let anne: Appelant;
	const ids: Record<string, string> = {};
	let l6: { id: string; numero: string };

	const agir = (qui: Appelant, nom: string, parametres: Record<string, unknown>, instant: Date) =>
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
		parametres: Record<string, unknown>,
		instant: Date
	) => {
		const r = await agir(qui, nom, parametres, instant);
		if (r.statut !== 200) throw new Error(`${nom} : ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as T;
	};
	type Ligne = { id: string; cible: string };
	type Requete = { id: string; version: number; lignes: Ligne[] };
	type Photo = {
		id: string;
		lot_id: string | null;
		ligne_requete_id: string | null;
		rejouee: boolean;
	};
	type Justificatif = { id: string; version: number; etat: string; texte: string };

	beforeAll(async () => {
		const d = await direction(db);
		const appelant = async (id: string): Promise<Appelant> => ({
			type: 'utilisateur',
			id,
			droits: await droitsDe(db, id, new Date())
		});
		adam = await appelant(d.adam.id);
		claire = await appelant(
			(await personneFictive(db, d.adam, 'Claire Coordination', { role: 'coordination' })).id
		);
		bastien = await appelant(
			(await personneFictive(db, d.adam, 'Bastien Bâtiment', { role: 'batiment' })).id
		);
		const t0 = le(1, 9);
		const secteur = await ok(claire, 'secteurs.creer', { nom: `Est ${s}` }, t0);
		for (const [court, nom] of [
			['Genêt', 'Ferme du Genêt'],
			['Alouettes', 'Ferme des Alouettes'],
			['Combe', 'Ferme de la Combe']
		]) {
			ids[court] = (
				await ok(
					claire,
					'fermes.creer',
					{ nom: `${nom} ${s}`, nom_court: `${court} ${s}`, secteur_id: secteur.id },
					t0
				)
			).id;
		}
		gaelle = await appelant(
			(await personneFictive(db, d.adam, 'Gaëlle Genêt', { role: 'ferme', fermeId: ids.Genêt })).id
		);
		anne = await appelant(
			(
				await personneFictive(db, d.adam, 'Anne Alouettes', {
					role: 'ferme',
					fermeId: ids.Alouettes
				})
			).id
		);
		const site = await ok(
			claire,
			'sites.creer',
			{ nom: `Plateforme ${s}`, role: 'principale' },
			t0
		);
		ids.froide = (
			await ok(
				claire,
				'zones.creer',
				{ site_id: site.id, nom: 'Chambre froide', ordre_releve: 1 },
				t0
			)
		).id;
		const famille = await ok(claire, 'familles.creer', { nom: `Salades ${s}` }, t0);
		const colis = await ok(
			claire,
			'conditionnements.creer',
			{ nom: `colis de 12 pièces ${s}`, unites_par_colis: 12 },
			t0
		);
		for (const [code, nom] of [
			['P6', 'Laitue'],
			['P3', 'Poireau']
		]) {
			const planifiable = await ok(
				claire,
				'produits_planifiables.creer',
				{ nom: `${nom} ${s}`, famille_id: famille.id },
				t0
			);
			ids[code] = (
				await ok(
					claire,
					'produits.creer',
					{
						produit_planifiable_id: planifiable.id,
						conditionnement_id: colis.id,
						libelle: `${code} ${nom} ${s}`,
						unite_stock: 'piece',
						poids_colis_grammes: 4_800,
						zone_defaut_id: ids.froide,
						caisse_a_preciser: true
					},
					t0
				)
			).id;
		}
		l6 = await ok(
			claire,
			'stock.lots.creer',
			{ produit_id: ids.P6, ferme_id: ids.Genêt, quantite: 4, prend_effet_le: le(6, 9) },
			le(6, 9)
		);
	});

	let mercredi: Requete;
	let photoL6: Photo;

	it('S3-10 : la photo du relevé suit le lot ; renvoyée deux fois, elle n’est gardée qu’une fois', async () => {
		const b = await ok<Requete>(
			bastien,
			'requetes.creer_brouillon',
			{
				type: 'releve_stock',
				lignes: [
					{ cible: l6.numero, quantite: 2 },
					{ cible: `nouveau:${ids.P3}`, quantite: 3 }
				],
				zone_id: ids.froide,
				saisie_le: le(9, 7, 30),
				cle_appareil: `tel-${s}-releve`
			},
			le(9, 7, 40)
		);
		const contenu = jpeg();
		const photo = {
			ligne_id: b.lignes[0].id,
			contenu,
			prise_le: le(9, 7, 31),
			cle_appareil: `tel-${s}-photo-1`
		};
		photoL6 = await ok<Photo>(bastien, 'stock.photos.ajouter', photo, le(9, 7, 40));
		expect(photoL6).toMatchObject({
			lot_id: l6.id,
			ligne_requete_id: b.lignes[0].id,
			rejouee: false
		});
		const encore = await ok<Photo>(bastien, 'stock.photos.ajouter', photo, le(9, 7, 41));
		expect(encore).toMatchObject({ id: photoL6.id, rejouee: true });
		// La photo du lot non prévu attend que le lot existe.
		const nonPrevu = await ok<Photo>(
			bastien,
			'stock.photos.ajouter',
			{ ligne_id: b.lignes[1].id, contenu: jpeg(), cle_appareil: `tel-${s}-photo-2` },
			le(9, 7, 41)
		);
		expect(nonPrevu.lot_id).toBeNull();
		mercredi = await ok<Requete>(
			bastien,
			'requetes.envoyer',
			{ id: b.id, version: b.version },
			le(9, 7, 42)
		);
		const vues = await ok<Photo[]>(claire, 'stock.photos.lister', { requete_id: b.id }, le(9, 8));
		expect(vues).toHaveLength(2);
	});

	it('refuse ce qui n’est pas une photo, une photo trop lourde, ou la photo d’un autre', async () => {
		const ligne = mercredi.lignes[0].id;
		const texte = await agir(
			bastien,
			'stock.photos.ajouter',
			{ ligne_id: ligne, contenu: Buffer.from('<svg onload=alert(1)>').toString('base64') },
			le(9, 8)
		);
		expect(texte.statut).toBe(422);
		const lourde = await agir(
			bastien,
			'stock.photos.ajouter',
			{ ligne_id: ligne, contenu: jpeg(300 * 1024 + 1) },
			le(9, 8)
		);
		expect(lourde.statut).toBe(422);
		const autre = await agir(
			anne,
			'stock.photos.ajouter',
			{ ligne_id: ligne, contenu: jpeg() },
			le(9, 8)
		);
		expect(autre.statut).toBe(403);
		await expect(sql`update photo set prise_le = now() where id = ${photoL6.id}`).rejects.toSatisfy(
			(e) => codeErreur(e) === 'CG001'
		);
		await expect(sql`delete from photo where id = ${photoL6.id}`).rejects.toThrow();
	});

	let perteId: string;
	let justificatif: Justificatif;

	it('S3-10 : la perte validée donne un justificatif pré-rempli, en brouillon', async () => {
		const ligne = mercredi.lignes[0];
		await ok(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne.id, en_perte: true, motif: 'feuilles pourries', charge: 'ferme' },
			le(9, 8)
		);
		const r = await ok<Requete>(claire, 'requetes.lire', { id: mercredi.id }, le(9, 8));
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: r.id, version: r.version, lignes: [ligne.id] },
			le(9, 8)
		);
		const trace = await ok<{ mouvements: { id: string; type: string }[] }>(
			claire,
			'stock.lots.tracer',
			{ lot: l6.numero },
			le(9, 8)
		);
		perteId = trace.mouvements.find((m) => m.type === 'perte')?.id ?? '';
		justificatif = await ok<Justificatif>(
			claire,
			'stock.justificatifs.preparer',
			{ mouvement_id: perteId },
			le(9, 8, 5)
		);
		expect(justificatif.etat).toBe('brouillon');
		expect(justificatif.texte).toBe(
			[
				'Justificatif de perte',
				`Lot : ${l6.numero}, P6 Laitue ${s}, Ferme du Genêt ${s}.`,
				'Attendu : 4 colis ; compté : 2 colis.',
				'Perte : 2 colis, soit 9,6 kg.',
				'Constat : feuilles pourries (relevé du 09/12/2026 à 07:30).',
				'Photo jointe : 1.',
				'Lot entré le 06/12/2026, 3 jours avant la perte (moins de 15 jours) : à la charge de la ferme : colis non payés ; la ferme peut les récupérer jusqu’au 16/12/2026.'
			].join('\n')
		);
		const encore = await agir(
			claire,
			'stock.justificatifs.preparer',
			{ mouvement_id: perteId },
			le(9, 8, 6)
		);
		expect(encore.statut).toBe(409);
		// Pas encore envoyé : la ferme ne le voit pas.
		expect(await ok<unknown[]>(gaelle, 'stock.justificatifs.lister', {}, le(9, 8, 6))).toEqual([]);
	});

	it('S3-11 : rien ne part sans relecture ni sans la personne ; l’assistant ne peut pas envoyer', async () => {
		const avantRelecture = await agir(
			claire,
			'stock.justificatifs.envoyer',
			{ id: justificatif.id, version: justificatif.version },
			le(9, 8, 10)
		);
		expect(avantRelecture.statut).toBe(422);
		const corrige = await ok<Justificatif>(
			claire,
			'stock.justificatifs.modifier',
			{
				id: justificatif.id,
				version: justificatif.version,
				texte: `${justificatif.texte}\nNous restons à votre disposition.`
			},
			le(9, 8, 11)
		);
		const relu = await ok<Justificatif>(
			claire,
			'stock.justificatifs.relire',
			{ id: corrige.id, version: corrige.version },
			le(9, 8, 12)
		);
		expect(relu.etat).toBe('relu');

		const cree = await ok(
			adam,
			'acces_service.creer',
			{
				nom: `Assistant A ${s}`,
				role: 'coordination',
				niveau: 1
			},
			le(9, 8, 13)
		);
		const { acces_id, cle_secrete } = cree as unknown as { acces_id: string; cle_secrete: string };
		await db.update(accesService).set({ niveau: 3 }).where(eq(accesService.id, acces_id));
		const a = (await authentifierAcces(db, cle_secrete))!;
		const assistant: Appelant = {
			type: 'acces',
			id: a.id,
			droits: a.droits,
			niveau: a.niveau,
			responsableId: a.responsableId
		};
		const parAssistant = await agir(
			assistant,
			'stock.justificatifs.envoyer',
			{ id: relu.id, version: relu.version },
			le(9, 8, 14)
		);
		expect(parAssistant.statut).toBe(403);

		const envoye = await ok<Justificatif>(
			claire,
			'stock.justificatifs.envoyer',
			{ id: relu.id, version: relu.version },
			le(9, 8, 15)
		);
		expect(envoye.etat).toBe('envoye');
		const chezLaFerme = await ok<Justificatif[]>(
			gaelle,
			'stock.justificatifs.lister',
			{},
			le(9, 9)
		);
		expect(chezLaFerme.map((j) => j.id)).toEqual([envoye.id]);
		expect(chezLaFerme[0].texte).toContain('Nous restons à votre disposition.');
		expect(await ok<unknown[]>(anne, 'stock.justificatifs.lister', {}, le(9, 9))).toEqual([]);
		const apres = await agir(
			claire,
			'stock.justificatifs.modifier',
			{ id: envoye.id, version: envoye.version, texte: 'autre' },
			le(9, 9)
		);
		expect(apres.statut).toBe(422);
	});

	it('S3-09 et S3-12 : la photo du lot non prévu le suit une fois entré ; la recherche montre photos et mouvements', async () => {
		const r = await ok<Requete>(claire, 'requetes.lire', { id: mercredi.id }, le(9, 9, 30));
		const ligne = r.lignes[1];
		await ok(
			claire,
			'requetes.completer_ligne',
			{ ligne_id: ligne.id, ferme_id: ids.Combe },
			le(9, 9, 30)
		);
		const lue = await ok<Requete>(claire, 'requetes.lire', { id: mercredi.id }, le(9, 9, 31));
		await ok(
			claire,
			'requetes.valider_lignes',
			{ id: lue.id, version: lue.version, lignes: [ligne.id] },
			le(9, 9, 31)
		);
		const lots = await ok<{ id: string; numero: string }[]>(
			claire,
			'stock.lots.lister',
			{ ferme_id: ids.Combe },
			le(9, 10)
		);
		expect(lots).toHaveLength(1);
		const trace = await ok<{
			lot: { origine: string };
			mouvements: { type: string; ligne_requete_id: string; auteur_id: string }[];
			photos: Photo[];
		}>(claire, 'stock.lots.tracer', { lot: lots[0].numero }, le(9, 10));
		expect(trace.lot.origine).toBe('trouve_au_releve');
		expect(trace.mouvements[0]).toMatchObject({
			type: 'entree',
			ligne_requete_id: ligne.id,
			auteur_id: claire.id
		});
		expect(trace.photos).toHaveLength(1);
		expect(trace.photos[0].ligne_requete_id).toBe(ligne.id);
	});

	it('une ferme voit les photos de ses lots, jamais celles d’une autre ferme', async () => {
		const pourGaelle = await lirePhoto(db, gaelle.droits, photoL6.id);
		expect(pourGaelle.typeMime).toBe('image/jpeg');
		await expect(lirePhoto(db, anne.droits, photoL6.id)).rejects.toThrow('introuvable');
		expect((await agir(anne, 'stock.photos.lister', { lot_id: l6.id }, le(9, 10))).statut).toBe(
			404
		);
	});
});
