// Clés physiques (F02-R04 ; D-068). L'ajout d'une clé se fait seulement à l'écran « Mon compte », la clé en main :
// c'est une cérémonie entre le navigateur et la clé, qu'aucun programme ne peut faire à la place de la personne.
import { aLeRole } from '../../comptes/droits';
import { clesDe, retirerCle } from '../../comptes/cle-physique';
import { Refus } from '../../comptes/erreurs';
import { definirAction, TOUS_LES_ROLES } from '../action';

const UUID_EXEMPLE = '6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59';

export const clesPhysiquesLister = definirAction({
	nom: 'cles_physiques.lister',
	description:
		'Les clés physiques en service : les vôtres, ou celles d’une autre personne pour le bureau et l’administration (clé perdue). Nom, date d’ajout, dernière utilisation ; jamais la clé elle-même. Réservé à une personne.',
	niveau: 1,
	ecriture: false,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: {
		utilisateur_id: { type: 'uuid', description: 'Personne (bureau et administration seulement)' }
	},
	exemple: {},
	executer: async ({ ex, appelant }, p) => {
		const qui = p.utilisateur_id ?? appelant.droits.utilisateurId;
		if (
			qui !== appelant.droits.utilisateurId &&
			!aLeRole(appelant.droits, 'bureau', 'administration')
		)
			throw new Refus('seuls le bureau et l’administration voient les clés d’une autre personne');
		return (await clesDe(ex, qui)).map((c) => ({
			id: c.id,
			nom: c.nom,
			ajoutee_le: c.ajouteeLe,
			derniere_utilisation: c.derniereUtilisation
		}));
	}
});

export const clesPhysiquesRetirer = definirAction({
	nom: 'cles_physiques.retirer',
	description:
		'Retire une clé physique (perdue, cassée, remplacée) : elle ne permet plus de se connecter. La personne retire les siennes ; le bureau et l’administration celle de n’importe qui. Réservé à une personne.',
	niveau: 4,
	ecriture: true,
	personnesSeulement: true,
	roles: TOUS_LES_ROLES,
	parametres: { id: { type: 'uuid', obligatoire: true, description: 'Clé physique' } },
	exemple: { id: UUID_EXEMPLE },
	executer: async ({ ex, appelant, contexte, instant }, p) =>
		retirerCle(ex, contexte, appelant.droits, p.id, instant)
});
