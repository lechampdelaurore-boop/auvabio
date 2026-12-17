<script lang="ts">
	import { resolve } from '$app/paths';
	import { formaterEuros, LIBELLE_PRIX, phrasePrix } from '#lib/metier/prix.js';
	import { instantCourt, jourLong } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const c = $derived(data.calcul);
	let seulementChangements = $state(false);
	const lignes = $derived(
		(c?.lignes ?? []).filter(
			(l) =>
				!seulementChangements ||
				l.changements.length > 0 ||
				l.prix_manquant ||
				l.a_valider > 0 ||
				l.dlc_proche ||
				l.ecart_fort
		)
	);
	const jourCourt = (jour: string) =>
		new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
			timeZone: 'UTC',
			weekday: 'short',
			day: '2-digit',
			month: '2-digit'
		});
	const joursDates = $derived.by(() => {
		const parJour: [string, (typeof data.dates)[number][]][] = [];
		for (const d of data.dates) {
			const dernier = parJour.at(-1);
			if (dernier && dernier[0] === d.jour) dernier[1].push(d);
			else parJour.push([d.jour, [d]]);
		}
		return parJour;
	});
	const lien = (date: string) => resolve('/mercuriale') + `?date=${encodeURIComponent(date)}`;
	const lienOffres = (date: string) =>
		resolve('/offres-recues') + `?date=${encodeURIComponent(date)}`;
	const lienCsv = (date: string, version: number) =>
		resolve('/mercuriale/csv') + `?date=${encodeURIComponent(date)}&version=${version}`;
	let copie = $state('');
	async function copier(texte: string) {
		try {
			await navigator.clipboard.writeText(texte);
			copie = 'Tableau copié : collez-le dans l’outil de vente.';
		} catch {
			copie = 'La copie automatique n’a pas marché : sélectionnez le tableau et copiez-le.';
		}
	}
</script>

<svelte:head>
	<title>Mercuriale · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Mercuriale</h1>

