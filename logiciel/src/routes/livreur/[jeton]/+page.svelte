<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.tournee);
	const jourLong = (jour: string) =>
		new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long'
		});
	const fin = (iso: string | Date) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			dateStyle: 'short',
			timeStyle: 'short'
		});
</script>

<svelte:head>
	<title>Tournée du jour · Le Cageot</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1>Tournée {t.tournee}, {jourLong(t.jour)}</h1>
<p class="aide">Accès de « {t.nom} », valable jusqu’au {fin(t.expireLe)}.</p>

{#each t.dates as d (d.debouche)}
	<section class="bloc" aria-label={`Débouché ${d.debouche}`}>
		<h2>{d.debouche}{d.etat === 'fermee' ? ' (fermée aux offres)' : ''}</h2>
		<h3>Livraison des fermes</h3>
		<ul>
			{#each d.livraisons as l (l.secteur)}
				<li>{l.secteur} : {jourLong(l.jour)}, {l.debut}-{l.fin}, {l.site}</li>
			{/each}
		</ul>
		<h3>Fermes disponibles</h3>
		<p>{d.fermes.join(', ') || 'aucune'}</p>
	</section>
{:else}
	<p class="bloc">Aucune date de vente pour cette tournée ce jour-là.</p>
{/each}

<style>
	.aide {
		color: #555;
		font-size: 0.9rem;
	}
</style>
