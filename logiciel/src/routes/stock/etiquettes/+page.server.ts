// Étiquettes de lot à imprimer (lot 11.3, D-130 ; ETQ-01 à ETQ-07 ; maquette validée v25). Coordination et bureau.
// Un ou plusieurs numéros (?lot=…), ou les lots non vides affichés dans « Stock » (?type=…&au=…).
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import { finDuJourAParis } from '#lib/server/web/dates.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['coordination', 'bureau'] as const;
const FORMATS = ['a4', 'rouleau'] as const;
export type Format = (typeof FORMATS)[number];

export interface EtiquetteVue {
	numero: string;
	produit: string;
	conditionnement: string;
	caisse: string | null;
	ferme: string;
	entre_le: string;
	dlc: string | null;
	zone: string | null;
	type_stock: string;
	niveau: number;
	code_barres: string;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, [...ROLES]);
	const lots = url.searchParams.getAll('lot').filter((n) => n.trim());
	const type = url.searchParams.get('type') ?? '';
	const jour = url.searchParams.get('au') ?? '';
	const fin = /^\d{4}-\d{2}-\d{2}$/.test(jour) ? finDuJourAParis(jour) : undefined;
	const r = await executerAction(baseDeDonnees(), appelant, 'stock.lots.etiquettes', {
		parametres: {
			...(lots.length ? { lots } : {}),
			...(type && !lots.length ? { type_stock: type } : {}),
			...(fin ? { a: (fin < new Date() ? fin : new Date()).toISOString() } : {})
		}
	});
	const resultat =
		r.statut === 200
			? (r.corps.resultat as { format: Format; etiquettes: EtiquetteVue[] })
			: { format: 'a4' as Format, etiquettes: [] };
	const demande = url.searchParams.get('format');
	const format = FORMATS.find((f) => f === demande) ?? resultat.format;
	return {
		etiquettes: resultat.etiquettes,
		erreur: r.statut === 200 ? null : messageDeRefus(r.corps),
		format,
		formatEnVigueur: resultat.format,
		retour: lots.length === 1 ? lots[0] : null,
		cle: randomUUID(),
		garde: url.searchParams.get('garde') === '1'
	};
};

export const actions: Actions = {
	// « Garder ce format » : change le réglage, l'ancienne valeur reste dans l'historique (ETQ-06).
	garder: async ({ locals, request, url }) => {
		const appelant = appelantDeLaSession(locals, [...ROLES]);
		const d = await request.formData();
		const format = FORMATS.find((f) => f === champ(d, 'format'));
		if (!format) return fail(400, { erreur: 'Format inconnu.' });
		const r = await executerAction(baseDeDonnees(), appelant, 'reglages.modifier', {
			parametres: { cle: 'stock.etiquettes.format', valeur: format },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const suite = new URLSearchParams(url.search);
		suite.delete('format');
		suite.delete('/garder');
		suite.set('garde', '1');
		redirect(303, `?${suite.toString()}`);
	}
};
