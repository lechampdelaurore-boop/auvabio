// Lecture des commandes dans l'outil de vente, sous le compteur d'appels (lot 14.3 ; F21-R05, R06 ;
// D-077, D-092, D-105, D-107 ; modèle des données § 10.3). Lecture seule : rien n'est jamais écrit dans
// l'outil de vente (LOG-03). Les coordonnées des clients ne vont jamais dans un message ni un journal (LOG-07).
import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm';
import {
	type ClientLu,
	type CommandeLue,
	empreinteCommande,
	type SourceCommandes,
	SourceInvalide,
	verifierCommande
} from '../../logistique/commandes';
import { estJour } from '../../logistique/dates';
import {
	decider,
	LIMITES_DE_DEPART,
	type LimitesAppels,
	NATURES_APPEL,
	type NatureAppel,
	plafondDeLaNature,
	plafondDuJour,
	verifierLimites
} from '../../logistique/quotas';
import { SourceFictive } from '../../logistique/source-fictive';
import type { ContexteAction } from '../api/action';
import type { Base, Executant } from '../base/connexion';
import { RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import { alerte } from '../base/schema';
import { dateDeParis } from '../comptes/droits';
import { lireParLApi, lireProduits } from './passerelle';
import { appelVente, clientLu, commandeLue, lecture, ligneLue } from './schema';

export const CLE_LIMITES = 'logistique.appels.limites';

// Source et horloge : la source fictive tant que l'accès à l'API d'OTF n'est pas ouvert (D-105) ;
// les essais peuvent les remplacer.

let source: SourceCommandes = new SourceFictive();
export const sourceEnService = () => source;
export function remplacerSourcePourEssais(s: SourceCommandes) {
	source = s;
}

export interface Horloge {
	maintenant: () => Date;
	dormir: (ms: number) => Promise<void>;
}
const HORLOGE_REELLE: Horloge = {
	maintenant: () => new Date(),
	dormir: (ms) => new Promise((fin) => setTimeout(fin, ms))
};
let horloge: Horloge = HORLOGE_REELLE;
export function remplacerHorlogePourEssais(h: Horloge | null) {
	horloge = h ?? HORLOGE_REELLE;
}

// Compteur d'appels (F21-R05, F21-R06)

export async function limitesEnVigueur(ex: Executant, a: Date): Promise<LimitesAppels> {
	const valeur = (await lireReglage(ex, CLE_LIMITES, a)) as Partial<LimitesAppels> | undefined;
	if (!valeur) return LIMITES_DE_DEPART;
	const limites = {
		...LIMITES_DE_DEPART,
		...valeur,
		parts: { ...LIMITES_DE_DEPART.parts, ...valeur.parts }
	};
	try {
		verifierLimites(limites);
		return limites;
	} catch {
		// Un réglage illisible ne doit jamais lever les limites : on garde les plus prudentes.
		return LIMITES_DE_DEPART;
	}
}

export class ArretQuota extends Error {
	constructor(readonly raison: 'budget_du_jour' | 'part_epuisee') {
		super(
			raison === 'budget_du_jour'
				? 'budget d’appels du jour atteint (arrêt à 90 %) : reprise demain'
				: 'part d’appels de cette nature épuisée pour aujourd’hui'
		);
		this.name = 'ArretQuota';
	}
}

/** Verrou partagé : une seule file d'attente pour toute l'association (F21-R05). */
const VERROU_APPELS = 4_207_1403;

/**
 * Réserve un appel à l'API de l'outil de vente : attend s'il le faut (seconde, minute), refuse si la journée
 * est finie. Écrit hors de la transaction de l'action (`base`), pour que l'appel reste compté quoi qu'il arrive.
 */
export async function reserverAppel(
	base: Base,
	limites: LimitesAppels,
	nature: NatureAppel,
	nomSource: string
): Promise<void> {
	for (let essai = 0; essai < 10_000; essai++) {
		const maintenant = horloge.maintenant();
		const jour = dateDeParis(maintenant);
		const decision = await base.transaction(async (tx) => {
			await tx.execute(sql`SELECT pg_advisory_xact_lock(${VERROU_APPELS})`);
			const minute = await tx
				.select({ instant: appelVente.instant })
				.from(appelVente)
				.where(gt(appelVente.instant, new Date(maintenant.getTime() - 60_000)));
			const parNature = await tx
				.select({ nature: appelVente.nature, n: sql<number>`count(*)::int` })
				.from(appelVente)
				.where(eq(appelVente.jour, jour))
				.groupBy(appelVente.nature);
			const duJour = Object.fromEntries(NATURES_APPEL.map((n) => [n, 0])) as Record<
				NatureAppel,
				number
			>;
			for (const l of parNature) duJour[l.nature] = l.n;
			const d = decider(
				limites,
				{ derniereMinute: minute.map((m) => m.instant.getTime()), duJour },
				nature,
				maintenant.getTime()
			);
			if (d.permis) {
				await tx
					.insert(appelVente)
					.values({ instant: maintenant, jour, nature, source: nomSource });
			}
			return d;
		});
		if (decision.permis) return;
		if ('arret' in decision) throw new ArretQuota(decision.raison);
		await horloge.dormir(decision.attendreMs);
	}
	throw new Error('compteur d’appels : attente anormalement longue');
}

/** Compteur du jour, pour la coordination et le bureau. */
export async function etatDesAppels(ex: Executant, a: Date) {
	const limites = await limitesEnVigueur(ex, a);
	const jour = dateDeParis(a);
	const parNature = await ex
		.select({ nature: appelVente.nature, n: sql<number>`count(*)::int` })
		.from(appelVente)
		.where(eq(appelVente.jour, jour))
		.groupBy(appelVente.nature);
	const faits = Object.fromEntries(
		NATURES_APPEL.map((n) => [n, parNature.find((l) => l.nature === n)?.n ?? 0])
	) as Record<NatureAppel, number>;
	return {
		jour,
		limites: {
			par_seconde: limites.parSeconde,
			par_minute: limites.parMinute,
			par_jour: limites.parJour,
			arret_pourcent: limites.arretPourcent,
			parts: limites.parts
		},
		plafond_du_jour: plafondDuJour(limites),
		faits,
		total: NATURES_APPEL.reduce((a, n) => a + faits[n], 0),
		plafonds_par_nature: Object.fromEntries(
			NATURES_APPEL.map((n) => [n, plafondDeLaNature(limites, n)])
		)
	};
}

async function alerterQuota(base: Base, lectureId: string, raison: string, instant: Date) {
	await base.insert(alerte).values({
		type: 'quota_outil_de_vente',
		message: `Lecture des commandes arrêtée : ${raison}. Les commandes déjà lues restent ; reprise demain ou par une personne qui relève la limite.`,
		objetType: 'logistique_lecture',
		objetId: lectureId,
		details: { raison },
		destinataire: 'coordination',
		suppleant: 'bureau',
		creeeLe: instant
	});
}

// Lecture

export interface BilanLecture {
	lecture_id: string;
	resultat: 'complete' | 'arretee_quota' | 'erreur';
	message: string | null;
	appels: number;
	commandes: number;
	lignes: number;
	clients: number;
	nouvelles: string[];
	changees: string[];
	absentes: string[];
	produits_inconnus: string[];
	fermes_inconnues: string[];
	provenances_a_preciser: number;
	clients_sans_adresse: string[];
}

interface Rapprochements {
	produits: Map<string, string>;
	fermes: Map<string, string>;
}

async function rapprochements(ctx: ContexteAction): Promise<Rapprochements> {
	const produits = await lireProduits(ctx);
	const fermes = await lireParLApi<{ id: string; ref_otf: string | null }[]>(ctx, 'fermes.lister');
	return {
		produits: new Map(produits.filter((p) => p.ref_otf).map((p) => [p.ref_otf!, p.id])),
		fermes: new Map(fermes.filter((f) => f.ref_otf).map((f) => [f.ref_otf!, f.id]))
	};
}

/**
 * Lit les commandes d'un jour dans la source, puis les coordonnées de leurs clients, sous le compteur
 * d'appels ; met à jour la copie de lecture. Les commandes ne sont appliquées que si elles ont été lues en
 * entier (sinon une commande non encore lue passerait pour « absente ») ; les coordonnées, au fil de l'eau.
 */
export async function lireLaSource(ctx: ContexteAction, jour: string): Promise<BilanLecture> {
	if (!estJour(jour)) throw new RegleNonRespectee('jour AAAA-MM-JJ attendu');
	const src = sourceEnService();
	const debut = horloge.maintenant();
	const limites = await limitesEnVigueur(ctx.ex, debut);
	let appels = 0;
	const appeler = async <T>(nature: NatureAppel, faire: () => Promise<T>) => {
		await reserverAppel(ctx.base, limites, nature, src.nom);
		appels++;
		return faire();
	};
	const [ligneLecture] = await ctx.ex
		.insert(lecture)
		.values({
			source: src.nom,
			jour,
			commenceeLe: debut,
			resultat: 'erreur',
			lanceePar: ctx.appelant.id
		})
		.returning({ id: lecture.id });
	const bilan: BilanLecture = {
		lecture_id: ligneLecture.id,
		resultat: 'complete',
		message: null,
		appels: 0,
		commandes: 0,
		lignes: 0,
		clients: 0,
		nouvelles: [],
		changees: [],
		absentes: [],
		produits_inconnus: [],
		fermes_inconnues: [],
		provenances_a_preciser: 0,
		clients_sans_adresse: []
	};

	// 1. Toutes les commandes du jour, page après page.
	const lues: CommandeLue[] = [];
	try {
		let apres: string | null = null;
		do {
			const page = await appeler('commandes', () => src.commandesDuJour(jour, apres));
			for (const c of page.elements) verifierCommande(c, jour);
			lues.push(...page.elements);
			apres = page.suivant;
		} while (apres);
	} catch (e) {
		if (!(e instanceof ArretQuota) && !(e instanceof SourceInvalide)) throw e;
		bilan.resultat = e instanceof ArretQuota ? 'arretee_quota' : 'erreur';
		bilan.message = `commandes pas lues en entier : ${e.message} ; rien n’est changé dans la copie`;
		if (e instanceof ArretQuota) await alerterQuota(ctx.base, ligneLecture.id, e.message, debut);
		return terminer(ctx, bilan, appels);
	}

	// 2. Application des commandes à la copie de lecture.
	const rappro = await rapprochements(ctx);
	const instant = horloge.maintenant();
	const existantes = await ctx.ex
		.select()
		.from(commandeLue)
		.where(and(eq(commandeLue.source, src.nom), eq(commandeLue.jour, jour)));
	const parRef = new Map(existantes.map((c) => [c.ref, c]));
	const vues = new Set<string>();
	const produitsInconnus = new Set<string>();
	const fermesInconnues = new Set<string>();
	for (const c of lues) {
		vues.add(c.ref);
		bilan.commandes++;
		bilan.lignes += c.lignes.length;
		const empreinte = empreinteCommande(c);
		let id: string;
		const avant = parRef.get(c.ref);
		if (!avant) {
			const [cree] = await ctx.ex
				.insert(commandeLue)
				.values({
					source: src.nom,
					ref: c.ref,
					jour,
					clientRef: c.clientRef,
					etat: c.etat,
					empreinte,
					premiereLectureLe: instant,
					lueLe: instant
				})
				.returning({ id: commandeLue.id });
			id = cree.id;
			bilan.nouvelles.push(c.ref);
		} else {
			id = avant.id;
			const changee = avant.empreinte !== empreinte || avant.etat === 'absente';
			await ctx.ex
				.update(commandeLue)
				.set({
					clientRef: c.clientRef,
					etat: c.etat,
					empreinte,
					lueLe: instant,
					...(changee ? { changeeLe: instant } : {})
				})
				.where(eq(commandeLue.id, id));
			if (changee) bilan.changees.push(c.ref);
		}
		const lignesAvant = await ctx.ex.select().from(ligneLue).where(eq(ligneLue.commandeId, id));
		const presentes = new Set<string>();
		for (const l of c.lignes) {
			presentes.add(l.ref);
			const produitRef = rappro.produits.get(l.produitRefVente) ?? null;
			const fermeRef = l.fermeRefVente ? (rappro.fermes.get(l.fermeRefVente) ?? null) : null;
			if (!produitRef) produitsInconnus.add(`${l.libelle} (${l.produitRefVente})`);
			if (l.fermeRefVente && !fermeRef) fermesInconnues.add(l.fermeRefVente);
			if (l.provenance === 'a_preciser') bilan.provenances_a_preciser++;
			const valeurs = {
				produitRefVente: l.produitRefVente,
				produitRef,
				libelle: l.libelle.slice(0, 200),
				fermeRefVente: l.fermeRefVente,
				fermeRef,
				colis: l.colis,
				unites: l.unites,
				provenance: l.provenance,
				presente: true
			};
			const deja = lignesAvant.find((x) => x.ref === l.ref);
			if (deja) await ctx.ex.update(ligneLue).set(valeurs).where(eq(ligneLue.id, deja.id));
			else await ctx.ex.insert(ligneLue).values({ commandeId: id, ref: l.ref, ...valeurs });
		}
		const retirees = lignesAvant
			.filter((x) => x.presente && !presentes.has(x.ref))
			.map((x) => x.id);
		if (retirees.length) {
			await ctx.ex.update(ligneLue).set({ presente: false }).where(inArray(ligneLue.id, retirees));
		}
	}
	for (const c of existantes) {
		if (!vues.has(c.ref) && c.etat !== 'absente') {
			await ctx.ex
				.update(commandeLue)
				.set({ etat: 'absente', changeeLe: instant })
				.where(eq(commandeLue.id, c.id));
			bilan.absentes.push(c.ref);
		}
	}
	bilan.produits_inconnus = [...produitsInconnus].sort();
	bilan.fermes_inconnues = [...fermesInconnues].sort();

	// 3. Coordonnées des clients de ces commandes.
	const refsClients = [...new Set(lues.map((c) => c.clientRef))].sort();
	const clientsLus: ClientLu[] = [];
	try {
		let apres: string | null = null;
		if (refsClients.length) {
			do {
				const page = await appeler('referentiels', () => src.clients(refsClients, apres));
				clientsLus.push(...page.elements);
				apres = page.suivant;
			} while (apres);
		}
	} catch (e) {
		if (!(e instanceof ArretQuota)) throw e;
		bilan.resultat = 'arretee_quota';
		bilan.message = `coordonnées des clients pas toutes lues : ${e.message}`;
		await alerterQuota(ctx.base, ligneLecture.id, e.message, debut);
	}
	for (const cl of clientsLus) {
		if (!refsClients.includes(cl.ref)) continue;
		const valeurs = {
			nom: cl.nom.slice(0, 200),
			adresse: cl.adresse?.slice(0, 500) ?? null,
			telephone: cl.telephone?.slice(0, 40) ?? null,
			observations: cl.observations?.slice(0, 2000) ?? null,
			luLe: instant
		};
		await ctx.ex
			.insert(clientLu)
			.values({ source: src.nom, ref: cl.ref, ...valeurs })
			.onConflictDoUpdate({ target: [clientLu.source, clientLu.ref], set: valeurs });
		bilan.clients++;
		if (!cl.adresse) bilan.clients_sans_adresse.push(cl.ref);
	}
	return terminer(ctx, bilan, appels);
}

async function terminer(ctx: ContexteAction, bilan: BilanLecture, appels: number) {
	bilan.appels = appels;
	await ctx.ex
		.update(lecture)
		.set({
			finieLe: horloge.maintenant(),
			appels,
			commandesLues: bilan.commandes,
			lignesLues: bilan.lignes,
			clientsLus: bilan.clients,
			resultat: bilan.resultat,
			message: bilan.message?.slice(0, 500) ?? null
		})
		.where(eq(lecture.id, bilan.lecture_id));
	return bilan;
}

/** Copie de lecture d'un jour : commandes, lignes présentes, clients. */
export async function commandesDuJour(
	ex: Executant,
	jour: string,
	nomSource = sourceEnService().nom
) {
	if (!estJour(jour)) throw new RegleNonRespectee('jour AAAA-MM-JJ attendu');
	const commandes = await ex
		.select()
		.from(commandeLue)
		.where(and(eq(commandeLue.source, nomSource), eq(commandeLue.jour, jour)))
		.orderBy(asc(commandeLue.ref));
	const lignes = commandes.length
		? await ex
				.select()
				.from(ligneLue)
				.where(
					and(
						inArray(
							ligneLue.commandeId,
							commandes.map((c) => c.id)
						),
						eq(ligneLue.presente, true)
					)
				)
				.orderBy(asc(ligneLue.ref))
		: [];
	const refs = [...new Set(commandes.map((c) => c.clientRef))];
	const clients = refs.length
		? await ex
				.select()
				.from(clientLu)
				.where(and(eq(clientLu.source, nomSource), inArray(clientLu.ref, refs)))
		: [];
	return { commandes, lignes, clients };
}
