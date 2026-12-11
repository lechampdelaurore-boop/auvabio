// Scénarios S14-18 à S14-27 (docs/cahier-des-charges/scenarios/lot-14.md § 2.3), partie calcul.
import { describe, expect, it } from 'vitest';
import { calculerJauge, SEUILS_DE_DEPART, type CaisseJauge, type ProduitJauge } from './jauge';
import { fraction } from './fraction';
import {
	ajouterArret,
	arretsRestants,
	chargesDeLaTournee,
	clientsAPlacer,
	deplacerArret,
	doublonsDesTypes,
	jourDeSemaine,
	ordonner,
	RefusTournee,
	retirerArret,
	synthese,
	tourneesDesTypes,
	transitsDuJour,
	arretsSansCommande,
	type LigneDuJour,
	type TourneeDuJour,
	type TourneeType
} from './tournees';

const JEUDI = '2026-12-17';

function ligne(
	n: number,
	commande: string,
	client: string,
	produit: string,
	ferme: string,
	colis: number,
	provenance: 'stock' | 'apport_du_jour'
): LigneDuJour {
	return {
		ref: `L${n}`,
		commandeRef: commande,
		clientRef: client,
		produitRef: produit,
		libelle: produit,
		fermeRef: ferme,
		colis,
		provenance
	};
}

const LIGNES: LigneDuJour[] = [
	ligne(1, 'C-01', 'ALPHA', 'P1', 'BOULEAU', 4, 'stock'),
	ligne(2, 'C-01', 'ALPHA', 'P4', 'DOLMEN', 2, 'stock'),
	ligne(3, 'C-01', 'ALPHA', 'P3', 'ALOUETTES', 6, 'apport_du_jour'),
	ligne(4, 'C-02', 'BETA', 'P1', 'ALOUETTES', 3, 'stock'),
	ligne(5, 'C-02', 'BETA', 'P2', 'BOULEAU', 9, 'apport_du_jour'),
	ligne(6, 'C-03', 'GAMMA', 'P4', 'DOLMEN', 3, 'stock'),
	ligne(7, 'C-03', 'GAMMA', 'P3', 'COMBE', 2, 'apport_du_jour'),
	ligne(8, 'C-03', 'GAMMA', 'P6', 'GENET', 3, 'apport_du_jour'),
	ligne(9, 'C-04', 'DELTA', 'P5', 'ECUREUILS', 4, 'stock'),
	ligne(10, 'C-05', 'EPSILON', 'P1', 'BOULEAU', 2, 'stock'),
	ligne(11, 'C-06', 'ZETA', 'P3', 'COMBE', 3, 'apport_du_jour'),
	ligne(12, 'C-07', 'THETA', 'P1', 'ALOUETTES', 1, 'stock'),
	ligne(13, 'C-08', 'ETA', 'P4', 'DOLMEN', 1, 'stock')
];

const client = (id: string, clientRef: string) => ({ id, nature: 'client' as const, clientRef });

const TYPES: TourneeType[] = [
	{
		id: 'T-SUD',
		nom: 'T-Sud',
		jours: [4],
		zone: '63',
		vehiculeId: 'V1',
		arrets: [client('a', 'ALPHA'), client('b', 'BETA'), client('c', 'GAMMA'), client('d', 'DELTA')],
		chargements: []
	},
	{
		id: 'T-NORD',
		nom: 'T-Nord',
		jours: [4],
		zone: '03',
		vehiculeId: 'V2',
		arrets: [
			client('e', 'EPSILON'),
			client('z', 'ZETA'),
			{
				id: 'k',
				nature: 'collecte',
				libelle: 'Point de rendez-vous Nord',
				fermesRefs: ['ALOUETTES', 'BOULEAU']
			}
		],
		chargements: [
			{
				id: 'cv',
				libelle: 'caisses vides vers la plateforme principale',
				caisses: { code: 'GH', nombre: 20 },
				volume: null,
				poidsGrammes: null,
				charge: 'k',
				depose: 'retour'
			}
		]
	},
	{
		id: 'T-EST',
		nom: 'T-Est',
		jours: [4],
		zone: '63',
		vehiculeId: 'V3',
		arrets: [client('h', 'ETA')],
		chargements: []
	}
];

