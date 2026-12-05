import { createHash, timingSafeEqual } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { baseDeDonnees, jetonInstallation } from '#lib/server/application.js';
import { utilisateur } from '#lib/server/base/schema.js';
import { creerPremierCompte } from '#lib/server/comptes/comptes.js';
import { Refus } from '#lib/server/comptes/erreurs.js';
import { champ } from '#lib/server/web/formulaires.js';
import type { Actions, PageServerLoad } from './$types';

async function installationNeuve() {
	const [{ n }] = await baseDeDonnees()
		.select({ n: sql<number>`count(*)::int` })
		.from(utilisateur);
	return n === 0 && jetonInstallation() !== '';
}

const empreinte = (texte: string) => createHash('sha256').update(texte).digest();

export const load: PageServerLoad = async () => {
	if (!(await installationNeuve())) error(404, 'Page introuvable');
};

export const actions: Actions = {
	default: async ({ request }) => {
		if (!(await installationNeuve())) error(404, 'Page introuvable');
		const donnees = await request.formData();
		const nomAffiche = champ(donnees, 'nom').trim();
		const adresse = champ(donnees, 'adresse').trim();
		const jeton = champ(donnees, 'jeton_installation');
		if (!timingSafeEqual(empreinte(jeton), empreinte(jetonInstallation()))) {
			return fail(403, { nomAffiche, adresse, erreur: 'Jeton d’installation incorrect.' });
		}
		if (!nomAffiche || !adresse.includes('@')) {
			return fail(400, {
				nomAffiche,
				adresse,
				erreur: 'Nom et adresse électronique obligatoires.'
			});
		}
		let lien: string;
		try {
			lien = (await creerPremierCompte(baseDeDonnees(), { nomAffiche, adresse })).jeton;
		} catch (erreur) {
			if (erreur instanceof Refus) error(404, 'Page introuvable');
			throw erreur;
		}
		redirect(303, `/invitation/${lien}`);
	}
};
