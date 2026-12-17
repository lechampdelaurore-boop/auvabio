<script lang="ts">
	import { resolve } from '$app/paths';
	import { formaterEuros, phrasePrix } from '#lib/metier/prix.js';
	import { instantCourt } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const h = $derived(data.historique);
	const jour = (j: string) =>
		new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });
</script>

<svelte:head>
	<title>Historique des prix · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/prix')}>← Prix</a></p>
<h1>Historique des prix</h1>
<p><strong>{h.produit}</strong> · {h.conditionnement}</p>

{#if h.saisies.length === 0}
	<p class="bloc">Aucun prix saisi pour ce produit.</p>
{:else}
	<div class="defile">
		<table>
			<thead>
				<tr>
					<th>À partir du</th>
					<th>Pour</th>
					<th>Prix HT</th>
					<th class="num">Colis HT</th>
					<th>Saisi</th>
				</tr>
			</thead>
			<tbody>
				{#each h.saisies as s (s.id)}
					<tr>
						<td data-titre="À partir du">{jour(s.valable_du)}</td>
						<td data-titre="Pour">{s.debouche}</td>
						<td data-titre="Prix HT">
							{s.centimes === null ? 'prix retiré' : phrasePrix(s.centimes, s.unite)}
						</td>
						<td class="num" data-titre="Colis HT">
							{s.prix_colis_centimes === null ? '' : formaterEuros(s.prix_colis_centimes)}
						</td>
						<td data-titre="Saisi">
							{instantCourt(s.saisi_le)}{s.saisi_par ? `, ${s.saisi_par}` : ''}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<style>
	.defile {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		text-align: left;
		padding: 0.5rem;
		border-bottom: 1px solid #eee;
		vertical-align: top;
	}
	.num {
		text-align: right;
		white-space: nowrap;
	}
	@media (max-width: 640px) {
		thead {
			display: none;
		}
		tr {
			display: block;
			padding: 0.5rem 0;
			border-bottom: 1px solid #ddd;
		}
		td {
			display: block;
			border: 0;
			padding: 0.1rem 0;
			text-align: left;
			white-space: normal;
		}
		td[data-titre]::before {
			content: attr(data-titre) ' : ';
			color: #555;
		}
	}
</style>
