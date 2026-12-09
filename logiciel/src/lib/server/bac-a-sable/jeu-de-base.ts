// Jeu de données de base, entièrement fictif (scénarios § 1, D-045) : contenu du bac à sable (F25-R22, D-058).
// Tout passe par les actions de l'API, comme une saisie à l'écran : mêmes contrôles, même historique.
// Les noms sont ceux de la maquette, vérifiés absents de la liste réelle des fournisseurs (F25-T11).
import type { Appelant } from '../api/action';
import { executerAction } from '../api/executer';
import type { Base } from '../base/connexion';
import { SYSTEME } from '../base/contexte';
import { tracer } from '../base/historique';
import {
	accesService,
	attributionRole,
	invitation,
	journalAcces,
	utilisateur,
	type Role
} from '../base/schema';
import { DUREE_ACCES_JOURS, LIMITES_PAR_DEFAUT, PREFIXE_SECRET } from '../comptes/acces-service';
import { dateDeParis, droitsDe } from '../comptes/droits';
import { empreinteJeton, nouveauJeton } from '../securite/jetons';

const DUREE_INVITATION_JOURS = 7;

/**
 * Personne fictive invitée par le système : dans le bac à sable, personne n'est encore connecté quand on le
 * remplit. Chacun active ensuite son compte par son lien. Réservé au bac à sable : aucun écran ni aucune
 * action n'y mène.
 */
async function invitationDuSysteme(
	db: Base,
	personne: { nom: string; adresse: string; role: Role; fermeId?: string },
	instant: Date
) {
	return db.transaction(async (tx) => {
		const [cree] = await tx
			.insert(utilisateur)
			.values({ nomAffiche: personne.nom, adresse: personne.adresse })
			.returning({ id: utilisateur.id });
		await tracer(tx, SYSTEME, {
			objetType: 'utilisateur',
			objetId: cree.id,
			action: 'creation',
			apres: { nom_affiche: personne.nom, etat: 'invite' }
		});
		await tx
			.insert(attributionRole)
			// Le rôle commence le jour du chargement (et non le jour réel) : sinon un jeu chargé à une date passée
			// donne des personnes sans droit (essais datés, ex. lundi 7/12).
			.values({
				utilisateurId: cree.id,
				role: personne.role,
				fermeId: personne.fermeId ?? null,
				du: dateDeParis(instant)
			});
		const jeton = nouveauJeton();
		await tx.insert(invitation).values({
			empreinte: empreinteJeton(jeton),
			utilisateurId: cree.id,
			expireLe: new Date(instant.getTime() + DUREE_INVITATION_JOURS * 86_400_000)
		});
		await tx
			.insert(journalAcces)
			.values({ utilisateurId: cree.id, action: 'invitation', resultat: 'bac à sable' });
		return { id: cree.id, jeton };
	});
}

export const DOMAINE_FICTIF = 'exemple.invalid';

export const FERMES = [
	{ nom: 'Ferme des Alouettes', court: 'Alouettes', secteur: 'Nord', etat: 'active' },
	{ nom: 'Ferme du Bouleau', court: 'Bouleau', secteur: 'Nord', etat: 'active' },
	{ nom: 'Ferme de la Combe', court: 'Combe', secteur: 'Sud', etat: 'active' },
	{ nom: 'Ferme du Dolmen', court: 'Dolmen', secteur: 'Sud', etat: 'active' },
	{ nom: 'Ferme des Écureuils', court: 'Écureuils', secteur: 'Est', etat: 'active' },
	{ nom: 'Ferme du Genêt', court: 'Genêt', secteur: 'Est', etat: 'active' },
	{ nom: 'Ferme du Houx', court: 'Houx', secteur: 'Nord', etat: 'suspendue' },
	{ nom: 'Ferme des Iris', court: 'Iris', secteur: 'Sud', etat: 'sortie' }
] as const;

