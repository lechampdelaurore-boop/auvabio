// Justificatif de perte pour la ferme (E-28 ; D-062) : pré-rempli depuis la perte, relu par la coordination,
// puis envoyé dans l'espace de la ferme. L'envoi est de niveau 4 : jamais par un assistant (F25-R27).
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import {
	auteurId,
	ConflitDeVersion,
	Doublon,
	Introuvable,
	RegleNonRespectee
} from '../base/objets';
import {
	chargePerte,
	ferme,
	justificatifPerte,
	ligneRequete,
	lot,
	mouvementStock,
	photo,
	produit,
	ETATS_JUSTIFICATIF
} from '../base/schema';
import { aLeRole, fermesVisibles, type Droits } from '../comptes/droits';
import { SEUIL_JOURS, texteDeLaCharge } from '../../metier/regle-15-jours';

const kilos = (grammes: number) =>
	`${(grammes / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 3 })} kg`;
const moment = (instant: Date) =>
	new Intl.DateTimeFormat('fr-FR', {
		timeZone: 'Europe/Paris',
		dateStyle: 'short',
		timeStyle: 'short'
	})
		.format(instant)
		.replace(' ', ' à ');

const jourLisible = (jour: string) =>
	new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

/** Texte pré-rempli, à relire : lot, produit, attendu, compté, perte en colis et en kilos, constat, photos. */
async function texteDuJustificatif(ex: Executant, mouvementId: string) {
	const [m] = await ex
		.select({
			mouvement: mouvementStock,
			numero: lot.numero,
			lotId: lot.id,
			fermeId: lot.fermeId,
			ferme: ferme.nom,
			produit: produit.libelle,
			poidsColis: produit.poidsColisGrammes,
			theorique: ligneRequete.theorique,
			compte: ligneRequete.quantite,
			nonTrouve: ligneRequete.nonTrouve,
			charge: chargePerte
		})
		.from(mouvementStock)
		.innerJoin(lot, eq(lot.id, mouvementStock.lotId))
		.innerJoin(ferme, eq(ferme.id, lot.fermeId))
		.innerJoin(produit, eq(produit.id, lot.produitId))
		.leftJoin(ligneRequete, eq(ligneRequete.id, mouvementStock.ligneRequeteId))
		.leftJoin(chargePerte, eq(chargePerte.mouvementId, mouvementStock.id))
		.where(eq(mouvementStock.id, mouvementId));
	if (!m) throw new Introuvable('mouvement');
	if (m.mouvement.type !== 'perte') {
		throw new RegleNonRespectee('un justificatif se prépare seulement pour une perte');
	}
	const perte = -m.mouvement.quantite;
	let attendu: number;
	let compte: number;
	if (m.theorique !== null) {
		attendu = m.theorique;
		compte = m.nonTrouve ? 0 : (m.compte ?? 0);
	} else {
		// Perte saisie directement : le niveau juste avant elle.
		const [{ avant }] = await ex
			.select({ avant: sql<number>`coalesce(sum(${mouvementStock.quantite}), 0)::int` })
			.from(mouvementStock)
			.where(
				and(
					eq(mouvementStock.lotId, m.lotId),
					sql`(${mouvementStock.prendEffetLe}, ${mouvementStock.numero}) < (${m.mouvement.prendEffetLe.toISOString()}::timestamptz, ${m.mouvement.numero})`
				)
			);
		attendu = avant;
		compte = avant - perte;
	}
	const [{ photos }] = m.mouvement.ligneRequeteId
		? await ex
				.select({ photos: sql<number>`count(*)::int` })
				.from(photo)
				.where(eq(photo.ligneRequeteId, m.mouvement.ligneRequeteId))
		: [{ photos: 0 }];
	const lignes = [
		'Justificatif de perte',
		`Lot : ${m.numero}, ${m.produit}, ${m.ferme}.`,
		`Attendu : ${attendu} colis ; compté : ${compte} colis.`,
		`Perte : ${perte} colis${m.poidsColis ? `, soit ${kilos(perte * m.poidsColis)}` : ''}.`,
		`Constat : ${m.mouvement.motif ?? 'non précisé'} (${m.mouvement.ligneRequeteId ? 'relevé' : 'constat'} du ${moment(m.mouvement.prendEffetLe)}).`,
		photos > 0
			? `Photo${photos > 1 ? 's' : ''} jointe${photos > 1 ? 's' : ''} : ${photos}.`
			: 'Aucune photo.',
		// Règle des 15 jours (D-081) : la charge confirmée par la coordination, pas seulement la proposition.
		...(m.charge
			? [
					`Lot entré le ${jourLisible(m.charge.entreLe)}, ${m.charge.ageJours} jour${m.charge.ageJours > 1 ? 's' : ''} avant la perte (${
						m.charge.ageJours >= SEUIL_JOURS
							? `${SEUIL_JOURS} jours ou plus`
							: `moins de ${SEUIL_JOURS} jours`
					}) : ${texteDeLaCharge(m.charge.retenue, m.charge.recuperableJusquAu)}.`
				]
			: [])
	];
	return { texte: lignes.join('\n'), lotId: m.lotId, fermeId: m.fermeId };
}