function compteur() {
	let i = 0;
	return () => `id${++i}`;
}

function journee() {
	return tourneesDesTypes(TYPES, JEUDI, LIGNES, new Set(), compteur());
}

const parNom = (ts: TourneeDuJour[], nom: string) => ts.find((t) => t.nom === nom)!;
const clients = (t: TourneeDuJour) =>
	t.arrets.map((a) => (a.nature === 'client' ? a.clientRef : `collecte:${a.libelle}`));

describe('Tournées du jour (S14-18, S14-19)', () => {
	it('le 17/12/2026 est un jeudi', () => {
		expect(jourDeSemaine(JEUDI)).toBe(4);
		expect(jourDeSemaine('2026-12-20')).toBe(7);
	});

	it('S14-18 : tournées tirées des types et des commandes ; Thêta à placer', () => {
		const ts = journee();
		expect(clients(parNom(ts, 'T-Sud'))).toEqual(['ALPHA', 'BETA', 'GAMMA', 'DELTA']);
		expect(clients(parNom(ts, 'T-Nord'))).toEqual([
			'EPSILON',
			'ZETA',
			'collecte:Point de rendez-vous Nord'
		]);
		expect(clients(parNom(ts, 'T-Est'))).toEqual(['ETA']);
		expect(clientsAPlacer(LIGNES, ts, new Set())).toEqual(['THETA']);
		// Le chargement récurrent est proposé, à confirmer.
		expect(parNom(ts, 'T-Nord').chargements[0].aConfirmer).toBe(true);
	});

	it('un client sans commande et une collecte sans apport ne sont pas repris ; un autre jour, rien', () => {
		const sansApport = LIGNES.filter(
			(l) => l.clientRef !== 'DELTA' && l.provenance !== 'apport_du_jour'
		);
		const ts = tourneesDesTypes(TYPES, JEUDI, sansApport, new Set(), compteur());
		expect(clients(parNom(ts, 'T-Sud'))).toEqual(['ALPHA', 'BETA', 'GAMMA']);
		expect(clients(parNom(ts, 'T-Nord'))).toEqual(['EPSILON']);
		expect(tourneesDesTypes(TYPES, '2026-12-18', LIGNES, new Set(), compteur())).toEqual([]);
	});

	it('un client déjà placé (sortie ou autre tournée) n’est pas repris', () => {
		const ts = tourneesDesTypes(TYPES, JEUDI, LIGNES, new Set(['GAMMA']), compteur());
		expect(clients(parNom(ts, 'T-Sud'))).toEqual(['ALPHA', 'BETA', 'DELTA']);
	});

	it('S14-19 : Thêta ajouté à T-Sud, hors tournée type ; un doublon est refusé', () => {
		const ts = journee();
		const sud = parNom(ts, 'T-Sud');
		const apres = ajouterArret(
			sud,
			{ id: 'n1', nature: 'client', clientRef: 'THETA', horsType: true },
			ts
		);
		expect(apres.arrets).toHaveLength(5);
		expect(apres.arrets[4]).toMatchObject({ clientRef: 'THETA', horsType: true, etat: 'a_livrer' });
		expect(clientsAPlacer(LIGNES, [apres, ...ts.slice(1)], new Set())).toEqual([]);
		expect(() =>
			ajouterArret(sud, { id: 'n2', nature: 'client', clientRef: 'EPSILON', horsType: true }, ts)
		).toThrow(RefusTournee);
	});

	it('S14-20 (calcul) : un client sorti n’est plus à placer', () => {
		expect(clientsAPlacer(LIGNES, journee(), new Set(['THETA']))).toEqual([]);
	});
});

