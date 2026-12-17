// Scénarios S13-01 à S13-11 du lot 13 (scenarios/lot-13.md) : fichiers, liste fermée, extraction de la
// sauvegarde, simulation. Données toutes inventées (jeu « R »).
import { mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lireDecisions } from './decisions';
import { extraireVersDossier, horsDuDepot, lireDossier } from './dossier';
import {
	DECISIONS_S13_08,
	fichiersDuJeu,
	jeuR,
	sauvegardeFictive,
	type JeuBrut
} from './essais/jeu-r';
import { lireFichiers, RepriseRefusee } from './lecture';
import { LISTE_FERMEE } from './liste-fermee';
import { empreinteDossier, rapportDeSimulation, rapportEnTexte, resumeConsole } from './rapport';
import { extraireSauvegarde, lireNUplets } from './sauvegarde';
import {
	codeDebouche,
	decisionsProposees,
	nomCourtPropose,
	simuler,
	versEntier
} from './simulation';

const jeu = jeuR();
const fichiers = () => fichiersDuJeu(jeu);
const avec = (changer: (j: JeuBrut) => void) => {
	const copie = structuredClone(jeu);
	changer(copie);
	return fichiersDuJeu(copie);
};

describe('lot 13 : fichiers et liste fermée', () => {
	it('S13-01 : une colonne hors de la liste fait refuser toute la reprise', () => {
		const f = fichiers();
		f.set(
			'supplier.csv',
			f.get('supplier.csv')!.replace('supplier_group;', 'supplier_group;email_id;')
		);
		expect(() => lireFichiers(f)).toThrow(
			new RepriseRefusee('supplier.csv : colonne hors de la liste fermée : email_id')
		);
	});

	it('S13-02 : une colonne obligatoire absente', () => {
		const f = fichiers();
		const [entete, ...reste] = f.get('offre.csv')!.split('\r\n');
		const cols = entete.split(';');
		const i = cols.indexOf('docstatus');
		const sans = (l: string) =>
			l
				.split(';')
				.filter((_, j) => j !== i)
				.join(';');
		f.set('offre.csv', [sans(entete), ...reste.map((l) => (l ? sans(l) : l))].join('\r\n'));
		expect(() => lireFichiers(f)).toThrow('offre.csv : colonne obligatoire absente : docstatus');
	});

	it('S13-03 : un fichier inconnu, ou un fichier manquant', () => {
		const f = fichiers();
		f.set('user.csv', 'name\nx\n');
		expect(() => lireFichiers(f)).toThrow('fichier inconnu : user.csv');
		const g = fichiers();
		g.delete('commande.csv');
		expect(() => lireFichiers(g)).toThrow('fichier absent : commande.csv');
	});

	it('lit les quinze fichiers ; écarte les lignes d’un autre type de fiche parente', () => {
		const f = avec((j) =>
			j['produit-planifiable--multiselect-produit'].push({
				name: 'MSP-X',
				produit: 'R0001',
				parent: 'Autre chose',
				parenttype: 'Website Item'
			})
		);
		const t = lireFichiers(f);
		expect(t.supplier).toHaveLength(30);
		expect(t['produit-planifiable--multiselect-produit']).toHaveLength(898);
		expect(t._autresParents['produit-planifiable--multiselect-produit']).toBe(1);
	});
});