/** Noms des personnes fictives, pour l'essai F25-T11. */
export const PERSONNES = [
	'Adam Admin',
	'Béatrice Bureau',
	'Claire Coordination',
	'Ugo Coordination',
	'Bastien Bâtiment',
	'Anne Alouettes',
	'Paul Alouettes',
	'Bruno Bouleau',
	'Chloé Combe',
	'Denis Dolmen',
	'Émile Écureuils',
	'Gaëlle Genêt'
] as const;

const PERSONNES_FERMES = [
	['Anne Alouettes', 'Alouettes'],
	['Paul Alouettes', 'Alouettes'],
	['Bruno Bouleau', 'Bouleau'],
	['Chloé Combe', 'Combe'],
	['Denis Dolmen', 'Dolmen'],
	['Émile Écureuils', 'Écureuils'],
	['Gaëlle Genêt', 'Genêt']
] as const;

const PRODUITS = [
	// code, planifiable, libellé, conditionnement, poids (g), caisse, zone, unité
	['P1', 'Carotte', 'Carotte, colis 10 kg', 'colis 10 kg', 10_000, 'PH', 'Chambre froide', 'kg'],
	['P2', 'Carotte', 'Carotte, colis 5 kg', 'colis 5 kg', 5_000, 'PB', 'Chambre froide', 'kg'],
	['P3', 'Poireau', 'Poireau, colis 5 kg', 'colis 5 kg', 5_000, 'GB', 'Chambre froide', 'kg'],
	[
		'P4',
		'Courge butternut',
		'Butternut, colis 10 kg',
		'colis 10 kg',
		10_000,
		'GH',
		'Chambre chaude',
		'kg'
	],
	[
		'P5',
		'Pomme de terre',
		'Pomme de terre, sac 25 kg',
		'sac 25 kg',
		25_000,
		'sans caisse',
		'Entrepôt',
		'kg'
	],
	[
		'P6',
		'Laitue',
		'Laitue, colis de 12 pièces',
		'colis de 12 pièces',
		4_800,
		'à préciser',
		'Chambre froide',
		'piece'
	]
] as const;

/** Stock de départ (§ 1.5) : lot, produit, ferme, type, jours avant le lundi 8 h, colis entrés, DLC (jours après). */
const STOCK_DE_DEPART = [
	['L-1', 'P1', 'Alouettes', 'courte_duree', 6, 6, undefined],
	['L-2', 'P1', 'Bouleau', 'courte_duree', 4, 10, undefined],
	['L-3', 'P3', 'Combe', 'courte_duree', 3, 8, undefined],
	['L-4', 'P4', 'Dolmen', 'longue_conservation', 53, 40, undefined],
	['L-5', 'P5', 'Écureuils', 'longue_conservation', 48, 30, undefined],
	['L-6', 'P6', 'Genêt', 'courte_duree', 1, 4, 3],
	['L-7', 'P2', 'Alouettes', 'courte_duree', 12, 3, undefined]
] as const;

/** Tournées du § 1.4 : nom, jour de livraison (1 = lundi), limite des offres (jours avant, heure), bon de commande. */
const TOURNEES = [
	['T-LUN', 1, 3, '10:00', '16:00', ['magasin']],
	['T-MER', 3, 2, '12:00', '18:00', ['magasin', 'restauration_collective']],
	['T-JEU', 4, 2, '12:00', '18:00', ['magasin', 'transformation']]
] as const;

export interface JeuDeBase {
	/** Identifiants des fiches créées, par nom court ou code (P1…). */
	ids: Record<string, string>;
	/** Liens d'activation à transmettre aux personnes fictives (à usage unique, 7 jours). */
	invitations: { nom: string; role: string; lien: string }[];
	/** Clé de l'assistant A, montrée une seule fois. */
	cleAssistant: string;
}

