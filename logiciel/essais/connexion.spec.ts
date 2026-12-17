// Parcours complet, en données fictives : premier compte, activation, connexion en deux temps, déconnexion.
import { readFile } from 'node:fs/promises';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { expect, test, type APIResponse, type Page } from '@playwright/test';
import { codePourPas, pasDeTemps } from '../src/lib/server/securite/second-facteur';

const ADRESSE = 'adam@exemple.invalid';
const MOT_DE_PASSE = 'mot-de-passe-fictif-essai';

/**
 * Le code change toutes les 30 s : s'il reste moins de 5 s dans le pas en cours, on attend le suivant, pour que
 * le code tapé soit encore valable quand le serveur le vérifie (l'essai échouait parfois à la bascule).
 */
async function pasStable(page: Page) {
	const reste = 30_000 - (Date.now() % 30_000);
	if (reste < 5_000) await page.waitForTimeout(reste + 200);
	return pasDeTemps(new Date());
}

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
	await page.getByLabel('Code').fill(codePourPas(secret, (await pasStable(page)) - 1));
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
	await page.getByLabel('Code').fill(codePourPas(secret, await pasStable(page)));
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByText('Bonjour Adam Admin.')).toBeVisible();
	await expect(page.getByText('Vos rôles : Administration, Bureau.')).toBeVisible();

	// Les écrans et l'API ne font qu'un (F25-R01) : la même session appelle l'API.
	const moi = await page.request.post('/api/v1/actions/moi.lire', { data: {} });
	expect(moi.status()).toBe(200);
	expect(((await moi.json()) as { resultat: { roles: string[] } }).resultat.roles.sort()).toEqual([
		'administration',
		'bureau'
	]);

	await essayerReferentiels(page, ((await moi.json()) as { resultat: { id: string } }).resultat.id);

	// Clé physique (D-068) : une clé imitée par le navigateur lui-même (authentificateur virtuel de Chromium).
	const cdp = await context.newCDPSession(page);
	await cdp.send('WebAuthn.enable');
	await cdp.send('WebAuthn.addVirtualAuthenticator', {
		options: {
			protocol: 'ctap2',
			transport: 'usb',
			hasResidentKey: false,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true
		}
	});
	await page.goto('/');
	await page.getByRole('link', { name: 'Mon compte (clés physiques)' }).click();
	await expect(page.getByText('Aucune clé physique.')).toBeVisible();
	await page.getByLabel('Nom de la clé').fill('clé bleue');
	await page.getByRole('button', { name: 'Ajouter une clé physique' }).click();
	await expect(page.getByRole('status')).toContainText('Clé « clé bleue » ajoutée.');
	await expect(page.getByRole('region', { name: 'Clés physiques' })).toContainText('clé bleue');
	await page.goto('/');

	const temoin = (await context.cookies()).find((c) => c.name === 'cageot_session');
	expect(temoin?.httpOnly).toBe(true);
	expect(temoin?.sameSite).toBe('Lax');

	await page.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(page).toHaveURL(/\/connexion$/);
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Se connecter' })).toBeVisible();

	const photo = await page.request.get('/photos/6f1c2b0a-1d2e-4c3b-9a8f-0e1d2c3b4a59');
	expect(photo.status()).toBe(401);

	const installation = await page.goto('/installation');
	expect(installation?.status()).toBe(404);

	// Second temps par la clé physique, sans code.
	await page.goto('/connexion');
	await page.getByLabel('Adresse électronique').fill(ADRESSE);
	await page.getByLabel('Mot de passe').fill(MOT_DE_PASSE);
	await page.getByRole('button', { name: 'Continuer' }).click();
	await expect(page).toHaveURL(/\/connexion\/code/);
	await page.getByRole('button', { name: 'Utiliser ma clé physique' }).click();
	await expect(page.getByText('Bonjour Adam Admin.')).toBeVisible();
	await page.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(page).toHaveURL(/\/connexion$/);
});

