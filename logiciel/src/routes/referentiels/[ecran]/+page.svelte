<script lang="ts">
	import { resolve } from '$app/paths';
	import Champs from '#lib/composants/Champs.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const lien = (id: string) => `?fiche=${id}`;
</script>

<svelte:head>
	<title>{data.titre} · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/referentiels')}>← Référentiels</a></p>
<h1>{data.titre}</h1>
<p>{data.description}</p>

{#if data.fait}
	<p class="succes" role="status">Enregistré.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#if data.peutEcrire && data.fiche}
	<form method="POST" action="?/modifier" class="bloc formulaire">
		<h2>Modifier</h2>
		<input type="hidden" name="id" value={data.fiche.id} />
		<input type="hidden" name="version" value={data.fiche.version} />
		<input type="hidden" name="cle" value={data.cleDemande} />
		<Champs champs={data.champsModifier} valeurs={data.fiche} />
		<div class="boutons">
			<button type="submit">Enregistrer</button>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href="?">Annuler</a>
		</div>
	</form>
{/if}

<div class="bloc tableau">
	<table>
		<thead>
			<tr>
				{#each data.colonnes as c (c.cle)}<th scope="col">{c.titre}</th>{/each}
				{#if data.peutEcrire}<th scope="col"><span class="invisible">Actions</span></th>{/if}
			</tr>
		</thead>
		<tbody>
			{#each data.lignes as ligne (ligne.id)}
				<tr>
					{#each ligne.cellules as cellule, i (i)}<td>{cellule}</td>{/each}
					{#if data.peutEcrire}
						<td class="actions">
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a href={lien(ligne.id)}>Modifier</a>
							{#each ligne.boutons as b (b.action)}
								<form method="POST" action="?/bouton">
									<input type="hidden" name="id" value={ligne.id} />
									<input type="hidden" name="version" value={ligne.version} />
									<input type="hidden" name="action" value={b.action} />
									<input type="hidden" name="cle" value={`${data.cleDemande}-${ligne.id}`} />
									<button type="submit" class="secondaire petit">{b.libelle}</button>
								</form>
							{/each}
						</td>
					{/if}
				</tr>
			{:else}
				<tr><td colspan={data.colonnes.length + 1}>Aucune fiche pour l’instant.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

{#if data.peutEcrire}
	<form method="POST" action="?/creer" class="bloc formulaire">
		<h2>Ajouter</h2>
		<input type="hidden" name="cle" value={data.cleDemande} />
		<Champs
			champs={data.champsCreer}
			valeurs={form?.action?.endsWith('.creer') ? form.valeurs : {}}
		/>
		<button type="submit">Ajouter</button>
	</form>
{/if}

<style>
	.tableau {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.95rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.45rem 0.5rem;
		border-bottom: 1px solid #e5e5e5;
		vertical-align: top;
	}
	th {
		color: var(--vert);
		font-weight: 600;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.boutons {
		display: flex;
		gap: 1rem;
		align-items: center;
	}
	.petit {
		min-height: 0;
		padding: 0.3rem 0.6rem;
		font-size: 0.9rem;
	}
	.invisible {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
