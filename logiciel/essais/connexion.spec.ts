// Parcours complet, en données fictives : premier compte, activation, connexion en deux temps, déconnexion.
import { expect, test } from '@playwright/test';
import { codePourPas, pasDeTemps } from '../src/lib/server/securite/second-facteur';

const ADRESSE = 'adam@exemple.invalid';
const MOT_DE_PASSE = 'mot-de-passe-fictif-essai';

test('premier compte, activation, connexion en deux temps, déconnexion', async ({
	page,
	context
}) => {
	await page.goto('/installation');
	await page.getByLabel('Nom affiché').fill('Adam Admin');
	await page.getByLabel('Adresse électronique').fill(ADRESSE);
	await page.getByLabel(/Jeton d'installation/).fill(process.env.JETON_INSTALLATION_ESSAI ?? '');
	await page.getByRole('button', { name: 'Créer le premier compte' }).click();
	await expect(page).toHaveURL(/\/invitation\//);

	await page.getByLabel('Mot de passe', { exact: true }).fill(MOT_DE_PASSE);
	await page.getByLabel('Le même, une seconde fois').fill(MOT_DE_PASSE);
	await page.getByRole('button', { name: 'Continuer' }).click();
	const secret = (await page.getByLabel('Clé à recopier').textContent())?.trim() ?? '';
	expect(secret).toMatch(/^[A-Z2-7]{32}$/);
	// Le pas précédent (accepté) à l'activation laisse le pas courant libre pour la connexion.
	await page.getByLabel('Code').fill(codePourPas(secret, pasDeTemps(new Date()) - 1));
	await page.getByRole('button', { name: 'Activer mon compte' }).click();
	await expect(page).toHaveURL(/\/connexion\?active/);
	await expect(page.getByRole('status')).toContainText('Votre compte est prêt');

	await page.getByLabel('Adresse électronique').fill(ADRESSE);
	await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe-1');
	await page.getByRole('button', { name: 'Continuer' }).click();
	await expect(page.getByRole('alert')).toContainText('Adresse ou mot de passe incorrect');

	await page.getByLabel('Mot de passe').fill(MOT_DE_PASSE);
	await page.getByRole('button', { name: 'Continuer' }).click();
	await expect(page).toHaveURL(/\/connexion\/code/);
	// Sans le second facteur, l'accueil ne connaît personne (S0-05).
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Se connecter' })).toBeVisible();

	await page.goto('/connexion/code');
	await page.getByLabel('Code').fill('000000');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toContainText('Code incorrect');
	await page.getByLabel('Code').fill(codePourPas(secret, pasDeTemps(new Date())));
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByText('Bonjour Adam Admin.')).toBeVisible();
	await expect(page.getByText('Vos rôles : Administration, Bureau.')).toBeVisible();

	const temoin = (await context.cookies()).find((c) => c.name === 'cageot_session');
	expect(temoin?.httpOnly).toBe(true);
	expect(temoin?.sameSite).toBe('Lax');

	await page.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(page).toHaveURL(/\/connexion$/);
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Se connecter' })).toBeVisible();

	const installation = await page.goto('/installation');
	expect(installation?.status()).toBe(404);
});

test('en-têtes de protection sur chaque page', async ({ request }) => {
	const reponse = await request.get('/');
	expect(reponse.headers()['x-frame-options']).toBe('DENY');
	expect(reponse.headers()['x-content-type-options']).toBe('nosniff');
});
