<script lang="ts">
	// « Planifié, offert, vendu » (lot 10.3, D-128) : coordination et bureau, en lecture ; sous 900 px, chaque ligne
	// devient une fiche. Les liens ne portent que des paramètres de la même page.
	import { resolve } from '$app/paths';
	import { libelleCampagne, libelleUnite, nombre } from '#lib/metier/planification.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let ouverts = $state<Record<string, boolean>>({});
	$effect.pre(() => {
		void data.rapport;
		ouverts = {};
	});

	const nb = (n: number) => nombre(Math.round(n));
	const pc = (t: number | null) => (t === null ? '—' : `${t} %`);
	const jour = (j: string) => j.split('-').reverse().join('/');
	const quand = (i: string) =>
		new Date(i).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			weekday: 'long',
			day: 'numeric',
			month: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	const titrePeriode = $derived(
		data.periode.type === 'semaine'
			? `semaine du ${jour(data.periode.du)} au ${jour(data.periode.au)}`
			: data.periode.type === 'campagne'
				? `campagne ${libelleCampagne(data.annee)}`
				: `${data.mois[data.periode.mois - 1]} ${data.periode.du.slice(0, 4)}`
	);
	const csv = $derived(
		`${resolve('/rapports/csv')}?${new URLSearchParams({
			tableau: 'planifie_offert_vendu',
			du: data.periode.du,
			au: data.periode.au
		}).toString()}`
	);
</script>

<svelte:head><title>Planifié, offert, vendu · Le Cageot</title></svelte:head>

<p><a href={resolve('/rapports')}>← Rapports</a></p>
<h1>Planifié, offert, vendu</h1>

