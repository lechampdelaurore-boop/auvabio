<script lang="ts">
	import { resolve } from '$app/paths';
	import { libelleUnite, MOIS_COURTS, nombre, total } from '#lib/metier/planification.js';
	import type { LignePlanification, ProduitDeCampagne } from '#lib/planification/types.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const cle = () => crypto.randomUUID();
	const c = $derived(data.campagne);
	let ouverts = $state<Record<string, boolean>>({});

	type Rangee = LignePlanification & { ferme_id: string; ferme: string; sans: boolean };

	const nonLus = $derived((c?.aleas ?? []).filter((a) => !a.pris_en_compte));
	const lus = $derived((c?.aleas ?? []).filter((a) => a.pris_en_compte));

	// Rangées d'un produit planifiable : une par ferme et par débouché ; les fermes sans disponibilité
	// (PLA-11) sont rangées en bas, ou masquées avec le filtre.
	function rangees(p: ProduitDeCampagne): Rangee[] {
		const toutes = (c?.planification ?? []).flatMap((f) =>
			f.lignes
				.filter((l) => l.produit_planifiable_id === p.produit_planifiable_id)
				.map((l) => ({
					...l,
					ferme_id: f.ferme_id,
					ferme: f.ferme,
					sans: p.fermes_sans_disponibilite.includes(f.ferme_id)
				}))
		);
		return toutes
			.filter((r) => !(data.masquer && r.sans))
			.sort((a, b) => Number(a.sans) - Number(b.sans) || a.ferme.localeCompare(b.ferme, 'fr'));
	}
	const produits = $derived((c?.produits ?? []).filter((p) => rangees(p).length > 0));
	const totalParMois = (rs: Rangee[]) =>
		Array.from({ length: 12 }, (_, i) => rs.reduce((s, r) => s + r.quantites[i], 0));
	const masquees = (p: ProduitDeCampagne) =>
		(c?.planification ?? []).filter(
			(f) =>
				p.fermes_sans_disponibilite.includes(f.ferme_id) &&
				f.lignes.some((l) => l.produit_planifiable_id === p.produit_planifiable_id)
		).length;
	const resume = (p: ProduitDeCampagne) => {
		const rs = rangees(p);
		const fermes = new Set(rs.map((r) => r.ferme_id)).size;
		const t = total(totalParMois(rs));
		return `${fermes === 1 ? '1 ferme' : `${fermes} fermes`} · ${nombre(t)} ${libelleUnite(p.unite, t)} sur la campagne`;
	};
	const cellule = (q: number) => (q ? nombre(q) : '');
	const toutes = (ouvrir: boolean) => {
		for (const p of produits) ouverts[p.produit_planifiable_id] = ouvrir;
	};
	const lien = (campagne: string, masquer: boolean) =>
		`?campagne=${encodeURIComponent(campagne)}${masquer ? '&masquer=1' : ''}`;
	const quand = (iso: string) =>
		new Date(iso).toLocaleDateString('fr-FR', {
			day: 'numeric',
			month: 'long',
			timeZone: 'Europe/Paris'
		});
	// En cours d'abord, puis à venir, puis les campagnes passées, de la plus récente à la plus ancienne.
	const rang = (x: { en_cours: boolean; a_venir: boolean }) => (x.en_cours ? 0 : x.a_venir ? 1 : 2);
	const onglets = $derived(
		[...data.campagnes].sort((a, b) => rang(a) - rang(b) || b.annee - a.annee)
	);
	const nomCampagne = (x: { libelle: string; en_cours: boolean; a_venir: boolean }) =>
		x.en_cours ? `En cours (${x.libelle})` : x.a_venir ? `À venir (${x.libelle})` : x.libelle;
</script>

<svelte:head>
	<title>Planification en cours · Le Cageot</title>
</svelte:head>

<p class="liens">
	<a href={resolve('/')}>← Accueil</a>
	<a href={resolve('/planification/reunion')}>Planification collective (lots, réunion)</a>