describe('lot 13 : extraction de la sauvegarde', () => {
	let dossier: string;
	beforeAll(() => {
		dossier = mkdtempSync(join(tmpdir(), 'reprise-'));
	});
	afterAll(() => rmSync(dossier, { recursive: true, force: true }));

	it('lit les n-uplets : chaînes échappées, NULL, nombres, fin d’instruction', () => {
		expect(lireNUplets("('a\\'b','c''d',NULL,12.50,'x\\ny;z'),(1,'')")).toEqual({
			nUplets: [
				["a'b", "c'd", null, '12.50', 'x\ny;z'],
				['1', '']
			],
			fini: false
		});
		expect(lireNUplets("('fin');").fini).toBe(true);
	});

	it('S13-04 : seules les tables et colonnes de la liste sortent ; la table des mots de passe n’est pas lue', async () => {
		const texte = sauvegardeFictive(jeu);
		const { tables, tablesSautees } = await extraireSauvegarde(texte.split('\n'));
		expect(tablesSautees).toBe(1);
		expect(tables.map((t) => t.fichier)).toEqual(LISTE_FERMEE.map((t) => t.fichier));
		const supplier = tables.find((t) => t.fichier === 'supplier')!;
		expect(supplier.entete).toEqual([
			'name',
			'supplier_name',
			'supplier_group',
			'disabled',
			'code'
		]);
		expect(supplier.lignes[0]).toEqual([
			'FERMER01',
			"Ferme d'essai 01",
			'Producteur',
			'0',
			'FERMER01'
		]);
		const tout = JSON.stringify(tables);
		expect(tout).not.toContain('secret');
		expect(tout).not.toContain('@');
		expect(tables.find((t) => t.fichier === 'commande')!.lignes).toHaveLength(3000);
	});

	it('S13-04 bis : du fichier compressé au dossier, puis relu sans refus', async () => {
		const chemin = join(dossier, 'sauvegarde.sql.gz');
		const contenu = gzipSync(sauvegardeFictive(jeu));
		writeFileSync(chemin, contenu);
		const empreinte = createHash('sha256').update(contenu).digest('hex');
		const sortie = join(dossier, 'entrees');
		const r = await extraireVersDossier(chemin, empreinte, sortie);
		expect(r.fichiers).toHaveLength(15);
		expect(readdirSync(sortie)).toHaveLength(15);
		expect(readFileSync(join(sortie, 'supplier.csv'), 'utf8')).not.toContain('email_id');
		const t = lireFichiers(lireDossier(sortie));
		expect(t.offre).toHaveLength(300);
		expect(t['offre--ligne-produit']).toHaveLength(1500);
	});

	it('S13-05 : une empreinte fausse arrête tout, rien n’est écrit', async () => {
		const chemin = join(dossier, 'sauvegarde.sql.gz');
		const sortie = join(dossier, 'jamais');
		await expect(extraireVersDossier(chemin, '0'.repeat(64), sortie)).rejects.toThrow(
			'empreinte différente'
		);
		expect(() => readdirSync(sortie)).toThrow();
	});

	it('le dossier d’une reprise est refusé dans le dépôt', () => {
		const depot = join(dossier, 'depot');
		expect(horsDuDepot(join(depot, 'x'), dossier)).toBe(false);
		expect(horsDuDepot(tmpdir(), dossier)).toBe(true);
	});
});

