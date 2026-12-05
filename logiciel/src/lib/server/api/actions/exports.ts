// Export complet (F24-R07, S0-11) : toutes les données, en JSON (format ouvert), sans aucun secret ; tracé (F24-R08).
import { sauvegarder } from '../../../../../scripts/sauvegarde.js';
import { journalAcces } from '../../base/schema';
import { definirAction } from '../action';

export const exportComplet = definirAction({
	nom: 'export.complet',
	description:
		'Toutes les données du Cageot, table par table, en JSON (format ouvert), sans mots de passe, clés ni jetons. Chaque export est inscrit au journal des accès.',
	niveau: 4,
	ecriture: false,
	roles: ['bureau', 'administration'],
	parametres: {},
	exemple: {},
	executer: async ({ base, appelant }) => {
		const contenu = await sauvegarder(base.$client, { sansSecrets: true });
		const lignes = Object.values(contenu.tables).reduce((n, t) => n + t.length, 0);
		await base.insert(journalAcces).values({
			utilisateurId: appelant.type === 'utilisateur' ? appelant.id : null,
			accesId: appelant.type === 'acces' ? appelant.id : null,
			action: 'export',
			resultat: `export complet : ${lignes} lignes`
		});
		return contenu;
	}
});