{#if data.dates.length === 0}
	<p class="bloc">Aucune livraison dans les deux semaines à venir.</p>
{:else}
	<nav class="dates" aria-label="Livraison">
		{#each joursDates as [jour, liste] (jour)}
			<div class="jour">
				<span class="nom-jour">{jourCourt(jour)}</span>
				<div class="debouches">
					<!-- eslint-disable svelte/no-navigation-without-resolve -- lien() appelle resolve() -->
					{#each liste as d (d.id)}
						<a href={lien(d.id)} aria-current={d.id === data.choisie ? 'page' : undefined}>
							{d.debouche}{d.publiee ? ' · publiée' : ''}
						</a>
					{/each}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
			</div>
		{/each}
	</nav>
{/if}

{#if c}
	<section class="bloc entete" aria-label="Livraison choisie">
		<h2>{c.date.debouche}, clients livrés {jourLong(c.date.jour)}</h2>
		<p>
			Tournée {c.date.tournee} ·
			{#if c.derniere_version}
				dernière publication : version {c.derniere_version.numero},
				{instantCourt(c.derniere_version.publiee_le)}{c.derniere_version.publiee_par
					? `, ${c.derniere_version.publiee_par}`
					: ''}
			{:else}
				jamais publiée
			{/if}
		</p>
		<p class="discret">
			Disponible = offert + stock. {c.stock_commun[0].toUpperCase() + c.stock_commun.slice(1)}.
			{c.commandes[0].toUpperCase() + c.commandes.slice(1)} : rien n’en est retranché.
		</p>
	</section>

	{#if data.fait}
		<p class="succes" role="status">{data.fait}.</p>
	{/if}
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}
	{#if c.alertes.colis_a_valider > 0}
		<p class="note" role="note">
			{c.alertes.colis_a_valider} colis viennent d’offres pas encore validées.
			<!-- eslint-disable svelte/no-navigation-without-resolve -- lienOffres() appelle resolve() -->
			<a href={lienOffres(c.date.id)}>Valider les offres</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</p>
	{/if}
	{#if c.alertes.prix_manquants.length}
		<p class="note alerte" role="note">
			Prix client manquant pour : {c.alertes.prix_manquants.join(', ')}. Ces produits ne seront pas
			publiés. <a href={resolve('/prix')}>Saisir les prix</a>
		</p>
	{/if}

	{#if form?.aConfirmer}
		<section class="bloc confirmer" aria-label="Écarts à confirmer">
			<p><strong>Ces disponibles ont beaucoup changé depuis la dernière publication :</strong></p>
			<ul>
				{#each form.aConfirmer as m (m)}
					<li>{m}</li>
				{/each}
			</ul>
			<form method="POST" action="?/publier">
				<input type="hidden" name="cle" value={data.cle} />
				<input type="hidden" name="date" value={c.date.id} />
				<input type="hidden" name="version_vue" value={c.derniere_version?.numero ?? 0} />
				<input type="hidden" name="confirmer" value="1" />
				<button type="submit">Publier quand même</button>
			</form>
		</section>
	{/if}

	<div class="outils">
		<label class="case">
			<input type="checkbox" bind:checked={seulementChangements} />
			Ne voir que les changements et alertes ({c.nombre_changements} changement{c.nombre_changements >
			1
				? 's'
				: ''})
		</label>
		{#if data.peutPublier}
			{#if c.publiable}
				<form method="POST" action="?/publier">
					<input type="hidden" name="cle" value={data.cle} />
					<input type="hidden" name="date" value={c.date.id} />
					<input type="hidden" name="version_vue" value={c.derniere_version?.numero ?? 0} />
					<button type="submit">
						{c.derniere_version ? 'Publier à nouveau' : 'Publier la mercuriale'}
					</button>
				</form>
			{:else}
				<p class="discret">Publication impossible : {c.raison_non_publiable}.</p>
			{/if}
		{/if}
	</div>

	{#if c.lignes.length === 0}
		<p class="bloc">Aucune offre ni aucun stock pour cette livraison.</p>
	{:else}
		<div class="defile">
			<table>
				<thead>
					<tr>
						<th>Produit</th>
						<th class="num">Offert</th>
						<th class="num">Stock</th>
						<th class="num">Disponible</th>
						<th class="num">Prix HT du colis</th>
						<th>Depuis la dernière publication</th>
					</tr>
				</thead>
				<tbody>
					{#each lignes as l (l.produit_id)}
						<tr class:manquant={l.prix_manquant}>
							<td class="produit">
								<strong>{l.produit}</strong>
								<br /><span class="discret">{l.conditionnement}</span>
								{#if l.dlc_proche}<br /><span class="puce">DLC proche</span>{/if}
							</td>
							<td class="num" data-titre="Offert">
								{l.offert}
								{#if l.a_valider}<br /><span class="discret">
										dont {l.a_valider} à valider
									</span>{/if}
							</td>
							<td class="num" data-titre="Stock">{l.stock}</td>
							<td class="num" data-titre="Disponible"><strong>{l.disponible}</strong></td>
							<td class="num" data-titre="Prix HT du colis">
								{#if l.prix_colis_centimes !== null && l.unite && l.prix_unite_centimes !== null}
									{formaterEuros(l.prix_colis_centimes)}
									<br /><span class="discret">
										{phrasePrix(l.prix_unite_centimes, l.unite)}{l.prix_source === 'debouche'
											? ', particulier'
											: ''}
									</span>
								{:else}
									<span class="puce alerte">prix manquant</span>
								{/if}
							</td>
							<td
								class="changements"
								class:vide={l.changements.length === 0 && !l.ecart_fort}
								data-titre="Depuis la dernière publication"
							>
								{#each l.changements as ch (ch)}
									<span class="puce changement">{ch}</span>
								{/each}
								{#if l.ecart_fort}<span class="puce alerte">écart fort</span>{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if c.retires.length}
			<p>
				Retirés depuis la dernière publication :
				{c.retires.map((r) => `${r.produit} (${r.disponible_avant} colis)`).join(', ')}.
			</p>
		{/if}
		<p class="discret">{LIBELLE_PRIX}, saisis dans l’écran <a href={resolve('/prix')}>Prix</a>.</p>
	{/if}

	{#if data.publiee}
		<section class="bloc" aria-labelledby="titre-tableau">
			<h2 id="titre-tableau">Tableau prêt à recopier (version {data.publiee.version.numero})</h2>
			<p class="discret">
				Le Cageot n’est pas relié à l’outil de vente : la recopie reste faite par une personne, mais
				tout est calculé et dans l’ordre. Aucun nom de ferme.
			</p>
			<div class="actions-tableau">
				<button type="button" onclick={() => copier(data.publiee!.tableau)}>
					Copier le tableau
				</button>
				<!-- eslint-disable svelte/no-navigation-without-resolve -- lienCsv() appelle resolve() -->
				<a class="bouton secondaire" href={lienCsv(c.date.id, data.publiee.version.numero)}>
					Télécharger (CSV)
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
			{#if copie}<p role="status">{copie}</p>{/if}
			<label for="tableau" class="discret">Tableau (texte séparé par des tabulations)</label>
			<textarea id="tableau" readonly rows="8">{data.publiee.tableau}</textarea>
		</section>
	{/if}
{/if}

<style>
	.discret {
		color: #555;
		font-size: 0.95rem;
	}
	.entete h2 {
		margin: 0 0 0.3rem;
		font-size: 1.2rem;
	}
	.entete p {
		margin: 0.3rem 0;
	}
	.dates {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		margin-bottom: 1rem;
	}
	.jour {
		display: grid;
		grid-template-columns: 7rem 1fr;
		gap: 0.5rem;
		align-items: center;
	}
	.debouches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.nom-jour {
		font-weight: 600;
	}
	.dates a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.8rem;
		border: 1px solid #c9c9c9;
		border-radius: 4px;
		background: #fff;
		color: inherit;
		text-decoration: none;
	}
	.dates a[aria-current='page'] {
		border-color: var(--vert);
		background: #e7f1ee;
		font-weight: 600;
	}
	.note {
		padding: 0.6rem 0.8rem;
		border-left: 5px solid #c9a227;
		background: #fdf8e6;
	}
	.note.alerte {
		border-left-color: #b5541b;
		background: #fdeee4;
	}
	.note a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.confirmer {
		border-left: 5px solid #c9a227;
	}
	.outils {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
		margin: 1rem 0 0.5rem;
	}
	.case {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		min-height: 44px;
	}
	.case input {
		width: 22px;
		height: 22px;
	}
	button,
	.bouton {
		min-height: 44px;
		box-sizing: border-box;
	}
	.puce {
		display: inline-block;
		margin: 0.1rem 0.25rem 0.1rem 0;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		background: #fdf3d4;
		color: #6b4f00;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.puce.changement {
		background: #e7eef7;
		color: #1f4a7a;
	}
	.puce.alerte {
		background: #fde3d4;
		color: #8a3200;
	}
	tr.manquant td {
		background: #fff8f3;
	}
	.actions-tableau {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}
	.bouton {
		display: inline-flex;
		align-items: center;
	}
	textarea {
		display: block;
		width: 100%;
		box-sizing: border-box;
		font-size: 1rem;
		font-family: inherit;
	}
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
	/* Au téléphone : une carte par produit, chaque chiffre avec son titre. */
	@media (max-width: 640px) {
		thead {
			display: none;
		}
		tr {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 0.25rem 0.75rem;
			padding: 0.6rem 0;
			border-bottom: 1px solid #ddd;
		}
		td {
			border: 0;
			padding: 0.15rem 0;
		}
		td.produit,
		td.changements {
			grid-column: 1 / -1;
		}
		td.num {
			text-align: left;
			white-space: normal;
		}
		td[data-titre]::before {
			content: attr(data-titre) ' : ';
			color: #555;
		}
		td.changements.vide {
			display: none;
		}
	}
</style>
