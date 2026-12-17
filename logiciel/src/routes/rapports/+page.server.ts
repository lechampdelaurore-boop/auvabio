// Écran « Rapports » (lot 10.3, D-128 ; RAP-01 ; maquette validée v25) : les cinq raccourcis de Zandoly et l'écran
// du Cageot qui remplace chacun. Coordination et bureau.
import { appelantDeLaSession } from '#lib/server/web/appelant.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	appelantDeLaSession(locals, ['coordination', 'bureau']);
	return {};
};
