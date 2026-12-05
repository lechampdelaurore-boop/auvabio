// Essais de bout en bout : le vrai serveur construit (node build), une vraie base jetable, un vrai navigateur.
// Base : DATABASE_URL_E2E (jamais une base réelle). Clé et jeton d'installation tirés au hasard à chaque lancement.
import { randomBytes } from 'node:crypto';
import { defineConfig } from '@playwright/test';

const PORT = 4173;
process.env.JETON_INSTALLATION_ESSAI ??= randomBytes(16).toString('hex');

export default defineConfig({
	testDir: 'essais',
	globalSetup: './essais/preparer.ts',
	workers: 1,
	use: { baseURL: `http://localhost:${PORT}`, trace: 'off' },
	webServer: {
		command: 'node build',
		port: PORT,
		reuseExistingServer: false,
		env: {
			PORT: String(PORT),
			ORIGIN: `http://localhost:${PORT}`,
			DATABASE_URL: process.env.DATABASE_URL_E2E ?? '',
			CLE_CHIFFREMENT: randomBytes(32).toString('base64'),
			JETON_INSTALLATION: process.env.JETON_INSTALLATION_ESSAI
		}
	}
});
