// Sauvegarde et restauration logiques du Cageot (lot 0.5, D-053), indépendantes de l'hébergeur (E2.4).
// Format ouvert : JSON, une liste de lignes par table, chaque ligne telle que PostgreSQL la décrit (to_jsonb).
// Le fichier de sauvegarde est chiffré (AES-256-GCM) avec la clé de sauvegarde de l'association (E1.4),
// distincte de la clé de l'installation, et gardée à part par l'association.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

/** Tables, dans l'ordre où les restaurer (une table après celles qu'elle désigne). Les sessions ne sont pas gardées. */
export const TABLES = [
	'secteur',
	'ferme',
	'famille',
	'debouche',
	'emballage',
	'conditionnement',
	'site',
	'zone',
	'produit_planifiable',
	'produit',
	'utilisateur',
	'attribution_role',
	'invitation',
	'acces_service',
	'cle_physique',
	'requete',
	'ligne_requete',
	'compteur_lot',
	'lot',
	'mouvement_stock',
	'photo',
	'justificatif_perte',
	'charge_perte',
	'tournee_type',
	'tournee_regle',
	'tournee_regle_debouche',
	'tournee_regle_livraison',
	'jour_ferie',
	'date_vente',
	'indisponibilite_ferme',
	'offre',
	'ligne_offre',
	'prix',
	'mercuriale',
	'ligne_mercuriale',
	'commande_stock',
	'ligne_commande_stock',
	'reponse_commande_stock',
	'campagne_planification',
	'ventes_estimees',
	'lot_planification',
	'part_lot',
	'demande_lot',
	'alea_planification',
	'vente_semaine',
	'acces_livreur',
	'logistique_vehicule',
	'logistique_capacite',
	'logistique_reserve_periode',
	'logistique_caisse',
	'logistique_encombrement',
	'logistique_lecture',
	'logistique_commande_lue',
	'logistique_ligne_lue',
	'logistique_client_lu',
	'logistique_appel_vente',
	'logistique_tournee_type',
	'logistique_tournee_jour',
	'logistique_sortie_client',
	'logistique_journee',
	'logistique_preparation',
	'logistique_coche',
	'logistique_anomalie',
	'logistique_photo',
	'logistique_livraison',
	'logistique_mouvement_caisse',
	'logistique_reserve',
	'logistique_vente',
	'logistique_fin_tournee',
	'reprise_lancement',
	'reprise_planification',
	'reprise_planification_periode',
	'reprise_offre',
	'reprise_offre_ligne',
	'reprise_stock_long',
	'reprise_vente_mois',
	'proposition',
	'alerte',
	'journal_acces',
	'historique',
	'reglage',
	'cle_demande'
];

/** Ce qui ne sort jamais dans un export pour des personnes (F24-R07) : secrets, empreintes, jetons. */
const SECRETS = {
	utilisateur: ['mot_de_passe', 'second_facteur_chiffre', 'second_facteur_dernier_pas'],
	acces_service: ['empreinte_secret'],
	acces_livreur: ['empreinte'],
	invitation: '*',
	cle_demande: '*'
};

/** Ordre stable des lignes : par numéro quand la table en a un, sinon par clé primaire. */
const ORDRE = {
	journal_acces: 'numero',
	historique: 'numero',
	cle_demande: 'auteur_id, cle',
	invitation: 'empreinte',
	compteur_lot: 'annee',
	mouvement_stock: 'numero',
	tournee_regle_debouche: 'regle_id, debouche_id',
	tournee_regle_livraison: 'regle_id, secteur_id',
	jour_ferie: 'jour',
	logistique_coche: 'preparation_id, ligne_ref'
};

/**
 * @param {import('postgres').Sql} sql
 * @param {{ sansSecrets?: boolean }} [options]
 */
export async function sauvegarder(sql, options = {}) {
	/** @type {{ nom: string }[]} */
	const migrations = await sql`SELECT nom FROM migration_appliquee ORDER BY nom`;
	/** @type {Record<string, unknown[]>} */
	const tables = {};
	await sql.begin('ISOLATION LEVEL REPEATABLE READ READ ONLY', async (tx) => {
		for (const table of TABLES) {
			const masque = options.sansSecrets
				? SECRETS[/** @type {keyof typeof SECRETS} */ (table)]
				: undefined;
			if (masque === '*') continue;
			const ordre = ORDRE[/** @type {keyof typeof ORDRE} */ (table)] ?? 'id';
			/** @type {{ ligne: Record<string, unknown> }[]} */
			const lignes = await tx.unsafe(
				`SELECT to_jsonb(t) AS ligne FROM ${table} t ORDER BY ${ordre}`
			);
			tables[table] = lignes.map(({ ligne }) => {
				if (!masque) return ligne;
				const copie = { ...ligne };
				for (const colonne of masque) delete copie[colonne];
				return copie;
			});
		}
	});
	return {
		format: options.sansSecrets ? 'cageot-export' : 'cageot-sauvegarde',
		version: 1,
		cree_le: new Date().toISOString(),
		migrations: migrations.map((m) => m.nom),
		tables
	};
}

/**
 * Restaure une sauvegarde dans une base aux mêmes migrations et entièrement vide ; refuse sinon.
 * @param {import('postgres').Sql} sql
 * @param {{ format: string, migrations: string[], tables: Record<string, unknown[]> }} sauvegarde
 */
