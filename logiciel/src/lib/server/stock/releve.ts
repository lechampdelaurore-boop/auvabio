// Relevé de stock en requête (lot 3.2 ; F12-R18, D-035, E-25, E-28, E-30 ; D-061).
// Le bâtiment compte, lot par lot ; rien ne change avant la validation. Une ligne validée **recale** le lot à
// l'heure de la saisie (D-035), ou enregistre l'écart en perte si la personne qui contrôle le décide.
// Une ligne « nouveau:<produit>[:<ferme>] » est un lot non prévu : il n'entre au stock qu'une fois sa ferme choisie.
import { eq, inArray } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { RegleNonRespectee } from '../base/objets';
import { ferme, lot, produit } from '../base/schema';
import { enregistrerTypeRequete, type LigneATraiter } from '../requetes/types';
import { creerLot, enregistrerMouvement, niveauDuLot } from './stock';

export const RELEVE_STOCK = 'releve_stock';
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const NOUVEAU = new RegExp(`^nouveau:(${UUID})(?::(${UUID}))?$`, 'i');
const NUMERO = /^L-\d{2}-\d{5,}$/i;

type Cible =
	| { genre: 'lot'; numero: string }
	| { genre: 'nouveau'; produitId: string; fermeId: string | null };

export function lireCible(cible: string): Cible {
	const c = cible.trim();
	if (NUMERO.test(c)) return { genre: 'lot', numero: c.toUpperCase() };
	const m = NOUVEAU.exec(c);
	if (m)
		return {
			genre: 'nouveau',
			produitId: m[1].toLowerCase(),
			fermeId: m[2]?.toLowerCase() ?? null
		};
	throw new RegleNonRespectee(
		`« ${c.slice(0, 40)} » : un numéro de lot (L-26-00001) ou un lot non prévu (nouveau:<produit>) est attendu`
	);
}

async function lotParNumero(ex: Executant, numero: string) {
	const [l] = await ex.select().from(lot).where(eq(lot.numero, numero));
	if (!l) throw new RegleNonRespectee(`le lot ${numero} n’existe pas`);
	return l;
}

async function verifierFerme(ex: Executant, fermeId: string) {
	const [f] = await ex.select().from(ferme).where(eq(ferme.id, fermeId));
	if (!f) throw new RegleNonRespectee('ferme inconnue');
	if (f.etat === 'sortie')
		throw new RegleNonRespectee(`la ${f.nom} est sortie : aucun lot ne peut entrer`);
}

/** Lit le complément d'une ligne : ferme choisie, écart en perte et son motif. */
function lireComplement(c: Record<string, unknown> | null) {
	return {
		fermeId: typeof c?.ferme_id === 'string' ? c.ferme_id : null,
		enPerte: c?.en_perte === true,
		motif: typeof c?.motif === 'string' && c.motif.trim() ? c.motif.trim() : null
	};
}

