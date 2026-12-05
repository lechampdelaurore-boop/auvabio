import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { oublierAppels } from '../api/limites';
import { sansBase } from '../base/essais/base-de-test';
import { ouvrirBaseNeuve, type BaseNeuve } from '../base/essais/base-neuve';
import { direction } from '../base/essais/fabrique';
import { authentifierAcces } from '../comptes/acces-service';
import { droitsDe } from '../comptes/droits';
import type { Appelant } from '../api/action';
import { creerConnecteur, type AppelantAssistant } from './mcp';

// Connecteur pour assistant (lot 12, D-066 ; F25-R07, R08, T07) : un vrai client MCP, des deux révisions du
// protocole, parle au connecteur sur le jeu de base fictif chargé le lundi 7/12/2026 à 8 h.
describe.skipIf(sansBase)('connecteur pour assistant (MCP, lecture seule)', () => {
	const LUNDI = new Date('2026-12-07T08:00:00+01:00');
	let b: BaseNeuve;
	let beatrice: Appelant;
	let connecteur: ReturnType<typeof creerConnecteur>;
	const ouverts: Client[] = [];

	async function acces(nom: string, role: string, extra: Record<string, unknown> = {}) {
		const cree = await b.agir(beatrice, 'acces_service.creer', { nom, role, niveau: 1, ...extra });
		expect(cree.statut).toBe(200);
		const { cle_secrete } = cree.corps.resultat as { cle_secrete: string };
		const a = await authentifierAcces(b.db, cle_secrete);
		const appelant: AppelantAssistant = {
			type: 'acces',
			id: a!.id,
			droits: a!.droits,
			niveau: a!.niveau,
			responsableId: a!.responsableId,
			limites: { par_seconde: 50, par_minute: 1000, par_jour: 10000 }
		};
		return appelant;
	}

	/** Un client MCP dont les requêtes HTTP vont droit au connecteur, au nom de l'accès donné. */
	async function client(appelant: AppelantAssistant, mode: 'legacy' | { pin: string }) {
		const transport = new StreamableHTTPClientTransport(new URL('http://cageot.essai/mcp'), {
			fetch: (url, init) => connecteur(new Request(url, init), appelant)
		});
		const c = new Client(
			{ name: 'assistant-essai', version: '1.0.0' },
			{ versionNegotiation: { mode } }
		);
		await c.connect(transport);
		ouverts.push(c);
		return c;
	}

	const texte = (r: { content?: unknown }) =>
		((r.content as { type: string; text: string }[])[0] ?? { text: '' }).text;

	beforeAll(async () => {
		b = await ouvrirBaseNeuve('mcp', LUNDI);
		connecteur = creerConnecteur(
			() => b.db,
			() => LUNDI
		);
		const { beatrice: active } = await direction(b.db);
		beatrice = {
			type: 'utilisateur',
			id: active.id,
			droits: await droitsDe(b.db, active.id, LUNDI)
		};
	});
	afterAll(async () => {
		for (const c of ouverts) await c.close().catch(() => {});
		await b?.fermer();
	});
	beforeEach(() => oublierAppels());

	for (const [epoque, mode] of [
		['2025 (sans session)', 'legacy'],
		['2026-07-28 (sans état)', { pin: '2026-07-28' }]
	] as const) {
		it(`révision ${epoque} : seuls des outils de lecture, et un appel qui lit le stock`, async () => {
			const c = await client(await acces(`Assistant ${epoque}`, 'coordination'), mode);
			const { tools } = await c.listTools();
			const noms = tools.map((t) => t.name);
			expect(noms).toContain('stock_lots_lister');
			expect(noms).toContain('journee_resume');
			expect(noms).toContain('recherche_lancer');
			// Aucune écriture, aucune décision de proposition, aucun export complet (niveau 4).
			expect(noms.some((n) => /creer|modifier|enregistrer|confirmer|refuser|fermer/.test(n))).toBe(
				false
			);
			expect(noms).not.toContain('export_complet');
			expect(tools.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
			expect(noms.every((n) => /^[a-z0-9_]+$/.test(n))).toBe(true);

			const r = await c.callTool({ name: 'stock_lots_lister', arguments: {} });
			expect(r.isError).toBeFalsy();
			const lots = JSON.parse(texte(r)) as { ferme: string }[];
			expect(lots.length).toBeGreaterThan(0);
			expect(new Set(lots.map((l) => l.ferme)).size).toBeGreaterThan(1);
		});
	}

	it('« ma journée » et « chercher » répondent ; une recherche trop courte est refusée', async () => {
		const c = await client(await acces('Assistant journée', 'coordination'), 'legacy');
		const journee = JSON.parse(
			texte(await c.callTool({ name: 'journee_resume', arguments: {} }))
		) as Record<string, unknown>;
		expect(journee.jour).toBe('2026-12-07');
		expect(journee.requetes_a_controler).not.toBeNull();
		// Un accès ne décide jamais des propositions : la rubrique ne le concerne pas.
		expect(journee.propositions_a_decider).toBeNull();
		expect((journee.prochaines_limites_offres as unknown[]).length).toBeGreaterThan(0);

		const trouve = JSON.parse(
			texte(await c.callTool({ name: 'recherche_lancer', arguments: { texte: 'ecureu' } }))
		) as { fermes: { nom_court: string }[] };
		expect(trouve.fermes.map((f) => f.nom_court)).toEqual(['Écureuils']);

		const court = await c.callTool({ name: 'recherche_lancer', arguments: { texte: 'ec' } });
		expect(court.isError).toBe(true);
		expect(texte(court)).toContain('422');
	});

	it('un accès de ferme ne lit que sa ferme, même par le connecteur', async () => {
		const c = await client(
			await acces('Assistant des Alouettes', 'ferme', { ferme_id: b.jeu.ids['Alouettes'] }),
			{ pin: '2026-07-28' }
		);
		const noms = (await c.listTools()).tools.map((t) => t.name);
		expect(noms).toContain('stock_lots_lister');
		const lots = JSON.parse(
			texte(await c.callTool({ name: 'stock_lots_lister', arguments: {} }))
		) as { ferme: string }[];
		expect(lots.length).toBeGreaterThan(0);
		expect(new Set(lots.map((l) => l.ferme))).toEqual(new Set(['Alouettes']));
	});

	it('un outil absent du rôle ou des paramètres faux sont refusés sans rien lire', async () => {
		const c = await client(await acces('Assistant prudent', 'coordination'), 'legacy');
		await expect(c.callTool({ name: 'export_complet', arguments: {} })).rejects.toThrow();
		const faux = await c
			.callTool({ name: 'recherche_lancer', arguments: { texte: 42 } })
			.catch((e: Error) => ({ isError: true, content: [{ type: 'text', text: e.message }] }));
		expect(faux.isError).toBe(true);
	});
});