// Caisses et produits fictifs du jeu (§ 1.2) pour la jauge.
const CAISSES = new Map<string, CaisseJauge>([
	['GH', { code: 'GH', coefficient: fraction(1), poidsVideGrammes: 2000, placeVide: null }],
	['GB', { code: 'GB', coefficient: fraction(2, 3), poidsVideGrammes: 1000, placeVide: null }],
	['PH', { code: 'PH', coefficient: fraction(1, 2), poidsVideGrammes: 1000, placeVide: null }],
	['PB', { code: 'PB', coefficient: fraction(1, 3), poidsVideGrammes: 500, placeVide: null }]
]);
const avecCaisse = (ref: string, code: string, poids: number): ProduitJauge => ({
	ref,
	libelle: ref,
	caisse: { nature: 'caisse', code },
	poidsColisGrammes: poids
});
const PRODUITS = new Map<string, ProduitJauge>([
	['P1', avecCaisse('P1', 'PH', 10000)],
	['P2', avecCaisse('P2', 'PB', 5000)],
	['P3', avecCaisse('P3', 'GB', 5000)],
	['P4', avecCaisse('P4', 'GH', 10000)],
	[
		'P5',
		{
			ref: 'P5',
			libelle: 'P5',
			caisse: { nature: 'sans_caisse', encombrement: fraction(1, 2) },
			poidsColisGrammes: 25000
		}
	],
	['P6', { ref: 'P6', libelle: 'P6', caisse: { nature: 'a_preciser' }, poidsColisGrammes: 4800 }]
]);

describe('Jauge et transit (S14-21)', () => {
	it('S14-21 : la collecte de T-Nord charge le transit jusqu’au retour ; T-Sud le prend au départ', () => {
		const ts = journee();
		const nord = parNom(ts, 'T-Nord');
		const sud = parNom(ts, 'T-Sud');
		const chNord = chargesDeLaTournee(nord, LIGNES, ts);
		const transit = chNord.filter((c) => c.nature === 'colis' && c.transit);
		expect(transit.map((c) => (c.nature === 'colis' ? [c.produitRef, c.colis] : null))).toEqual([
			['P3', 6],
			['P2', 9]
		]);
		expect(transit.every((c) => c.charge === 3 && c.depose === 4)).toBe(true);
		// Le chargement récurrent ne compte qu'une fois confirmé.
		expect(chNord.some((c) => c.nature === 'caisses_vides')).toBe(false);
		const confirme = {
			...nord,
			chargements: nord.chargements.map((c) => ({ ...c, aConfirmer: false }))
		};
		const vides = chargesDeLaTournee(confirme, LIGNES, ts).filter(
			(c) => c.nature === 'caisses_vides'
		);
		expect(vides).toEqual([
			expect.objectContaining({ code: 'GH', nombre: 20, charge: 3, depose: 4 })
		]);

		const chSud = chargesDeLaTournee(sud, LIGNES, ts);
		const p3Alpha = chSud.find(
			(c) => c.nature === 'colis' && c.produitRef === 'P3' && c.colis === 6
		);
		expect(p3Alpha).toMatchObject({ charge: 0, depose: 1 });

		const jaugeNord = calculerJauge({
			arrets: nord.arrets.length,
			charges: chNord,
			produits: PRODUITS,
			caisses: CAISSES,
			capacite: {
				volume: fraction(40),
				poidsGrammes: 600000,
				reserveVolume: fraction(0),
				reservePoidsGrammes: 0
			},
			seuils: SEUILS_DE_DEPART
		});
		// 6 GB (4 GH) + 9 PB (3 GH) en transit.
		expect(jaugeNord.volume.dontTransit).toEqual(fraction(7));
		expect(jaugeNord.incomplete).toBe(false);
	});

	it('un client « non livré » garde ses colis jusqu’au retour ; « restant » ne garde que ce qui est à bord', () => {
		const ts = journee();
		const sud = parNom(ts, 'T-Sud');
		sud.arrets[0] = { ...sud.arrets[0], etat: 'livre' };
		sud.arrets[1] = { ...sud.arrets[1], etat: 'non_livre' };
		const toutes = chargesDeLaTournee(sud, LIGNES, ts);
		expect(toutes.filter((c) => c.depose === 5).length).toBe(2); // les 2 lignes de Bêta
		const reste = chargesDeLaTournee(sud, LIGNES, ts, true);
		expect(arretsRestants(sud)).toBe(2);
		// Alpha déposé : disparu ; Bêta, Gamma, Delta restent, recalés sur le trajet restant.
		expect(reste.every((c) => c.charge === 0)).toBe(true);
		expect(reste.map((c) => c.depose).sort()).toEqual([1, 1, 1, 2, 3, 3]);
	});

	it('un produit inconnu reste dans la jauge, qui se dit incomplète', () => {
		const ts = journee();
		const lignes = [...LIGNES, { ...LIGNES[12], ref: 'L99', produitRef: null, libelle: 'Mystère' }];
		const est = parNom(ts, 'T-Est');
		const ch = chargesDeLaTournee(est, lignes, ts);
		expect(ch.some((c) => c.nature === 'colis' && c.produitRef === 'inconnu:Mystère')).toBe(true);
		const j = calculerJauge({
			arrets: 1,
			charges: ch,
			produits: PRODUITS,
			caisses: CAISSES,
			capacite: {
				volume: null,
				poidsGrammes: null,
				reserveVolume: fraction(0),
				reservePoidsGrammes: 0
			},
			seuils: SEUILS_DE_DEPART
		});
		expect(j.incomplete).toBe(true);
	});
});

