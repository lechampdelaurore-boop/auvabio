<script lang="ts">
	import { resolve } from '$app/paths';
	import { ETATS_OFFRE, heure, instantCourt, jourLong } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** « Avant vendredi 18/12 à 10 h · livraison de 7 h à 9 h, Plateforme principale · clients livrés… » */
	const detail = (l: (typeof data.jours)[number]['liste'][number]) =>
		[
			`Avant ${instantCourt(l.limite_offres)}`,
			l.livraison_ferme
				? `livraison de ${heure(l.livraison_ferme.debut)} à ${heure(l.livraison_ferme.fin)}, ${l.livraison_ferme.site}`
				: 'heures de livraison à demander à la coordination',
			l.livraison_clients === l.jour_plateforme
				? `tournée ${l.tournee}`
				: `tournée ${l.tournee}, clients livrés ${jourLong(l.livraison_clients)}`
		].join(' · ');

	/** Lien vers « Mon offre », avec la ferme choisie quand la personne en suit plusieurs. */
	const lien = (date: string) =>
		resolve('/offres/[date]', { date }) + (data.plusieursFermes ? `?ferme=${data.fermeId}` : '');
</script>

<svelte:head>
	<title>Mes offres · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Mes offres</h1>
<p class="aide">
	Choisissez le jour où vous livrez la plateforme, puis le débouché. Vous pouvez modifier votre
	offre jusqu’à l’heure limite, même après l’avoir envoyée.
</p>

{#if data.jours.length === 0}
	<p class="bloc">Aucune livraison n’est ouverte aux offres pour le moment.</p>
{/if}

{#each data.jours as { jour, liste } (jour)}
	<section class="bloc jour">
		<h2>Vous livrez {jourLong(jour)}</h2>
		<ul>
			{#each liste as l (l.date_vente_id)}
				<li class:faite={l.offre && l.offre.etat !== 'brouillon'}>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- lien() appelle resolve() -->
					<a class="ligne" href={lien(l.date_vente_id)}>
						<span class="debouche">{l.debouche}</span>
						<span class="etat">
							{#if l.indisponible}
								indisponible ce jour-là
							{:else if l.offre}
								{ETATS_OFFRE[l.offre.etat]}
							{:else}
								à faire
							{/if}
						</span>
						<span class="detail">{detail(l)}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/each}

<style>
	.aide {
		max-width: 40rem;
	}
	.jour h2 {
		margin: 0 0 0.75rem;
		font-size: 1.15rem;
		font-weight: 600;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.ligne {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.25rem 1rem;
		padding: 0.8rem;
		border: 1px solid #d6d6d6;
		border-left: 5px solid #c9a227;
		border-radius: 4px;
		color: inherit;
		text-decoration: none;
		min-height: 44px;
	}
	.faite .ligne {
		border-left-color: var(--vert);
	}
	.debouche {
		font-weight: 600;
		font-size: 1.05rem;
	}
	.etat {
		justify-self: end;
		text-align: right;
	}
	.detail {
		grid-column: 1 / -1;
		color: #555;
		font-size: 0.95rem;
	}
	@media (max-width: 480px) {
		.ligne {
			grid-template-columns: 1fr;
		}
		.etat {
			justify-self: start;
			text-align: left;
		}
	}
</style>
