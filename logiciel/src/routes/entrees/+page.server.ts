// « Entrées en stock » de la coordination (lot 10 bis.3, D-124 ; maquette validée v25, D-119) : ventes,
// offres, stock et planification d'une semaine, proposition par ferme, saisie ou import des ventes, puis
// « Préparer la commande de stock » (brouillon du lot 8). Le bureau lit sans agir. Chaque geste appelle une
// action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { CsvInvalide, lireTableau } from '#lib/metier/csv.js';
import { lundiDe } from '#lib/metier/entrees.js';
import { phraseJours } from '#lib/metier/commandes-stock.js';
import {
	ajouterJours,
	estUnJour,
	instantDeParis,
	jourDeParis,
	jourDeSemaine
} from '#lib/metier/jours.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import { reglagesCommandes } from '#lib/server/commandes-stock/commandes-stock.js';
import type { SemaineLue } from '#lib/server/entrees/entrees.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['coordination', 'bureau'] as const;

/** Les dates deviennent du texte, comme dans la réponse de l'API. */
type EnTexte<T> = T extends Date
	? string
	: T extends (infer U)[]
		? EnTexte<U>[]
		: T extends object
			? { [K in keyof T]: EnTexte<T[K]> }
			: T;
type Semaine = EnTexte<SemaineLue>;

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES);
	const coordination = appelant.droits.roles.includes('coordination');
	const maintenant = new Date();
	const aujourdhui = jourDeParis(maintenant);
	const demandee = url.searchParams.get('semaine') ?? '';
	const semaine = lundiDe(estUnJour(demandee) ? demandee : aujourdhui);
	const [r, reglages] = await Promise.all([
		executerAction(baseDeDonnees(), appelant, 'entrees.lire', { parametres: { semaine } }),
		reglagesCommandes(baseDeDonnees(), maintenant)
	]);
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const vue = JSON.parse(JSON.stringify(r.corps.resultat)) as Semaine;
	// Jours de livraison du stock (réglage) des deux semaines à venir ; le premier de la semaine choisie d'abord.
	const jours: string[] = [];
	for (let i = 1; i <= 14; i++) {
		const j = ajouterJours(aujourdhui, i);
		if (reglages.jours_livraison.includes(jourDeSemaine(j))) jours.push(j);
	}
	const jourPropose =
		jours.find((j) => j >= semaine && j <= ajouterJours(semaine, 6)) ?? jours[0] ?? '';
	return {
		coordination,
		vue,
		semaine,
		cetteSemaine: lundiDe(aujourdhui),
		precedente: ajouterJours(semaine, -7),
		suivante: ajouterJours(semaine, 7),
		jours,
		jourPropose,
		phraseJours: phraseJours(reglages.jours_livraison),
		maintenant: { jour: aujourdhui, heure: heureDeParis(maintenant) },
		fait: url.searchParams.get('fait')
	};
};

const heureDeParis = (instant: Date) =>
	instant.toLocaleTimeString('fr-FR', {
		timeZone: 'Europe/Paris',
		hour: '2-digit',
		minute: '2-digit'
	});

/** « à jour au » saisi en jour et heure de Paris (champ datetime-local). */
function aJourAu(d: FormData) {
	const [jour, heure] = champ(d, 'a_jour_au').split('T');
	if (!estUnJour(jour ?? '') || !/^\d{2}:\d{2}$/.test(heure ?? '')) return null;
	return instantDeParis(jour, heure).toISOString();
}

/** « 07/12/2026 » ou « 2026-12-07 » → « 2026-12-07 ». */
function jourDuFichier(v: string) {
	const fr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
	return fr ? `${fr[3]}-${fr[2]}-${fr[1]}` : v;
}

const COLONNES = { obligatoires: ['produit', 'semaine', 'colis'], facultatives: [] } as const;

const retour = (semaine: string, fait: string, ancre = '') =>
	redirect(303, `?${new URLSearchParams({ semaine, fait }).toString()}${ancre}`);

