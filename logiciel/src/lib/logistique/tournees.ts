// Tournées du jour et garde-fous (lot 14.4 ; F15-R01 à R03, R07, R19 à R26 ; D-101, D-102, D-107 ;
// modèle des données § 10.4). Cœur de calcul : ni base, ni écran. Les arrêts sont désignés par un identifiant
// stable, pour que l'ordre se change sans rien perdre (F15-R07).
import type { Provenance } from './commandes';
import { type Fraction } from './fraction';
import type { Charge, Point } from './jauge';

export type EtatArret = 'a_livrer' | 'livre' | 'non_livre';

export type Arret =
	| { id: string; nature: 'client'; clientRef: string; horsType: boolean; etat: EtatArret }
	| { id: string; nature: 'collecte'; libelle: string; fermesRefs: string[]; etat: EtatArret };

/** Arrêt d'une tournée type : sans état (F15-R01). */
export type ArretType =
	| { id: string; nature: 'client'; clientRef: string }
	| { id: string; nature: 'collecte'; libelle: string; fermesRefs: string[] };

/**
 * Où une charge en plus monte et descend : 'depart', 'retour', ou l'identifiant d'un arrêt de la tournée.
 */
export type Lieu = string;

/** Arrêt à ajouter : l'état est facultatif (à livrer par défaut). */
export type ArretNeuf = Arret extends infer A
	? A extends Arret
		? Omit<A, 'etat'> & { etat?: EtatArret }
		: never
	: never;

export interface ChargementEnPlus {
	id: string;
	libelle: string;
	/** Piles de caisses vides : par code (F15-R22) ; sinon un volume en équivalent GH. */
	caisses: { code: string; nombre: number } | null;
	volume: Fraction | null;
	poidsGrammes: number | null;
	charge: Lieu;
	depose: Lieu;
	/** Un chargement récurrent de la tournée type est proposé chaque jour, à confirmer (F15-T18). */
	aConfirmer: boolean;
}

export interface TourneeDuJour {
	id: string;
	nom: string;
	typeId: string | null;
	/** Zone de la tournée (numéro de département…), pour le sens du transit (D-107). */
	zone: string | null;
	arrets: Arret[];
	chargements: ChargementEnPlus[];
}

export interface TourneeType {
	id: string;
	nom: string;
	/** 1 = lundi … 6 = samedi. */
	jours: number[];
	zone: string | null;
	vehiculeId: string | null;
	arrets: ArretType[];
	chargements: Omit<ChargementEnPlus, 'aConfirmer'>[];
}

/** Ligne de commande lue, telle que les tournées et la jauge s'en servent. */
export interface LigneDuJour {
	ref: string;
	commandeRef: string;
	clientRef: string;
	/** Produit du Cageot ; null = inconnu (rapprochement impossible). */
	produitRef: string | null;
	libelle: string;
	fermeRef: string | null;
	colis: number;
	/** Unités, quand l'outil de vente les donne. */
	unites?: number | null;
	provenance: Provenance;
	/** Colis changés par une anomalie de préparation validée (F16-R21). */
	modifiee?: boolean;
}

export class RefusTournee extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RefusTournee';
	}
}

/** Jour de la semaine d'un jour AAAA-MM-JJ : 1 = lundi … 7 = dimanche. */
export function jourDeSemaine(jour: string) {
	const j = new Date(`${jour}T12:00:00Z`).getUTCDay();
	return j === 0 ? 7 : j;
}

const clientsDe = (t: { arrets: Arret[] }) =>
	t.arrets.flatMap((a) => (a.nature === 'client' ? [a.clientRef] : []));

/**
 * Tournées du jour tirées des tournées types (F15-R02) : un arrêt client seulement si le client a une commande
 * ce jour ; une collecte seulement si une ferme y remet un apport du jour. Un client déjà placé ailleurs n'est
 * pas repris. Les chargements récurrents sont proposés, à confirmer (F15-R22).
 */
