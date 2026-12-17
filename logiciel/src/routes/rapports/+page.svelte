<script lang="ts">
	// Écran « Rapports » (lot 10.3, D-128 ; RAP-01) : où retrouver chaque rapport de Zandoly.
	import { resolve } from '$app/paths';

	const raccourcis = [
		{
			zandoly: 'Consultation des offres',
			ici: 'Offres reçues, vue « Par produit »',
			href: `${resolve('/offres-recues')}?vue=produit`
		},
		{
			zandoly: 'Mercuriale',
			ici: 'Mercuriale, avec le tableau prêt à recopier dans l’outil de vente',
			href: resolve('/mercuriale')
		},
		{
			zandoly: 'Rapport planification',
			ici: 'Planification en cours, ferme par ferme',
			href: resolve('/planification/commune')
		},
		{
			zandoly: 'Rapport répartition (planifié, offert, vendu)',
			ici: 'Planifié, offert, vendu, par mois, semaine ou campagne',
			href: resolve('/planification/planifie-offert-vendu')
		},
		{
			zandoly: 'Stocks longue conservation',
			ici: 'Stock, vue « Longue conservation »',
			href: `${resolve('/stock')}?type=longue_conservation`
		}
	];
</script>

<svelte:head><title>Rapports · Le Cageot</title></svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Rapports</h1>
<p class="discret">Les cinq raccourcis de Zandoly et où on les retrouve dans Le Cageot.</p>

<ul class="cartes">
	{#each raccourcis as r (r.zandoly)}
		<li class="bloc">
			<h2>{r.zandoly}</h2>
			<p class="discret">{r.ici}</p>
			<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
			<a class="bouton" href={r.href}>Ouvrir</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</li>
	{/each}
</ul>

<p class="note">
	Chaque tableau s’exporte en fichier CSV (bouton « Exporter en CSV » sur l’écran) ; chaque export
	est inscrit au journal des accès. L’association garde aussi un export complet de ses données.
</p>

<style>
	.cartes {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
		gap: 1rem;
	}
	.cartes li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		margin: 0;
	}
	h2 {
		font-size: 1.1rem;
		margin: 0;
	}
	.cartes p {
		margin: 0;
		flex: 1;
	}
	.discret {
		color: #555;
	}
	.note {
		background: #fff3e0;
		border-left: 4px solid #c96a00;
		padding: 0.5rem 0.75rem;
	}
</style>
