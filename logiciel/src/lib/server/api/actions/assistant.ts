// Outils de départ utiles à un assistant comme à une personne (F25-R08, VITE-M1 ; lot 12, D-066) : « ma
// journée » et « chercher ». Ils ne font que lire, en composant d'autres actions de lecture du catalogue avec
// les droits de l'appelant : rien de plus que ce qu'il pourrait lire action par action.
import { ajouterJours, jourDeParis } from '../../../metier/jours';
import { RegleNonRespectee } from '../../base/objets';
import {
	aRepondrePourLaFerme,
	aVoirPourLaCoordination,
	type listerCommandes
} from '../../commandes-stock/commandes-stock';
import { aLeRole } from '../../comptes/droits';
import {
	aVoirPourLaCoordination as planificationAVoir,
	aVoirPourLaFerme as planificationPourLaFerme
} from '../../planification/planification';
import { aVoirPourLaCoordination as entreesAVoir } from '../../entrees/entrees';
import { calendrierDesReleves, releveAVoir } from '../../stock/calendrier-releve';
import { definirAction, TOUS_LES_ROLES, type ContexteAction } from '../action';
import { trouverAction } from '../catalogue';
import { lireParametres } from '../parametres';

/** Une autre action de lecture, avec les droits de l'appelant ; null si son rôle ne la permet pas. */
async function lire<T>(ctx: ContexteAction, nom: string, parametres: Record<string, unknown> = {}) {
	const action = trouverAction(nom);
	if (!action || action.ecriture || action.niveau !== 1) return null;
	if (!action.roles.some((r) => ctx.appelant.droits.roles.includes(r))) return null;
	return (await action.executer(ctx, lireParametres(action.parametres, parametres))) as T;
}

type Requete = { id: string; type: string; en_retard: boolean; etat: string };

export const journeeResume = definirAction({
	nom: 'journee.resume',
	description:
		'« Ma journée » : ce qui attend l’appelant selon son rôle : requêtes à contrôler (et en retard), ses requêtes renvoyées ou en brouillon, propositions d’assistants et alertes à traiter (pour une personne), prochaines limites d’offres des sept jours à venir, indisponibilités en cours, mots des fermes sur leurs offres, mercuriales à publier, réponses aux commandes de stock, demandes de lot en attente et aléas de planification non lus, produits à faire entrer en stock et risques de rupture de la semaine (coordination et bureau), commandes de stock à répondre, positionnement ouvert et réponses aux demandes de lot (ferme), relevé du stock à faire aujourd’hui (bâtiment) et zones pas relevées depuis trop longtemps (coordination et bureau). Lecture seule.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {},
	exemple: {},
	executer: async (ctx) => {
		const aujourdhui = jourDeParis(ctx.instant);
		const personne = ctx.appelant.type === 'utilisateur';
		const [
			aControler,
			miennes,
			propositions,
			dates,
			indisponibilites,
			alertes,
			mots,
			mercuriales,
			commandesStock
		] = await Promise.all([
			lire<Requete[]>(ctx, 'requetes.a_controler'),
			lire<Requete[]>(ctx, 'requetes.lister_miennes'),
			personne
				? lire<{ id: string }[]>(ctx, 'propositions.lister', { etat: 'proposee' })
				: Promise.resolve(null),
			lire<
				{
					id: string;
					jour: string;
					tournee: string;
					debouche: string;
					limite_offres: Date;
					offres_ouvertes: boolean;
				}[]
			>(ctx, 'calendrier.dates.lister', { du: aujourdhui, au: ajouterJours(aujourdhui, 7) }),
			lire<unknown[]>(ctx, 'calendrier.indisponibilites.lister'),
			personne
				? lire<{ id: string; type: string; message: string }[]>(ctx, 'alertes.lister', {
						etat: 'ouverte'
					})
				: Promise.resolve(null),
			// Mots des fermes des livraisons à venir (F05-T12) : pour la coordination et le bureau.
			lire<{ ferme: { nom_court: string }; mot: string; livraison: string; debouche: string }[]>(
				ctx,
				'offres.mots',
				{ du: aujourdhui, au: ajouterJours(aujourdhui, 7) }
			),
			// Mercuriales des livraisons à venir (lot 7, D-121) : pour la coordination et le bureau.
			lire<
				{
					date_vente_id: string;
					jour: string;
					tournee: string;
					debouche: string;
					etat: string;
					limite_offres: string | Date;
					derniere_version: { numero: number; publiee_le: Date } | null;
				}[]
			>(ctx, 'mercuriale.dates'),
			// Commandes de stock (lot 8, D-122) : réponses pour la coordination, à répondre pour la ferme.
			lire<Awaited<ReturnType<typeof listerCommandes>>>(ctx, 'commandes_stock.lister')
		]);
		const commune = aLeRole(ctx.appelant.droits, 'coordination', 'bureau');
		// Planification par lots (lot 6, D-123) : demandes et aléas pour la coordination et le bureau ;
		// positionnement ouvert et réponses à ses demandes pour la ferme.
		const planification = commune
			? await planificationAVoir(ctx.ex)
			: aLeRole(ctx.appelant.droits, 'ferme')
				? await planificationPourLaFerme(ctx.ex, ctx.appelant.droits, ctx.instant)
				: null;
		// Aide aux entrées en stock (lot 10 bis, ENT-11) : produits à faire entrer et risques de rupture.
		const entrees = commune ? await entreesAVoir(ctx.ex, ctx.instant) : null;
		// Relevés du stock (lot 9, INV-04, INV-05) : à relever pour le bâtiment, zones en retard pour la
		// coordination et le bureau.
		const batiment = aLeRole(ctx.appelant.droits, 'batiment');
		const releves =
			commune || batiment
				? releveAVoir(await calendrierDesReleves(ctx.ex, ctx.instant), !commune)
				: null;
		return {
			jour: aujourdhui,
			roles: ctx.appelant.droits.roles,
			requetes_a_controler: aControler
				? {
						nombre: aControler.length,
						en_retard: aControler.filter((q) => q.en_retard).length,
						ids: aControler.slice(0, 20).map((q) => q.id)
					}
				: null,
			mes_requetes_a_reprendre: miennes
				? miennes
						.filter((q) => q.etat === 'brouillon' || q.etat === 'renvoyee')
						.slice(0, 20)
						.map((q) => ({ id: q.id, type: q.type, etat: q.etat }))
				: null,
			propositions_a_decider: propositions ? propositions.length : null,
			prochaines_limites_offres: (dates ?? [])
				.filter((d) => d.offres_ouvertes)
				.slice(0, 10)
				.map((d) => ({
					date_vente_id: d.id,
					livraison: d.jour,
					tournee: d.tournee,
					debouche: d.debouche,
					limite_offres: d.limite_offres
				})),
			indisponibilites_en_cours: indisponibilites ?? [],
			alertes_ouvertes: alertes
				? alertes.slice(0, 20).map((a) => ({ id: a.id, type: a.type, message: a.message }))
				: null,
			mots_des_fermes: mots
				? mots.slice(0, 30).map((m) => ({
						ferme: m.ferme.nom_court,
						livraison: m.livraison,
						debouche: m.debouche,
						mot: m.mot
					}))
				: null,
			// À publier : limite des offres passée, livraison dans les sept jours, jamais publiée.
			mercuriales_a_publier: mercuriales
				? mercuriales
						.filter(
							(m) =>
								m.etat !== 'annulee' &&
								m.jour <= ajouterJours(aujourdhui, 7) &&
								m.derniere_version === null &&
								new Date(m.limite_offres) <= ctx.instant
						)
						.map((m) => ({
							date_vente_id: m.date_vente_id,
							livraison: m.jour,
							tournee: m.tournee,
							debouche: m.debouche
						}))
				: null,
			// Réponses partielles, refus et fermes sans réponse : la coordination est prévenue sans rien à accepter.
			commandes_stock_a_voir:
				commandesStock && commune ? aVoirPourLaCoordination(commandesStock, aujourdhui) : null,
			commandes_stock_a_repondre:
				commandesStock && !commune ? aRepondrePourLaFerme(commandesStock) : null,
			planification,
			entrees,
			releves
		};
	}
});

