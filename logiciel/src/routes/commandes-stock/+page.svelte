<script lang="ts">
	import { resolve } from '$app/paths';
	import { baisses } from '#lib/commandes-stock/types.js';
	import { instantCourt, jourLong } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const STATUTS: Record<string, string> = {
		brouillon: 'brouillon',
		attente: 'réponse attendue',
		sans_reponse: 'pas de réponse',
		livrerai: 'livrera',
		partie: 'livrera une partie',
		non: 'ne peut pas',
		annulee: 'annulée'
	};
	const ETATS: Record<string, string> = {
		brouillon: 'Brouillon, pas encore envoyé',
		envoyee: 'Envoyée aux fermes',
		annulee: 'Annulée'
	};

	interface Ligne {
		n: number;
		ferme: string;
		produit: string;
		colis: string;
	}
	const depart = (): Ligne[] => {
		const b = data.brouillon;
		const lignes: Ligne[] = b
			? b.fermes.flatMap((f) =>
					f.lignes.map((l) => ({
						n: 0,
						ferme: f.ferme_id,
						produit: l.produit_id,
						colis: String(l.demande)
					}))
				)
			: [];
		while (lignes.length < 3) lignes.push({ n: 0, ferme: '', produit: '', colis: '' });
		return lignes.map((l, i) => ({ ...l, n: i }));
	};
	let lignes = $state(depart());
	const ajouter = () =>
		lignes.push({
			n: Math.max(0, ...lignes.map((l) => l.n)) + 1,
			ferme: '',
			produit: '',
			colis: ''
		});
	const cle = () => crypto.randomUUID();
	type Part = (typeof data.commandes)[number]['fermes'][number];
	const detailPartie = (f: Part) =>
		[baisses(f), f.reponse?.motif_libelle, f.reponse?.mot ? `« ${f.reponse.mot} »` : '']
			.filter(Boolean)
			.join(' · ');
	const quand = (r: NonNullable<Part['reponse']>) =>
		`${instantCourt(r.repondu_le)}${r.repondu_par ? `, ${r.repondu_par}` : ''}`;
	type Commande = (typeof data.commandes)[number];
	const par = (qui: string | null) => (qui ? ` par ${qui}` : '');
	/** « Envoyée jeudi 17/12 à 9 h par Claire · réponses attendues avant… » */
	function resume(c: Commande) {
		if (c.etat === 'brouillon') return `Préparée ${instantCourt(c.cree_le)}${par(c.cree_par)}.`;
		const morceaux = [];
		if (c.envoyee_le)
			morceaux.push(
				`Envoyée ${instantCourt(c.envoyee_le)}${par(c.envoyee_par)}`,
				`réponses attendues avant ${instantCourt(c.limite_reponse!)}${c.limite_passee ? ' (heure passée)' : ''}`
			);
		if (c.etat === 'annulee') morceaux.push(`annulée${par(c.annulee_par)} : ${c.motif_annulation}`);
		return morceaux.join(' · ') + '.';
	}
	/** « Poireau, colis 5 kg : manque 1 colis ; Carotte, colis 10 kg : 4 non confirmés » */
	const manques = (c: Commande) =>
		c.manques
			.map((m) =>
				[
					m.manque ? `manque ${m.manque} colis` : '',
					m.non_confirme ? `${m.non_confirme} non confirmé${m.non_confirme > 1 ? 's' : ''}` : ''
				]
					.filter(Boolean)
					.join(', ')
					.replace(/^/, `${m.produit} : `)
			)
			.join(' ; ');
	const lienModifier = (id: string) => `${resolve('/commandes-stock')}?modifier=${id}#preparer`;
</script>

<svelte:head>
	<title>Commandes de stock · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Commandes de stock</h1>
<p class="aide">
	Pour regarnir le stock de la plateforme. Les fermes voient la commande dans « Mes commandes », à
	part des commandes des clients, avec ce rappel : {data.horaires}
