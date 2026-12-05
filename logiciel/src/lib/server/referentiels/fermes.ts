// Secteurs et fermes (F01-R06, R08, R09 ; E-22, E-29 ; D-054).
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import {
	auteurId,
	differences,
	Doublon,
	erreurBase,
	exigerVersion,
	Introuvable
} from '../base/objets';
import { ferme, secteur, ETATS_FERME } from '../base/schema';
import { fermesVisibles, type Droits } from '../comptes/droits';

export type EtatFerme = (typeof ETATS_FERME)[number];

export interface DonneesFerme {
	nom: string;
	nomCourt: string;
	secteurId?: string | null;
	nomMasqueClients?: boolean;
	refZandoly?: string | null;
	refSocleo?: string | null;
	refOtf?: string | null;
}

const MESSAGES_DOUBLON: Record<string, string> = {
	ferme_nom_court: 'nom court déjà pris par une autre ferme',
	ferme_ref_zandoly: 'référence Zandoly déjà utilisée par une autre ferme',
	ferme_ref_socleo: 'référence Socleo déjà utilisée par une autre ferme',
	ferme_ref_otf: 'référence OTF déjà utilisée par une autre ferme',
	secteur_nom: 'un secteur porte déjà ce nom'
};

/** Exécute une écriture et traduit un doublon de la base en refus clair, avec la fiche existante si on la trouve. */
async function sansDoublon<T>(
	ex: Executant,
	ecrire: (tx: Executant) => Promise<T>,
	nomCourt?: string
): Promise<T> {
	try {
		// Point de reprise : un doublon n'annule pas la transaction qui englobe l'écriture.
		return await ex.transaction((tx) => ecrire(tx));
	} catch (e) {
		const { code, contrainte } = erreurBase(e);
		if (code === '23505' && contrainte && MESSAGES_DOUBLON[contrainte]) {
			const [existant] =
				contrainte === 'ferme_nom_court' && nomCourt
					? await ex
							.select({ id: ferme.id, nom: ferme.nom, nomCourt: ferme.nomCourt })
							.from(ferme)
							.where(sql`lower(${ferme.nomCourt}) = lower(${nomCourt})`)
					: [];
			throw new Doublon(MESSAGES_DOUBLON[contrainte], existant);
		}
		throw e;
	}
}

const pourHistorique = (f: typeof ferme.$inferSelect) => ({
	nom: f.nom,
	nom_court: f.nomCourt,
	etat: f.etat,
	secteur_id: f.secteurId,
	nom_masque_clients: f.nomMasqueClients,
	ref_zandoly: f.refZandoly,
	ref_socleo: f.refSocleo,
	ref_otf: f.refOtf
});

const nettoyer = (d: Partial<DonneesFerme>) => ({
	...(d.nom !== undefined ? { nom: d.nom.trim() } : {}),
	...(d.nomCourt !== undefined ? { nomCourt: d.nomCourt.trim() } : {}),
	...(d.secteurId !== undefined ? { secteurId: d.secteurId } : {}),
	...(d.nomMasqueClients !== undefined ? { nomMasqueClients: d.nomMasqueClients } : {}),
	...(d.refZandoly !== undefined ? { refZandoly: d.refZandoly?.trim() || null } : {}),
	...(d.refSocleo !== undefined ? { refSocleo: d.refSocleo?.trim() || null } : {}),
	...(d.refOtf !== undefined ? { refOtf: d.refOtf?.trim() || null } : {})
});

export async function creerFerme(ex: Executant, contexte: ContexteEcriture, donnees: DonneesFerme) {
	return sansDoublon(
		ex,
		async (tx) => {
			const par = auteurId(contexte);
			const [cree] = await tx
				.insert(ferme)
				.values({
					...nettoyer(donnees),
					nom: donnees.nom.trim(),
					nomCourt: donnees.nomCourt.trim(),
					creePar: par,
					modifiePar: par
				})
				.returning();
			await tracer(tx, contexte, {
				objetType: 'ferme',
				objetId: cree.id,
				action: 'creation',
				apres: pourHistorique(cree)
			});
			return cree;
		},
		donnees.nomCourt
	);
}