export function tourneesDesTypes(
	types: TourneeType[],
	jour: string,
	lignes: LigneDuJour[],
	dejaPlaces: Set<string>,
	nouvelId: () => string
): TourneeDuJour[] {
	const semaine = jourDeSemaine(jour);
	const clientsAvecCommande = new Set(lignes.map((l) => l.clientRef));
	const fermesApport = new Set(
		lignes.filter((l) => l.provenance === 'apport_du_jour' && l.fermeRef).map((l) => l.fermeRef!)
	);
	const places = new Set(dejaPlaces);
	return types
		.filter((t) => t.jours.includes(semaine))
		.map((t) => {
			const arrets: Arret[] = [];
			// Identifiant de l'arrêt type → identifiant de l'arrêt du jour, pour les lieux des chargements.
			const ids = new Map<string, string>();
			for (const a of t.arrets) {
				if (a.nature === 'client') {
					if (!clientsAvecCommande.has(a.clientRef) || places.has(a.clientRef)) continue;
					places.add(a.clientRef);
					ids.set(a.id, nouvelId());
					arrets.push({ ...a, id: ids.get(a.id)!, horsType: false, etat: 'a_livrer' });
				} else if (a.fermesRefs.some((f) => fermesApport.has(f))) {
					ids.set(a.id, nouvelId());
					arrets.push({
						...a,
						id: ids.get(a.id)!,
						fermesRefs: [...a.fermesRefs],
						etat: 'a_livrer'
					});
				}
			}
			// Un lieu d'arrêt absent ce jour devient le départ (chargement) ou le retour (dépose).
			const lieu = (l: Lieu, absent: 'depart' | 'retour') =>
				l === 'depart' || l === 'retour' ? l : (ids.get(l) ?? absent);
			return {
				id: nouvelId(),
				nom: t.nom,
				typeId: t.id,
				zone: t.zone,
				arrets,
				chargements: t.chargements.map((c) => ({
					...c,
					id: nouvelId(),
					charge: lieu(c.charge, 'depart'),
					depose: lieu(c.depose, 'retour'),
					aConfirmer: true
				}))
			};
		});
}

/** Clients qui ont une commande et ni arrêt ni sortie : la liste « à placer » (F15-R03). */
export function clientsAPlacer(
	lignes: LigneDuJour[],
	tournees: TourneeDuJour[],
	sorties: Set<string>
): string[] {
	const places = new Set(tournees.flatMap(clientsDe));
	return [...new Set(lignes.map((l) => l.clientRef))]
		.filter((c) => !places.has(c) && !sorties.has(c))
		.sort();
}

/** Un client inscrit dans deux tournées types d'un même jour de la semaine (F15-R26). */
export function doublonsDesTypes(types: TourneeType[]) {
	const vus = new Map<string, string>();
	const doublons: { clientRef: string; jour: number; tournees: [string, string] }[] = [];
	for (const t of types)
		for (const jour of t.jours)
			for (const a of t.arrets) {
				if (a.nature !== 'client') continue;
				const cle = `${jour}:${a.clientRef}`;
				const deja = vus.get(cle);
				if (deja && deja !== t.nom)
					doublons.push({ clientRef: a.clientRef, jour, tournees: [deja, t.nom] });
				else vus.set(cle, t.nom);
			}
	return doublons;
}

// Garde-fous des changements (F15-R24, F15-R26)

function trouver(t: TourneeDuJour, arretId: string) {
	const i = t.arrets.findIndex((a) => a.id === arretId);
	if (i < 0) throw new RefusTournee('arrêt introuvable dans cette tournée');
	return i;
}

function exigerNonLivre(a: Arret, quoi: string) {
	if (a.etat === 'livre') {
		throw new RefusTournee(
			`${quoi} impossible : ce client est déjà livré (une livraison faite est un fait ; pour l’annuler, rouvrir la livraison)`
		);
	}
}

/** Rang (1 = premier) d'insertion valable : jamais avant un arrêt déjà livré. */
function rangInsertion(t: TourneeDuJour, rang: number | undefined) {
	const premierLibre = t.arrets.reduce((r, a, i) => (a.etat === 'livre' ? i + 1 : r), 0);
	if (rang === undefined) return t.arrets.length;
	if (!Number.isInteger(rang) || rang < 1 || rang > t.arrets.length + 1) {
		throw new RefusTournee(`rang entre 1 et ${t.arrets.length + 1} attendu`);
	}
	if (rang - 1 < premierLibre) {
		throw new RefusTournee('impossible de placer un arrêt avant un client déjà livré');
	}
	return rang - 1;
}

