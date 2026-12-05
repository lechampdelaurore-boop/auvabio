<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const cle = crypto.randomUUID();
</script>

<svelte:head>
	<title>Importer des produits · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/referentiels')}>← Référentiels</a></p>
<h1>Importer une liste de produits</h1>

<section class="bloc">
	<p>
		Colonnes : <code>produit_planifiable</code>, <code>libelle</code>, <code>conditionnement</code>,
		et au choix <code>debouche</code>, <code>unite_stock</code>, <code>poids_colis_kg</code>,
		<code>caisse</code> (code, « sans caisse » ou vide pour « à préciser »), <code>zone</code>,
		<code>conservation_jours</code>, <code>ref_zandoly</code>, <code>ref_socleo</code>,
		<code>ref_otf</code>. Les produits planifiables, conditionnements, caisses et zones doivent déjà
		exister.
	</p>
	<p>
		L’import se fait toujours en deux temps : une simulation, qui n’écrit rien, puis l’import pour
		de bon du même fichier.
	</p>
</section>

{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#if form?.importe}
	<section class="bloc" role="status">
		<h2>Import terminé</h2>
		<p>{form.importe.creations.length} produits créés.</p>
		{#if form.importe.a_trancher.length}
			<p>{form.importe.a_trancher.length} lignes à trancher, rien n’a été créé pour elles :</p>
			<ul>
				{#each form.importe.a_trancher as c (c.ligne)}
					<li>Ligne {c.ligne} ({c.libelle ?? 'sans libellé'}) : {c.motif}</li>
				{/each}
			</ul>
		{/if}
		<p><a href={resolve('/referentiels/[ecran]', { ecran: 'produits' })}>Voir les produits</a></p>
	</section>
{:else if form?.simulation}
	<section class="bloc">
		<h2>Simulation : rien n’a été écrit</h2>
		<p>
			Sur {form.simulation.lignes} lignes : {form.simulation.creations.length} produits seraient créés,
			{form.simulation.a_trancher.length} lignes sont à trancher.
		</p>
		{#if form.simulation.a_trancher.length}
			<ul>
				{#each form.simulation.a_trancher as c (c.ligne)}
					<li>Ligne {c.ligne} ({c.libelle ?? 'sans libellé'}) : {c.motif}</li>
				{/each}
			</ul>
		{/if}
		<form method="POST" action="?/importer">
			<input type="hidden" name="csv" value={form.csv} />
			<input type="hidden" name="empreinte" value={form.simulation.empreinte} />
			<input type="hidden" name="cle" value={cle} />
			<button type="submit">
				Importer pour de bon ces {form.simulation.creations.length} produits
			</button>
		</form>
	</section>
{:else}
	<form method="POST" action="?/simuler" enctype="multipart/form-data" class="bloc formulaire">
		<label>
			Fichier CSV
			<input name="fichier" type="file" accept=".csv,text/csv" required />
		</label>
		<button type="submit">Simuler l’import</button>
	</form>
{/if}
