// « Planifié, offert, vendu » (lot 10.3, D-128 ; RAP-02 à RAP-08 ; maquette validée v25, raccourci « Rapport
// répartition » de l'écran « Rapports »). Coordination et bureau, en lecture. Un mois de la campagne, une semaine
// ou la campagne entière ; l'export passe par /rapports/csv (action rapports.exporter, tracée).
import { error } from '@sveltejs/kit';
import { lundiDe } from '#lib/metier/entrees.js';
import { ajouterJours, estUnJour, jourDeParis } from '#lib/metier/jours.js';
import { anneeDeCampagne, moisDeCampagne, MOIS_CAMPAGNE } from '#lib/metier/planification.js';
import { campagneEntiere, moisDeLaCampagne } from '#lib/metier/rapports.js';
import { baseDeDonnees } from '#lib/server/application.js';
import { executerAction } from '#lib/server/api/executer.js';
import type { LigneProduit } from '#lib/server/rapports/rapports.js';
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import { lireCampagnes } from '#lib/server/web/planification.js';
import { messageDeRefus } from '#lib/server/web/referentiels.js';
import type { PageServerLoad } from './$types';

export type Rapport = {
	du: string;
	au: string;
	ventes_a_jour_au: string | null;
	incomplete: boolean;
	produits: LigneProduit[];
};

export const load: PageServerLoad = async ({ locals, url }) => {
	const appelant = appelantDeLaSession(locals, ['coordination', 'bureau']);
	const aujourdhui = jourDeParis(new Date());
	const semaine = url.searchParams.get('semaine');
	const annee = Number(url.searchParams.get('campagne')) || anneeDeCampagne(aujourdhui);
	const moisDemande = url.searchParams.get('mois');
	let periode: { du: string; au: string; type: 'mois' | 'semaine' | 'campagne'; mois: number };
	if (semaine && estUnJour(semaine)) {
		const lundi = lundiDe(semaine);
		periode = { du: lundi, au: ajouterJours(lundi, 6), type: 'semaine', mois: 0 };
	} else if (moisDemande === 'tout') {
		periode = { ...campagneEntiere(annee), type: 'campagne', mois: 0 };
	} else {
		const m = Number(moisDemande);
		const mois =
			Number.isInteger(m) && m >= 1 && m <= 12
				? m
				: annee === anneeDeCampagne(aujourdhui)
					? moisDeCampagne(aujourdhui)
					: 1;
		periode = { ...moisDeLaCampagne(annee, mois), type: 'mois', mois };
	}
	const r = await executerAction(baseDeDonnees(), appelant, 'rapports.planifie_offert_vendu', {
		parametres: { du: periode.du, au: periode.au }
	});
	if (r.statut !== 200) error(r.statut, messageDeRefus(r.corps));
	const campagnes = await lireCampagnes(appelant);
	const annees = [
		...new Set([...campagnes.campagnes.map((c) => c.annee), anneeDeCampagne(aujourdhui), annee])
	].sort((a, b) => b - a);
	return {
		rapport: JSON.parse(JSON.stringify(r.corps.resultat)) as Rapport,
		periode,
		annee: anneeDeCampagne(periode.du),
		annees,
		mois: [...MOIS_CAMPAGNE],
		semainePrecedente: ajouterJours(lundiDe(periode.du), -7),
		semaineSuivante: ajouterJours(lundiDe(periode.du), 7)
	};
};
