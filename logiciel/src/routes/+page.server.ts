import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import type { PageServerLoad } from './$types';

const LIBELLES = {
	ferme: 'Ferme',
	coordination: 'Coordination',
	batiment: 'Bâtiment (chauffeur-livreur)',
	bureau: 'Bureau',
	administration: 'Administration'
} as const;

export const load: PageServerLoad = async ({ locals }) => {
	const session = locals.session;
	if (!session) return { personne: null };
	const ferme = session.droits.roles.includes('ferme');
	const commune = session.droits.roles.some((r) => r === 'coordination' || r === 'bureau');
	// Commandes de stock (lot 8, D-122) : à répondre pour la ferme, réponses à voir pour la coordination.
	let commandesStock = { aRepondre: 0, aVoir: 0 };
	// Planification par lots (lot 6, D-123) : positionnement ouvert et réponses pour la ferme.
	// Demandes de lot en attente et aléas non lus pour la coordination et le bureau.
	let planification = { positionnementOuvert: '', reponses: 0, demandes: 0, aleas: 0 };
	// Entrées en stock (lot 10 bis, D-124) : produits à faire entrer et risques de rupture de la semaine.
	let entrees = { aFaireEntrer: 0, risques: 0 };
	if (ferme || commune) {
		const r = await executerAction(
			baseDeDonnees(),
			{ type: 'utilisateur', id: session.utilisateur.id, droits: session.droits },
			'journee.resume',
			{ parametres: {} }
		);
		if (r.statut === 200) {
			const j = r.corps.resultat as {
				commandes_stock_a_repondre: unknown[] | null;
				commandes_stock_a_voir: unknown[] | null;
				planification: {
					positionnement_ouvert?: { libelle: string }[];
					reponses?: unknown[];
					demandes_de_lot_en_attente?: number;
					aleas_non_lus?: unknown[];
				} | null;
				entrees?: { a_faire_entrer: number; risques: number } | null;
			};
			commandesStock = {
				aRepondre: j.commandes_stock_a_repondre?.length ?? 0,
				aVoir: j.commandes_stock_a_voir?.length ?? 0
			};
			planification = {
				positionnementOuvert: j.planification?.positionnement_ouvert?.[0]?.libelle ?? '',
				reponses: j.planification?.reponses?.length ?? 0,
				demandes: j.planification?.demandes_de_lot_en_attente ?? 0,
				aleas: j.planification?.aleas_non_lus?.length ?? 0
			};
			entrees = {
				aFaireEntrer: j.entrees?.a_faire_entrer ?? 0,
				risques: j.entrees?.risques ?? 0
			};
		}
	}
	return {
		personne: {
			nom: session.utilisateur.nomAffiche,
			roles: session.droits.roles.map((role) => LIBELLES[role]),
			referentiels: session.droits.roles.some(
				(r) => r === 'coordination' || r === 'bureau' || r === 'administration'
			),
			alertes: session.droits.roles.some((r) => r === 'bureau' || r === 'administration'),
			ferme,
			offresRecues: commune,
			commandesStock,
			planification,
			entrees
		}
	};
};