describe('lot 13 : simulation', () => {
	it('lit les nombres sans virgule flottante', () => {
		expect(versEntier('3.571428571', 3)).toBe(3571);
		expect(versEntier('0.0005', 3)).toBe(1);
		expect(versEntier('-150', 3)).toBe(-150000);
		expect(versEntier('12.5', 2)).toBe(1250);
		expect(versEntier('', 3)).toBe(0);
		expect(() => versEntier('1e5', 3)).toThrow();
	});

	it('propose les codes de débouché et les noms courts', () => {
		expect(codeDebouche('Restauration collective')).toBe('restauration_collective');
		const pris = new Set<string>();
		expect(nomCourtPropose('Ferme d’essai numéro 01 du plateau', pris)).toBe(
			'Ferme d’essai numéro'
		);
		expect(nomCourtPropose('Ferme d’essai numéro 02 du plateau', pris)).toBe(
			'Ferme d’essai numé 2'
		);
	});

	it('S13-06 et S13-07 : sans décision, rien n’est écrit, 11 cas exactement, totaux des fichiers', () => {
		const plan = simuler(lireFichiers(fichiers()), lireDecisions(undefined));
		const ouverts = plan.cas.filter((c) => !c.decision);
		expect(ouverts).toHaveLength(11);
		expect(ouverts.filter((c) => /rattaché à 2 produits/.test(c.motif)).map((c) => c.ref)).toEqual([
			'R0101',
			'R0102',
			'R0103'
		]);
		expect(ouverts.filter((c) => c.motif === 'rattaché à aucun produit planifiable')).toHaveLength(
			5
		);
		expect(ouverts.filter((c) => c.motif === 'offre sans débouché').map((c) => c.ref)).toEqual([
			'OFR-0007',
			'OFR-0150'
		]);
		expect(ouverts.filter((c) => c.objet === 'stock_long').map((c) => c.ref)).toEqual(['LC-R04']);
		expect(plan.sansCasOuvert).toBe(false);
		expect(plan.fermes).toHaveLength(30);
		expect(plan.fermes[6]).toMatchObject({ ref: 'FERMER07', nomCourt: "Ferme d'essai 07" });
		expect(plan.debouches.map((d) => d.code)).toEqual([
			'magasin',
			'restauration_collective',
			'transformation'
		]);
		expect(plan.zones.map((z) => `${z.site} / ${z.zone}`)).toEqual([
			'Plateforme R / Entrepôt',
			'Ferme R / Entrepôt'
		]);
		expect(plan.familles).toHaveLength(6);
		expect(plan.produits).toHaveLength(892);
		expect(plan.produits.every((p) => p.caisse === 'à préciser')).toBe(true);
		expect(plan.totaux.nombres).toMatchObject({
			planifications: 2000,
			offres: 298,
			stocks_longue_conservation: 10,
			ventes_lignes: 3000
		});
		const propositions = decisionsProposees(plan);
		expect(propositions.filter((d) => d.note.startsWith('À TRANCHER'))).toHaveLength(11);
		expect(propositions.find((d) => d.ref === 'OFR-0007')).toMatchObject({
			decision: 'debouche',
			valeur: 'Magasin'
		});
		const rapport = rapportDeSimulation(plan, empreinteDossier(fichiers()));
		expect(rapport.verdict).toBe('cas sans décision');
		expect(resumeConsole(rapport)).not.toContain('Ferme');
	});

	it('S13-08 : avec les décisions, plus aucun cas ouvert ; totaux identiques aux fichiers', () => {
		const f = fichiers();
		f.set('decisions.csv', DECISIONS_S13_08);
		const plan = simuler(lireFichiers(f), lireDecisions(f.get('decisions.csv')));
		expect(plan.cas.filter((c) => !c.decision)).toEqual([]);
		expect(plan.cas).toHaveLength(11);
		expect(plan.sansCasOuvert).toBe(true);
		expect(plan.fermes).toHaveLength(30);
		expect(plan.produits).toHaveLength(900);
		expect(plan.produits.filter((p) => !p.actif)).toHaveLength(140);
		expect(plan.planifiables.filter((p) => !p.actif)).toHaveLength(10);
		expect(plan.planifications).toHaveLength(2000);
		expect(plan.totaux.planificationsSommeDifferente).toEqual([]);
		expect(plan.offres).toHaveLength(300);
		expect(plan.totaux.offresParEtat).toEqual({ envoyee: 240, brouillon: 30, annulee: 30 });
		expect(plan.lignesOffre).toHaveLength(1500);
		expect(plan.stocks.find((s) => s.ref === 'LC-R04')).toMatchObject({
			ecart: true,
			explication: 'sortie non saisie'
		});
		// Les totaux attendus sont ceux des fichiers, recalculés ici directement.
		const somme = (l: Record<string, string>[]) =>
			l.reduce((s, x) => s + versEntier(x.quantite, 3), 0);
		const parPlanification = jeu.planification.reduce(
			(s, p) => s + versEntier(p.quantite_totale, 3),
			0
		);
		expect(
			Object.values(plan.totaux.planificationParCampagneEtDebouche).reduce((a, b) => a + b, 0)
		).toBe(parPlanification);
		expect(Object.values(plan.totaux.quantiteOffresParDate).reduce((a, b) => a + b, 0)).toBe(
			somme(jeu['offre--ligne-produit'])
		);
		const juin = jeu.commande.filter((c) => c.date.startsWith('2026-06'));
		expect(plan.totaux.ventesParMois['2026-06']).toEqual({
			lignes: juin.length,
			quantite: somme(juin),
			poids: juin.reduce((s, c) => s + versEntier(c.poids, 3), 0),
			montant: juin.reduce((s, c) => s + versEntier(c.montant, 2), 0)
		});
		expect(rapportEnTexte(rapportDeSimulation(plan, 'x'))).toContain('Verdict : **simulation**');
	});

	it('S13-16 (calcul) : conditionnements lus dans l’unité de vente', () => {
		const plan = simuler(lireFichiers(fichiers()), lireDecisions(DECISIONS_S13_08));
		expect(plan.produits.find((p) => p.ref === 'R0010')).toMatchObject({
			conditionnement: 'Colis 1 kg',
			uniteStock: 'kg',
			poidsColisGrammes: 1000
		});
		expect(plan.conditionnements.find((c) => c.nom === 'Colis 10 kg')).toMatchObject({
			poidsNetGrammes: 10000,
			unitesParColis: null
		});
		expect(plan.conditionnements.find((c) => c.nom === 'Botte (x6)')).toMatchObject({
			unitesParColis: 6,
			poidsNetGrammes: null
		});
	});

	it('S13-09 : un fournisseur qui n’est pas une ferme, puis ignoré sur décision', () => {
		const f = avec((j) => {
			j.supplier.push({
				name: 'GROUPER',
				supplier_name: 'Groupe R',
				supplier_group: 'Groupe de producteurs',
				disabled: '0',
				code: ''
			});
			j.offre.push({
				name: 'OFR-G',
				date_livraison: '2026-06-01',
				producteur: 'GROUPER',
				docstatus: '1',
				debouche: 'Magasin',
				amended_from: ''
			});
		});
		const sans = simuler(lireFichiers(f), lireDecisions(DECISIONS_S13_08));
		expect(sans.cas.filter((c) => !c.decision)).toEqual([
			expect.objectContaining({ objet: 'fournisseur', ref: 'GROUPER' }),
			expect.objectContaining({ objet: 'offre', ref: 'OFR-G', attend: 'GROUPER' })
		]);
		expect(sans.cas.find((c) => c.ref === 'GROUPER')?.motif).toContain('pas une ferme');
		expect(
			decisionsProposees(sans)
				.filter((d) => d.note.startsWith('À TRANCHER'))
				.map((d) => d.ref)
		).toEqual(['GROUPER']);
		const avecDecision = simuler(
			lireFichiers(f),
			lireDecisions(`${DECISIONS_S13_08}\nfournisseur;GROUPER;ignorer;;groupement`)
		);
		expect(avecDecision.sansCasOuvert).toBe(true);
		expect(avecDecision.bilans.fermes).toEqual({ lues: 31, reprises: 30, ignorees: 1, cas: 0 });
		expect(avecDecision.bilans.offres).toEqual({ lues: 301, reprises: 300, ignorees: 1, cas: 0 });
	});

	it('S13-10 : deux articles actifs sur la même combinaison', () => {
		const f = avec((j) => {
			j.item[300].unite = j.item[0].unite;
			j.item[300].facteur_conversion = j.item[0].facteur_conversion;
			j.item[300].item_name = j.item[0].item_name;
		});
		const plan = simuler(lireFichiers(f), lireDecisions(DECISIONS_S13_08));
		const ouverts = plan.cas.filter((c) => !c.decision);
		expect(ouverts.map((c) => c.ref)).toEqual(['R0301']);
		expect(ouverts[0].motif).toContain('même combinaison que R0001');
	});

	it('S13-10 bis : une variante au libellé différent est reprise ; RHD et TRANSFO proposent un débouché réservé', () => {
		const f = avec((j) => {
			j.item[300].unite = j.item[0].unite;
			j.item[300].facteur_conversion = j.item[0].facteur_conversion;
			j.item[300].item_name = `${j.item[0].item_name} gros calibre`;
			j.item[1].item_name = `${j.item[1].item_name} RHD`;
			j.item[2].item_name = `${j.item[2].item_name} TRANSFO`;
		});
		const plan = simuler(lireFichiers(f), lireDecisions(DECISIONS_S13_08));
		expect(plan.cas.filter((c) => !c.decision)).toEqual([]);
		const parRef = new Map(plan.produits.map((p) => [p.ref, p]));
		expect(parRef.get('R0301')?.debouche).toBeNull();
		expect(parRef.get('R0002')?.debouche).toBe('restauration_collective');
		expect(parRef.get('R0003')?.debouche).toBe('transformation');
		expect(
			plan.propositions.filter((p) => p.decision === 'debouche').map((p) => [p.ref, p.valeur])
		).toEqual([
			['R0002', 'restauration_collective'],
			['R0003', 'transformation']
		]);
		// La coordination peut retirer la réserve (valeur vide) ou en choisir une autre.
		const change = simuler(
			lireFichiers(f),
			lireDecisions(
				`${DECISIONS_S13_08}\nproduit;R0002;debouche;;tous débouchés\nproduit;R0003;debouche;magasin;`
			)
		);
		const changes = new Map(change.produits.map((p) => [p.ref, p.debouche]));
		expect(changes.get('R0002')).toBeNull();
		expect(changes.get('R0003')).toBe('magasin');
		const inconnu = simuler(
			lireFichiers(f),
			lireDecisions(`${DECISIONS_S13_08}\nproduit;R0002;debouche;cantine;`)
		);
		expect(inconnu.cas.filter((c) => !c.decision).map((c) => c.motif)).toEqual([
			'débouché réservé inconnu « cantine »'
		]);
	});

	it('S13-11 : somme des périodes différente de la quantité totale, nommée au contrôle', () => {
		const f = avec((j) => (j.planification[4].quantite_totale = '999'));
		const plan = simuler(lireFichiers(f), lireDecisions(DECISIONS_S13_08));
		expect(plan.planifications).toHaveLength(2000);
		expect(plan.totaux.planificationsSommeDifferente).toEqual(['PLA-0005']);
	});

	it('décisions : une faute est refusée, une décision sans objet est signalée', () => {
		expect(() =>
			lireDecisions('objet;ref_zandoly;decision;valeur;note\nproduit;R1;effacer;;')
		).toThrow('décision « effacer » inconnue pour produit');
		expect(() =>
			lireDecisions('objet;ref_zandoly;decision;valeur;note\nproduit;R1;rattacher;;')
		).toThrow('valeur obligatoire');
		const plan = simuler(
			lireFichiers(fichiers()),
			lireDecisions(`${DECISIONS_S13_08}\nplanification;PLA-9999;ignorer;;`)
		);
		expect(plan.cas.filter((c) => !c.decision).map((c) => c.motif)).toEqual([
			'décision « ignorer » sans objet : référence inconnue ou cas déjà réglé'
		]);
	});

	it('l’empreinte change avec un fichier d’entrée ou les décisions, pas avec le rapport', () => {
		const f = fichiers();
		const e = empreinteDossier(f);
		f.set('rapport-reprise.md', 'x');
		expect(empreinteDossier(f)).toBe(e);
		f.set('decisions.csv', DECISIONS_S13_08);
		expect(empreinteDossier(f)).not.toBe(e);
	});
});
