// Actions du lot 14.3 : lecture des commandes dans l'outil de vente (modèle des données § 10.3, § 10.8 ;
// D-105, D-107). Lecture seule de l'outil de vente : ces actions n'y écrivent jamais rien.
import { definirAction } from '../../api/action';
import { commandesDuJour, etatDesAppels, lireLaSource } from '../commandes';

const jour = {
	type: 'texte',
	obligatoire: true,
	longueurMax: 10,
	description: 'Jour de livraison (AAAA-MM-JJ)'
} as const;

export const commandesLireSource = definirAction({
	nom: 'logistique.commandes.lire_source',
	description:
		'Lit dans l’outil de vente, sans jamais y écrire, toutes les commandes d’un jour de livraison puis les coordonnées de leurs clients, sous le compteur d’appels (8 par seconde, 30 par minute, budget du jour avec arrêt à 90 %). Met à jour la copie de lecture : commandes nouvelles, changées, absentes ; produits, fermes et provenances à préciser signalés. Source actuelle : fictive (D-105).',
	niveau: 3,
	ecriture: true,
	roles: ['coordination'],
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: (ctx, p) => lireLaSource(ctx, p.jour)
});

export const commandesLister = definirAction({
	nom: 'logistique.commandes.lister',
	description:
		'Copie de lecture des commandes d’un jour de livraison : commandes, lignes (produit, ferme, colis, provenance), coordonnées des clients. Données personnelles : coordination et chauffeur-livreur seulement.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'batiment'],
	parametres: { jour },
	exemple: { jour: '2026-12-17' },
	executer: async ({ ex }, p) => {
		const { commandes, lignes, clients } = await commandesDuJour(ex, p.jour);
		const parClient = new Map(clients.map((c) => [c.ref, c]));
		return commandes.map((c) => {
			const cl = parClient.get(c.clientRef);
			return {
				ref: c.ref,
				jour: c.jour,
				etat: c.etat,
				lue_le: c.lueLe,
				changee_le: c.changeeLe,
				client: {
					ref: c.clientRef,
					nom: cl?.nom ?? null,
					adresse: cl?.adresse ?? null,
					telephone: cl?.telephone ?? null,
					observations: cl?.observations ?? null
				},
				lignes: lignes
					.filter((l) => l.commandeId === c.id)
					.map((l) => ({
						ref: l.ref,
						produit_ref_vente: l.produitRefVente,
						produit_id: l.produitRef,
						libelle: l.libelle,
						ferme_ref_vente: l.fermeRefVente,
						ferme_id: l.fermeRef,
						colis: l.colis,
						unites: l.unites,
						provenance: l.provenance
					}))
			};
		});
	}
});

export const appelsEtat = definirAction({
	nom: 'logistique.appels.etat',
	description:
		'Compteur du jour des appels à l’API de l’outil de vente : limites en vigueur (réglage « logistique.appels.limites »), appels faits par nature, plafonds.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau', 'administration'],
	parametres: {},
	exemple: {},
	executer: ({ ex, instant }) => etatDesAppels(ex, instant)
});
