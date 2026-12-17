<script lang="ts">
	import { resolve } from '$app/paths';
	import { caisses, colis, instantCourt, jourLong } from '#lib/offres/affichage.js';
	import Retour from './Retour.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const r = $derived(data.recues);
	const sansAlerte = $derived(
		(r?.recues ?? []).filter((o) => o.etat === 'envoyee' && o.alertes.length === 0)
	);
	const sansOffre = $derived(
		(r?.sans_offre ?? [])
			.map((x) => x.ferme.nom_court + (x.brouillon_non_envoye ? ' (brouillon non envoyé)' : ''))
			.join(', ')
	);
	const indisponibles = $derived(
		(r?.indisponibles ?? [])
			.map((x) => x.ferme.nom_court + (x.motif ? ` (${x.motif})` : ''))
			.join(', ')
	);
	/** « lun. 21/12 » d'un jour AAAA-MM-JJ. */
	const jourCourt = (jour: string) =>
		new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
			timeZone: 'UTC',
			weekday: 'short',
			day: '2-digit',
			month: '2-digit'
		});
	/** Livraisons rangées par jour : une ligne par jour, un bouton par débouché. */
	const joursDates = $derived.by(() => {
		const parJour: [string, (typeof data.dates)[number][]][] = [];
		for (const d of data.dates) {
			const dernier = parJour.at(-1);
			if (dernier && dernier[0] === d.jour) dernier[1].push(d);
			else parJour.push([d.jour, [d]]);
		}
		return parJour;
	});
	/** Lien vers la même page, pour une autre livraison ou une autre vue (paramètres seulement). */
	const lien = (date: string | null, vue: string) =>
		resolve('/offres-recues') +
		'?' +
		[date ? `date=${encodeURIComponent(date)}` : '', vue !== 'ferme' ? `vue=${vue}` : '']
			.filter(Boolean)
			.join('&');
	// Vue « par produit » : colis offerts (lignes non refusées) et fermes, par produit.
	const parProduit = $derived.by(() => {
		const m: Record<string, { produit: string; colis: number; fermes: string[] }> = {};
		for (const o of r?.recues ?? [])
			for (const l of o.lignes) {
				if (l.refusee) continue;
				const p = (m[l.produit_id] ??= { produit: l.produit, colis: 0, fermes: [] });
				p.colis += l.quantite;
				p.fermes.push(`${o.ferme.nom_court} ${l.quantite}`);
			}
		return Object.values(m).sort((a, b) => a.produit.localeCompare(b.produit, 'fr'));
	});
</script>

<svelte:head>
	<title>Offres reçues · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Offres reçues</h1>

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
						<a
							href={lien(d.id, data.vue)}
							aria-current={d.id === data.choisie ? 'page' : undefined}
						>
							{d.debouche}
						</a>
					{/each}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
			</div>
		{/each}
	</nav>
{/if}