test('API : catalogue public, actions refusées sans connexion', async ({ request }) => {
	const catalogue = await request.get('/api/v1/catalogue');
	expect(catalogue.status()).toBe(200);
	const { actions } = (await catalogue.json()) as { actions: { nom: string }[] };
	expect(actions.map((a) => a.nom)).toContain('reglages.modifier');
	const anonyme = await request.post('/api/v1/actions/moi.lire', { data: {} });
	expect(anonyme.status()).toBe(401);
	const fausseCle = await request.post('/api/v1/actions/moi.lire', {
		data: {},
		headers: { authorization: 'Bearer cageot_cle_inventee' }
	});
	expect(fausseCle.status()).toBe(401);
	// Connecteur pour assistant (D-066) : rien sans clé d'accès de service.
	const mcpAnonyme = await request.post('/mcp', {
		data: { jsonrpc: '2.0', id: 1, method: 'tools/list' }
	});
	expect(mcpAnonyme.status()).toBe(401);
	expect(mcpAnonyme.headers()['www-authenticate']).toBe('Bearer');
});

test('en-têtes de protection sur chaque page', async ({ request }) => {
	const reponse = await request.get('/');
	expect(reponse.headers()['x-frame-options']).toBe('DENY');
	expect(reponse.headers()['x-content-type-options']).toBe('nosniff');
});

/** Une photo PNG d'un pixel, pour l'appareil photo simulé. */
const PIXEL = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

/**
 * Relevé du bâtiment sans réseau (lot 3.3, E-30, CTRL-08) : la page s'ouvre en chambre froide, trois relevés et
 * une photo restent sur le téléphone, même après un rechargement, puis partent une seule fois au retour du réseau.
 */
async function essayerReleveHorsLigne(
	page: Page,
	appel: (action: string, parametres: Record<string, unknown>) => Promise<APIResponse>,
	zoneId: string
) {
	const produits = (await (await appel('produits.lister', {})).json()) as {
		resultat: { id: string; libelle: string }[];
	};
	const fermes = (await (await appel('fermes.lister', {})).json()) as {
		resultat: { id: string }[];
	};
	const cree = await appel('stock.lots.creer', {
		produit_id: produits.resultat.find((p) => p.libelle === 'Carotte, colis 10 kg')?.id,
		ferme_id: fermes.resultat[0].id,
		quantite: 6,
		zone_id: zoneId
	});
	expect(cree.status()).toBe(200);
	const { numero } = ((await cree.json()) as { resultat: { numero: string } }).resultat;

	await page.goto('/batiment');
	await expect(page.getByText(/Stock attendu copié le/)).toBeVisible();
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await page.reload();
	await expect(page.getByText(/Stock attendu copié le/)).toBeVisible();

	// Chambre froide : plus de réseau. La page se rouvre quand même.
	await page.context().setOffline(true);
	await page.reload();
	await expect(page.getByText(/Stock attendu copié le/)).toBeVisible();
	const compteur = page.getByRole('status');
	for (const [i, colis] of ['5', '6', '4'].entries()) {
		await page.getByLabel(`Colis comptés, lot ${numero}`).fill(colis);
		if (i === 0) {
			await page.getByLabel(`Photo du lot ${numero}`).setInputFiles({
				name: 'photo.png',
				mimeType: 'image/png',
				buffer: PIXEL
			});
			await expect(page.getByText('Photo (1)')).toBeVisible();
		}
		await page.getByRole('button', { name: 'Enregistrer le relevé' }).click();
		await expect(compteur).toContainText(`${i + 1} relevé`);
	}
	await expect(compteur).toContainText('3 relevés et 1 photo en attente d’envoi');
	// Rien n'est effacé, même si la page se recharge sans réseau.
	await page.reload();
	await expect(page.getByRole('status')).toContainText('3 relevés et 1 photo en attente d’envoi');

	await page.context().setOffline(false);
	await page.getByRole('button', { name: 'Envoyer maintenant' }).click();
	await expect(page.getByRole('status')).toContainText('Tout est envoyé', { timeout: 15_000 });

	const miennes = (await (await appel('requetes.lister_miennes', {})).json()) as {
		resultat: { id: string; type: string; etat: string; lignes: { quantite: number }[] }[];
	};
	const releves = miennes.resultat.filter((q) => q.type === 'releve_stock');
	expect(releves).toHaveLength(3);
	expect(releves.every((q) => q.etat === 'envoyee')).toBe(true);
	expect(releves.map((q) => q.lignes[0].quantite).sort()).toEqual([4, 5, 6]);
	const photos: number[] = [];
	for (const q of releves) {
		const r = await appel('stock.photos.lister', { requete_id: q.id });
		photos.push(((await r.json()) as { resultat: unknown[] }).resultat.length);
	}
	expect(photos.sort()).toEqual([0, 0, 1]);
	await page.goto('/');
}

