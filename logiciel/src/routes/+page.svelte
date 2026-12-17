<script lang="ts">
	import { resolve } from '$app/paths';
	import { VERSION_API } from '#lib/version.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const pluriel = (n: number, un: string, plusieurs: string) =>
		n === 1 ? un : `${n} ${plusieurs}`;
	function aVoirPlanification() {
		const p = data.personne?.planification;
		if (!p) return '';
		const morceaux = [
			p.demandes
				? pluriel(p.demandes, 'une demande de lot en attente', 'demandes de lot en attente')
				: '',
			p.aleas ? pluriel(p.aleas, 'un aléa non lu', 'aléas non lus') : ''
		].filter(Boolean);
		return `Planification : ${morceaux.join(', ')}.`;
	}
	function enRetard() {
		const r = data.personne?.releves;
		if (!r) return '';
		const zones = r.enRetard
			.map((z) => `${z.zone} (${z.jours_depuis === null ? 'jamais' : `${z.jours_depuis} jours`})`)
			.join(', ');
		return `Zones pas relevées depuis plus de ${r.alerteJours} jours : ${zones}.`;
	}
	function aVoirEntrees() {
		const e = data.personne?.entrees;
		if (!e) return '';
		const morceaux = [
			e.aFaireEntrer
				? pluriel(e.aFaireEntrer, 'un produit à faire entrer', 'produits à faire entrer')
				: '',
			e.risques ? pluriel(e.risques, 'un risque de rupture', 'risques de rupture') : ''
		].filter(Boolean);
		return `Entrées en stock cette semaine : ${morceaux.join(', ')}.`;
	}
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
			{#if data.personne.commandesStock.aRepondre > 0}
				<p class="presse" role="status">
					{data.personne.commandesStock.aRepondre === 1
						? 'Une commande de stock attend votre réponse.'
						: `${data.personne.commandesStock.aRepondre} commandes de stock attendent votre réponse.`}
				</p>
			{/if}
			<p><a class="bouton" href={resolve('/offres')}>Mes offres</a></p>
			<p><a class="bouton" href={resolve('/commandes')}>Mes commandes</a></p>
			{#if data.personne.planification.positionnementOuvert}
				<p class="presse" role="status">
					Planification collective {data.personne.planification.positionnementOuvert} : le positionnement
					sur les lots est ouvert.
				</p>
			{/if}
			<p><a class="bouton" href={resolve('/planification')}>Ma planification</a></p>
		{/if}
		{#if data.personne.offresRecues}
			<p><a class="bouton" href={resolve('/offres-recues')}>Offres reçues</a></p>
			<p><a class="bouton" href={resolve('/mercuriale')}>Mercuriale</a></p>
			<p><a class="bouton" href={resolve('/prix')}>Prix</a></p>
			{#if data.personne.entrees.aFaireEntrer > 0 || data.personne.entrees.risques > 0}
				<p class="presse" role="status">{aVoirEntrees()}</p>
			{/if}
			<p><a class="bouton" href={resolve('/entrees')}>Entrées en stock</a></p>
			{#if data.personne.commandesStock.aVoir > 0}
				<p class="presse" role="status">
					Commandes de stock : {data.personne.commandesStock.aVoir === 1
						? 'une réponse à voir'
						: `${data.personne.commandesStock.aVoir} réponses à voir`}.
				</p>
			{/if}
			<p><a class="bouton" href={resolve('/commandes-stock')}>Commandes de stock</a></p>
			{#if data.personne.planification.demandes > 0 || data.personne.planification.aleas > 0}
				<p class="presse" role="status">{aVoirPlanification()}</p>
			{/if}
			<p>
				<a class="bouton" href={resolve('/planification/reunion')}>Planification collective</a>
			</p>
			<p><a class="bouton" href={resolve('/planification/commune')}>Planification en cours</a></p>
			<p><a class="bouton" href={resolve('/rapports')}>Rapports</a></p>
		{/if}
		<p><a class="bouton" href={resolve('/calendrier')}>Calendrier des ventes</a></p>
		<p><a class="bouton" href={resolve('/stock')}>Stock</a></p>
		{#if data.personne.releves.aRelever.length > 0}
			<p class="presse" role="status">
				Relevé du stock aujourd’hui : {data.personne.releves.aRelever.join(', ')}.
			</p>
		{/if}
		{#if data.personne.releves.enRetard.length > 0}
			<p class="presse" role="status">{enRetard()}</p>
		{/if}
		<p><a class="bouton" href={resolve('/batiment')}>Relever le stock (téléphone)</a></p>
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
	.presse {
		border-left: 5px solid #c66a00;
		background: #fff4e5;
		padding: 0.5rem 0.75rem;
	}
	.discret {
		color: #666;
		font-size: 0.85rem;
	}
</style>