export function ajouterArret(
	t: TourneeDuJour,
	arret: ArretNeuf,
	toutes: TourneeDuJour[],
	rang?: number
): TourneeDuJour {
	if (arret.nature === 'client' && toutes.some((x) => clientsDe(x).includes(arret.clientRef))) {
		throw new RefusTournee('ce client est déjà dans une tournée de ce jour : le déplacer plutôt');
	}
	const arrets = [...t.arrets];
	arrets.splice(rangInsertion(t, rang), 0, { ...arret, etat: arret.etat ?? 'a_livrer' });
	return { ...t, arrets };
}

export function retirerArret(t: TourneeDuJour, arretId: string) {
	const i = trouver(t, arretId);
	exigerNonLivre(t.arrets[i], 'Retirer');
	const retire = t.arrets[i];
	const arrets = t.arrets.filter((_, j) => j !== i);
	return {
		tournee: { ...t, arrets, chargements: lieuxApresRetrait(t.chargements, retire.id) },
		retire
	};
}

/** Un chargement en plus qui montait ou descendait à un arrêt retiré monte au départ ou descend au retour. */
const lieuxApresRetrait = (chargements: ChargementEnPlus[], arretId: string) =>
	chargements.map((c) => ({
		...c,
		charge: c.charge === arretId ? 'depart' : c.charge,
		depose: c.depose === arretId ? 'retour' : c.depose
	}));

export function deplacerArret(
	de: TourneeDuJour,
	vers: TourneeDuJour,
	arretId: string,
	rang?: number
): { de: TourneeDuJour; vers: TourneeDuJour } {
	if (de.id === vers.id)
		throw new RefusTournee('pour changer l’ordre dans une tournée, utiliser « ordonner »');
	const { tournee, retire } = retirerArret(de, arretId);
	const arrets = [...vers.arrets];
	arrets.splice(rangInsertion(vers, rang), 0, retire);
	return { de: tournee, vers: { ...vers, arrets } };
}

/**
 * Nouvel ordre (F15-R07) : la liste donnée doit reprendre exactement les arrêts de la tournée ; un client déjà
 * livré garde son rang (F15-R26).
 */
export function ordonner(t: TourneeDuJour, ordre: string[]): TourneeDuJour {
	if (ordre.length !== t.arrets.length || new Set(ordre).size !== ordre.length) {
		throw new RefusTournee(
			'le nouvel ordre doit reprendre chaque arrêt de la tournée une seule fois'
		);
	}
	const parId = new Map(t.arrets.map((a) => [a.id, a]));
	const arrets = ordre.map((id) => {
		const a = parId.get(id);
		if (!a) throw new RefusTournee('arrêt inconnu dans le nouvel ordre');
		return a;
	});
	arrets.forEach((a, i) => {
		if (a.etat === 'livre' && t.arrets[i].id !== a.id) {
			throw new RefusTournee('un client déjà livré garde son rang');
		}
	});
	t.arrets.forEach((a, i) => {
		if (a.etat === 'livre' && arrets[i].id !== a.id) {
			throw new RefusTournee('un client déjà livré garde son rang');
		}
	});
	return { ...t, arrets };
}

// Charges de la jauge (F15-R19 à R22)

/** Point du trajet d'un lieu : 0 départ, i pour le i-ème arrêt, n + 1 retour ; null si l'arrêt n'y est plus. */
function point(t: TourneeDuJour, lieu: Lieu): Point | null {
	if (lieu === 'depart') return 0;
	if (lieu === 'retour') return t.arrets.length + 1;
	const i = t.arrets.findIndex((a) => a.id === lieu);
	return i < 0 ? null : i + 1;
}

/** Préfixe d'un produit inconnu du Cageot : la jauge le dit, sans rien deviner. */
export const PRODUIT_INCONNU = 'inconnu:';

/**
 * Charges d'une tournée pour la jauge : livraisons (du départ au client ; un client « non livré » garde ses
 * colis jusqu'au retour), transit chargé aux collectes (F15-R21), chargements en plus confirmés (F15-R22).
 * `restant` : seulement ce qui reste à bord, une fois les clients livrés déposés (F15-R26).
 */
