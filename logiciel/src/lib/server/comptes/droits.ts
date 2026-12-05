// Droits d'une personne, toujours calculés côté serveur à partir de ses rôles en cours (F02-R01, R02).
import { and, eq, gte, isNull, lte, or } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { attributionRole, type Role } from '../base/schema';

export interface Droits {
	utilisateurId: string;
	roles: Role[];
	/** Fermes dont la personne est membre (rôle « ferme »). */
	fermes: string[];
	/** Droit S, « saisir pour contrôle » (F02-R13). */
	saisieControle: boolean;
}

/** Date du jour à Paris (M-07), au format AAAA-MM-JJ. */
export function dateDeParis(instant: Date): string {
	return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(instant);
}

export async function droitsDe(
	ex: Executant,
	utilisateurId: string,
	instant: Date
): Promise<Droits> {
	const jour = dateDeParis(instant);
	const lignes = await ex
		.select({
			role: attributionRole.role,
			fermeId: attributionRole.fermeId,
			droitSaisieControle: attributionRole.droitSaisieControle
		})
		.from(attributionRole)
		.where(
			and(
				eq(attributionRole.utilisateurId, utilisateurId),
				isNull(attributionRole.retireLe),
				lte(attributionRole.du, jour),
				or(isNull(attributionRole.au), gte(attributionRole.au, jour))
			)
		);
	return {
		utilisateurId,
		roles: [...new Set(lignes.map((l) => l.role))],
		fermes: [...new Set(lignes.flatMap((l) => (l.fermeId ? [l.fermeId] : [])))],
		saisieControle: lignes.some((l) => l.droitSaisieControle)
	};
}

export const aLeRole = (droits: Droits, ...roles: Role[]) =>
	roles.some((role) => droits.roles.includes(role));

/**
 * Fermes dont la personne peut voir les données : toutes pour les rôles communs, seulement les siennes
 * pour un membre de ferme (F02-R02). Ce que les fermes voient des autres reste au bureau (F02-R03, Q-034).
 */
export function fermesVisibles(droits: Droits): 'toutes' | string[] {
	if (aLeRole(droits, 'coordination', 'batiment', 'bureau', 'administration')) return 'toutes';
	return droits.fermes;
}

export function peutVoirFerme(droits: Droits, fermeId: string): boolean {
	const visibles = fermesVisibles(droits);
	return visibles === 'toutes' || visibles.includes(fermeId);
}

/**
 * Qui peut donner quel rôle (D-050 corrigée par D-052, en attendant la matrice validée par le bureau, F02 § 4.1,
 * et conformément au catalogue des actions, modèle des données § 7) :
 * « bureau » seulement par le bureau, « administration » seulement par l'administration ;
 * « coordination » par le bureau ou l'administration ; « ferme » et « bâtiment » aussi par la coordination ;
 * le droit S seulement par le bureau (F02-R13). La coordination ne donne jamais « bureau » (F02-T04).
 */
export function peutAttribuer(auteur: Droits, role: Role, droitSaisieControle: boolean): boolean {
	if (droitSaisieControle && !aLeRole(auteur, 'bureau')) return false;
	switch (role) {
		case 'bureau':
			return aLeRole(auteur, 'bureau');
		case 'administration':
			return aLeRole(auteur, 'administration');
		case 'coordination':
			return aLeRole(auteur, 'bureau', 'administration');
		default:
			return aLeRole(auteur, 'bureau', 'administration', 'coordination');
	}
}

/** Retrait des accès : bureau et administration pour tous ; coordination pour les seuls membres de ferme et du bâtiment. */
export function peutRetirerAcces(auteur: Droits, cible: Droits): boolean {
	if (aLeRole(auteur, 'bureau', 'administration')) return true;
	return (
		aLeRole(auteur, 'coordination') &&
		cible.roles.every((role) => role === 'ferme' || role === 'batiment')
	);
}
