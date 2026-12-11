// Alertes d'âge des lots de courte durée, J+12 et J+15 (règle des 15 jours : F12-R06, F24 ; D-085, D-108).
// Calculées au plus une fois par heure, à l'occasion d'une demande au serveur, comme les dates de vente (F03-R02) :
// rien à installer ni à payer (D-047). Chaque alerte va à la coordination (suppléant : le bureau) et à la ferme du
// lot, qui seule la voit. Elle se ferme seule quand le lot est vide, et l'alerte J+12 quand vient l'alerte J+15.
import { and, eq, inArray, lte, sql } from 'drizzle-orm';
import { jourDeParis, ajouterJours } from '../../metier/jours';
import {
	ageDuLot,
	SEUIL_ALERTE_JOURS,
	seuilAtteint,
	texteAlerteAge,
	type SeuilAge
} from '../../metier/regle-15-jours';
import type { Executant } from '../base/connexion';
import { SYSTEME, type ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { alerte, ferme, lot, produit } from '../base/schema';
import { niveaux } from './stock';

const TYPES: Record<SeuilAge, string> = { j12: 'lot_j12', j15: 'lot_j15' };
const TYPES_AGE = Object.values(TYPES);

export interface BilanAge {
	jour: string;
	creees: number;
	fermees: number;
}

async function fermer(
	ex: Executant,
	contexte: ContexteEcriture,
	condition: ReturnType<typeof and>,
	motif: string,
	instant: Date
) {
	const fermees = await ex
		.update(alerte)
		.set({ etat: 'traitee', fermeeLe: instant, motif, version: sql`${alerte.version} + 1` })
		.where(and(condition, eq(alerte.etat, 'ouverte')))
		.returning({ id: alerte.id });
	for (const f of fermees) {
		await tracer(ex, contexte, {
			objetType: 'alerte',
			objetId: f.id,
			action: 'modification',
			avant: { etat: 'ouverte' },
			apres: { etat: 'traitee', motif }
		});
	}
	return fermees.length;
}

/** Crée les alertes d'âge qui manquent et ferme celles qui n'ont plus lieu d'être. Sans doublon (index unique). */
export async function alerterAgeDesLots(
	ex: Executant,
	instant = new Date(),
	contexte: ContexteEcriture = SYSTEME
): Promise<BilanAge> {
	const jour = jourDeParis(instant);
	let creees = 0;
	let fermees = 0;

	// 1. Lots de courte durée entrés depuis 12 jours ou plus.
	const vieux = await ex
		.select({
			id: lot.id,
			numero: lot.numero,
			typeStock: lot.typeStock,
			entreLe: lot.entreLe,
			fermeId: lot.fermeId,
			ferme: ferme.nomCourt,
			produit: produit.libelle
		})
		.from(lot)
		.innerJoin(produit, eq(produit.id, lot.produitId))
		.innerJoin(ferme, eq(ferme.id, lot.fermeId))
		.where(
			and(
				eq(lot.typeStock, 'courte_duree'),
				lte(lot.entreLe, ajouterJours(jour, -SEUIL_ALERTE_JOURS))
			)
		);
	const niveauDe = await niveaux(
		ex,
		vieux.map((l) => l.id),
		instant
	);
	for (const l of vieux) {
		const colis = niveauDe.get(l.id) ?? 0;
		const ageJours = ageDuLot(l.typeStock, l.entreLe, jour);
		const seuil = seuilAtteint(ageJours);
		if (colis <= 0 || !seuil || ageJours === null) continue;
		const message = texteAlerteAge(seuil, { ...l, ageJours, colis });
		const details = { lot: l.numero, entre_le: l.entreLe, age_jours: ageJours, colis, jour };
		const ajoutees = await ex
			.insert(alerte)
			.values([
				{
					type: TYPES[seuil],
					message,
					objetType: 'lot',
					objetId: l.id,
					details,
					destinataire: 'coordination',
					suppleant: 'bureau',
					creeeLe: instant
				},
				{
					type: TYPES[seuil],
					message,
					objetType: 'lot',
					objetId: l.id,
					details,
					destinataire: 'ferme',
					fermeId: l.fermeId,
					creeeLe: instant
				}
			])
			.onConflictDoNothing()
			.returning({ id: alerte.id });
		creees += ajoutees.length;
		if (seuil === 'j15') {
			fermees += await fermer(
				ex,
				contexte,
				and(eq(alerte.objetId, l.id), eq(alerte.type, TYPES.j12)),
				'remplacée par l’alerte J+15',
				instant
			);
		}
	}

	// 2. Les alertes encore ouvertes d'un lot vidé (vendu, sorti, rendu) se ferment seules.
	const ouvertes = await ex
		.selectDistinct({ lotId: alerte.objetId })
		.from(alerte)
		.where(and(inArray(alerte.type, TYPES_AGE), eq(alerte.etat, 'ouverte')));
	const restant = await niveaux(
		ex,
		ouvertes.map((o) => o.lotId),
		instant
	);
	const vides = ouvertes.map((o) => o.lotId).filter((id) => (restant.get(id) ?? 0) <= 0);
	if (vides.length > 0) {
		fermees += await fermer(
			ex,
			contexte,
			and(inArray(alerte.objetId, vides), inArray(alerte.type, TYPES_AGE)),
			'lot vide',
			instant
		);
	}
	return { jour, creees, fermees };
}

// Au plus une fois par heure, sans faire attendre la demande (même principe que planification.ts).
const UNE_HEURE = 3_600_000;
let derniere = 0;
let enCours: Promise<unknown> | null = null;

export function alerterSiBesoin(
	ex: Executant,
	instant = new Date(),
	journal: (e: unknown) => void = console.error
) {
	if (enCours || instant.getTime() - derniere < UNE_HEURE) return enCours;
	derniere = instant.getTime();
	enCours = alerterAgeDesLots(ex, instant)
		.catch((e: unknown) => {
			// Un échec n'empêche pas la demande ; on réessaiera dans dix minutes.
			derniere = instant.getTime() - UNE_HEURE + 600_000;
			journal(e);
		})
		.finally(() => {
			enCours = null;
		});
	return enCours;
}