/** Écrans des référentiels (lot 1.4) : chaque bouton passe par une action du catalogue. */
async function essayerReferentiels(page: Page, idAdam: string) {
	// Adam se donne le rôle « coordination » pour l'essai (données fictives).
	const role = await page.request.post('/api/v1/actions/utilisateurs.attribuer_role', {
		data: { parametres: { utilisateur_id: idAdam, role: 'coordination' } },
		headers: { 'cle-demande': `essai-role-${Date.now()}` }
	});
	expect(role.status()).toBe(200);

	await page.goto('/');
	await page.getByRole('link', { name: 'Référentiels' }).click();
	await page.getByRole('link', { name: 'Familles' }).click();
	await page.getByLabel('Nom *').fill('Racines');
	await page.getByRole('button', { name: 'Ajouter' }).click();
	await expect(page.getByRole('status')).toContainText('Enregistré');
	await expect(page.getByRole('cell', { name: 'Racines' })).toBeVisible();

	await page.goto('/referentiels/produits-planifiables');
	await page.getByLabel('Nom (« Carotte ») *').fill('Carotte');
	await page.getByLabel('Famille *').selectOption({ label: 'Racines' });
	await page.getByRole('button', { name: 'Ajouter' }).click();
	await expect(page.getByRole('cell', { name: 'Carotte' })).toBeVisible();

	await page.goto('/referentiels/conditionnements');
	await page.getByLabel(/Nom \(« colis 10 kg »/).fill('colis 10 kg');
	await page.getByLabel('Poids net par colis, en grammes').fill('10000');
	await page.getByRole('button', { name: 'Ajouter' }).click();
	await expect(page.getByRole('cell', { name: 'colis 10 kg' })).toBeVisible();

	await page.goto('/referentiels/emballages');
	await page.getByLabel(/Code en majuscules/).fill('PH');
	await page.getByLabel(/Nom \(« petite haute »/).fill('Petite haute');
	await page.getByRole('button', { name: 'Ajouter' }).click();
	await expect(page.getByRole('cell', { name: 'Petite haute' })).toBeVisible();

	await page.goto('/referentiels/produits');
	const ajouterCarotte = async () => {
		await page.getByLabel('Produit planifiable (« Carotte ») *').selectOption({ label: 'Carotte' });
		await page
			.getByLabel('Conditionnement (« colis 10 kg ») *')
			.selectOption({ label: 'colis 10 kg' });
		await page.getByLabel(/^Ce qui le distingue/).fill('Carotte, colis 10 kg');
		await page.getByLabel(/^Poids par colis/).fill('10000');
		await page.getByLabel(/^Type de caisse/).selectOption({ label: 'PH (Petite haute)' });
		await page.getByRole('button', { name: 'Ajouter' }).click();
	};
	await ajouterCarotte();
	const ligne = page.getByRole('row', { name: /Carotte, colis 10 kg/ });
	await expect(ligne).toContainText('PH');
	// S1-01 à l'écran : le doublon est refusé avec un message clair.
	await ajouterCarotte();
	await expect(page.getByRole('alert')).toContainText('Ce produit existe déjà');

	// S1-04 à l'écran : désactiver, puis réactiver.
	await page.goto('/referentiels/produits');
	await ligne.getByRole('button', { name: 'Désactiver' }).click();
	await expect(ligne).toContainText('non');
	await ligne.getByRole('button', { name: 'Réactiver' }).click();
	await expect(ligne).toContainText('oui');

	// Import : simulation d'abord, puis import pour de bon. La zone du fichier fictif doit exister.
	const appel = (action: string, parametres: Record<string, unknown>) =>
		page.request.post(`/api/v1/actions/${action}`, {
			data: { parametres },
			headers: { 'cle-demande': `essai-${action}-${Date.now()}` }
		});
	const site = (await (await appel('sites.creer', { nom: 'Plateforme principale' })).json()) as {
		resultat: { id: string };
	};
	const zone = await appel('zones.creer', { site_id: site.resultat.id, nom: 'Chambre froide' });
	expect(zone.status()).toBe(200);
	const zoneId = ((await zone.json()) as { resultat: { id: string } }).resultat.id;
	await page.goto('/referentiels/produits/import');
	const csv = (await readFile(new URL('./donnees/produits-fictifs.csv', import.meta.url), 'utf8'))
		.replaceAll(' {s}', '')
		.replaceAll('{s}', 'e2e')
		.replaceAll('{S}', '');
	await page.getByLabel('Fichier CSV').setInputFiles({
		name: 'produits.csv',
		mimeType: 'text/csv',
		buffer: Buffer.from(csv)
	});
	await page.getByRole('button', { name: 'Simuler l’import' }).click();
	await expect(page.getByText('Simulation : rien n’a été écrit')).toBeVisible();
	await expect(
		page.getByText(/Ligne 2 \(Carotte, colis 10 kg\) : ce produit existe déjà/)
	).toBeVisible();
	await page.getByRole('button', { name: /Importer pour de bon/ }).click();
	await expect(page.getByRole('status')).toContainText('Import terminé');

	// Écran des requêtes (lot 2) : vide tant qu'aucune saisie n'est envoyée.
	await page.goto('/');
	await page.getByRole('link', { name: 'Requêtes' }).click();
	await expect(page.getByText('Rien à contrôler.')).toBeVisible();

	// Écran du stock (lot 3.1) : faire entrer un lot, enregistrer une sortie, retrouver le lot.
	const secteur = (await (await appel('secteurs.creer', { nom: 'Nord' })).json()) as {
		resultat: { id: string };
	};
	expect(
		(
			await appel('fermes.creer', {
				nom: 'Ferme des Alouettes',
				nom_court: 'Alouettes',
				secteur_id: secteur.resultat.id
			})
		).status()
	).toBe(200);
	await page.goto('/');
	await page.getByRole('link', { name: 'Stock', exact: true }).click();
	await expect(page.getByText('Aucun lot.')).toBeVisible();
	const entree = page.locator('form[action="?/entrer"]');
	await entree.locator('select[name="produit_id"]').selectOption({ label: 'Carotte, colis 10 kg' });
	await entree.locator('select[name="ferme_id"]').selectOption({ label: 'Alouettes' });
	await entree.locator('input[name="quantite"]').fill('10');
	await page.getByRole('button', { name: 'Faire entrer' }).click();
	await expect(page.getByRole('status')).toContainText('Enregistré');
	const lot = page.getByRole('row', { name: /Carotte, colis 10 kg/ });
	await expect(lot.getByRole('cell').nth(8)).toHaveText('10');
	const numero = (await lot.getByRole('button').first().textContent())?.trim() ?? '';
	expect(numero).toMatch(/^L-\d{2}-\d{5}$/);
	await lot.getByLabel(`Colis du lot ${numero}`).fill('4');
	await lot.getByLabel(`Motif du lot ${numero}`).fill('expédition');
	await lot.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(
		page
			.getByRole('row', { name: /Carotte, colis 10 kg/ })
			.getByRole('cell')
			.nth(8)
	).toHaveText('6');
	// Trop de colis : refus clair, rien ne change.
	await page
		.getByRole('row', { name: /Carotte, colis 10 kg/ })
		.getByLabel(`Colis du lot ${numero}`)
		.fill('7');
	await page
		.getByRole('row', { name: /Carotte, colis 10 kg/ })
		.getByRole('button', { name: 'Enregistrer' })
		.click();
	await expect(page.getByRole('alert')).toContainText('pas assez de colis');
	await page.goto(`/stock?lot=${numero}`);
	const trace = page.getByRole('region', { name: 'Traçabilité du lot' });
	await expect(trace).toContainText(`Lot ${numero}`);
	await expect(trace).toContainText('sortie (-4), « expédition »');

	// Perte depuis la fiche du lot, avec la règle des 15 jours (D-081) : lot entré aujourd'hui, Le Cageot propose
	// la ferme ; la coordination confirme. Puis justificatif pour la ferme : brouillon, relu, envoyé (E-28).
	const fichePerte = page.getByRole('form', { name: 'Perte du lot' });
	await expect(fichePerte).toContainText('Le Cageot propose : à la charge de la ferme');
	await expect(fichePerte.getByLabel(`Confirmer la proposition, lot ${numero}`)).toBeChecked();
	await fichePerte.getByLabel('Colis').fill('1');
	await fichePerte.getByLabel('Motif', { exact: true }).fill('colis écrasé');
	await fichePerte.getByRole('button', { name: 'Enregistrer la perte' }).click();
	await expect(page.getByRole('status')).toContainText('Enregistré');
	await expect(trace).toContainText('lot de 0 jour : à la charge de la ferme : colis non payés');
	await expect(trace).toContainText('À reporter dans l’outil de vente : prix à 0 €');
	await page.getByRole('button', { name: 'Justificatif pour la ferme' }).click();
	const texte = page.getByLabel('Texte du justificatif');
	await expect(texte).toHaveValue(/Perte : 1 colis, soit 10 kg\./);
	await page.getByRole('button', { name: 'J’ai relu' }).click();
	await page.getByRole('button', { name: 'Envoyer à la ferme' }).click();
	await expect(page.getByRole('heading', { name: /envoyé à la ferme/ })).toBeVisible();

	// Calendrier des ventes (lot 4) : créer une tournée, engendrer ses dates, annuler une date, déclarer une
	// indisponibilité.
	expect(
		(await appel('debouches.creer', { code: 'magasin', nom: 'Magasin', ordre: 1 })).status()
	).toBe(200);
	await page.goto('/');
	await page.getByRole('link', { name: 'Calendrier des ventes' }).click();
	await expect(page.getByText('Aucune date de vente sur cette période.')).toBeVisible();
	await page.getByText('Nouvelle tournée').click();
	const nouvelle = page.locator('form[action="?/creerTournee"]');
	await nouvelle.locator('input[name="nom"]').fill('T-MER');
	await nouvelle.locator('select[name="jour_livraison"]').selectOption({ label: 'mercredi' });
	await nouvelle.getByRole('checkbox', { name: 'Magasin', exact: true }).check();
	await nouvelle.getByRole('checkbox', { name: 'Nord', exact: true }).check();
	await nouvelle
		.getByLabel('Jour de livraison des fermes, Nord, nouvelle tournée')
		.selectOption('-1');
	await page.getByRole('button', { name: 'Créer la tournée' }).click();
	await expect(page.getByRole('status')).toContainText('Enregistré');
	await expect(page.getByRole('heading', { name: 'T-MER' })).toBeVisible();
	await page.getByRole('button', { name: 'Engendrer les dates maintenant' }).click();
	const premiere = page.getByRole('row', { name: /T-MER/ }).first();
	await expect(premiere).toContainText('offres ouvertes');
	await expect(premiere).toContainText(/Nord : \w+ \d+\/\d+, 07:00-09:00, Plateforme principale/);
	await premiere.locator('select[name="etat"]').selectOption('annulee');
	await premiere.locator('input[name="motif"]').fill('route coupée');
	await premiere.getByRole('button', { name: 'Valider' }).click();
	await expect(page.getByRole('row', { name: /T-MER/ }).first()).toContainText(
		'annulée (route coupée)'
	);
	const indispo = page.locator('form[action="?/declarer"]');
	await indispo.locator('input[name="du"]').fill('2027-07-01');
	await indispo.locator('input[name="au"]').fill('2027-07-15');
	await page.getByRole('button', { name: 'Déclarer indisponible' }).click();
	await expect(page.getByRole('region', { name: 'Indisponibilités' })).toContainText('Alouettes');

	// Livreur extérieur (D-069) : un lien pour un jour et une tournée, ouvert sans compte, puis révoqué.
	const aVenir = (await (
		await appel('calendrier.dates.lister', {
			du: new Date().toISOString().slice(0, 10),
			au: new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10)
		})
	).json()) as { resultat: { jour: string; tournee: string; etat: string }[] };
	const jourLivreur = aVenir.resultat.find(
		(d) => d.tournee === 'T-MER' && d.etat === 'ouverte'
	)!.jour;
	const livreur = page.getByRole('region', { name: 'Livreurs extérieurs' });
	await livreur.getByLabel('Nom du livreur').fill('Transporteur essai');
	await livreur.getByLabel('Jour').fill(jourLivreur);
	await livreur.getByLabel('Tournée').selectOption({ label: 'T-MER' });
	await livreur.getByRole('button', { name: 'Créer le lien du livreur' }).click();
	const lienLivreur = await page.getByLabel('Lien du livreur').inputValue();
	expect(lienLivreur).toMatch(/\/livreur\/[A-Za-z0-9_-]+$/);
	const vueLivreur = await page.context().browser()!.newContext();
	const pageLivreur = await vueLivreur.newPage();
	await pageLivreur.goto(lienLivreur);
	await expect(pageLivreur.getByRole('heading', { level: 1 })).toContainText('Tournée T-MER');
	await expect(pageLivreur.getByText(/Nord : .*07:00-09:00, Plateforme principale/)).toBeVisible();
	await page.goto('/calendrier');
	await page
		.getByRole('region', { name: 'Livreurs extérieurs' })
		.getByRole('button', { name: 'Révoquer' })
		.click();
	await expect(page.getByRole('status')).toContainText('Enregistré');
	const refusLivreur = await pageLivreur.goto(lienLivreur);
	expect(refusLivreur?.status()).toBe(410);
	await vueLivreur.close();

	// Proposition d'un assistant (F25-R12) : l'assistant propose de fermer une date ; rien ne change avant que
	// la personne confirme dans l'écran « Propositions à confirmer ».
	const acces = (await (
		await appel('acces_service.creer', { nom: 'Assistant essai', role: 'coordination', niveau: 3 })
	).json()) as { resultat: { cle_secrete: string } };
	const jour = (decalage: number) =>
		new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
	const listees = (await (
		await appel('calendrier.dates.lister', { du: jour(0), au: jour(40) })
	).json()) as { resultat: { id: string; version: number; etat: string }[] };
	const ouverte = listees.resultat.find((d) => d.etat === 'ouverte');
	expect(ouverte).toBeDefined();
	const proposee = await page.request.post('/api/v1/actions/calendrier.dates.fermer', {
		data: {
			parametres: { id: ouverte?.id, version: ouverte?.version, etat: 'fermee', motif: 'grève' },
			raison: 'Grève des transports annoncée.'
		},
		headers: {
			authorization: `Bearer ${acces.resultat.cle_secrete}`,
			'cle-demande': `essai-proposition-${Date.now()}`
		}
	});
	expect(proposee.status()).toBe(202);
	await page.goto('/');
	await page.getByRole('link', { name: 'Propositions des assistants' }).click();
	const carte = page.getByRole('article', { name: 'Proposition de Assistant essai' });
	await expect(carte).toContainText('Grève des transports annoncée.');
	await carte.getByRole('button', { name: 'Confirmer' }).click();
	await expect(page.getByRole('status')).toContainText('Proposition confirmée');
	await page.goto('/calendrier');
	await expect(page.getByText('fermée (grève)')).toBeVisible();

	// Le même assistant lit par le connecteur MCP (D-066), avec sa clé : des outils de lecture seulement.
	const transport = new StreamableHTTPClientTransport(new URL('/mcp', page.url()), {
		requestInit: { headers: { authorization: `Bearer ${acces.resultat.cle_secrete}` } }
	});
	const assistant = new Client({ name: 'assistant-essai', version: '1.0.0' });
	await assistant.connect(transport);
	const outils = (await assistant.listTools()).tools.map((t) => t.name);
	expect(outils).toContain('journee_resume');
	expect(outils).not.toContain('calendrier_dates_fermer');
	const trouve = await assistant.callTool({
		name: 'recherche_lancer',
		arguments: { texte: 'alouet' }
	});
	expect(JSON.stringify(trouve.content)).toContain('Alouettes');
	await assistant.close();

	// Vigilance (D-067) : le même assistant demande tout exporter ; il est suspendu, l'alerte apparaît, la
	// personne le réactive et l'alerte se ferme.
	const exporter = await page.request.post('/api/v1/actions/export.complet', {
		data: { parametres: {} },
		headers: { authorization: `Bearer ${acces.resultat.cle_secrete}` }
	});
	expect(exporter.status()).toBe(403);
	const suspendu = await page.request.post('/api/v1/actions/moi.lire', {
		data: {},
		headers: { authorization: `Bearer ${acces.resultat.cle_secrete}` }
	});
	expect(suspendu.status()).toBe(401);
	await page.goto('/');
	await page.getByRole('link', { name: 'Alertes et assistants' }).click();
	const alerte = page.getByRole('article', { name: 'Alerte ouverte' });
	await expect(alerte).toContainText('Assistant essai');
	await expect(page.getByRole('region', { name: 'Accès des assistants' })).toContainText(
		'suspendu'
	);
	await alerte.getByRole('button', { name: 'Réactiver l’assistant' }).click();
	await expect(page.getByRole('status')).toContainText('Accès réactivé');
	await expect(page.getByText('Aucune alerte ouverte.')).toBeVisible();
	const revenu = await page.request.post('/api/v1/actions/moi.lire', {
		data: {},
		headers: { authorization: `Bearer ${acces.resultat.cle_secrete}` }
	});
	expect(revenu.status()).toBe(200);

	await essayerReleveHorsLigne(page, appel, zoneId);
	await page.goto('/');
}