enregistrerTypeRequete({
	code: RELEVE_STOCK,
	libelle: 'Relevé de stock',
	reglageParDefaut: {
		saisissent: ['batiment', 'coordination'],
		controlent: ['coordination'],
		seuilEcart: 0,
		delaiAlerteHeures: 24
	},
	async verifierCible(ex, cible) {
		const c = lireCible(cible);
		if (c.genre === 'lot') {
			await lotParNumero(ex, c.numero);
			return;
		}
		const [p] = await ex.select().from(produit).where(eq(produit.id, c.produitId));
		if (!p) throw new RegleNonRespectee('produit inconnu pour le lot non prévu');
		if (c.fermeId) await verifierFerme(ex, c.fermeId);
	},
	async theorique(ex, cible, a) {
		const c = lireCible(cible);
		// Un lot non prévu n'a pas de valeur officielle : il se valide seul, jamais « en un geste ».
		if (c.genre === 'nouveau') return null;
		return niveauDuLot(ex, (await lotParNumero(ex, c.numero)).id, a);
	},
	async appliquer(ex, contexte, ligne, saisieLe, requete) {
		const c = lireCible(ligne.cible);
		const compte = ligne.nonTrouve ? 0 : (ligne.quantite ?? 0);
		const complement = lireComplement(ligne.complement);
		if (c.genre === 'nouveau') {
			const fermeId = complement.fermeId ?? c.fermeId;
			if (!fermeId) {
				throw new RegleNonRespectee(
					`ligne ${ligne.cible} : choisissez la ferme du lot non prévu avant de valider son entrée`
				);
			}
			if (compte <= 0) throw new RegleNonRespectee('un lot non prévu entre avec au moins un colis');
			await creerLot(
				ex,
				contexte,
				{
					produitId: c.produitId,
					fermeId,
					quantite: compte,
					poidsGrammes: ligne.poidsGrammes ?? undefined,
					origine: 'trouve_au_releve',
					zoneId: requete.zoneId ?? undefined,
					prendEffetLe: saisieLe,
					ligneRequeteId: ligne.id,
					commentaire: complement.motif ?? undefined
				},
				saisieLe
			);
			return;
		}
		const l = await lotParNumero(ex, c.numero);
		const ecart = compte - (await niveauDuLot(ex, l.id, saisieLe));
		if (ecart === 0) return;
		if (complement.enPerte && ecart > 0) {
			throw new RegleNonRespectee('un écart positif ne peut pas être une perte');
		}
		await enregistrerMouvement(
			ex,
			contexte,
			{
				lotId: l.id,
				type: complement.enPerte ? 'perte' : 'recalage',
				quantite: ecart,
				prendEffetLe: saisieLe,
				motif: complement.enPerte
					? (complement.motif ?? 'perte constatée au relevé')
					: (complement.motif ?? 'recalage par relevé'),
				ligneRequeteId: ligne.id
			},
			// Daté de la saisie, déjà vérifiée à son arrivée (jamais dans le futur).
			saisieLe
		);
	},
	async decrireCibles(ex, cibles) {
		const lues = cibles.map((cible) => {
			try {
				return { cible, c: lireCible(cible) };
			} catch {
				return { cible, c: null };
			}
		});
		const numeros = lues.flatMap((x) => (x.c?.genre === 'lot' ? [x.c.numero] : []));
		const produits = lues.flatMap((x) => (x.c?.genre === 'nouveau' ? [x.c.produitId] : []));
		const fermes = lues.flatMap((x) =>
			x.c?.genre === 'nouveau' && x.c.fermeId ? [x.c.fermeId] : []
		);
		const lots = numeros.length
			? await ex
					.select({ numero: lot.numero, produit: produit.libelle, ferme: ferme.nomCourt })
					.from(lot)
					.innerJoin(produit, eq(produit.id, lot.produitId))
					.innerJoin(ferme, eq(ferme.id, lot.fermeId))
					.where(inArray(lot.numero, numeros))
			: [];
		const nomsProduits = produits.length
			? await ex
					.select({ id: produit.id, libelle: produit.libelle })
					.from(produit)
					.where(inArray(produit.id, produits))
			: [];
		const nomsFermes = fermes.length
			? await ex
					.select({ id: ferme.id, nom: ferme.nomCourt })
					.from(ferme)
					.where(inArray(ferme.id, fermes))
			: [];
		const resultat = new Map<string, string>();
		for (const { cible, c } of lues) {
			if (c?.genre === 'lot') {
				const l = lots.find((x) => x.numero === c.numero);
				resultat.set(cible, l ? `${l.numero} · ${l.produit} · ${l.ferme}` : c.numero);
			} else if (c?.genre === 'nouveau') {
				const p = nomsProduits.find((x) => x.id === c.produitId)?.libelle ?? 'produit inconnu';
				const f = c.fermeId ? nomsFermes.find((x) => x.id === c.fermeId)?.nom : null;
				resultat.set(cible, `Lot non prévu · ${p} · ${f ?? 'ferme à identifier'}`);
			}
		}
		return resultat;
	},
	async verifierComplement(ex, ligne: LigneATraiter, complement) {
		const c = lireCible(ligne.cible);
		const lu = lireComplement(complement);
		const inconnues = Object.keys(complement).filter(
			(k) => !['ferme_id', 'en_perte', 'motif'].includes(k)
		);
		if (inconnues.length)
			throw new RegleNonRespectee(`précision inconnue : ${inconnues.join(', ')}`);
		if (lu.motif && lu.motif.length > 500)
			throw new RegleNonRespectee('motif trop long (500 caractères)');
		if (c.genre === 'nouveau') {
			if (lu.enPerte) throw new RegleNonRespectee('un lot non prévu ne se valide pas en perte');
			if (lu.fermeId) await verifierFerme(ex, lu.fermeId);
		} else if (lu.fermeId) {
			throw new RegleNonRespectee('la ferme d’un lot existant ne se change pas au relevé');
		}
		return {
			...(lu.fermeId ? { ferme_id: lu.fermeId } : {}),
			...(lu.enPerte ? { en_perte: true } : {}),
			...(lu.motif ? { motif: lu.motif } : {})
		};
	}
});