<section class="bloc">
	<form method="GET" class="periode">
		<label>
			Campagne
			<select name="campagne">
				{#each data.annees as a (a)}
					<option value={a} selected={a === data.annee}>{libelleCampagne(a)}</option>
				{/each}
			</select>
		</label>
		<label>
			Période
			<select name="mois">
				{#each data.mois as m, i (m)}
					<option
						value={i + 1}
						selected={data.periode.type === 'mois' && data.periode.mois === i + 1}
					>
						{m}
					</option>
				{/each}
				<option value="tout" selected={data.periode.type === 'campagne'}>toute la campagne</option>
			</select>
		</label>
		<button type="submit" class="secondaire">Afficher</button>
	</form>
	<p class="semaines">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- paramètres de la même page -->
		<a href={`?semaine=${data.semainePrecedente}`}>← Semaine du {jour(data.semainePrecedente)}</a>
		<a href={`?semaine=${data.semaineSuivante}`}>Semaine du {jour(data.semaineSuivante)} →</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</p>
	<p class="discret">
		Quantités dans l’unité du produit (kg ou pièces), réparties jour par jour : planifié du mois ÷
		jours du mois, ventes de la semaine ÷ 7. Le vendu vient des ventes saisies ou importées dans «
		Entrées en stock » : il est connu par produit, pas par ferme.
	</p>
</section>

<h2>{titrePeriode}</h2>
<p class:presse={data.rapport.incomplete} role="status">
	{#if data.rapport.ventes_a_jour_au}
		Ventes à jour au {quand(data.rapport.ventes_a_jour_au)}{data.rapport.incomplete
			? ' : période incomplète, le vendu peut encore monter.'
			: '.'}
	{:else}
		Aucune vente saisie : le vendu est à 0.
	{/if}
</p>
<p>
	<!-- eslint-disable svelte/no-navigation-without-resolve -- export de la même période, adresse construite avec resolve -->
	<a class="bouton secondaire" href={csv} download>Exporter en CSV</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
</p>

<section class="bloc">
	{#if data.rapport.produits.length === 0}
		<p>Rien de planifié, d’offert ou de vendu sur cette période.</p>
	{:else}
		<table class="produits">
			<thead>
				<tr>
					<th>Produit</th>
					<th class="nombre">Planifié</th>
					<th class="nombre">Offert</th>
					<th class="nombre">Vendu</th>
					<th class="nombre">Réalisation<br /><span class="discret">vendu ÷ planifié</span></th>
					<th class="nombre">Offre<br /><span class="discret">offert ÷ planifié</span></th>
				</tr>
			</thead>
			<tbody>
				{#each data.rapport.produits as p (p.produit_planifiable_id)}
					{@const ouvert = ouverts[p.produit_planifiable_id] ?? false}
					{@const u = libelleUnite(p.unite)}
					<tr class="produit">
						<td>
							<button
								type="button"
								class="deplier"
								aria-expanded={ouvert}
								onclick={() => (ouverts[p.produit_planifiable_id] = !ouvert)}
							>
								<span aria-hidden="true">{ouvert ? '▾' : '▸'}</span>
								<b>{p.produit_planifiable}</b>
							</button>
						</td>
						<td class="nombre" data-titre="Planifié">
							<div>
								<b>{nb(p.planifie)} {u}</b>
								{#if p.unite !== 'colis' && p.planifie_colis !== null}
									<span class="discret ligne">environ {nombre(p.planifie_colis)} colis</span>
								{/if}
							</div>
						</td>
						<td class="nombre" data-titre="Offert">
							<div>
								{nb(p.offert)}
								{u}
								{#if p.unite !== 'colis' && p.offert_colis !== null}
									<span class="discret ligne">environ {nombre(p.offert_colis)} colis</span>
								{/if}
							</div>
						</td>
						<td class="nombre" data-titre="Vendu">
							<div>
								{nb(p.vendu)}
								{u}
								{#if p.unite !== 'colis' && p.vendu_colis !== null}
									<span class="discret ligne">environ {nombre(p.vendu_colis)} colis</span>
								{/if}
							</div>
						</td>
						<td class="nombre" data-titre="Réalisation"><b>{pc(p.taux_realisation)}</b></td>
						<td class="nombre" data-titre="Offre">{pc(p.taux_offre)}</td>
					</tr>
					{#if ouvert}
						<tr class="detail">
							<td colspan="6">
								{#if p.lignes_non_comptees > 0}
									<p class="discret">
										{p.lignes_non_comptees === 1
											? '1 ligne d’offre non comptée'
											: `${p.lignes_non_comptees} lignes d’offre non comptées`} (conditionnement sans
										poids ni nombre de pièces).
									</p>
								{/if}
								{#if p.fermes.length === 0}
									<p class="discret">
										Aucune ferme n’a planifié ou offert ce produit sur la période.
									</p>
								{:else}
									<table class="fermes">
										<thead>
											<tr>
												<th>Ferme</th>
												<th class="nombre">Planifié</th>
												<th class="nombre">Offert</th>
												<th class="nombre">Offre</th>
											</tr>
										</thead>
										<tbody>
											{#each p.fermes as f (f.ferme_id)}
												<tr class:grisee={f.sans_disponibilite}>
													<td>
														<b>{f.ferme}</b>
														{#if f.sans_disponibilite}
															<span class="marque">sans disponibilité</span>
														{/if}
													</td>
													<td class="nombre" data-titre="Planifié">{nb(f.planifie)} {u}</td>
													<td class="nombre" data-titre="Offert">{nb(f.offert)} {u}</td>
													<td class="nombre" data-titre="Offre">{pc(f.taux_offre)}</td>
												</tr>
											{/each}
										</tbody>
									</table>
								{/if}
							</td>
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>
	{/if}
</section>

<style>
	.periode {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-end;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	select {
		font-size: 16px;
		min-height: 44px;
	}
	button {
		min-height: 44px;
	}
	.semaines {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
	}
	.semaines a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.ligne {
		display: block;
	}
	.presse {
		background: #fff3e0;
		border-left: 4px solid #c96a00;
		padding: 0.5rem 0.75rem;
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
	th {
		white-space: nowrap;
	}
	.nombre {
		text-align: right;
	}
	tr.produit td {
		border-top: 1px solid #ccc;
	}
	tr.detail > td {
		background: #f6f7f6;
		padding: 0.5rem 0.75rem 0.75rem 1.5rem;
	}
	tr.grisee td {
		color: #777;
	}
	.marque {
		display: inline-block;
		margin-left: 0.4rem;
		padding: 0 0.45rem;
		border-radius: 999px;
		background: #e8e8e8;
		font-size: 0.9rem;
	}
	.deplier {
		background: none;
		border: none;
		color: inherit;
		padding: 0;
		min-height: 44px;
		cursor: pointer;
		font: inherit;
		text-align: left;
	}
	.deplier span {
		display: inline-block;
		width: 1.2rem;
	}
	/* Téléphone et tablette : chaque ligne devient une fiche, sans défilement de côté. */
	@media (max-width: 900px) {
		table.produits,
		table.produits > tbody,
		table.produits > tbody > tr,
		table.produits > tbody > tr > td,
		table.fermes,
		table.fermes tbody,
		table.fermes tr,
		table.fermes td {
			display: block;
		}
		table.produits > thead,
		table.fermes thead {
			display: none;
		}
		table.produits > tbody > tr > td,
		table.fermes td {
			border: none;
			padding: 0.15rem 0;
			text-align: left;
		}
		table.produits > tbody > tr > td[data-titre],
		table.fermes td[data-titre] {
			display: grid;
			grid-template-columns: 8.5rem 1fr;
			gap: 0.5rem;
		}
		table.produits > tbody > tr > td[data-titre]::before,
		table.fermes td[data-titre]::before {
			content: attr(data-titre);
			color: #555;
		}
		tr.produit {
			border-top: 1px solid #ccc;
			padding: 0.5rem 0;
		}
		tr.produit td {
			border-top: none;
		}
		tr.detail > td {
			padding: 0.5rem 0.75rem;
		}
		table.fermes tr {
			border-bottom: 1px solid #ddd;
			padding: 0.4rem 0;
		}
	}
</style>
