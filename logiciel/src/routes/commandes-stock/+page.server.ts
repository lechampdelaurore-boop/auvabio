// « Commandes de stock » de la coordination (lot 8.3, D-122 ; maquette validée v25, D-119) : préparer une
// commande (jour de livraison, lignes par ferme), l'envoyer aux fermes, l'annuler, et suivre les réponses
// (demandé, promis, manque). Le bureau lit sans agir. Chaque geste appelle une action du catalogue (F25-R01).
import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import type { CommandeStock } from '#lib/commandes-stock/types.js';
import { limiteParDefaut, phraseJours } from '#lib/metier/commandes-stock.js';
import {
	ajouterJours,
	estUnJour,
	instantDeParis,
	jourDeParis,
	jourDeSemaine
} from '#lib/metier/jours.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import {
	aVoirPourLaCoordination,
	reglagesCommandes
} from '#lib/server/commandes-stock/commandes-stock.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { champ } from '#lib/server/web/formulaires.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { Actions, PageServerLoad } from './$types';

const ROLES = ['coordination', 'bureau'] as const;

async function lire<T>(appelant: Parameters<typeof executerAction>[1], nom: string, p = {}) {
	const r = await executerAction(baseDeDonnees(), appelant, nom, { parametres: p });
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	return JSON.parse(JSON.stringify(r.corps.resultat)) as T;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ROLES);
	const coordination = appelant.droits.roles.includes('coordination');
	const maintenant = new Date();
	const aujourdhui = jourDeParis(maintenant);
	const [commandes, fermes, produits, reglages] = await Promise.all([
		lire<CommandeStock[]>(appelant, 'commandes_stock.lister'),
		lire<{ id: string; nom_court: string; etat: string }[]>(appelant, 'fermes.lister'),
		lire<{ id: string; libelle: string }[]>(appelant, 'produits.lister'),
		reglagesCommandes(baseDeDonnees(), maintenant)
	]);
	// Les jours de livraison du stock des cinq semaines à venir (réglage).
	const jours: string[] = [];
	for (let i = 1; i <= 35; i++) {
		const j = ajouterJours(aujourdhui, i);
		if (reglages.jours_livraison.includes(jourDeSemaine(j))) jours.push(j);
	}
	const aModifier = url.searchParams.get('modifier');
	const brouillon = commandes.find((c) => c.id === aModifier && c.etat === 'brouillon') ?? null;
	return {
		coordination,
		commandes,
		// Même calcul que « ma journée » ; les dates arrivent ici en texte, ce qui ne change rien au calcul.
		aVoir: aVoirPourLaCoordination(
			commandes as unknown as Parameters<typeof aVoirPourLaCoordination>[0],
			aujourdhui
		),
		fermes: fermes.filter((f) => f.etat === 'active').map((f) => ({ id: f.id, nom: f.nom_court })),
		produits: produits
			.map((p) => ({ id: p.id, nom: p.libelle }))
			.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
		jours,
		phraseJours: phraseJours(reglages.jours_livraison),
		horaires: reglages.horaires,
		limiteSiEnvoyeeMaintenant: limiteParDefaut(maintenant, reglages.heure_limite).toISOString(),
		brouillon,
		fait: url.searchParams.get('fait')
	};
};

/** Les lignes du formulaire : l-<n>-ferme, l-<n>-produit, l-<n>-colis ; les lignes vides sont ignorées. */
function lignesDuFormulaire(d: FormData) {
	const numeros = [
		...new Set([...d.keys()].filter((k) => /^l-\d+-ferme$/.test(k)).map((k) => k.split('-')[1]))
	];
	return numeros
		.map((n) => ({
			ferme_id: champ(d, `l-${n}-ferme`),
			produit_id: champ(d, `l-${n}-produit`),
			colis: champ(d, `l-${n}-colis`).trim()
		}))
		.filter((l) => l.ferme_id || l.produit_id || l.colis)
		.map((l) => ({ ...l, colis: Number(l.colis) }));
}

const fini = (fait: string) => redirect(303, `?${new URLSearchParams({ fait }).toString()}`);

export const actions: Actions = {
	preparer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const commande = champ(d, 'commande');
		const r = await executerAction(baseDeDonnees(), appelant, 'commandes_stock.preparer', {
			parametres: {
				commande_id: commande || undefined,
				version: commande ? Number(champ(d, 'version')) : undefined,
				jour_livraison: champ(d, 'jour'),
				lignes: lignesDuFormulaire(d)
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200)
			return fail(r.statut, { erreur: messageDeRefus(r.corps), action: 'preparer' });
		const c = r.corps.resultat as { numero: number };
		fini(`Brouillon n° ${c.numero} enregistré : relisez-le, puis envoyez-le aux fermes`);
	},
	envoyer: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const limite = champ(d, 'limite');
		let limiteIso: string | undefined;
		if (limite) {
			const [jour, heure] = limite.split('T');
			if (!estUnJour(jour) || !/^\d{2}:\d{2}$/.test(heure ?? ''))
				return fail(400, { erreur: 'Heure limite : un jour et une heure sont attendus.' });
			limiteIso = instantDeParis(jour, heure).toISOString();
		}
		const r = await executerAction(baseDeDonnees(), appelant, 'commandes_stock.envoyer', {
			parametres: {
				commande_id: champ(d, 'commande'),
				version: Number(champ(d, 'version')),
				limite_reponse: limiteIso
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const c = r.corps.resultat as { numero: number };
		fini(`Commande n° ${c.numero} envoyée : les fermes la voient dans « Mes commandes »`);
	},
	annuler: async ({ locals, request }) => {
		const appelant = appelantDeLaSession(locals, ['coordination']);
		const d = await request.formData();
		const r = await executerAction(baseDeDonnees(), appelant, 'commandes_stock.annuler', {
			parametres: {
				commande_id: champ(d, 'commande'),
				version: Number(champ(d, 'version')),
				motif: champ(d, 'motif').trim()
			},
			cleDemande: champ(d, 'cle') || randomUUID()
		});
		if (r.statut !== 200) return fail(r.statut, { erreur: messageDeRefus(r.corps) });
		const c = r.corps.resultat as { numero: number };
		fini(`Commande n° ${c.numero} annulée`);
	}
};
