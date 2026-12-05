// Une base neuve, à part, avec le jeu de base fictif chargé à un instant donné : pour les essais qui touchent à
// des données communes à toute l'installation (calendrier, propositions…) sans croiser les autres essais.
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { appliquerMigrations } from '../../../../../scripts/migrations.js';
import type { Appelant } from '../../api/action';
import { executerAction } from '../../api/executer';
import { chargerJeuDeBase, type JeuDeBase } from '../../bac-a-sable/jeu-de-base';
import { droitsDe } from '../../comptes/droits';
import { creerBase, type Base } from '../connexion';
import { adresseTest } from './base-de-test';

export interface BaseNeuve {
	db: Base;
	sql: ReturnType<typeof creerBase>['sql'];
	jeu: JeuDeBase;
	/** Une personne du jeu de base, comme appelant. */
	personne: (nom: string) => Promise<Appelant>;
	/** Appelle une action comme le ferait l'API : paramètres et réponse passent par JSON. */
	agir: (
		qui: Appelant,
		nom: string,
		parametres?: Record<string, unknown>,
		instant?: Date,
		options?: { cle?: string; simulation?: boolean; raison?: string }
	) => Promise<{ statut: number; corps: Record<string, unknown> }>;
	fermer: () => Promise<void>;
}

export async function ouvrirBaseNeuve(prefixe: string, instant: Date): Promise<BaseNeuve> {
	const nomBase = `cageot_essai_${prefixe}_${randomUUID().slice(0, 8)}`;
	const admin = postgres(adresseTest, { max: 1, onnotice: () => {} });
	await admin.unsafe(`CREATE DATABASE ${nomBase}`);
	const adresse = new URL(adresseTest);
	adresse.pathname = `/${nomBase}`;
	const base = creerBase(adresse.toString(), { connexionsMax: 2 });
	await appliquerMigrations(
		base.sql,
		new URL('../../../../../migrations', import.meta.url).pathname
	);
	const jeu = await chargerJeuDeBase(base.db, instant);
	return {
		db: base.db,
		sql: base.sql,
		jeu,
		personne: async (nom) => ({
			type: 'utilisateur',
			id: jeu.ids[nom],
			droits: await droitsDe(base.db, jeu.ids[nom], instant)
		}),
		agir: async (qui, nom, parametres = {}, a = instant, options = {}) => {
			const r = await executerAction(
				base.db,
				qui,
				nom,
				{
					parametres: JSON.parse(JSON.stringify(parametres)) as Record<string, unknown>,
					cleDemande: options.cle ?? `cle-${randomUUID()}`,
					simulation: options.simulation,
					raison: options.raison
				},
				a
			);
			return JSON.parse(JSON.stringify(r)) as { statut: number; corps: Record<string, unknown> };
		},
		fermer: async () => {
			await base.sql.end();
			await admin.unsafe(`DROP DATABASE IF EXISTS ${nomBase}`);
			await admin.end();
		}
	};
}
