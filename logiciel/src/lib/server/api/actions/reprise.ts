// Reprise de Zandoly (lot 13.3 ; REP-12, D-133) : les lancements et leurs bilans, en lecture. L'écriture
// se fait par la commande `npm run reprise` sur le serveur, jamais par l'API (fichiers trop gros).
import { listerLancements } from '../../reprise/ecriture';
import { definirAction } from '../action';

export const repriseLancements = definirAction({
	nom: 'reprise.lancements',
	description:
		'Lancements de la reprise de Zandoly, du plus récent au plus ancien : mode, empreinte du dossier, verdict (« écart nul ou expliqué », « écarts », « cas sans décision ») et résumé (créations, cas, écarts, différences). Avec detail, le bilan complet, qui cite les références et les noms lus dans Zandoly.',
	niveau: 1,
	ecriture: false,
	roles: ['administration', 'coordination'],
	parametres: {
		detail: { type: 'booleen', description: 'Rendre le bilan complet de chaque lancement' },
		limite: {
			type: 'entier',
			min: 1,
			max: 100,
			description: 'Nombre de lancements (20 par défaut)'
		}
	},
	exemple: { limite: 5 },
	executer: async ({ ex }, p) =>
		(await listerLancements(ex, p.limite ?? 20)).map(({ bilan, ...l }) => {
			const b = bilan as {
				creations?: Record<string, number>;
				casOuverts?: number;
				casTranches?: number;
				ecarts?: unknown[];
				differences?: unknown[];
			};
			return {
				...l,
				resume: {
					creations: b.creations ?? {},
					cas_ouverts: b.casOuverts ?? 0,
					cas_tranches: b.casTranches ?? 0,
					ecarts: b.ecarts?.length ?? 0,
					differences: b.differences?.length ?? 0
				},
				...(p.detail ? { bilan } : {})
			};
		})
});
