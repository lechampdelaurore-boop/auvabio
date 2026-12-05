import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES_IMPORT = ['coordination', 'administration'] as const;

interface Bilan {
	lignes: number;
	creations: { ligne: number; libelle: string }[];
	a_trancher: { ligne: number; libelle: string | null; motif: string }[];
	empreinte: string;
}

export const load: PageServerLoad = ({ locals }) => {
	appelantDeLaSession(locals, ROLES_IMPORT);
	return {};
};

/** Le contenu du fichier envoyé, ou celui gardé dans la page après la simulation. */
async function contenu(donnees: FormData) {
	const fichier = donnees.get('fichier');
	if (fichier instanceof File && fichier.size > 0) return fichier.text();
	return champ(donnees, 'csv');
}

export const actions: Actions = {
	simuler: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ROLES_IMPORT);
		const csv = await contenu(await request.formData());
		if (!csv.trim()) return fail(400, { erreur: 'Choisissez un fichier CSV.' });
		const reponse = await executerAction(baseDeDonnees(), appelant, 'produits.importer', {
			parametres: { csv },
			simulation: true,
			cleDemande: randomUUID()
		});
		if (reponse.statut !== 200)
			return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
		return { simulation: reponse.corps.resultat as Bilan, csv };
	},
	importer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ROLES_IMPORT);
		const donnees = await request.formData();
		const reponse = await executerAction(baseDeDonnees(), appelant, 'produits.importer', {
			parametres: { csv: champ(donnees, 'csv'), empreinte: champ(donnees, 'empreinte') },
			cleDemande: champ(donnees, 'cle') || randomUUID()
		});
		if (reponse.statut !== 200)
			return fail(reponse.statut, { erreur: messageDeRefus(reponse.corps) });
		return { importe: reponse.corps.resultat as Bilan };
	}
};
