// Alertes (F24-R01, R02 ; D-067) : chacune a un rôle destinataire et un suppléant ; le suppléant la voit aussi
// quand elle reste ouverte au-delà du délai de remontée. Elle se règle à la source : l'action qui traite la
// cause la ferme (par exemple réactiver ou révoquer l'assistant suspendu) ; la classer sans agir exige un motif.
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { ConflitDeVersion, Introuvable, RegleNonRespectee } from '../base/objets';
import { lireReglage } from '../base/reglages';
import { alerte, ETATS_ALERTE } from '../base/schema';
import type { Droits } from './droits';
import { Refus } from './erreurs';

type Alerte = typeof alerte.$inferSelect;

/** Délai après lequel une alerte encore ouverte remonte au suppléant (réglage « alertes.delai_remontee_heures »). */
export const DELAI_REMONTEE_HEURES = 4;

async function delaiRemontee(ex: Executant, instant: Date) {
	const v = await lireReglage(ex, 'alertes.delai_remontee_heures', instant);
	return typeof v === 'number' && v > 0 ? v : DELAI_REMONTEE_HEURES;
}

/** Une personne voit une alerte si elle en a le rôle destinataire, ou le rôle suppléant une fois remontée. */
function visible(a: Alerte, droits: Droits, limite: Date) {
	if (a.destinataire === 'ferme' && droits.roles.includes('ferme')) {
		// Une alerte destinée aux fermes ne se montre qu'à la ferme qu'elle concerne (D-108).
		if (a.fermeId && droits.fermes.includes(a.fermeId)) return true;
	} else if (droits.roles.includes(a.destinataire)) return true;
	if (!a.suppleant || !droits.roles.includes(a.suppleant)) return false;
	return a.etat !== 'ouverte' || a.creeeLe <= limite;
}

export async function listerAlertes(
	ex: Executant,
	droits: Droits,
	filtre: { etat?: (typeof ETATS_ALERTE)[number] },
	instant: Date
) {
	const limite = new Date(instant.getTime() - (await delaiRemontee(ex, instant)) * 3_600_000);
	const lignes = await ex
		.select()
		.from(alerte)
		.where(
			and(
				filtre.etat ? eq(alerte.etat, filtre.etat) : undefined,
				or(inArray(alerte.destinataire, droits.roles), inArray(alerte.suppleant, droits.roles))
			)
		)
		.orderBy(desc(alerte.creeeLe))
		.limit(500);
	return lignes
		.filter((a) => visible(a, droits, limite))
		.map((a) => ({
			...a,
			remontee: a.etat === 'ouverte' && a.creeeLe <= limite && !!a.suppleant
		}));
}

/** Ferme les alertes ouvertes d'un objet, réglées à la source par l'action d'une personne (F24-R02). */
export async function fermerAlertesDe(
	ex: Executant,
	contexte: ContexteEcriture,
	objet: { type: string; id: string },
	motif: string,
	par: string,
	instant: Date
) {
	const fermees = await ex
		.update(alerte)
		.set({
			etat: 'traitee',
			fermeeLe: instant,
			fermeePar: par,
			motif,
			version: sql`${alerte.version} + 1`
		})
		.where(
			and(
				eq(alerte.objetType, objet.type),
				eq(alerte.objetId, objet.id),
				eq(alerte.etat, 'ouverte')
			)
		)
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

/** Classer une alerte sans agir sur sa cause : seulement avec un motif (F24-R02). */
export async function classerAlerte(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	demande: { id: string; version: number; motif: string },
	instant: Date
) {
	const motif = demande.motif.trim();
	if (!motif) throw new RegleNonRespectee('un motif est obligatoire pour classer sans agir');
	const [a] = await ex.select().from(alerte).where(eq(alerte.id, demande.id)).for('update');
	if (!a) throw new Introuvable('alerte');
	const limite = new Date(instant.getTime() - (await delaiRemontee(ex, instant)) * 3_600_000);
	if (!visible(a, droits, limite)) throw new Refus('alerte destinée à un autre rôle');
	if (a.version !== demande.version) throw new ConflitDeVersion(a);
	if (a.etat !== 'ouverte') throw new RegleNonRespectee('alerte déjà fermée');
	const [apres] = await ex
		.update(alerte)
		.set({
			etat: 'classee',
			fermeeLe: instant,
			fermeePar: droits.utilisateurId,
			motif,
			version: a.version + 1
		})
		.where(eq(alerte.id, a.id))
		.returning();
	await tracer(ex, contexte, {
		objetType: 'alerte',
		objetId: a.id,
		action: 'modification',
		avant: { etat: 'ouverte' },
		apres: { etat: 'classee', motif }
	});
	return apres;
}
