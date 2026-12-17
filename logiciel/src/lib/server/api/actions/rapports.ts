// Actions des rapports (lot 10.2 ; modèle des données § 17.3 ; D-128). Lecture : niveau 1 ; export : niveau 2, car il
// sort de l'outil des chiffres de plusieurs fermes ; chaque export est inscrit au journal des accès (RAP-10).
import { journalAcces } from '../../base/schema';
import { exporter, planifieOffertVendu, TABLEAUX } from '../../rapports/rapports';
import { definirAction } from '../action';

const jour = (description: string) => ({ type: 'texte', longueurMax: 10, description }) as const;

export const rapportsPlanifieOffertVendu = definirAction({
	nom: 'rapports.planifie_offert_vendu',
	description:
		'Rapport « Planifié, offert, vendu » d’une période (au plus 400 jours), dans l’unité de chaque produit planifiable (kg ou pièces) avec l’équivalent en colis : planifié de chaque ferme (réparti jour par jour), offres envoyées ou validées des fermes, ventes saisies ou importées (par produit seulement) et leur date de mise à jour, taux de réalisation et taux d’offre. Lecture seule.',
	niveau: 1,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		du: { ...jour('Premier jour, AAAA-MM-JJ'), obligatoire: true },
		au: { ...jour('Dernier jour, AAAA-MM-JJ'), obligatoire: true }
	},
	exemple: { du: '2026-12-01', au: '2026-12-31' },
	executer: async ({ ex }, p) => planifieOffertVendu(ex, p.du, p.au)
});

export const rapportsExporter = definirAction({
	nom: 'rapports.exporter',
	description:
		'Un tableau en fichier CSV (séparateur point-virgule, virgule décimale) : « offres » (offres reçues d’une date de vente : date_vente_id), « planification » (planification en cours d’une campagne : campagne_id), « planifie_offert_vendu » (du, au) ou « stock » (lots non vides). Rend le nom du fichier, son contenu et le nombre de lignes ; chaque export est inscrit au journal des accès.',
	niveau: 2,
	ecriture: false,
	roles: ['coordination', 'bureau'],
	parametres: {
		tableau: {
			type: 'liste',
			valeurs: TABLEAUX,
			obligatoire: true,
			description: 'Le tableau à exporter'
		},
		du: jour('Premier jour (planifie_offert_vendu), AAAA-MM-JJ'),
		au: jour('Dernier jour (planifie_offert_vendu), AAAA-MM-JJ'),
		date_vente_id: { type: 'uuid', description: 'Date de vente (offres)' },
		campagne_id: { type: 'uuid', description: 'Campagne (planification)' }
	},
	exemple: { tableau: 'planifie_offert_vendu', du: '2026-12-01', au: '2026-12-31' },
	executer: async ({ ex, base, appelant, instant }, p) => {
		const e = await exporter(ex, appelant.droits, p.tableau, p, instant);
		await base.insert(journalAcces).values({
			utilisateurId: appelant.type === 'utilisateur' ? appelant.id : null,
			accesId: appelant.type === 'acces' ? appelant.id : null,
			action: 'export',
			resultat: `export ${p.tableau} : ${e.lignes} lignes`
		});
		return e;
	}
});