/** Charge le jeu de base dans une installation vide. Refusé si l'installation a déjà des comptes. */
export async function chargerJeuDeBase(db: Base, instant = new Date()): Promise<JeuDeBase> {
	const ids: Record<string, string> = {};
	const invitations: JeuDeBase['invitations'] = [];
	const adresse = (nom: string) =>
		`${nom.split(' ')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}@${DOMAINE_FICTIF}`;

	const appelant = async (id: string): Promise<Appelant> => ({
		type: 'utilisateur',
		id,
		droits: await droitsDe(db, id, instant)
	});
	const inviter = async (nom: string, role: Role, fermeId?: string) => {
		const { id, jeton } = await invitationDuSysteme(
			db,
			{ nom, adresse: adresse(nom), role, fermeId },
			instant
		);
		invitations.push({ nom, role, lien: `/invitation/${jeton}` });
		ids[nom] = id;
		return id;
	};

	const adam = await inviter('Adam Admin', 'administration');
	await inviter('Béatrice Bureau', 'bureau');
	const claire = await appelant(await inviter('Claire Coordination', 'coordination'));
	await inviter('Ugo Coordination', 'coordination');

	let compteur = 0;
	const agir = async (qui: Appelant, action: string, parametres: Record<string, unknown>) => {
		const r = await executerAction(
			db,
			qui,
			action,
			{ parametres, cleDemande: `bac-a-sable-${instant.getTime()}-${++compteur}` },
			instant
		);
		if (r.statut !== 200) throw new Error(`${action} : ${JSON.stringify(r.corps)}`);
		return r.corps.resultat as Record<string, unknown> & { id: string; version: number };
	};

	for (const nom of ['Nord', 'Sud', 'Est'])
		ids[nom] = (await agir(claire, 'secteurs.creer', { nom })).id;
	for (const f of FERMES) {
		const creee = await agir(claire, 'fermes.creer', {
			nom: f.nom,
			nom_court: f.court,
			secteur_id: ids[f.secteur]
		});
		ids[f.court] = creee.id;
		if (f.etat !== 'active') {
			await agir(claire, 'fermes.changer_etat', {
				id: creee.id,
				version: creee.version,
				etat: f.etat
			});
		}
	}
	for (const [nom, ferme] of PERSONNES_FERMES) await inviter(nom, 'ferme', ids[ferme]);
	await inviter('Bastien Bâtiment', 'batiment');

	const familles = ['Racines', 'Poireaux et alliacées', 'Courges', 'Salades'];
	for (const [i, nom] of familles.entries()) {
		ids[nom] = (await agir(claire, 'familles.creer', { nom, ordre: i + 1 })).id;
	}
	for (const [i, [code, nom]] of [
		['magasin', 'Magasin'],
		['restauration_collective', 'Restauration collective'],
		['transformation', 'Transformation']
	].entries()) {
		ids[code] = (await agir(claire, 'debouches.creer', { code, nom, ordre: i + 1 })).id;
	}
	for (const [code, nom] of [
		['PB', 'Petite basse'],
		['PH', 'Petite haute'],
		['GB', 'Grande basse'],
		['GH', 'Grande haute']
	]) {
		ids[code] = (await agir(claire, 'emballages.creer', { code, nom })).id;
	}
	for (const [nom, poids, unites] of [
		['colis 10 kg', 10_000, undefined],
		['colis 5 kg', 5_000, undefined],
		['sac 25 kg', 25_000, undefined],
		['colis de 12 pièces', undefined, 12]
	] as const) {
		ids[nom] = (
			await agir(claire, 'conditionnements.creer', {
				nom,
				...(poids ? { poids_net_grammes: poids } : {}),
				...(unites ? { unites_par_colis: unites } : {})
			})
		).id;
	}
	for (const [nom, famille] of [
		['Carotte', 'Racines'],
		['Poireau', 'Poireaux et alliacées'],
		['Courge butternut', 'Courges'],
		['Pomme de terre', 'Racines'],
		['Laitue', 'Salades']
	]) {
		ids[nom] = (
			await agir(claire, 'produits_planifiables.creer', { nom, famille_id: ids[famille] })
		).id;
	}
	ids.site = (
		await agir(claire, 'sites.creer', { nom: 'Plateforme principale', role: 'principale' })
	).id;
	for (const [i, nom] of ['Chambre froide', 'Chambre chaude', 'Entrepôt'].entries()) {
		ids[nom] = (
			await agir(claire, 'zones.creer', { site_id: ids.site, nom, ordre_releve: i + 1 })
		).id;
	}
	for (const [
		code,
		planifiable,
		libelle,
		conditionnement,
		poids,
		caisse,
		zone,
		unite
	] of PRODUITS) {
		ids[code] = (
			await agir(claire, 'produits.creer', {
				produit_planifiable_id: ids[planifiable],
				conditionnement_id: ids[conditionnement],
				libelle,
				unite_stock: unite,
				poids_colis_grammes: poids,
				zone_defaut_id: ids[zone],
				...(caisse === 'à préciser'
					? { caisse_a_preciser: true }
					: caisse === 'sans caisse'
						? {}
						: { emballage_id: ids[caisse] })
			})
		).id;
	}

	// Calendrier (§ 1.4) : trois tournées, valables dès le jour du chargement ; jours fériés de l'année et de la
	// suivante réglés sur « avancer » ; dates engendrées pour les semaines à venir.
	const jourDuChargement = dateDeParis(instant);
	const livraisons = [
		{ secteur_id: ids.Nord, jour_relatif: 0, debut: '07:00', fin: '09:00', site_id: ids.site },
		{ secteur_id: ids.Est, jour_relatif: 0, debut: '07:00', fin: '09:00', site_id: ids.site },
		{ secteur_id: ids.Sud, jour_relatif: -1, debut: '14:00', fin: '17:00', site_id: ids.site }
	];
	for (const [nom, jour, limiteJours, limiteHeure, bonHeure, debouches] of TOURNEES) {
		ids[nom] = (
			await agir(claire, 'calendrier.tournees.creer', {
				nom,
				valable_du: jourDuChargement,
				jour_livraison: jour,
				limite_offres_jours: limiteJours,
				limite_offres_heure: limiteHeure,
				bon_commande_jours: limiteJours,
				bon_commande_heure: bonHeure,
				debouches: debouches.map((d) => ids[d]),
				livraisons
			})
		).id;
	}
	const annee = Number(jourDuChargement.slice(0, 4));
	for (const a of [annee, annee + 1]) {
		await agir(claire, 'calendrier.jours_feries.remplir_annee', { annee: a, regle: 'avancer' });
	}
	await agir(claire, 'calendrier.dates.generer', {});

	// Stock de départ (§ 1.5). Le chargement tient lieu de « lundi 8 h » : chaque lot entre autant de jours
	// avant l'instant du chargement que dans le scénario avant le lundi 7/12 (numéros donnés par le logiciel).
	const ilYa = (jours: number) => new Date(instant.getTime() - jours * 86_400_000);
	for (const [code, produit, ferme, typeStock, jours, colis, dlcDans] of STOCK_DE_DEPART) {
		const entre = ilYa(jours);
		const cree = await agir(claire, 'stock.lots.creer', {
			produit_id: ids[produit],
			ferme_id: ids[ferme],
			quantite: colis,
			type_stock: typeStock,
			prend_effet_le: entre.toISOString(),
			...(dlcDans === undefined ? {} : { limite_le: dateDeParis(ilYa(-dlcDans)) })
		});
		ids[code] = cree.id;
	}
	// L-7 a été vidé deux jours avant le lundi.
	await agir(claire, 'stock.mouvements.enregistrer', {
		lot_id: ids['L-7'],
		type: 'sortie',
		quantite: 3,
		motif: 'expédition',
		prend_effet_le: ilYa(2).toISOString()
	});

	// Assistant A : accès de service de la coordination, niveau 1 (lire), sous la responsabilité d'Adam.
	const cleAssistant = PREFIXE_SECRET + nouveauJeton();
	const [assistant] = await db
		.insert(accesService)
		.values({
			nom: 'Assistant A',
			responsableId: adam,
			role: 'coordination',
			niveau: 1,
			limites: LIMITES_PAR_DEFAUT,
			empreinteSecret: empreinteJeton(cleAssistant),
			expireLe: new Date(instant.getTime() + DUREE_ACCES_JOURS * 86_400_000),
			creePar: adam,
			modifiePar: adam
		})
		.returning({ id: accesService.id });
	ids['Assistant A'] = assistant.id;
	return { ids, invitations, cleAssistant };
}
