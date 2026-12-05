// Une photo de relevé (E-27, D-062), pour la personne connectée qui a le droit de voir son lot.
import { error } from '@sveltejs/kit';
import { baseDeDonnees } from '#lib/server/application.js';
import { Introuvable } from '#lib/server/base/objets.js';
import { lirePhoto } from '#lib/server/stock/photos.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.session) error(401, 'Connexion nécessaire.');
	try {
		const p = await lirePhoto(baseDeDonnees(), locals.session.droits, params.id);
		return new Response(new Uint8Array(p.octets), {
			headers: {
				'content-type': p.typeMime,
				'cache-control': 'private, max-age=86400, immutable',
				etag: `"${p.empreinte}"`,
				'content-security-policy': "default-src 'none'"
			}
		});
	} catch (e) {
		if (e instanceof Introuvable) error(404, 'Photo introuvable.');
		throw e;
	}
};
