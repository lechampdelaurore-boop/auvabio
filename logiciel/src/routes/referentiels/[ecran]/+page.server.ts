import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession, ROLES_REFERENTIELS } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import {
	champsDe,
	ECRANS,
	LIENS,
	lister,
	messageDeRefus,
	parametresDuFormulaire
} from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

function ecranDe(nom: string) {
	const ecran = ECRANS[nom];
	if (!ecran) error(404, 'Écran inconnu');
	return ecran;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES_REFERENTIELS);
	const ecran = ecranDe(params.ecran);
	const db = baseDeDonnees();
	const [fiches, champsCreer, champsModifier] = await Promise.all([
		lister(db, appelant, ecran.lister, true),
		champsDe(db, appelant, ecran.creer),
		champsDe(db, appelant, ecran.modifier)
	]);
	// Les colonnes qui désignent une autre fiche s'affichent par son nom.
	const noms = new Map<string, string>();
	for (const c of [...champsCreer, ...champsModifier]) {
		for (const o of c.options ?? []) noms.set(o.valeur, o.libelle);
	}
	const affiche = (cle: string, valeur: unknown) => {
		if (valeur === null || valeur === undefined) return '';
		if (typeof valeur === 'boolean') return valeur ? 'oui' : 'non';
		if (LIENS[cle] && typeof valeur === 'string') return noms.get(valeur) ?? '(désactivé)';
		if (typeof valeur === 'string' || typeof valeur === 'number') return String(valeur);
		return JSON.stringify(valeur);
	};
	const choisie = url.searchParams.get('fiche');
	return {
		cle: params.ecran,
		titre: ecran.titre,
		description: ecran.description,
		colonnes: ecran.colonnes,
		lignes: fiches.map((f) => ({
			id: f.id,
			version: f.version,
			cellules: ecran.colonnes.map((c) => affiche(c.cle, f[c.cle])),
			boutons: (ecran.boutons ?? [])
				.filter((b) => !b.si || f[b.si.cle] === b.si.valeur)
				.map((b) => ({ action: b.action, libelle: b.libelle }))
		})),
		champsCreer,
		champsModifier,
		fiche: choisie ? (fiches.find((f) => f.id === choisie) ?? null) : null,
		peutEcrire: appelant.droits.roles.includes('coordination'),
		cleDemande: randomUUID(),
		fait: url.searchParams.get('fait')
	};
};

async function envoyer(
	locals: App.Locals,
	nomEcran: string,
	request: Request,
	choisirAction: (ecran: (typeof ECRANS)[string], donnees: FormData) => string | null,
	avecFiche: boolean
) {
	const appelant = appelantDeLaSession(locals, ROLES_REFERENTIELS);
	const ecran = ecranDe(nomEcran);
	const donnees = await request.formData();
	const action = choisirAction(ecran, donnees);
	if (!action) return fail(400, { erreur: 'Action inconnue.', action: '', valeurs: {} });
	const parametres = {
		...parametresDuFormulaire(action, donnees),
		...(avecFiche ? { id: champ(donnees, 'id'), version: Number(champ(donnees, 'version')) } : {})
	};
	const reponse = await executerAction(baseDeDonnees(), appelant, action, {
		parametres,
		cleDemande: champ(donnees, 'cle') || randomUUID()
	});
	if (reponse.statut !== 200) {
		return fail(reponse.statut, {
			erreur: messageDeRefus(reponse.corps),
			action,
			valeurs: Object.fromEntries(
				[...donnees.entries()].filter(([, v]) => typeof v === 'string') as [string, string][]
			)
		});
	}
	redirect(303, `?fait=${encodeURIComponent(action)}`);
}

export const actions: Actions = {
	creer: ({ locals, params, request }) =>
		envoyer(locals, params.ecran, request, (e) => e.creer, false),
	modifier: ({ locals, params, request }) =>
		envoyer(locals, params.ecran, request, (e) => e.modifier, true),
	bouton: ({ locals, params, request }) =>
		envoyer(
			locals,
			params.ecran,
			request,
			(e, d) => e.boutons?.find((b) => b.action === champ(d, 'action'))?.action ?? null,
			true
		)
};