describe('Garde-fous des changements (S14-22, S14-23, S14-24)', () => {
	it('S14-22 : Gamma déplacé dans une tournée ponctuelle, mis en premier ; le type n’est pas touché', () => {
		const ts = journee();
		const sud = parNom(ts, 'T-Sud');
		const t9: TourneeDuJour = {
			id: 'T9',
			nom: 'T9',
			typeId: null,
			zone: '63',
			arrets: [],
			chargements: []
		};
		const gamma = sud.arrets[2].id;
		const r = deplacerArret(sud, t9, gamma, 1);
		expect(clients(r.de)).toEqual(['ALPHA', 'BETA', 'DELTA']);
		expect(clients(r.vers)).toEqual(['GAMMA']);
		const avecAutre = ajouterArret(
			r.vers,
			{ id: 'x', nature: 'client', clientRef: 'THETA', horsType: true },
			[r.de, r.vers]
		);
		const ordonne = ordonner(avecAutre, ['x', gamma]);
		expect(clients(ordonne)).toEqual(['THETA', 'GAMMA']);
		expect(TYPES[0].arrets.map((a) => (a.nature === 'client' ? a.clientRef : ''))).toContain(
			'GAMMA'
		);
	});

	it('S14-23 : un client livré ne se retire, ne se déplace, ni ne change de rang', () => {
		const ts = journee();
		const sud = parNom(ts, 'T-Sud');
		sud.arrets[0] = { ...sud.arrets[0], etat: 'livre' };
		const alpha = sud.arrets[0].id;
		const ids = sud.arrets.map((a) => a.id);
		expect(() => retirerArret(sud, alpha)).toThrow(/déjà livré/);
		expect(() => deplacerArret(sud, parNom(ts, 'T-Est'), alpha)).toThrow(/déjà livré/);
		expect(() => ordonner(sud, [ids[1], ids[0], ids[2], ids[3]])).toThrow(/garde son rang/);
		expect(() =>
			ajouterArret(sud, { id: 'n', nature: 'client', clientRef: 'THETA', horsType: true }, ts, 1)
		).toThrow(/avant un client déjà livré/);
	});

	it('S14-24 : après le départ, deux arrêts non livrés changent d’ordre', () => {
		const ts = journee();
		const sud = parNom(ts, 'T-Sud');
		sud.arrets[0] = { ...sud.arrets[0], etat: 'livre' };
		const ids = sud.arrets.map((a) => a.id);
		const r = ordonner(sud, [ids[0], ids[3], ids[1], ids[2]]);
		expect(clients(r)).toEqual(['ALPHA', 'DELTA', 'BETA', 'GAMMA']);
		expect(() => ordonner(sud, [ids[0], ids[1], ids[2]])).toThrow(/une seule fois/);
		expect(() => ordonner(sud, [ids[0], ids[1], ids[2], ids[2]])).toThrow(/une seule fois/);
	});

	it('un chargement qui montait à un arrêt retiré monte au départ', () => {
		const ts = journee();
		const nord = parNom(ts, 'T-Nord');
		const collecte = nord.arrets[2].id;
		nord.chargements = nord.chargements.map((c) => ({ ...c, charge: collecte }));
		const { tournee } = retirerArret(nord, collecte);
		expect(tournee.chargements[0]).toMatchObject({ charge: 'depart', depose: 'retour' });
	});
});

