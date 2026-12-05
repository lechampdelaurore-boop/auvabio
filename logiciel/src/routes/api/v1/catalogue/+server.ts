// Catalogue des actions (F25-R02) : nom, description en français, niveau, rôles, paramètres, exemple fictif.
import { json } from '@sveltejs/kit';
import { decrireCatalogue } from '#lib/server/api/catalogue.js';
import { VERSION_API } from '#lib/version.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	json({ version: VERSION_API, actions: decrireCatalogue() });