export async function restaurer(sql, sauvegarde) {
	if (sauvegarde.format !== 'cageot-sauvegarde') {
		throw new Error(
			'ce fichier n’est pas une sauvegarde complète du Cageot (un export ne se restaure pas)'
		);
	}
	await sql.begin(async (tx) => {
		/** @type {{ nom: string }[]} */
		const appliquees = await tx`SELECT nom FROM migration_appliquee ORDER BY nom`;
		if (JSON.stringify(appliquees.map((m) => m.nom)) !== JSON.stringify(sauvegarde.migrations)) {
			throw new Error('la base cible n’a pas les mêmes migrations que la sauvegarde');
		}
		for (const table of TABLES) {
			/** @type {{ n: number }[]} */
			const [{ n }] = await tx.unsafe(`SELECT count(*)::int AS n FROM ${table}`);
			if (n > 0) throw new Error(`restauration refusée : la table ${table} n’est pas vide`);
		}
		for (const table of TABLES) {
			const lignes = sauvegarde.tables[table] ?? [];
			if (lignes.length === 0) continue;
			await tx.unsafe(
				`INSERT INTO ${table} OVERRIDING SYSTEM VALUE SELECT * FROM jsonb_populate_recordset(NULL::${table}, $1::text::jsonb)`,
				// Le texte JSON est passé tel quel et converti par PostgreSQL, sans double encodage.
				[JSON.stringify(lignes)]
			);
		}
		for (const table of ['journal_acces', 'historique', 'mouvement_stock', 'commande_stock']) {
			await tx.unsafe(
				`SELECT setval(pg_get_serial_sequence('${table}', 'numero'), coalesce((SELECT max(numero) FROM ${table}), 0) + 1, false)`
			);
		}
	});
}

/**
 * @param {unknown} sauvegarde
 * @param {Buffer} cle
 */
export function chiffrerSauvegarde(sauvegarde, cle) {
	const iv = randomBytes(12);
	const chiffreur = createCipheriv('aes-256-gcm', cle, iv);
	const contenu = Buffer.concat([
		chiffreur.update(JSON.stringify(sauvegarde), 'utf8'),
		chiffreur.final()
	]);
	return JSON.stringify({
		format: 'cageot-sauvegarde-chiffree',
		version: 1,
		iv: iv.toString('base64'),
		etiquette: chiffreur.getAuthTag().toString('base64'),
		contenu: contenu.toString('base64')
	});
}

/**
 * @typedef {{ format: string, version: number, cree_le: string, migrations: string[], tables: Record<string, unknown[]> }} Sauvegarde
 */

/**
 * @param {string} texte
 * @param {Buffer} cle
 * @returns {Sauvegarde}
 */
export function dechiffrerSauvegarde(texte, cle) {
	const paquet = /** @type {{ format: string, iv: string, etiquette: string, contenu: string }} */ (
		lireJson(texte)
	);
	if (paquet.format !== 'cageot-sauvegarde-chiffree')
		throw new Error('fichier de sauvegarde chiffrée attendu');
	const dechiffreur = createDecipheriv('aes-256-gcm', cle, Buffer.from(paquet.iv, 'base64'));
	dechiffreur.setAuthTag(Buffer.from(paquet.etiquette, 'base64'));
	const clair = Buffer.concat([
		dechiffreur.update(Buffer.from(paquet.contenu, 'base64')),
		dechiffreur.final()
	]);
	return /** @type {Sauvegarde} */ (lireJson(clair.toString('utf8')));
}

/**
 * @param {string} texte
 * @returns {unknown}
 */
function lireJson(texte) {
	/** @type {unknown} */
	const valeur = JSON.parse(texte);
	return valeur;
}

/** @param {string | undefined} base64 */
export function lireCleSauvegarde(base64) {
	const cle = Buffer.from(base64 ?? '', 'base64');
	if (cle.length !== 32)
		throw new Error('CLE_SAUVEGARDE absente ou invalide (32 octets en base64 attendus)');
	return cle;
}

// Lancement direct (la personne qui administre le lance elle-même ; aucune valeur n'est affichée) :
//   node scripts/sauvegarde.js sauvegarder <fichier>   puis   node scripts/sauvegarde.js restaurer <fichier>
if (import.meta.url === `file://${process.argv[1]}`) {
	const [commande, fichier] = process.argv.slice(2);
	if (
		!['sauvegarder', 'restaurer'].includes(commande ?? '') ||
		!fichier ||
		!process.env.DATABASE_URL
	) {
		console.error(
			'Usage : DATABASE_URL=… CLE_SAUVEGARDE=… node scripts/sauvegarde.js sauvegarder|restaurer <fichier>'
		);
		process.exit(1);
	}
	const cle = lireCleSauvegarde(process.env.CLE_SAUVEGARDE);
	const { default: postgres } = await import('postgres');
	const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
	try {
		if (commande === 'sauvegarder') {
			const sauvegarde = await sauvegarder(sql);
			await writeFile(fichier, chiffrerSauvegarde(sauvegarde, cle), { mode: 0o600 });
			const total = Object.values(sauvegarde.tables).reduce((n, lignes) => n + lignes.length, 0);
			console.log(
				`Sauvegarde écrite : ${total} lignes, ${Object.keys(sauvegarde.tables).length} tables.`
			);
		} else {
			await restaurer(sql, dechiffrerSauvegarde(await readFile(fichier, 'utf8'), cle));
			console.log('Restauration terminée.');
		}
	} finally {
		await sql.end();
	}
}