const normaliser = (texte: string) => texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const rechercheLancer = definirAction({
	nom: 'recherche.lancer',
	description:
		'Chercher : trois lettres suffisent. Cherche dans les fermes (nom et nom court), les produits (libellé) et les lots (numéro), parmi ce que l’appelant peut voir. Sans accents ni majuscules. Lecture seule.',
	niveau: 1,
	ecriture: false,
	roles: TOUS_LES_ROLES,
	parametres: {
		texte: { type: 'texte', obligatoire: true, longueurMax: 60, description: 'Texte cherché' }
	},
	exemple: { texte: 'car' },
	executer: async (ctx, p) => {
		const cherche = normaliser(p.texte.trim());
		if (cherche.length < 3) throw new RegleNonRespectee('trois lettres au moins');
		const contient = (...champs: (string | null | undefined)[]) =>
			champs.some((c) => c && normaliser(c).includes(cherche));
		const [fermes, produits, lots] = await Promise.all([
			lire<{ id: string; nom: string; nom_court: string; etat: string }[]>(ctx, 'fermes.lister'),
			lire<{ id: string; libelle: string; actif: boolean }[]>(ctx, 'produits.lister'),
			lire<{ id: string; numero: string; produit: string; ferme: string; niveau: number }[]>(
				ctx,
				'stock.lots.lister',
				{ masquer_vides: false }
			)
		]);
		return {
			fermes: (fermes ?? [])
				.filter((f) => contient(f.nom, f.nom_court))
				.slice(0, 20)
				.map((f) => ({ id: f.id, nom: f.nom, nom_court: f.nom_court, etat: f.etat })),
			produits: (produits ?? [])
				.filter((x) => contient(x.libelle))
				.slice(0, 20)
				.map((x) => ({ id: x.id, libelle: x.libelle, actif: x.actif })),
			lots: (lots ?? [])
				.filter((l) => contient(l.numero))
				.slice(0, 20)
				.map((l) => ({
					id: l.id,
					numero: l.numero,
					produit: l.produit,
					ferme: l.ferme,
					niveau: l.niveau
				}))
		};
	}
});