export function chargesDeLaTournee(
	t: TourneeDuJour,
	lignes: LigneDuJour[],
	toutes: TourneeDuJour[],
	restant = false
): Charge[] {
	const n = t.arrets.length;
	const charges: Charge[] = [];
	const produit = (l: LigneDuJour) => l.produitRef ?? `${PRODUIT_INCONNU}${l.libelle}`;
	// Point de dépose d'un client de cette tournée, ou null s'il n'y est pas.
	const deposeDuClient = new Map<string, { point: number; arret: Arret }>();
	t.arrets.forEach((a, i) => {
		if (a.nature === 'client') deposeDuClient.set(a.clientRef, { point: i + 1, arret: a });
	});
	// Collectes de toutes les tournées : quelle tournée prend chaque ferme, à quel arrêt.
	const collecteDe = new Map<string, { tournee: TourneeDuJour; point: number }>();
	for (const x of toutes)
		x.arrets.forEach((a, i) => {
			if (a.nature === 'collecte')
				for (const f of a.fermesRefs) collecteDe.set(f, { tournee: x, point: i + 1 });
		});
	for (const l of lignes) {
		if (l.colis === 0) continue;
		const client = deposeDuClient.get(l.clientRef);
		const collecte =
			l.provenance === 'apport_du_jour' && l.fermeRef ? collecteDe.get(l.fermeRef) : undefined;
		const base = {
			nature: 'colis' as const,
			produitRef: produit(l),
			colis: l.colis,
			libelle: l.libelle
		};
		if (collecte && collecte.tournee.id === t.id) {
			// Chargé à la collecte de cette tournée : livré plus loin dans la même tournée, ou déposé au retour
			// à la plateforme pour une autre tournée (transit).
			const memeTourneePlusLoin = client && client.point > collecte.point;
			charges.push({
				...base,
				charge: collecte.point,
				depose: memeTourneePlusLoin && client.arret.etat !== 'non_livre' ? client.point : n + 1,
				transit: !memeTourneePlusLoin
			});
			continue;
		}
		if (!client) continue;
		charges.push({
			...base,
			charge: 0,
			depose: client.arret.etat === 'non_livre' ? n + 1 : client.point
		});
	}
	for (const c of t.chargements) {
		if (c.aConfirmer) continue;
		const debut = point(t, c.charge) ?? 0;
		const fin = point(t, c.depose) ?? n + 1;
		if (fin <= debut) continue;
		const trajet = { charge: debut, depose: fin, libelle: c.libelle };
		charges.push(
			c.caisses
				? { ...trajet, nature: 'caisses_vides', code: c.caisses.code, nombre: c.caisses.nombre }
				: { ...trajet, nature: 'libre', volume: c.volume, poidsGrammes: c.poidsGrammes }
		);
	}
	if (!restant) return charges;
	// Ce qui reste à bord : on repart du dernier arrêt fait ; ce qui y est déjà déposé disparaît.
	const fait = t.arrets.reduce((r, a, i) => (a.etat !== 'a_livrer' ? i + 1 : r), 0);
	return charges
		.filter((c) => c.depose > fait)
		.map((c) => ({ ...c, charge: Math.max(0, c.charge - fait), depose: c.depose - fait }));
}

/** Nombre d'arrêts qui restent après le dernier fait (pour une jauge « restant »). */
export const arretsRestants = (t: TourneeDuJour) =>
	t.arrets.length - t.arrets.reduce((r, a, i) => (a.etat !== 'a_livrer' ? i + 1 : r), 0);

// Transit et contrôles du jour (F15-R21 ; D-092, D-107)

export interface Transit {
	ligneRef: string;
	clientRef: string;
	produitRef: string | null;
	colis: number;
	/** Tournée qui collecte la ferme. */
	de: { tourneeId: string; nom: string; zone: string | null };
	/** Tournée qui livre le client ; null tant que le client est à placer. */
	vers: { tourneeId: string; nom: string; zone: string | null } | null;
	/** « transit 03 vers 63 » quand les deux zones sont connues. */
	sens: string | null;
}

/**
 * Lignes d'apport du jour remises à la collecte d'une tournée et livrées par une autre (le transit), et
 * lignes collectées après le passage chez le client dans la même tournée (impossible : à régler).
 */