{#if r}
	<section class="bloc rappel" aria-label="Livraison choisie">
		<p>
			<strong>{r.rappel.debouche}, clients livrés {jourLong(r.rappel.livraison_clients)}</strong>
			· tournée {r.rappel.tournee}
		</p>
		<p>
			Limite des offres : {instantCourt(r.rappel.limite_offres)}
			{r.offres_ouvertes ? '(les fermes peuvent encore modifier)' : '(passée)'} · bon de commande :
			{instantCourt(r.rappel.bon_commande)}
		</p>
		<p class="discret">Commandes prises : {r.attributions}.</p>
	</section>

	{#if data.fait}
		<p class="succes" role="status">{data.fait}.</p>
	{/if}
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}

	<div class="outils">
		<div class="vues" role="group" aria-label="Vue">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- lien() appelle resolve() -->
			<a
				href={lien(data.choisie, 'ferme')}
				aria-current={data.vue === 'ferme' ? 'page' : undefined}
			>
				Par ferme
			</a>
			<a
				href={lien(data.choisie, 'produit')}
				aria-current={data.vue === 'produit' ? 'page' : undefined}
			>
				Par produit
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
		{#if data.choisie}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
			<a
				class="bouton secondaire"
				href={`${resolve('/rapports/csv')}?tableau=offres&date_vente_id=${data.choisie}`}
				download
			>
				Exporter en CSV
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/if}
		{#if data.peutAgir}
			{#if sansAlerte.length}
				<form method="POST" action="?/valider_sans_alerte">
					<input type="hidden" name="cle" value={data.cle} />
					<Retour date={data.choisie} vue={data.vue} />
					<button type="submit">
						{sansAlerte.length === 1
							? 'Valider l’offre sans alerte'
							: `Valider les ${sansAlerte.length} offres sans alerte`}
					</button>
				</form>
			{:else}
				<p class="discret">Aucune offre sans alerte à valider.</p>
			{/if}
		{/if}
	</div>
	<p class="discret">
		{r.recues.length} offre{r.recues.length > 1 ? 's' : ''} reçue{r.recues.length > 1 ? 's' : ''},
		dont
		{r.a_valider} à valider.
	</p>

	{#if data.vue === 'produit'}
		<div class="bloc defile">
			<table>
				<thead>
					<tr><th>Produit</th><th class="num">Colis offerts</th><th>Fermes</th></tr>
				</thead>
				<tbody>
					{#each parProduit as p (p.produit)}
						<tr>
							<td><strong>{p.produit}</strong></td>
							<td class="num">{p.colis}</td>
							<td>{p.fermes.join(' · ')}</td>
						</tr>
					{:else}
						<tr><td colspan="3">Aucune offre reçue pour l’instant.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		{#each r.recues as o (o.offre_id)}
			<article class="bloc offre" class:a-valider={o.etat === 'envoyee'}>
				<header>
					<h2>{o.ferme.nom_court}</h2>
					<span class="puce" class:ok={o.etat === 'validee'}>
						{o.etat === 'validee' ? 'Validée' : 'À valider'}
					</span>
					{#each o.alertes as a (a)}<span class="puce alerte">Quantité inhabituelle</span>{/each}
				</header>
				<p>
					{o.nombre_lignes} produit{o.nombre_lignes > 1 ? 's' : ''} · {colis(o.totaux.colis)} · {o.totaux.kg.toLocaleString(
						'fr-FR'
					)} kg · {caisses(o.totaux.caisses, o.totaux.caissesAPreciser)}
					{#if o.lignes_refusees}· {o.lignes_refusees} ligne(s) refusée(s){/if}
				</p>
				{#if o.mot}<p class="mot">« {o.mot} »</p>{/if}
				{#each o.alertes as a (a)}<p class="texte-alerte">{a}.</p>{/each}
				{#if form?.erreur && form.offre === o.offre_id}
					<p class="erreur" role="alert">{form.erreur}</p>
				{/if}

				<details open={o.alertes.length > 0 && o.etat === 'envoyee'}>
					<summary>Voir le détail</summary>
					<ul class="lignes">
						{#each o.lignes as l (l.id)}
							<li class:refusee={l.refusee}>
								<span class="produit">{l.produit}</span>
								<strong class="qte">{colis(l.quantite)}</strong>
								{#if l.refusee}
									<span class="statut">Refusée : {l.refus_motif}</span>
								{:else if l.inhabituelle}
									<span class="statut alerte">D’habitude {l.moyenne_reference}</span>
								{/if}
								{#if data.peutAgir}
									{#if l.refusee}
										<form method="POST" action="?/retablir" class="geste">
											<input type="hidden" name="cle" value={data.cle} />
											<Retour date={data.choisie} vue={data.vue} />
											<input type="hidden" name="offre" value={o.offre_id} />
											<input type="hidden" name="ligne" value={l.id} />
											<input type="hidden" name="version" value={l.version} />
											<button type="submit" class="secondaire">Rétablir</button>
										</form>
									{:else}
										<details class="geste">
											<summary>Refuser la ligne</summary>
											<form method="POST" action="?/refuser">
												<input type="hidden" name="cle" value={data.cle} />
												<Retour date={data.choisie} vue={data.vue} />
												<input type="hidden" name="offre" value={o.offre_id} />
												<input type="hidden" name="ferme" value={o.ferme.nom_court} />
												<input type="hidden" name="ligne" value={l.id} />
												<input type="hidden" name="version" value={l.version} />
												<label for="motif-{l.id}">Motif (la ferme le verra)</label>
												<input id="motif-{l.id}" name="motif" required maxlength="500" />
												<button type="submit" class="secondaire">Refuser</button>
											</form>
										</details>
									{/if}
								{/if}
							</li>
						{/each}
					</ul>

					{#if data.peutAgir}
						{#if o.etat === 'envoyee'}
							<form method="POST" action="?/valider">
								<input type="hidden" name="cle" value={data.cle} />
								<Retour date={data.choisie} vue={data.vue} />
								<input type="hidden" name="offre" value={o.offre_id} />
								<input type="hidden" name="ferme" value={o.ferme.nom_court} />
								<input type="hidden" name="version" value={o.version} />
								<button type="submit">
									{o.alertes.length
										? 'Valider cette offre, quantités vérifiées'
										: 'Valider cette offre'}
								</button>
							</form>
						{/if}
						<details class="corriger">
							<summary>Corriger l’offre (après un appel de la ferme)</summary>
							<form method="POST" action="?/corriger">
								<input type="hidden" name="cle" value={data.cle} />
								<Retour date={data.choisie} vue={data.vue} />
								<input type="hidden" name="offre" value={o.offre_id} />
								<input type="hidden" name="ferme" value={o.ferme.nom_court} />
								<input type="hidden" name="version" value={o.version} />
								<ul class="lignes">
									{#each o.lignes as l (l.id)}
										<li>
											<label for="c-{l.id}" class="produit">{l.produit}</label>
											<input
												id="c-{l.id}"
												name="q-{l.produit_id}"
												class="quantite"
												inputmode="numeric"
												autocomplete="off"
												value={l.quantite}
											/>
										</li>
									{/each}
								</ul>
								<p class="discret">0 retire la ligne. La ferme est prévenue, avec le motif.</p>
								<label for="motif-c-{o.offre_id}">Motif</label>
								<input
									id="motif-c-{o.offre_id}"
									name="motif"
									required
									maxlength="500"
									placeholder="Par exemple : appel de la ferme"
								/>
								<button type="submit" class="secondaire">Enregistrer la correction</button>
							</form>
						</details>
					{/if}
				</details>
			</article>
		{:else}
			<p class="bloc">Aucune offre reçue pour l’instant.</p>
		{/each}
	{/if}

	<section class="bloc">
		<h2>Fermes sans offre ({r.sans_offre.length})</h2>
		{#if r.sans_offre.length}
			<p>
				{sansOffre}.
			</p>
		{:else}
			<p>Toutes les fermes actives ont envoyé leur offre ou sont indisponibles.</p>
		{/if}
		{#if r.indisponibles.length}
			<h3>Indisponibles ce jour-là</h3>
			<p>
				{indisponibles}.
			</p>
		{/if}
	</section>
{/if}

<style>
	.dates {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		margin-bottom: 1rem;
	}
	.jour {
		display: grid;
		grid-template-columns: 6.5rem 1fr;
		align-items: center;
		gap: 0.4rem;
	}
	.debouches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.nom-jour {
		font-weight: 600;
	}
	.corriger {
		margin-top: 0.75rem;
	}
	.dates a,
	.vues a {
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
	.dates a[aria-current='page'],
	.vues a[aria-current='page'] {
		border-color: var(--vert);
		background: #e7f1ee;
		font-weight: 600;
	}
	.rappel p {
		margin: 0.3rem 0;
	}
	.discret {
		color: #555;
		font-size: 0.95rem;
	}
	.outils {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
		margin: 1rem 0 0.25rem;
	}
	.vues {
		display: flex;
		gap: 0.4rem;
	}
	.offre header {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.offre h2 {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 600;
		margin-right: auto;
	}
	.a-valider {
		border-left: 5px solid #c9a227;
	}
	.puce {
		display: inline-block;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		background: #fdf3d4;
		color: #6b4f00;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.puce.ok {
		background: #e7f1ee;
		color: var(--vert);
	}
	.puce.alerte {
		background: #fde3d4;
		color: #8a3200;
	}
	.mot {
		font-style: italic;
	}
	.texte-alerte,
	.statut.alerte {
		color: #8a3200;
	}
	details > summary {
		cursor: pointer;
		min-height: 44px;
		display: flex;
		align-items: center;
		color: var(--vert);
		font-weight: 600;
	}
	.lignes {
		list-style: none;
		margin: 0 0 0.75rem;
		padding: 0;
	}
	.lignes li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.25rem 0.75rem;
		align-items: center;
		padding: 0.5rem 0;
		border-bottom: 1px solid #eee;
	}
	.lignes .statut,
	.lignes .geste {
		grid-column: 1 / -1;
	}
	.refusee .produit,
	.refusee .qte {
		text-decoration: line-through;
		color: #777;
	}
	.geste summary {
		font-weight: 400;
		font-size: 0.95rem;
	}
	.geste form,
	.corriger form {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		max-width: 32rem;
	}
	.quantite {
		width: 6rem;
		text-align: right;
		min-height: 44px;
		box-sizing: border-box;
	}
	input[name='motif'] {
		min-height: 44px;
		box-sizing: border-box;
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
	}
</style>
