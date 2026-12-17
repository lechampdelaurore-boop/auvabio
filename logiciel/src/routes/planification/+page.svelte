<script lang="ts">
	import { resolve } from '$app/paths';
	import { MOIS_COURTS, nombre, texteQuantite, libelleUnite } from '#lib/metier/planification.js';
	import { instantCourt } from '#lib/offres/affichage.js';
	import type { LignePlanification } from '#lib/planification/types.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const cle = () => crypto.randomUUID();
	const cleDe = (l: LignePlanification) => `${l.produit_planifiable_id}|${l.debouche_id ?? ''}`;
	let ouverts = $state<Record<string, boolean>>({});
	let aleaOuvert = $state<string | null>(null);
	$effect(() => {
		if (form?.ligne) aleaOuvert = form.ligne;
	});
	const toutes = (ouvrir: boolean) => {
		for (const l of data.lignes) ouverts[cleDe(l)] = ouvrir;
	};

	const lien = (campagne: string) =>
		`?campagne=${encodeURIComponent(campagne)}${data.plusieursFermes ? `&ferme=${encodeURIComponent(data.fermeId)}` : ''}`;
	const periode = (q: number[]) => {
		const mois = q.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
		if (mois.length === 0) return '';
		return `${data.mois[mois[0]]} à ${data.mois[mois[mois.length - 1]]}`;
	};
	const resume = (l: LignePlanification) =>
		`${texteQuantite(l.total, l.unite, l.unite_par_colis)} sur la campagne, ${periode(l.quantites)}`;
	const titre = (l: LignePlanification) => `${l.produit} · ${l.debouche ?? 'tous débouchés'}`;
	const origine = (l: LignePlanification) =>
		l.lots.map((x) => `lot ${x.lot} (${x.part_texte})`).join(', ');
	const colisDuMois = (l: LignePlanification, i: number) =>
		l.colis && l.quantites[i] ? `≈ ${nombre(l.colis[i])} colis` : '';
	const etatAlea = (pris: boolean) => (pris ? 'Pris en compte' : 'Envoyé, pas encore lu');
	const motAlea = (mot: string | null) => (mot ? `« ${mot} »` : '');
</script>

