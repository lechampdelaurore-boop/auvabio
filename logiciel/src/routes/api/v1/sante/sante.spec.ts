import { describe, expect, it } from 'vitest';
import { GET } from './+server';

describe('GET /api/v1/sante', () => {
	it('répond « ok » sans aucune donnée de l’association', async () => {
		// L'objet de requête n'est pas lu par cette route.
		const reponse = await GET({} as Parameters<typeof GET>[0]);
		expect(reponse.status).toBe(200);
		expect(reponse.headers.get('cache-control')).toBe('no-store');
		expect(await reponse.json()).toEqual({ etat: 'ok', service: 'le-cageot', api: 'v1' });
	});
});
