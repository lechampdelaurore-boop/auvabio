<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { barresCode128, MARGE_CODE128 } from '#lib/metier/code128.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const TYPES: Record<string, string> = {
		courte_duree: 'courte durée',
		longue_conservation: 'longue conservation',
		achat_revente: 'achat-revente',
		depot_vente: 'dépôt-vente',
		transit: 'transit'
	};
	const FORMATS = {
		a4: 'Feuille A4 (8 étiquettes par page)',
		rouleau: 'Rouleau 10 × 6 cm (une étiquette par page)'
	} as const;
	const jour = (iso: string) =>
		new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });
	const nombre = $derived(data.etiquettes.length);
	// Page d'impression : A4 avec une petite marge, ou une page de la taille de l'étiquette (ETQ-06).
	const regle = $derived(
		data.format === 'rouleau'
			? '@page { size: 100mm 60mm; margin: 0; }'
			: '@page { size: A4; margin: 5mm; }'
	);
	const lienFormat = (f: string) => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- copie locale, jamais suivie
		const p = new URLSearchParams(page.url.search);
		p.set('format', f);
		p.delete('garde');
		return `?${p.toString()}`;
	};
</script>

<svelte:head>
	<title>Étiquettes de lot · Le Cageot</title>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- deux règles fixes écrites ici, aucune saisie -->
	{@html `<style>@media print { ${regle} }</style>`}
</svelte:head>

<div class="ecran">
	<p>
		{#if data.retour}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
			<a href={`${resolve('/stock')}?lot=${encodeURIComponent(data.retour)}`}>← Fiche du lot</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{:else}
			<a href={resolve('/stock')}>← Stock</a>
		{/if}
	</p>
	<h1>{nombre} étiquette{nombre > 1 ? 's' : ''} à imprimer</h1>

	{#if data.erreur}
		<p class="erreur" role="alert">{data.erreur}</p>
	{/if}
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}
	{#if data.garde}
		<p class="succes" role="status">Format gardé : il sera proposé la prochaine fois.</p>
	{/if}

	<section class="bloc reglage" aria-label="Format d’impression">
		<p class="formats">
			<span>Format :</span>
			{#each Object.entries(FORMATS) as [code, nom] (code)}
				<!-- eslint-disable svelte/no-navigation-without-resolve -- paramètre de la page en cours -->
				<a
					class={`bouton ${data.format === code ? '' : 'secondaire'}`}
					aria-current={data.format === code ? 'true' : undefined}
					href={lienFormat(code)}
				>
					{nom}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/each}
		</p>
		{#if data.format !== data.formatEnVigueur}
			<form method="POST" action="?/garder">
				<input type="hidden" name="format" value={data.format} />
				<input type="hidden" name="cle" value={`${data.cle}-format`} />
				<button type="submit" class="secondaire">Garder ce format</button>
			</form>
		{/if}
		<p class="aide">
			Étiquette de 10 × 6 cm, à coller sur la pile ou la palette à la réception. Choisissez
			l’imprimante dans la fenêtre d’impression, à l’échelle 100&nbsp;% («&nbsp;taille
			réelle&nbsp;»).
		</p>
		{#if nombre}
			<button type="button" class="imprimer" onclick={() => window.print()}>Imprimer</button>
		{/if}
	</section>
</div>

<div class={`feuille ${data.format}`}>
	{#each data.etiquettes as e (e.numero)}
		{@const barres = barresCode128(e.code_barres)}
		<article class="etq" aria-label={`Étiquette du lot ${e.numero}`}>
			<div class="haut">
				<strong class="produit">{e.produit}</strong>
				<strong class="numero">{e.numero}</strong>
			</div>
			<div>
				{e.conditionnement}{#if e.caisse}&nbsp;· caisse {e.caisse}{/if}
			</div>
			<div>{e.ferme} · entré le {jour(e.entre_le)}</div>
			{#if e.dlc}<div class="dlc">DLC {jour(e.dlc)}</div>{/if}
			<div>{e.zone ?? 'zone à préciser'} · {TYPES[e.type_stock] ?? e.type_stock}</div>
			<svg
				class="code"
				viewBox={`0 0 ${e.code_barres.length + 2 * MARGE_CODE128} 40`}
				preserveAspectRatio="none"
				role="img"
				aria-label={`Code-barres du lot ${e.numero}`}
			>
				{#each barres as b (b.x)}
					<rect x={b.x} y="0" width={b.largeur} height="40" />
				{/each}
			</svg>
			<div class="clair">{e.numero}</div>
		</article>
	{/each}
</div>

<style>
	.reglage {
		display: grid;
		gap: 0.75rem;
	}
	.formats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
		margin: 0;
	}
	.aide {
		margin: 0;
		color: #555;
	}
	.imprimer {
		justify-self: start;
	}
	.feuille {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}
	.etq {
		box-sizing: border-box;
		width: min(10cm, 100%);
		min-height: 6cm;
		padding: 2.5mm 3mm;
		border: 1px dashed #555;
		border-radius: 4px;
		background: #fff;
		color: #000;
		display: flex;
		flex-direction: column;
		gap: 0.6mm;
		font-size: 10pt;
		line-height: 1.2;
		overflow: hidden;
	}
	.haut {
		display: flex;
		gap: 2mm;
		align-items: baseline;
		justify-content: space-between;
	}
	.produit {
		font-size: 14pt;
		line-height: 1.1;
	}
	.numero {
		font-size: 11pt;
		white-space: nowrap;
	}
	.dlc {
		font-weight: 700;
		font-size: 11pt;
	}
	.code {
		display: block;
		width: 100%;
		height: 13mm;
		margin-top: auto;
		shape-rendering: crispEdges;
		fill: #000;
		background: #fff;
	}
	.clair {
		text-align: center;
		letter-spacing: 0.2em;
		font-size: 10pt;
	}
	@media print {
		:global(header.barre),
		.ecran {
			display: none !important;
		}
		:global(main) {
			padding: 0 !important;
			margin: 0 !important;
			max-width: none !important;
		}
		:global(html),
		:global(body) {
			background: #fff !important;
		}
		.feuille {
			margin: 0;
			gap: 0;
		}
		.feuille.a4 {
			display: grid;
			grid-template-columns: repeat(2, 100mm);
			grid-auto-rows: 60mm;
		}
		.etq {
			width: 100mm;
			height: 60mm;
			min-height: 0;
			border: 0.2mm solid #000;
			border-radius: 0;
			break-inside: avoid;
		}
		.feuille.rouleau .etq {
			border: 0;
			break-after: page;
		}
		.feuille.rouleau .etq:last-child {
			break-after: auto;
		}
	}
</style>
