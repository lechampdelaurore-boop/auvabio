// Bac à sable (F25-R22, D-058) : remet à zéro une base d'essai et y charge le jeu de base, entièrement fictif.
// Usage : DATABASE_URL_BAC_A_SABLE=postgres://…/cageot_bac_a_sable npm run bac-a-sable
// Par prudence, le nom de la base doit contenir « bac_a_sable » ou « essai » : une vraie base n'est jamais effacée.
// Les liens d'activation et la clé de l'assistant A s'affichent une seule fois, pour la personne qui lance la commande.
import { appliquerMigrations } from './migrations.js';
import { chargerJeuDeBase } from '../src/lib/server/bac-a-sable/jeu-de-base';
import { creerBase } from '../src/lib/server/base/connexion';

export function baseAutorisee(adresse: string) {
	const nom = new URL(adresse).pathname.replace(/^\//, '');
	return /bac_a_sable|essai/.test(nom);
}

async function principal() {
	const adresse = process.env.DATABASE_URL_BAC_A_SABLE;
	if (!adresse) throw new Error('DATABASE_URL_BAC_A_SABLE manquante');
	if (!baseAutorisee(adresse)) {
		throw new Error('refus : le nom de la base doit contenir « bac_a_sable » ou « essai »');
	}
	const { sql, db } = creerBase(adresse, { connexionsMax: 1 });
	try {
		await sql`DROP SCHEMA public CASCADE`;
		await sql`CREATE SCHEMA public`;
		await appliquerMigrations(sql, new URL('../migrations', import.meta.url).pathname);
		const jeu = await chargerJeuDeBase(db);
		console.log('Bac à sable remis à zéro : jeu de base fictif chargé.');
		console.log('Liens d’activation (à ouvrir sur l’adresse du bac à sable) :');
		for (const i of jeu.invitations) console.log(`  ${i.nom} (${i.role}) : ${i.lien}`);
		console.log(
			`Clé de l’assistant A (lecture seule), montrée une seule fois : ${jeu.cleAssistant}`
		);
	} finally {
		await sql.end();
	}
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
	principal().catch((e: unknown) => {
		console.error(e instanceof Error ? e.message : e);
		process.exit(1);
	});
}