export function transitsDuJour(toutes: TourneeDuJour[], lignes: LigneDuJour[]) {
	const collecteDe = new Map<string, { t: TourneeDuJour; rang: number }>();
	const livreurDe = new Map<string, { t: TourneeDuJour; rang: number }>();
	for (const t of toutes)
		t.arrets.forEach((a, i) => {
			if (a.nature === 'collecte') for (const f of a.fermesRefs) collecteDe.set(f, { t, rang: i });
			else livreurDe.set(a.clientRef, { t, rang: i });
		});
	const transits: Transit[] = [];
	const collecteApresClient: { ligneRef: string; clientRef: string; tourneeId: string }[] = [];
	for (const l of lignes) {
		if (l.provenance !== 'apport_du_jour' || !l.fermeRef || l.colis === 0) continue;
		const c = collecteDe.get(l.fermeRef);
		if (!c) continue;
		const v = livreurDe.get(l.clientRef);
		if (v && v.t.id === c.t.id) {
			if (v.rang < c.rang)
				collecteApresClient.push({ ligneRef: l.ref, clientRef: l.clientRef, tourneeId: c.t.id });
			continue;
		}
		const de = { tourneeId: c.t.id, nom: c.t.nom, zone: c.t.zone };
		const vers = v ? { tourneeId: v.t.id, nom: v.t.nom, zone: v.t.zone } : null;
		transits.push({
			ligneRef: l.ref,
			clientRef: l.clientRef,
			produitRef: l.produitRef,
			colis: l.colis,
			de,
			vers,
			sens: de.zone && vers?.zone ? `transit ${de.zone} vers ${vers.zone}` : null
		});
	}
	return { transits, collecteApresClient };
}

/** Arrêts clients dont le client n'a plus de commande active ce jour (commande annulée ou disparue). */
export const arretsSansCommande = (t: TourneeDuJour, lignes: LigneDuJour[]) => {
	const avecCommande = new Set(lignes.map((l) => l.clientRef));
	return t.arrets.filter((a) => a.nature === 'client' && !avecCommande.has(a.clientRef));
};

// Synthèse transporteur (F15-R23 ; D-094, D-097)

export interface CoordonneesClient {
	nom: string;
	adresse: string | null;
	telephone: string | null;
	observations: string | null;
}

export interface LigneSynthese {
	ordre: number;
	clientRef: string;
	nom: string;
	adresse: string | null;
	telephone: string | null;
	observations: string | null;
	colis: number;
	/** Poids des marchandises, caisses comprises ; null si une donnée manque. */
	poidsGrammes: number | null;
	/** Mentions obligatoires manquantes, à régler avant l'impression. */
	manque: string[];
	/** « modifié à la préparation » : une anomalie validée a changé les colis (F16-R21). */
	modifiee: boolean;
}

/**
 * Synthèse transporteur d'une tournée : une ligne par client, dans l'ordre de livraison, avec les mentions
 * obligatoires (nom, adresse, colis, poids) toujours présentes ; total en bas. Jamais la jauge, ni la réserve,
 * ni les chargements en plus (F15-T19).
 */
export function synthese(
	t: TourneeDuJour,
	lignes: LigneDuJour[],
	clients: Map<string, CoordonneesClient>,
	poidsDuColis: (produitRef: string | null) => number | null
) {
	const resultat: LigneSynthese[] = [];
	let ordre = 0;
	for (const a of t.arrets) {
		if (a.nature !== 'client') continue;
		ordre++;
		const siennes = lignes.filter((l) => l.clientRef === a.clientRef);
		const c = clients.get(a.clientRef);
		let poids: number | null = 0;
		for (const l of siennes) {
			const p = poidsDuColis(l.produitRef);
			poids = p === null || poids === null ? null : poids + p * l.colis;
		}
		const manque: string[] = [];
		if (!c?.nom) manque.push('nom');
		if (!c?.adresse) manque.push('adresse');
		if (poids === null) manque.push('poids');
		resultat.push({
			ordre,
			clientRef: a.clientRef,
			nom: c?.nom ?? a.clientRef,
			adresse: c?.adresse ?? null,
			telephone: c?.telephone ?? null,
			observations: c?.observations ?? null,
			colis: siennes.reduce((s, l) => s + l.colis, 0),
			poidsGrammes: poids,
			manque,
			modifiee: siennes.some((l) => l.modifiee === true)
		});
	}
	const poidsTotal = resultat.every((r) => r.poidsGrammes !== null)
		? resultat.reduce((s, r) => s + (r.poidsGrammes ?? 0), 0)
		: null;
	return {
		lignes: resultat,
		totalColis: resultat.reduce((s, r) => s + r.colis, 0),
		totalPoidsGrammes: poidsTotal,
		aRegler: resultat
			.filter((r) => r.manque.length > 0)
			.map((r) => ({ clientRef: r.clientRef, manque: r.manque }))
	};
}
