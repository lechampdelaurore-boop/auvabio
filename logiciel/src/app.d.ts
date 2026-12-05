// See https://svelte.dev/docs/kit/types#app.d.ts
import type { SessionOuverte } from '#lib/server/comptes/connexion.js';

declare global {
	namespace App {
		interface Locals {
			/** Session ouverte de la personne, ou null (lue dans hooks.server.ts). */
			session: SessionOuverte | null;
		}
	}
}

export {};
