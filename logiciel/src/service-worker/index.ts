// Fonctionnement sans réseau du relevé du bâtiment (E-30 ; D-063). Le service garde seulement l'application
// elle-même (code, styles, page /batiment) ; jamais une donnée : les relevés et la copie du stock attendu sont dans
// la mémoire du téléphone (IndexedDB), et l'API ne passe jamais par le cache.
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `cageot-${version}`;
const PAGE = '/batiment';
const FICHIERS = [...immutable.map((f) => f.path), ...assets.map((f) => f.path)];

self.addEventListener('install', (evenement) => {
	evenement.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			await cache.addAll(FICHIERS);
			// La page du relevé ne dépend d'aucune donnée : elle se garde dès l'installation.
			await cache.add(PAGE);
			await self.skipWaiting();
		})()
	);
});

self.addEventListener('activate', (evenement) => {
	evenement.waitUntil(
		(async () => {
			for (const cle of await caches.keys()) if (cle !== CACHE) await caches.delete(cle);
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (evenement) => {
	const requete = evenement.request;
	if (requete.method !== 'GET') return;
	const url = new URL(requete.url);
	if (url.origin !== self.location.origin) return;
	const fichier = FICHIERS.includes(url.pathname);
	const page = url.pathname === PAGE && requete.mode === 'navigate';
	if (!fichier && !page) return;

	evenement.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			if (fichier) return (await cache.match(url.pathname)) ?? fetch(requete);
			// La page : le réseau d'abord (version à jour), la copie gardée sinon.
			try {
				const reponse = await fetch(requete);
				if (reponse.ok) await cache.put(PAGE, reponse.clone());
				return reponse;
			} catch {
				return (await cache.match(PAGE)) ?? Response.error();
			}
		})()
	);
});