<svelte:head>
	<title>Ma planification · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Ma planification</h1>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#if data.enCours || data.aVenir}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- lien() ne change que les paramètres de l'adresse -->
	<nav class="onglets" aria-label="Campagne">
		{#if data.enCours}
			<a
				href={lien(data.enCours.id)}
				aria-current={data.campagne?.id === data.enCours.id ? 'page' : undefined}
			>
				En cours {data.enCours.libelle}
			</a>
		{/if}
		{#if data.aVenir}
			<a
				href={lien(data.aVenir.id)}
				aria-current={data.campagne?.id === data.aVenir.id ? 'page' : undefined}
			>
				À venir {data.aVenir.libelle}
			</a>
		{/if}
	</nav>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{/if}

<section class="bloc">
	{#if !data.campagne}
		<p>Aucune campagne de planification pour l’instant.</p>
	{:else}
		<h2>Campagne {data.campagne.libelle}</h2>
		<p class="aide">
			Par mois, en kg ou en pièces selon le produit ; l’équivalent en colis est indiqué pour se
			repérer. <b>Lecture seule</b> : ces valeurs viennent des lots qui vous sont attribués lors de la
			planification collective.
		</p>
		{#if data.lignes.length === 0}
			<p>Rien de planifié pour cette campagne.</p>
		{:else}
			{#if data.lignes.length > 1}
				<p class="replier">
					<button type="button" class="lien" onclick={() => toutes(true)}>Tout déplier</button>
					<button type="button" class="lien" onclick={() => toutes(false)}>Tout replier</button>
				</p>
			{/if}
			{#each data.lignes as l (cleDe(l))}
				{@const k = cleDe(l)}
				<details class="ligne" bind:open={ouverts[k]}>
					<summary>
						<b>{titre(l)}</b>
						<span class="discret">{resume(l)}</span>
					</summary>
					<ol class="mois">
						{#each l.quantites as q, i (i)}
							<li class:vide={q === 0}>
								<span class="nom-mois">{MOIS_COURTS[i]}</span>
								<b>{q ? `${nombre(q)} ${libelleUnite(l.unite, q)}` : '·'}</b>
								<span class="discret">{colisDuMois(l, i)}</span>
							</li>
						{/each}
					</ol>
					<p class="discret">D’après : {origine(l)}.</p>
					{#if aleaOuvert === k}
						<form method="POST" action="?/alea" class="alea">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="ferme" value={data.fermeId} />
							<input type="hidden" name="campagne" value={data.campagne.id} />
							<input type="hidden" name="produit" value={l.produit_planifiable_id} />
							<input type="hidden" name="debouche" value={l.debouche_id ?? ''} />
							<input type="hidden" name="ligne" value={k} />
							<fieldset>
								<legend>1. Vous en aurez</legend>
								<label class="choix">
									<input type="radio" name="sens" value="moins" required /> Moins que planifié
								</label>
								<label class="choix">
									<input type="radio" name="sens" value="plus" required /> Plus que planifié
								</label>
							</fieldset>
							<fieldset>
								<legend>2. De combien, à peu près ? (facultatif)</legend>
								{#each [10, 25, 50, 75, 100] as p (p)}
									<label class="choix">
										<input type="radio" name="pourcentage" value={p} />
										{p} %
									</label>
								{/each}
								<label class="libre">
									Autre (%)
									<input type="number" inputmode="numeric" name="pourcentage_libre" min="1" />
								</label>
								<label>
									À partir de (facultatif)
									<select name="mois">
										<option value="">—</option>
										{#each data.mois as m, i (m)}
											<option value={i + 1}>{m}</option>
										{/each}
									</select>
								</label>
							</fieldset>
							<fieldset>
								<legend>3. Pourquoi ?</legend>
								{#each data.motifs as m (m.code)}
									<label class="choix">
										<input type="radio" name="motif" value={m.code} required />
										{m.libelle}
									</label>
								{/each}
							</fieldset>
							<label>
								Un mot pour la coordination (facultatif)
								<input type="text" name="mot" maxlength="500" />
							</label>
							<p class="ligne-boutons">
								<button type="submit">Envoyer à la coordination</button>
								<button type="button" class="secondaire" onclick={() => (aleaOuvert = null)}>
									Fermer
								</button>
							</p>
							<p class="discret">
								Pour information : votre planification ne change pas. La coordination est prévenue
								tout de suite.
							</p>
						</form>
					{:else}
						<p>
							<button type="button" class="secondaire" onclick={() => (aleaOuvert = k)}>
								Signaler un aléa
							</button>
						</p>
					{/if}
				</details>
			{/each}
		{/if}

		{#if data.aleas.length > 0}
			<h2>Aléas signalés</h2>
			{#each data.aleas as a (a.id)}
				<article class="carte">
					<span class="statut" class:lu={a.pris_en_compte}>{etatAlea(a.pris_en_compte)}</span>
					<p>{a.texte} <span class="discret">{motAlea(a.mot)}</span></p>
					<p class="discret">Envoyé {instantCourt(a.envoye_le)}.</p>
				</article>
			{/each}
		{/if}
	{/if}
</section>

<section class="bloc">
	<h2>Planification collective</h2>
	{#if data.positionnementOuvert}
		<p>
			Positionnement ouvert pour la campagne {data.positionnementOuvert.libelle} : demandez des lots.
		</p>
	{:else}
		<p>
			Le positionnement sur les lots ouvre une fois par an, en général en septembre. Vous y voyez
			aussi vos lots et les réponses à vos demandes.
		</p>
	{/if}
	<p><a class="bouton" href={resolve('/planification/lots')}>Planification collective</a></p>
</section>

<style>
	.aide {
		max-width: 40rem;
		color: #444;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	.onglets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.5rem 0 1rem;
	}
	.onglets a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.9rem;
		border: 1px solid #0b694d;
		border-radius: 4px;
		color: #0b694d;
		text-decoration: none;
	}
	.onglets a[aria-current='page'] {
		background: #0b694d;
		color: #fff;
	}
	.replier {
		display: flex;
		justify-content: flex-end;
		gap: 1rem;
	}
	.lien {
		background: none;
		border: none;
		color: #0b694d;
		text-decoration: underline;
		min-height: 44px;
		padding: 0 0.25rem;
		cursor: pointer;
	}
	.ligne {
		border: 1px solid #d6d6d6;
		border-radius: 4px;
		margin: 0.5rem 0;
		padding: 0 0.8rem;
		background: #fff;
	}
	.ligne summary {
		min-height: 44px;
		box-sizing: border-box;
		padding: 0.4rem 0;
		cursor: pointer;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.5rem;
		list-style: none;
	}
	.ligne summary::-webkit-details-marker {
		display: none;
	}
	.ligne summary::before {
		content: '▸';
	}
	details[open] > summary::before {
		content: '▾';
	}
	details > p:first-of-type {
		margin-top: 0.25rem;
	}
	.ligne summary .discret {
		flex-basis: 100%;
		padding-left: 1rem;
	}
	.mois {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.4rem;
	}
	.mois li {
		border: 1px solid #e3e3e3;
		border-radius: 4px;
		padding: 0.35rem;
		display: flex;
		flex-direction: column;
	}
	.mois li.vide {
		color: #777;
		background: #f6f6f6;
	}
	.nom-mois {
		font-size: 0.85rem;
		color: #555;
	}
	@media (min-width: 640px) {
		.mois {
			grid-template-columns: repeat(6, 1fr);
		}
	}
	@media (min-width: 1100px) {
		.mois {
			grid-template-columns: repeat(12, 1fr);
		}
	}
	.alea {
		border-top: 1px solid #e3e3e3;
		padding: 0.6rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	fieldset {
		border: 1px solid #e3e3e3;
		border-radius: 4px;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 0.8rem;
		align-items: center;
	}
	legend {
		font-weight: 600;
	}
	.choix {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 44px;
	}
	.libre input {
		width: 6rem;
	}
	.alea input[type='number'],
	.alea input[type='text'],
	.alea select {
		min-height: 44px;
		box-sizing: border-box;
	}
	.ligne-boutons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.carte {
		border: 1px solid #d6d6d6;
		border-radius: 4px;
		padding: 0.6rem 0.8rem;
		margin: 0.5rem 0;
	}
	.statut {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background: #fff3cd;
	}
	.statut.lu {
		background: #dff0e6;
	}
	.discret {
		color: #555;
	}
</style>
