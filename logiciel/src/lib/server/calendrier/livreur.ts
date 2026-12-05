// Accès du livreur extérieur (F02-R07, F02-T03 ; D-069). La coordination crée un lien pour un jour et une tournée ;
// le livreur l'ouvre sans compte et voit seulement ce que demande sa tournée ce jour-là. Le lien expire seul à minuit
// (heure de Paris) le soir de ce jour, peut être révoqué avant, et n'est montré qu'une fois.
import { and, asc, eq, gte, isNull, sql } from 'drizzle-orm';
import { ajouterJours, estUnJour, instantDeParis, jourDeParis } from '../../metier/jours';
import type { Executant } from '../base/connexion';
import type { ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { Introuvable, RegleNonRespectee } from '../base/objets';
import { accesLivreur, dateVente, tourneeType, utilisateur } from '../base/schema';
import type { Droits } from '../comptes/droits';
import { empreinteJeton, nouveauJeton } from '../securite/jetons';
import { fermesDisponibles, listerDates } from './calendrier';

/** Fin de validité : minuit à Paris, le soir du jour de la tournée. */
export const finDeValidite = (jour: string) => instantDeParis(ajouterJours(jour, 1), '00:00');

/** Droits de lecture du calendrier, comme la coordination : le lien ne donne pas plus que la tournée du jour. */
const LECTURE_TOURNEE: Droits = {
	utilisateurId: '00000000-0000-0000-0000-000000000000',
	roles: ['coordination'],
	fermes: [],
	saisieControle: false
};

export async function creerAccesLivreur(
	ex: Executant,
	contexte: ContexteEcriture & { auteur: { type: 'utilisateur'; id: string } },
	demande: { nom: string; jour: string; tourneeId: string },
	instant: Date
) {
	const nom = demande.nom.trim();
	if (!nom) throw new RegleNonRespectee('donnez un nom (par exemple « transporteur du jeudi »)');
	if (!estUnJour(demande.jour)) throw new RegleNonRespectee('jour invalide');
	if (demande.jour < jourDeParis(instant))
		throw new RegleNonRespectee(
			'ce jour est passé : un accès ne vaut que pour aujourd’hui ou après'
		);
	const [tournee] = await ex
		.select()
		.from(tourneeType)
		.where(eq(tourneeType.id, demande.tourneeId));
	if (!tournee) throw new Introuvable('tournée');
	const dates = await ex
		.select({ etat: dateVente.etat })
		.from(dateVente)
		.where(and(eq(dateVente.tourneeId, tournee.id), eq(dateVente.jour, demande.jour)));
	if (!dates.some((d) => d.etat !== 'annulee'))
		throw new RegleNonRespectee('aucune date de vente de cette tournée ce jour-là');
	const jeton = nouveauJeton();
	const [cree] = await ex
		.insert(accesLivreur)
		.values({
			nom,
			jour: demande.jour,
			tourneeId: tournee.id,
			empreinte: empreinteJeton(jeton),
			expireLe: finDeValidite(demande.jour),
			creeLe: instant,
			creePar: contexte.auteur.id
		})
		.returning();
	await tracer(ex, contexte, {
		objetType: 'acces_livreur',
		objetId: cree.id,
		action: 'creation',
		apres: { nom, jour: cree.jour, tournee: tournee.nom, expire_le: cree.expireLe }
	});
	return {
		id: cree.id,
		nom,
		jour: cree.jour,
		tournee: tournee.nom,
		expireLe: cree.expireLe,
		lien: `/livreur/${jeton}`
	};
}

/** Les accès de livreur encore valables ou récents (sept derniers jours), sans le lien. */
export async function listerAccesLivreur(ex: Executant, instant: Date) {
	const lignes = await ex
		.select({ a: accesLivreur, tournee: tourneeType.nom, creePar: utilisateur.nomAffiche })
		.from(accesLivreur)
		.innerJoin(tourneeType, eq(tourneeType.id, accesLivreur.tourneeId))
		.innerJoin(utilisateur, eq(utilisateur.id, accesLivreur.creePar))
		.where(gte(accesLivreur.jour, ajouterJours(jourDeParis(instant), -7)))
		.orderBy(asc(accesLivreur.jour), asc(tourneeType.nom));
	return lignes.map(({ a, tournee, creePar }) => ({
		id: a.id,
		nom: a.nom,
		jour: a.jour,
		tournee,
		etat: a.revoqueLe ? 'revoque' : a.expireLe <= instant ? 'expire' : 'valable',
		expireLe: a.expireLe,
		ouvertures: a.ouvertures,
		derniereOuverture: a.derniereOuverture,
		creePar
	}));
}

export async function revoquerAccesLivreur(
	ex: Executant,
	contexte: ContexteEcriture & { auteur: { type: 'utilisateur'; id: string } },
	id: string,
	instant: Date
) {
	const [a] = await ex.select().from(accesLivreur).where(eq(accesLivreur.id, id)).for('update');
	if (!a) throw new Introuvable('accès de livreur');
	if (a.revoqueLe) throw new RegleNonRespectee('accès déjà révoqué');
	await ex
		.update(accesLivreur)
		.set({ revoqueLe: instant, revoquePar: contexte.auteur.id })
		.where(eq(accesLivreur.id, id));
	await tracer(ex, contexte, {
		objetType: 'acces_livreur',
		objetId: id,
		action: 'archivage',
		avant: { etat: 'valable' },
		apres: { etat: 'revoque' }
	});
	return { id, etat: 'revoque' as const };
}

/**
 * Ce que voit le livreur : sa tournée du jour (dates de vente, livraison des fermes par secteur, fermes
 * disponibles par leur nom court). null si le lien est inconnu, révoqué ou expiré (F02-T03).
 */
export async function ouvrirAccesLivreur(ex: Executant, jeton: string, instant: Date) {
	const [a] = await ex
		.select({ a: accesLivreur, tournee: tourneeType.nom })
		.from(accesLivreur)
		.innerJoin(tourneeType, eq(tourneeType.id, accesLivreur.tourneeId))
		.where(and(eq(accesLivreur.empreinte, empreinteJeton(jeton)), isNull(accesLivreur.revoqueLe)));
	if (!a || a.a.expireLe <= instant) return null;
	await ex
		.update(accesLivreur)
		.set({ ouvertures: sql`${accesLivreur.ouvertures} + 1`, derniereOuverture: instant })
		.where(eq(accesLivreur.id, a.a.id));
	const dates = (
		await listerDates(ex, LECTURE_TOURNEE, { du: a.a.jour, au: a.a.jour, tourneeId: a.a.tourneeId })
	).filter((d) => d.etat !== 'annulee');
	return {
		nom: a.a.nom,
		jour: a.a.jour,
		tournee: a.tournee,
		expireLe: a.a.expireLe,
		dates: await Promise.all(
			dates.map(async (d) => ({
				debouche: d.debouche,
				etat: d.etat,
				livraisons: d.livraisons.map((l) => ({
					secteur: l.secteur,
					jour: l.jour,
					debut: l.debut,
					fin: l.fin,
					site: l.site
				})),
				fermes: (await fermesDisponibles(ex, d.id)).disponibles.map((f) => f.nom)
			}))
		)
	};
}