describe('Synthèse transporteur et doublons (S14-25, S14-26)', () => {
	const COORD = new Map([
		[
			'ALPHA',
			{ nom: 'Client Alpha', adresse: '1 rue de l’Exemple', telephone: '01', observations: 'quai' }
		],
		[
			'BETA',
			{ nom: 'Client Bêta', adresse: '2 rue de l’Exemple', telephone: '02', observations: null }
		],
		[
			'GAMMA',
			{ nom: 'Client Gamma', adresse: '3 rue de l’Exemple', telephone: '03', observations: null }
		],
		[
			'DELTA',
			{ nom: 'Client Delta', adresse: '4 rue de l’Exemple', telephone: '04', observations: null }
		],
		['ETA', { nom: 'Client Êta', adresse: null, telephone: null, observations: null }]
	]);
	const poids = (p: string | null) => {
		const prod = p ? PRODUITS.get(p) : undefined;
		if (!prod?.poidsColisGrammes) return null;
		const c = prod.caisse.nature === 'caisse' ? CAISSES.get(prod.caisse.code) : undefined;
		return prod.poidsColisGrammes + (c?.poidsVideGrammes ?? 0);
	};

	it('S14-25 : T-Est signale Êta sans adresse ; T-Sud a toutes ses mentions', () => {
		const ts = journee();
		const est = synthese(parNom(ts, 'T-Est'), LIGNES, COORD, poids);
		expect(est.aRegler).toEqual([{ clientRef: 'ETA', manque: ['adresse'] }]);
		const sud = synthese(parNom(ts, 'T-Sud'), LIGNES, COORD, poids);
		expect(sud.lignes.map((l) => [l.ordre, l.nom, l.colis])).toEqual([
			[1, 'Client Alpha', 12],
			[2, 'Client Bêta', 12],
			[3, 'Client Gamma', 8],
			[4, 'Client Delta', 4]
		]);
		// Alpha : 4 × 11 kg + 2 × 12 kg + 6 × 6 kg = 104 kg.
		expect(sud.lignes[0].poidsGrammes).toBe(104000);
		expect(sud.totalColis).toBe(36);
		expect(sud.aRegler).toEqual([]);
		expect(Object.keys(sud)).not.toContain('jauge');
	});

	it('S14-26 : Delta inscrit dans T-Sud et T-Est le jeudi est signalé', () => {
		const types = TYPES.map((t) =>
			t.id === 'T-EST' ? { ...t, arrets: [...t.arrets, client('d2', 'DELTA')] } : t
		);
		expect(doublonsDesTypes(types)).toEqual([
			{ clientRef: 'DELTA', jour: 4, tournees: ['T-Sud', 'T-Est'] }
		]);
		expect(doublonsDesTypes(TYPES)).toEqual([]);
	});
});

describe('Transit du jour', () => {
	it('« transit 03 vers 63 » pour Alpha et Bêta ; à placer si le client n’a pas de tournée', () => {
		const ts = journee();
		const { transits, collecteApresClient } = transitsDuJour(ts, LIGNES);
		expect(transits.map((t) => [t.ligneRef, t.vers?.nom, t.sens])).toEqual([
			['L3', 'T-Sud', 'transit 03 vers 63'],
			['L5', 'T-Sud', 'transit 03 vers 63']
		]);
		expect(collecteApresClient).toEqual([]);
		const sansSud = ts.filter((t) => t.nom !== 'T-Sud');
		expect(transitsDuJour(sansSud, LIGNES).transits.every((t) => t.vers === null)).toBe(true);
	});

	it('une collecte placée après le client dans la même tournée est signalée', () => {
		const ts = journee();
		const nord = parNom(ts, 'T-Nord');
		const lignes = [
			...LIGNES,
			ligne(20, 'C-05', 'EPSILON', 'P3', 'ALOUETTES', 1, 'apport_du_jour')
		];
		expect(transitsDuJour(ts, lignes).collecteApresClient).toEqual([
			{ ligneRef: 'L20', clientRef: 'EPSILON', tourneeId: nord.id }
		]);
	});

	it('un arrêt dont la commande a disparu est signalé', () => {
		const ts = journee();
		const sansDelta = LIGNES.filter((l) => l.clientRef !== 'DELTA');
		expect(
			arretsSansCommande(parNom(ts, 'T-Sud'), sansDelta).map((a) =>
				a.nature === 'client' ? a.clientRef : ''
			)
		).toEqual(['DELTA']);
	});
});
