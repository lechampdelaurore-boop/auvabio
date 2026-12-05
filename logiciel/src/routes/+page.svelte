<script lang="ts">
	import { VERSION_API } from '#lib/version.js';
</script>

<svelte:head>
	<title>Le Cageot</title>
</svelte:head>

<h1>Le Cageot</h1>

<section class="bloc">
	<p>
		Logiciel commun de planification et de stock pour un groupement de producteurs. Il est prévu
		pour être relié directement à Ouvre ta ferme (commercialisation, facturation).
	</p>
	<p>
		Version de développement : aucune donnée réelle. Les écrans arriveront lot par lot (voir le
		découpage dans le cahier des charges).
	</p>
	<p class="discret">Interface de programmation : {VERSION_API}</p>
</section>

<style>
	.discret {
		color: #666;
		font-size: 0.85rem;
	}
</style>
