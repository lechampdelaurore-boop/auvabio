// Secteurs et fermes (F01-R06, R08, R09 ; E-22, E-29 ; D-054).
import { asc, inArray, sql } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { ferme, secteur, ETATS_FERME } from '../base/schema';
import { fermesVisibles, type Droits } from '../comptes/droits';
import { fiche, texteOuRien } from './fiche';

export type EtatFerme = (typeof ETATS_FERME)[number];

export interface DonneesFerme {
	nom: string;
	nomCourt: string;
	secteurId?: string | null;
	nomMasqueClients?: boolean;
	refZandoly?: string | null;
	refSocleo?: string | null;
	refOtf?: string | null;
	minimumLivraisonColis?: number | null;
}

const fichesFermes = fiche(ferme, {
	type: 'ferme',
	libelle: 'ferme',
	doublons: {
		ferme_nom_court: 'nom court déjà pris par une autre ferme',
		ferme_ref_zandoly: 'référence Zandoly déjà utilisée par une autre ferme',
		ferme_ref_socleo: 'référence Socleo déjà utilisée par une autre ferme',
		ferme_ref_otf: 'référence OTF déjà utilisée par une autre ferme'
	},
	existant: async (ex, contrainte, valeurs) => {
		if (contrainte !== 'ferme_nom_court' || typeof valeurs.nomCourt !== 'string') return undefined;
		const [f] = await ex
			.select({ id: ferme.id, nom: ferme.nom, nomCourt: ferme.nomCourt })
			.from(ferme)
			.where(sql`lower(${ferme.nomCourt}) = lower(${valeurs.nomCourt})`);
		return f;
	},
	pourHistorique: (f) => ({
		nom: f.nom,
		nom_court: f.nomCourt,
		etat: f.etat,
		secteur_id: f.secteurId,
		nom_masque_clients: f.nomMasqueClients,
		ref_zandoly: f.refZandoly,
		ref_socleo: f.refSocleo,
		ref_otf: f.refOtf,
		minimum_livraison_colis: f.minimumLivraisonColis
	})
});

const fichesSecteurs = fiche(secteur, {
	type: 'secteur',
	libelle: 'secteur',
	doublons: { secteur_nom: 'un secteur porte déjà ce nom' },
	pourHistorique: (s) => ({ nom: s.nom, actif: s.actif })
});

const nettoyer = (d: Partial<DonneesFerme>) => ({
	nom: d.nom?.trim(),
	nomCourt: d.nomCourt?.trim(),
	secteurId: d.secteurId,
	nomMasqueClients: d.nomMasqueClients,
	refZandoly: texteOuRien(d.refZandoly),
	refSocleo: texteOuRien(d.refSocleo),
	refOtf: texteOuRien(d.refOtf),
	minimumLivraisonColis: d.minimumLivraisonColis
});

export const creerFerme = (ex: Executant, contexte: ContexteEcriture, donnees: DonneesFerme) =>
	fichesFermes.creer(ex, contexte, nettoyer(donnees));

/** Modifie une ferme si elle n'a pas changé depuis la version lue (M-02) ; trace avant et après. */
export const modifierFerme = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changements: Partial<DonneesFerme> & { etat?: EtatFerme }
) =>
	fichesFermes.modifier(
		ex,
		contexte,
		id,
		versionAttendue,
		{ ...nettoyer(changements), etat: changements.etat },
		{ action: changements.etat === 'sortie' ? 'archivage' : 'modification' }
	);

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

export const lireFerme = (ex: Executant, id: string) => fichesFermes.lire(ex, id);

export const creerSecteur = (ex: Executant, contexte: ContexteEcriture, nom: string) =>
	fichesSecteurs.creer(ex, contexte, { nom: nom.trim() });

export const modifierSecteur = (
	ex: Executant,
	contexte: ContexteEcriture,
	id: string,
	versionAttendue: number,
	changements: { nom?: string; actif?: boolean }
) =>
	fichesSecteurs.modifier(ex, contexte, id, versionAttendue, {
		nom: changements.nom?.trim(),
		actif: changements.actif
	});

export const listerSecteurs = (ex: Executant) =>
	ex.select().from(secteur).orderBy(asc(secteur.nom));