export const actions: Actions = {
	ventes: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const semaine = champ(d, 'semaine');
		const vueSemaine = champ(d, 'vue');
		const quand = aJourAu(d);
		if (!quand)
			return fail(400, {
				erreur: '« À jour au » : un jour et une heure sont attendus.',
				ou: 'ventes'
			});
		const lignes = [...d.keys()]
			.filter((k) => k.startsWith('v-') && champ(d, k).trim() !== '')
			.map((k) => ({
				produit_planifiable_id: k.slice(2),
				semaine,
				colis: /^\d+$/.test(champ(d, k).trim()) ? Number(champ(d, k).trim()) : -1
			}));
		if (lignes.length === 0) return fail(400, { erreur: 'Aucune vente saisie.', ou: 'ventes' });
		const r = await executerAction(baseDeDonnees(), appelant, 'entrees.ventes', {
			parametres: { a_jour_au: quand, lignes },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps), ou: 'ventes' });
		const v = r.corps.resultat as { enregistrees: number };
		retour(
			vueSemaine,
			`Ventes enregistrées (${v.enregistrees} ligne${v.enregistrees > 1 ? 's' : ''})`
		);
	},
	importer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const vueSemaine = champ(d, 'vue');
		const quand = aJourAu(d);
		if (!quand)
			return fail(400, {
				erreur: '« À jour au » : un jour et une heure sont attendus.',
				ou: 'import'
			});
		const fichier = d.get('fichier');
		if (!(fichier instanceof File) || fichier.size === 0)
			return fail(400, { erreur: 'Choisissez un fichier.', ou: 'import' });
		if (fichier.size > 1_000_000)
			return fail(400, { erreur: 'Fichier trop gros (1 Mo au plus).', ou: 'import' });
		let fiches;
		try {
			fiches = lireTableau(await fichier.text(), COLONNES);
		} catch (e) {
			if (e instanceof CsvInvalide)
				return fail(400, { erreur: `Fichier refusé : ${e.message}.`, ou: 'import' });
			throw e;
		}
		const lignes = fiches.map((f) => ({
			produit: f.valeurs.produit ?? '',
			semaine: jourDuFichier(f.valeurs.semaine ?? ''),
			colis: /^\d+$/.test(f.valeurs.colis ?? '') ? Number(f.valeurs.colis) : -1
		}));
		const r = await executerAction(baseDeDonnees(), appelant, 'entrees.ventes', {
			parametres: { a_jour_au: quand, lignes },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) {
			// L'API compte les lignes à partir de 1 ; le fichier a son en-tête en ligne 1.
			const refus = messageDeRefus(r.corps);
			const message = (refus.charAt(0).toLowerCase() + refus.slice(1)).replace(
				/([Ll])igne (\d+)/g,
				(_, l: string, n: string) => `${l}igne ${Number(n) + 1} du fichier`
			);
			return fail(r.statut, { erreur: `Fichier refusé en entier : ${message}`, ou: 'import' });
		}
		const v = r.corps.resultat as { enregistrees: number; inchangees: number };
		retour(
			vueSemaine,
			`Fichier importé : ${v.enregistrees} ligne${v.enregistrees > 1 ? 's' : ''} enregistrée${v.enregistrees > 1 ? 's' : ''}${v.inchangees ? `, ${v.inchangees} inchangée${v.inchangees > 1 ? 's' : ''}` : ''}`
		);
	},
	preparer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const lignes = [...d.keys()]
			.filter((k) => k.startsWith('q|'))
			.map((k) => {
				const [, produit_planifiable_id, ferme_id] = k.split('|');
				const v = champ(d, k).trim();
				return {
					ferme_id,
					produit_planifiable_id,
					colis: v === '' ? 0 : /^\d+$/.test(v) ? Number(v) : -1
				};
			});
		const motifs = [...d.keys()]
			.filter((k) => k.startsWith('motif|') && champ(d, k).trim() !== '')
			.map((k) => ({ ferme_id: k.slice(6), motif: champ(d, k).trim() }));
		const r = await executerAction(baseDeDonnees(), appelant, 'entrees.preparer', {
			parametres: { jour_livraison: champ(d, 'jour'), lignes, motifs },
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200)
			// Les quantités et les motifs reviennent à l'écran : rien de ce qui a été changé n'est perdu.
			return fail(r.statut, {
				erreur: messageDeRefus(r.corps),
				ou: 'preparer',
				quantites: Object.fromEntries(
					lignes.map((l) => [`${l.produit_planifiable_id}|${l.ferme_id}`, Math.max(0, l.colis)])
				),
				motifs: Object.fromEntries(motifs.map((m) => [m.ferme_id, m.motif]))
			});
		const c = r.corps.resultat as { numero: number };
		redirect(
			303,
			`/commandes-stock?${new URLSearchParams({ fait: `Brouillon n° ${c.numero} préparé depuis « Entrées en stock » : relisez-le, puis envoyez-le aux fermes` }).toString()}`
		);
	}
};
