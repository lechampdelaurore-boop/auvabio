<script lang="ts">
	import { resolve } from '$app/paths';
	import { VERSION_API } from '#lib/version.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Le Cageot</title>
</svelte:head>

<h1>Le Cageot</h1>

{#if data.personne}
	<section class="bloc">
		<p>Bonjour {data.personne.nom}.</p>
		<p>Vos rôles : {data.personne.roles.join(', ')}.</p>
		{#if data.personne.ferme}
			<p><a class="bouton" href={resolve('/offres')}>Mes offres</a></p>
		{/if}
		{#if data.personne.offresRecues}
			<p><a class="bouton" href={resolve('/offres-recues')}>Offres reçues</a></p>
			<p><a class="bouton" href={resolve('/mercuriale')}>Mercuriale</a></p>
			<p><a class="bouton" href={resolve('/prix')}>Prix</a></p>
		{/if}
		<p><a class="bouton" href={resolve('/calendrier')}>Calendrier des ventes</a></p>
		<p><a class="bouton" href={resolve('/stock')}>Stock</a></p>
		<p><a class="bouton" href={resolve('/batiment')}>Relevé du bâtiment (téléphone)</a></p>
		<p><a class="bouton" href={resolve('/requetes')}>Requêtes</a></p>
		<p><a class="bouton" href={resolve('/propositions')}>Propositions des assistants</a></p>
		{#if data.personne.alertes}
			<p><a class="bouton" href={resolve('/alertes')}>Alertes et assistants</a></p>
		{/if}
		{#if data.personne.referentiels}
			<p><a class="bouton" href={resolve('/referentiels')}>Référentiels</a></p>
		{/if}
		<p><a class="bouton" href={resolve('/compte')}>Mon compte (clés physiques)</a></p>
		<p>Les autres écrans arriveront lot par lot.</p>
		<form method="POST" action="/deconnexion">
			<button type="submit" class="secondaire">Se déconnecter</button>
		</form>
	</section>
{:else}
	<section class="bloc">
		<p>
			Logiciel commun de planification et de stock pour un groupement de producteurs. Il est prévu
			pour être relié directement à Ouvre ta ferme (commercialisation, facturation).
		</p>
		<p>Version de développement : aucune donnée réelle.</p>
		<p><a class="bouton" href={resolve('/connexion')}>Se connecter</a></p>
		<p class="discret">Interface de programmation : {VERSION_API}</p>
	</section>
{/if}

<style>
	.discret {
		color: #666;
		font-size: 0.85rem;
	}
</style>
