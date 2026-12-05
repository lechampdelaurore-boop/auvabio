// Import d'une liste de produits depuis un tableau CSV (F01, plan de reprise § 5, S1-08 ; D-056).
// L'import passe par les mêmes fiches que la saisie (mêmes refus, même historique) ; il ne crée ni
// produit planifiable, ni conditionnement, ni caisse : ce qui manque devient un cas à trancher.
import { CsvInvalide, lireTableau } from '../../metier/csv';
import { lireKilos, QuantiteInvalide } from '../../metier/quantites';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { Doublon, RegleNonRespectee } from '../base/objets';
import {
	listerConditionnements,
	listerDebouches,
	listerEmballages,
	listerProduitsPlanifiables,
	produits,
	refsProduit
} from './produits';
import { listerZones } from './sites';

export const COLONNES_IMPORT = {
	obligatoires: ['produit_planifiable', 'libelle', 'conditionnement'],
	facultatives: [
		'debouche',
		'unite_stock',
		'poids_colis_kg',
		'caisse',
		'zone',
		'conservation_jours',
		'ref_zandoly',
		'ref_socleo',
		'ref_otf'
	]
} as const;

export interface CasATrancher {
	ligne: number;
	libelle: string | null;
	motif: string;
	existant?: unknown;
}

export interface BilanImport {
	lignes: number;
	creations: { ligne: number; id: string; libelle: string }[];
	a_trancher: CasATrancher[];
}

const cle = (texte: string) => texte.trim().toLowerCase();

/** Index par nom, insensible à la casse ; un nom porté par deux fiches est marqué ambigu. */
function index<T>(fiches: T[], noms: (f: T) => string[]) {
	const carte = new Map<string, T | 'ambigu'>();
	for (const f of fiches) {
		for (const nom of noms(f)) {
			const k = cle(nom);
			carte.set(k, carte.has(k) && carte.get(k) !== f ? 'ambigu' : f);
		}
	}
	return carte;
}

class CasLigne extends Error {}

function trouver<T>(carte: Map<string, T | 'ambigu'>, valeur: string, quoi: string): T {
	const f = carte.get(cle(valeur));
	if (f === 'ambigu') throw new CasLigne(`${quoi} ambigu : « ${valeur} » désigne plusieurs fiches`);
	if (!f) throw new CasLigne(`${quoi} inconnu : « ${valeur} »`);
	return f;
}

/** Valeurs de la colonne « caisse » : un code (PH…), « sans caisse », ou « à préciser » (aussi quand vide, E-06). */
const SANS_CAISSE = new Set(['sans caisse', 'sans', 'aucune']);
const A_PRECISER = new Set(['à préciser', 'a preciser', 'caisse à préciser', '?']);

export async function importerProduits(
	ex: Executant,
	contexte: ContexteEcriture,
	csv: string
): Promise<BilanImport> {
	let lignes;
	try {
		lignes = lireTableau(csv, COLONNES_IMPORT);
	} catch (e) {
		if (e instanceof CsvInvalide) throw new RegleNonRespectee(`fichier illisible : ${e.message}`);
		throw e;
	}
	const [planifiables, conditionnements, debouches, emballages, zones] = await Promise.all([
		listerProduitsPlanifiables(ex),
		listerConditionnements(ex),
		listerDebouches(ex),
		listerEmballages(ex),
		listerZones(ex)
	]);
	const parPlanifiable = index(planifiables, (p) => [p.nom]);
	const parConditionnement = index(conditionnements, (c) => [c.nom]);
	const parDebouche = index(debouches, (d) => [d.code, d.nom]);
	const parEmballage = index(emballages, (e) => [e.code]);
	const parZone = index(zones, (z) => [z.nom, `${z.site} / ${z.nom}`]);

	const bilan: BilanImport = { lignes: lignes.length, creations: [], a_trancher: [] };
	for (const { numero, valeurs: v } of lignes) {
		const libelle = v.libelle ?? null;
		try {
			if (!v.produit_planifiable) throw new CasLigne('produit planifiable absent');
			if (!v.conditionnement) throw new CasLigne('conditionnement absent');
			if (!libelle) throw new CasLigne('libellé absent');
			const planifiable = trouver(parPlanifiable, v.produit_planifiable, 'produit planifiable');
			const conditionnement = trouver(parConditionnement, v.conditionnement, 'conditionnement');
			const debouche = v.debouche ? trouver(parDebouche, v.debouche, 'débouché') : null;
			const zone = v.zone ? trouver(parZone, v.zone, 'zone') : null;
			const caisse = cle(v.caisse ?? '');
			const emballage =
				caisse === '' || SANS_CAISSE.has(caisse) || A_PRECISER.has(caisse)
					? null
					: trouver(parEmballage, v.caisse!, 'type de caisse');
			const unite = cle(v.unite_stock ?? 'kg');
			if (unite !== 'kg' && unite !== 'piece' && unite !== 'pièce') {
				throw new CasLigne(`unité de stock inconnue : « ${v.unite_stock} » (kg ou pièce)`);
			}
			let poids: number | undefined;
			try {
				poids = v.poids_colis_kg ? lireKilos(v.poids_colis_kg) : undefined;
			} catch (e) {
				if (e instanceof QuantiteInvalide) throw new CasLigne(e.message);
				throw e;
			}
			const conservation = v.conservation_jours ? Number(v.conservation_jours) : undefined;
			if (conservation !== undefined && !(Number.isSafeInteger(conservation) && conservation > 0)) {
				throw new CasLigne(`durée de conservation invalide : « ${v.conservation_jours} »`);
			}
			const cree = await produits.creer(ex, contexte, {
				produitPlanifiableId: planifiable.id,
				conditionnementId: conditionnement.id,
				deboucheId: debouche?.id ?? null,
				libelle: libelle.trim(),
				uniteStock: unite === 'kg' ? 'kg' : 'piece',
				poidsColisGrammes: poids,
				emballageId: emballage?.id ?? null,
				caisseAPreciser: !emballage && !SANS_CAISSE.has(caisse),
				zoneDefautId: zone?.id ?? null,
				conservationJours: conservation,
				...refsProduit({ refZandoly: v.ref_zandoly, refSocleo: v.ref_socleo, refOtf: v.ref_otf })
			});
			bilan.creations.push({ ligne: numero, id: cree.id, libelle: cree.libelle });
		} catch (e) {
			if (e instanceof CasLigne || e instanceof RegleNonRespectee) {
				bilan.a_trancher.push({ ligne: numero, libelle, motif: e.message });
			} else if (e instanceof Doublon) {
				bilan.a_trancher.push({ ligne: numero, libelle, motif: e.message, existant: e.existant });
			} else {
				throw e;
			}
		}
	}
	return bilan;
}
