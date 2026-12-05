<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Référentiels · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Référentiels</h1>

<ul class="bloc liste-ecrans">
	{#each data.ecrans as ecran (ecran.cle)}
		<li>
			<a href={resolve('/referentiels/[ecran]', { ecran: ecran.cle })}>{ecran.titre}</a>
			<span>{ecran.description}</span>
		</li>
	{/each}
	{#if data.peutImporter}
		<li>
			<a href={resolve('/referentiels/produits/import')}>Importer une liste de produits</a>
			<span>Depuis un tableau CSV, toujours en simulation d’abord.</span>
		</li>
	{/if}
</ul>

<style>
	.liste-ecrans {
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	.liste-ecrans li {
		display: flex;
		flex-direction: column;
	}
	.liste-ecrans span {
		color: #555;
		font-size: 0.9rem;
	}
</style>
