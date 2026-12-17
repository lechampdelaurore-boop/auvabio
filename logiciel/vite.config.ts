import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.base.test.ts']
				}
			},
			{
				// Tests sur une vraie base PostgreSQL (DATABASE_URL_TEST), un fichier après l'autre.
				extends: './vite.config.ts',
				test: {
					name: 'base',
					environment: 'node',
					include: ['src/**/*.base.test.ts'],
					globalSetup: ['src/lib/server/base/essais/preparer.ts'],
					fileParallelism: false,
					testTimeout: 15000,
					// Chaque fichier crée sa base, applique toutes les migrations et charge le jeu de base :
					// plus de dix secondes sur une machine de contrôle chargée.
					hookTimeout: 60000
				}
			}
		]
	}
});