/** Modifie une ferme si elle n'a pas changé depuis la version lue (M-02) ; trace avant et après. */
export async function modifierFerme(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changements: Partial<DonneesFerme> & { etat?: EtatFerme }
) {
	return sansDoublon(
		ex,
		async (tx) => {
			const [avant] = await tx.select().from(ferme).where(eq(ferme.id, id)).for('update');
			if (!avant) throw new Introuvable('ferme');
			exigerVersion(avant, versionAttendue);
			const nouveaux = {
				...nettoyer(changements),
				...(changements.etat ? { etat: changements.etat } : {})
			};
			const { vide } = differences(avant, nouveaux);
			if (vide) return avant;
			const [apres] = await tx
				.update(ferme)
				.set({
					...nouveaux,
					modifieLe: new Date(),
					modifiePar: auteurId(contexte),
					version: avant.version + 1
				})
				.where(eq(ferme.id, id))
				.returning();
			const d = differences(pourHistorique(avant), pourHistorique(apres));
			await tracer(tx, contexte, {
				objetType: 'ferme',
				objetId: id,
				action: changements.etat === 'sortie' ? 'archivage' : 'modification',
				avant: d.anciens,
				apres: d.nouveaux
			});
			return apres;
		},
		changements.nomCourt
	);
}

/** Fermes que la personne peut voir : toutes pour les rôles communs, la sienne pour une ferme (F02-R02). */
export async function listerFermes(ex: Executant, droits: Droits) {
	const visibles = fermesVisibles(droits);
	if (visibles !== 'toutes' && visibles.length === 0) return [];
	return ex
		.select()
		.from(ferme)
		.where(visibles === 'toutes' ? undefined : inArray(ferme.id, visibles))
		.orderBy(asc(ferme.nomCourt));
}

export async function lireFerme(ex: Executant, id: string) {
	const [fiche] = await ex.select().from(ferme).where(eq(ferme.id, id));
	if (!fiche) throw new Introuvable('ferme');
	return fiche;
}

export async function creerSecteur(ex: Executant, contexte: ContexteEcriture, nom: string) {
	return sansDoublon(ex, async (tx) => {
		const par = auteurId(contexte);
		const [cree] = await tx
			.insert(secteur)
			.values({ nom: nom.trim(), creePar: par, modifiePar: par })
			.returning();
		await tracer(tx, contexte, {
			objetType: 'secteur',
			objetId: cree.id,
			action: 'creation',
			apres: { nom: cree.nom }
		});
		return cree;
	});
}

export async function modifierSecteur(
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changements: { nom?: string; actif?: boolean }
) {
	return sansDoublon(ex, async (tx) => {
		const [avant] = await tx.select().from(secteur).where(eq(secteur.id, id)).for('update');
		if (!avant) throw new Introuvable('secteur');
		exigerVersion(avant, versionAttendue);
		const nouveaux = {
			...(changements.nom ? { nom: changements.nom.trim() } : {}),
			...(changements.actif !== undefined ? { actif: changements.actif } : {})
		};
		const d = differences(avant, nouveaux);
		if (d.vide) return avant;
		const [apres] = await tx
			.update(secteur)
			.set({
				...nouveaux,
				modifieLe: new Date(),
				modifiePar: auteurId(contexte),
				version: avant.version + 1
			})
			.where(and(eq(secteur.id, id)))
			.returning();
		await tracer(tx, contexte, {
			objetType: 'secteur',
			objetId: id,
			action: 'modification',
			avant: d.anciens,
			apres: d.nouveaux
		});
		return apres;
	});
}

export const listerSecteurs = (ex: Executant) =>
	ex.select().from(secteur).orderBy(asc(secteur.nom));