</p>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#if data.aVoir.length > 0}
	<section class="bloc a-voir">
		<h2>Réponses à voir</h2>
		<p class="aide">
			Rien à accepter : la réponse vaut dès l’envoi. Reportez un manque sur une autre ferme par une
			nouvelle commande de stock.
		</p>
		<ul>
			{#each data.aVoir as v (v.commande_id + v.ferme)}
				<li>
					<b>n° {v.numero}, {jourLong(v.jour_livraison)}</b> : {v.message}{v.manque
						? ` · manque ${v.manque} colis`
						: ''}
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.coordination}
	<section class="bloc" id="preparer">
		<h2>
			{data.brouillon
				? `Modifier le brouillon n° ${data.brouillon.numero}`
				: 'Préparer une commande'}
		</h2>
		<form method="POST" action="?/preparer" class="preparer">
			<input type="hidden" name="cle" value={cle()} />
			{#if data.brouillon}
				<input type="hidden" name="commande" value={data.brouillon.id} />
				<input type="hidden" name="version" value={data.brouillon.version} />
			{/if}
			<label class="jour">
				Jour de livraison (le stock se livre {data.phraseJours})
				<select name="jour" required>
					{#each data.jours as j (j)}
						<option value={j} selected={data.brouillon?.jour_livraison === j}>{jourLong(j)}</option>
					{/each}
				</select>
			</label>
			<fieldset>
				<legend>Lignes : une par ferme et par produit, en colis</legend>
				{#each lignes as l (l.n)}
					<div class="ligne-saisie">
						<label>
							Ferme
							<select name="l-{l.n}-ferme" bind:value={l.ferme}>
								<option value="">—</option>
								{#each data.fermes as f (f.id)}
									<option value={f.id}>{f.nom}</option>
								{/each}
							</select>
						</label>
						<label>
							Produit
							<select name="l-{l.n}-produit" bind:value={l.produit}>
								<option value="">—</option>
								{#each data.produits as p (p.id)}
									<option value={p.id}>{p.nom}</option>
								{/each}
							</select>
						</label>
						<label class="colis">
							Colis
							<input
								type="number"
								inputmode="numeric"
								min="1"
								max="10000"
								name="l-{l.n}-colis"
								bind:value={l.colis}
							/>
						</label>
					</div>
				{/each}
				<button type="button" class="secondaire" onclick={ajouter}>Ajouter une ligne</button>
			</fieldset>
			<p class="aide">
				Le brouillon n’est vu d’aucune ferme. Une fois enregistré, relisez-le dans le suivi, puis
				envoyez-le.
			</p>
			<button type="submit">Enregistrer le brouillon</button>
			{#if data.brouillon}
				<a href={resolve('/commandes-stock')}>Laisser ce brouillon</a>
			{/if}
		</form>
	</section>
{/if}

<section class="bloc">
	<h2>Suivi des commandes de stock</h2>
	{#if data.commandes.length === 0}
		<p>Aucune commande de stock depuis deux semaines.</p>
	{/if}
	{#each data.commandes as c (c.id)}
		<article class="commande etat-{c.etat}">
			<h3>
				N° {c.numero} · {jourLong(c.jour_livraison)}
				<span class="etat">{ETATS[c.etat]}</span>
			</h3>
			<p class="discret">{resume(c)}</p>
			<div class="defile">
				<table>
					<thead>
						<tr>
							<th>Ferme</th>
							<th>Produit</th>
							<th class="nombre">Demandé</th>
							<th class="nombre">Promis</th>
							<th class="nombre">Manque</th>
							<th>Réponse</th>
						</tr>
					</thead>
					<tbody>
						{#each c.fermes as f (f.ferme_id)}
							{#each f.lignes as l, i (l.produit_id)}
								<tr class:debut={i === 0}>
									<td data-titre="Ferme">{i === 0 ? f.ferme : ''}</td>
									<td data-titre="Produit">{l.produit}</td>
									<td data-titre="Demandé" class="nombre">{l.demande}</td>
									<td data-titre="Promis" class="nombre">{l.promis ?? '—'}</td>
									<td data-titre="Manque" class="nombre" class:manque={l.manque}>
										{l.manque ?? '—'}
									</td>
									<td data-titre="Réponse" class:vide={i > 0}>
										{#if i === 0}
											<div class="reponse">
												<span class="statut statut-{f.statut}">{STATUTS[f.statut]}</span>
												{#if f.reponse?.reponse === 'partie'}
													<span class="discret">{detailPartie(f)}</span>
												{:else if f.reponse?.reponse === 'non'}
													<span class="discret">{f.reponse.motif}</span>
												{/if}
												{#if f.reponse}
													<span class="discret">{quand(f.reponse)}</span>
												{/if}
											</div>
										{/if}
									</td>
								</tr>
							{/each}
						{/each}
					</tbody>
				</table>
			</div>
			{#if c.manques.length > 0}
				<p class="manques">
					<b>À reporter ou à confirmer :</b>
					{manques(c)}
				</p>
			{/if}
			{#if data.coordination && c.etat !== 'annulee'}
				<div class="gestes">
					{#if c.etat === 'brouillon'}
						<form method="POST" action="?/envoyer" class="envoyer">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="commande" value={c.id} />
							<input type="hidden" name="version" value={c.version} />
							<label>
								Heure limite de réponse (vide : {instantCourt(data.limiteSiEnvoyeeMaintenant)})
								<input type="datetime-local" name="limite" />
							</label>
							<button type="submit">Envoyer aux fermes</button>
						</form>
						<!-- eslint-disable svelte/no-navigation-without-resolve -- lienModifier() appelle resolve() -->
						<a class="bouton secondaire" href={lienModifier(c.id)}>Modifier</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{/if}
					<details>
						<summary>Annuler la commande</summary>
						<form method="POST" action="?/annuler">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="commande" value={c.id} />
							<input type="hidden" name="version" value={c.version} />
							<label>
								Motif (les fermes le verront)
								<input type="text" name="motif" maxlength="500" required />
							</label>
							<button type="submit">Confirmer l’annulation</button>
						</form>
					</details>
				</div>
			{/if}
		</article>
	{/each}
</section>

<style>
	.aide {
		max-width: 46rem;
		color: #444;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	h3 {
		margin: 0 0 0.25rem;
		font-size: 1.05rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: baseline;
	}
	.etat {
		font-weight: 400;
		font-size: 0.95rem;
		color: #555;
	}
	.a-voir {
		border-left: 6px solid #c66a00;
	}
	.a-voir ul {
		margin: 0;
		padding-left: 1.2rem;
	}
	.preparer {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	fieldset {
		border: 1px solid #ddd;
		border-radius: 4px;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.ligne-saisie {
		display: grid;
		grid-template-columns: 1fr 2fr 7rem;
		gap: 0.5rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.jour {
		max-width: 24rem;
	}
	input,
	select {
		font-size: 16px;
		min-height: 44px;
		min-width: 0;
	}
	button,
	.bouton,
	summary {
		min-height: 44px;
	}
	button {
		align-self: flex-start;
	}
	.commande {
		border-top: 1px solid #ddd;
		padding: 0.75rem 0;
	}
	.commande.etat-brouillon {
		background: #fffbea;
		padding: 0.75rem;
	}
	.commande.etat-annulee {
		color: #555;
	}
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.reponse .discret {
		display: block;
	}
	.defile {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		width: 100%;
	}
	th,
	td {
		text-align: left;
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid #eee;
		vertical-align: top;
	}
	tr.debut td {
		border-top: 1px solid #ccc;
	}
	.nombre {
		text-align: right;
	}
	.manque {
		color: #a33;
		font-weight: 600;
	}
	.statut {
		padding: 0.05rem 0.45rem;
		border-radius: 999px;
		background: #fff3cd;
		white-space: nowrap;
	}
	.statut-livrerai {
		background: #dff0e6;
	}
	.statut-partie {
		background: #fde8cf;
	}
	.statut-non,
	.statut-sans_reponse {
		background: #f8d7d4;
	}
	.statut-brouillon,
	.statut-annulee {
		background: #e8e8e8;
	}
	.gestes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-start;
		margin-top: 0.5rem;
	}
	.envoyer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: flex-end;
	}
	.bouton {
		display: inline-flex;
		align-items: center;
		padding: 0 1.1rem;
		box-sizing: border-box;
		height: 44px;
	}
	summary {
		display: inline-flex;
		align-items: center;
		padding: 0 1rem;
		border: 1px solid #a33;
		border-radius: 4px;
		color: #a33;
		cursor: pointer;
	}
	details form {
		margin-top: 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 28rem;
	}
	@media (max-width: 640px) {
		.ligne-saisie {
			grid-template-columns: 1fr;
			border-bottom: 1px solid #eee;
			padding-bottom: 0.5rem;
		}
		table,
		thead,
		tbody,
		tr,
		td {
			display: block;
		}
		thead {
			display: none;
		}
		tr {
			border-bottom: 1px solid #eee;
			padding: 0.35rem 0;
		}
		td {
			border: none;
			padding: 0.15rem 0;
			text-align: left;
			display: grid;
			grid-template-columns: 7rem 1fr;
			gap: 0.5rem;
		}
		td::before {
			content: attr(data-titre);
			color: #555;
		}
		td.nombre {
			text-align: left;
		}
		td.vide,
		td[data-titre='Ferme']:empty {
			display: none;
		}
	}
</style>