</p>
<h1 id="haut">Planification <span class="annee">{c?.libelle ?? ''}</span></h1>
<p class="aide">
	La planification de chaque ferme, calculée à partir des lots qui lui sont attribués. Elle ne
	change qu’en réunion plénière ; un aléa signalé par une ferme est une information, la
	planification reste la même.
</p>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<!-- eslint-disable svelte/no-navigation-without-resolve -- liens qui ne changent que les paramètres de l'adresse -->
{#if data.campagnes.length > 1}
	<nav class="onglets" aria-label="Campagnes">
		{#each onglets as x (x.id)}
			<a href={lien(x.id, data.masquer)} aria-current={x.id === c?.id ? 'page' : undefined}>
				{nomCampagne(x)}
			</a>
		{/each}
	</nav>
{/if}

{#if !c}
	<p>Aucune campagne de planification pour l’instant.</p>
{:else}
	<p class="exports">
		<a
			class="bouton secondaire"
			href={`${resolve('/rapports/csv')}?tableau=planification&campagne_id=${c.id}`}
			download
		>
			Exporter en CSV
		</a>
		<a href={`${resolve('/planification/planifie-offert-vendu')}?campagne=${c.annee}`}>
			Planifié, offert, vendu
		</a>
	</p>
	<section class="bloc" id="aleas">
		<h2>Aléas signalés par les fermes</h2>
		{#if c.aleas.length === 0}
			<p>Aucun aléa signalé pour cette campagne.</p>
		{:else}
			<ul class="aleas">
				{#each nonLus as a (a.id)}
					<li class="non-lu">
						<div class="texte">
							<p>
								<b>{a.ferme}</b> : {a.texte}{a.mot ? ` « ${a.mot} »` : ''}
								<span class="discret">· envoyé le {quand(a.envoye_le)}</span>
							</p>
							{#if a.sans_disponibilite}
								<p class="discret">
									Sans disponibilité : la ferme est grisée et rangée en bas pour ce produit.
								</p>
							{/if}
						</div>
						{#if data.coordination}
							<form method="POST" action="?/prisEnCompte">
								<input type="hidden" name="cle" value={cle()} />
								<input type="hidden" name="alea" value={a.id} />
								<button type="submit" class="secondaire">Pris en compte</button>
							</form>
						{:else}
							<span class="statut">Pas encore lu</span>
						{/if}
					</li>
				{/each}
				{#each lus as a (a.id)}
					<li class="lu">
						<p>
							<b>{a.ferme}</b> : {a.texte}{a.mot ? ` « ${a.mot} »` : ''}
							<span class="discret">· envoyé le {quand(a.envoye_le)}</span>
						</p>
						<span class="statut lu">Pris en compte</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="bloc" id="planification">
		<h2>Planification par produit</h2>
		<p class="aide">
			En kg ou en pièces selon le produit. Fermes en gris : sans disponibilité pour ce produit (aléa
			«&nbsp;moins, 100&nbsp;%&nbsp;») ; leur planification ne change pas.
		</p>
		<div class="outils">
			<a href={lien(c.id, !data.masquer)}>
				{data.masquer
					? 'Afficher les fermes sans disponibilité'
					: 'Masquer les fermes sans disponibilité'}
			</a>
			{#if produits.length > 0}
				<button type="button" class="lien" onclick={() => toutes(true)}>Tout déplier</button>
				<button type="button" class="lien" onclick={() => toutes(false)}>Tout replier</button>
			{/if}
		</div>
		{#if produits.length === 0}
			<p>Aucune part attribuée pour cette campagne.</p>
		{/if}
		{#each produits as p (p.produit_planifiable_id)}
			{@const rs = rangees(p)}
			{@const tot = totalParMois(rs)}
			<details class="produit" bind:open={ouverts[p.produit_planifiable_id]}>
				<summary>
					<span><b>{p.produit}</b> <span class="discret">{resume(p)}</span></span>
				</summary>
				<div class="defile">
					<table>
						<thead>
							<tr>
								<th>Ferme</th>
								{#each MOIS_COURTS as m (m)}<th class="nb">{m}</th>{/each}
								<th class="nb">Total</th>
							</tr>
						</thead>
						<tbody>
							{#each rs as r (`${r.ferme_id}-${r.debouche_id ?? 'tous'}`)}
								<tr class:sans={r.sans}>
									<td>
										{r.ferme}<br /><span class="discret">{r.debouche ?? 'tous débouchés'}</span>
										{#if r.sans}<span class="discret"> · sans disponibilité</span>{/if}
									</td>
									{#each r.quantites as q, i (i)}<td class="nb">{cellule(q)}</td>{/each}
									<td class="nb">{nombre(r.total)}</td>
								</tr>
							{/each}
							<tr class="total">
								<td>Total ({libelleUnite(p.unite)})</td>
								{#each tot as q, i (i)}<td class="nb">{cellule(q)}</td>{/each}
								<td class="nb">{nombre(total(tot))}</td>
							</tr>
						</tbody>
					</table>
				</div>
				{#if data.masquer && masquees(p) > 0}
					<p class="discret">
						{masquees(p) === 1
							? '1 ferme sans disponibilité masquée.'
							: `${masquees(p)} fermes sans disponibilité masquées.`}
					</p>
				{/if}
			</details>
		{/each}
	</section>
{/if}

<!-- eslint-enable svelte/no-navigation-without-resolve -->

<style>
	.aide {
		max-width: 46rem;
		color: #444;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	.liens,
	.outils {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		align-items: center;
	}
	.liens a,
	.outils a,
	.lien {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.lien {
		background: none;
		border: 0;
		padding: 0;
		color: inherit;
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
	.onglets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		margin: 0.5rem 0 1rem;
		border-bottom: 1px solid #ddd;
	}
	.onglets a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.25rem;
		text-decoration: none;
		color: inherit;
		border-bottom: 5px solid transparent;
	}
	.onglets a[aria-current='page'] {
		border-bottom-color: #0b694d;
		font-weight: 600;
	}
	.aleas {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.aleas li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		align-items: center;
		justify-content: space-between;
		padding: 0.5rem 0;
		border-top: 1px solid #e6e6e6;
	}
	.aleas li > p,
	.aleas .texte {
		margin: 0;
		flex: 1 1 18rem;
	}
	.aleas .texte p {
		margin: 0 0 0.2rem;
	}
	.annee {
		white-space: nowrap;
	}
	.aleas li.non-lu {
		border-left: 4px solid #e08a00;
		padding-left: 0.6rem;
	}
	.aleas li.lu {
		color: #555;
	}
	.statut {
		padding: 0.1rem 0.6rem;
		border-radius: 999px;
		background: #fff0d9;
	}
	.statut.lu {
		background: #dff0e6;
	}
	.produit {
		border: 1px solid #d6d6d6;
		border-radius: 4px;
		margin: 0.5rem 0;
		padding: 0 0.8rem;
		background: #fff;
	}
	.produit summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		box-sizing: border-box;
		padding: 0.4rem 0;
		cursor: pointer;
		list-style: none;
	}
	.produit summary::-webkit-details-marker {
		display: none;
	}
	.produit summary::before {
		content: '▸';
		margin-right: 0.5rem;
	}
	.produit[open] summary::before {
		content: '▾';
	}
	.produit .defile {
		padding-bottom: 0.6rem;
	}
	.defile {
		overflow-x: auto;
		max-width: 100%;
	}
	table {
		border-collapse: collapse;
		font-size: 0.95rem;
	}
	th,
	td {
		border: 1px solid #e0e0e0;
		padding: 0.3rem 0.45rem;
		text-align: left;
		vertical-align: top;
	}
	.nb {
		text-align: right;
		white-space: nowrap;
	}
	tr.sans td {
		color: #777;
		background: #f2f2f2;
	}
	tr.total td {
		font-weight: 600;
		border-top: 2px solid #bbb;
	}
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.exports {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		align-items: center;
	}
	.exports a:not(.bouton) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