export async function preparerJustificatif(
	ex: Executant,
	contexte: ContexteEcriture,
	mouvementId: string
) {
	return ex.transaction(async (tx) => {
		const [deja] = await tx
			.select()
			.from(justificatifPerte)
			.where(eq(justificatifPerte.mouvementId, mouvementId));
		if (deja) throw new Doublon('un justificatif existe déjà pour cette perte', deja);
		const { texte, lotId, fermeId } = await texteDuJustificatif(tx, mouvementId);
		const par = auteurId(contexte);
		const [cree] = await tx
			.insert(justificatifPerte)
			.values({ mouvementId, lotId, fermeId, texte, creePar: par, modifiePar: par })
			.returning();
		await tracer(tx, contexte, {
			objetType: 'justificatif_perte',
			objetId: cree.id,
			action: 'creation',
			apres: { mouvement_id: mouvementId, lot_id: lotId, ferme_id: fermeId, etat: cree.etat }
		});
		return cree;
	});
}

async function changer(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changement: (
		j: typeof justificatifPerte.$inferSelect
	) => Partial<typeof justificatifPerte.$inferInsert>,
	instant: Date
) {
	return ex.transaction(async (tx) => {
		const [j] = await tx
			.select()
			.from(justificatifPerte)
			.where(eq(justificatifPerte.id, id))
			.for('update');
		if (!j) throw new Introuvable('justificatif');
		if (j.version !== versionAttendue) throw new ConflitDeVersion(j);
		if (j.etat === 'envoye') throw new RegleNonRespectee('un justificatif envoyé ne change plus');
		const valeurs = changement(j);
		const [apres] = await tx
			.update(justificatifPerte)
			.set({
				...valeurs,
				modifieLe: instant,
				modifiePar: auteurId(contexte),
				version: j.version + 1
			})
			.where(eq(justificatifPerte.id, id))
			.returning();
		await tracer(tx, contexte, {
			objetType: 'justificatif_perte',
			objetId: id,
			action: apres.etat === 'envoye' ? 'validation' : 'modification',
			avant: { etat: j.etat, ...(valeurs.texte !== undefined ? { texte: j.texte } : {}) },
			apres: { etat: apres.etat, ...(valeurs.texte !== undefined ? { texte: apres.texte } : {}) }
		});
		return apres;
	});
}

/** Corrige le texte : le justificatif redevient un brouillon, à relire. */
export const modifierJustificatif = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	version: number,
	texte: string,
	instant = new Date()
) => {
	const propre = texte.trim();
	if (!propre) throw new RegleNonRespectee('le texte du justificatif ne peut pas être vide');
	return changer(ex, contexte, id, version, () => ({ texte: propre, etat: 'brouillon' }), instant);
};

export const relireJustificatif = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	version: number,
	instant = new Date()
) =>
	changer(
		ex,
		contexte,
		id,
		version,
		() => ({ etat: 'relu', reluPar: auteurId(contexte), reluLe: instant }),
		instant
	);

/** Envoi à la ferme : il paraît dans son espace. Seulement après relecture. */
export const envoyerJustificatif = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	version: number,
	instant = new Date()
) =>
	changer(
		ex,
		contexte,
		id,
		version,
		(j) => {
			if (j.etat !== 'relu')
				throw new RegleNonRespectee('relisez le justificatif avant de l’envoyer');
			return { etat: 'envoye', envoyePar: auteurId(contexte), envoyeLe: instant };
		},
		instant
	);

/** Justificatifs visibles : tous pour la coordination, le bureau et l'administration ; une ferme, ses envoyés. */
export async function listerJustificatifs(
	ex: Executant,
	droits: Droits,
	filtre: { lotId?: string; etat?: (typeof ETATS_JUSTIFICATIF)[number] } = {}
) {
	const commun = aLeRole(droits, 'coordination', 'bureau', 'administration');
	const visibles = fermesVisibles(droits);
	if (!commun && (visibles === 'toutes' || visibles.length === 0)) return [];
	return ex
		.select({
			justificatif: justificatifPerte,
			numero: lot.numero,
			ferme: ferme.nomCourt
		})
		.from(justificatifPerte)
		.innerJoin(lot, eq(lot.id, justificatifPerte.lotId))
		.innerJoin(ferme, eq(ferme.id, justificatifPerte.fermeId))
		.where(
			and(
				commun
					? undefined
					: and(
							eq(justificatifPerte.etat, 'envoye'),
							inArray(justificatifPerte.fermeId, visibles as string[])
						),
				filtre.lotId ? eq(justificatifPerte.lotId, filtre.lotId) : undefined,
				filtre.etat ? eq(justificatifPerte.etat, filtre.etat) : undefined
			)
		)
		.orderBy(desc(justificatifPerte.creeLe))
		.then((lignes) => lignes.map((l) => ({ ...l.justificatif, numero: l.numero, ferme: l.ferme })));
}
