<script lang="ts">
	import { resolve } from '$app/paths';
	import { baisses } from '#lib/commandes-stock/types.js';
	import { instantCourt, jourLong } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const ETIQUETTES: Record<string, string> = {
		attente: 'Réponse attendue',
		sans_reponse: 'Heure limite passée',
		livrerai: 'Vous livrerez',
		partie: 'Vous livrerez une partie',
		non: 'Vous ne pouvez pas',
		annulee: 'Commande annulée'
	};
	const cle = () => crypto.randomUUID();
	const quand = (r: { repondu_le: string; repondu_par: string | null }) =>
		`${instantCourt(r.repondu_le)}${r.repondu_par ? `, ${r.repondu_par}` : ''}`;
</script>

<svelte:head>
	<title>Mes commandes · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Mes commandes</h1>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<section class="bloc">
	<h2>Commandes de stock</h2>
	<p class="aide">
		Ce que la plateforme vous demande pour regarnir son stock. Ce ne sont pas des commandes de
		clients.
	</p>
	{#if data.commandes.length === 0}
		<p>Aucune commande de stock en ce moment.</p>
	{/if}
	{#each data.commandes as c (c.id)}
		{@const p = c.part!}
		<article class="carte" class:annulee={c.etat === 'annulee'}>
			<div class="tete">
				<span class="etiquette">Commande de stock n° {c.numero}</span>
				<span class="statut statut-{p.statut}">{ETIQUETTES[p.statut] ?? p.statut}</span>
			</div>
			<ul class="lignes">
				{#each p.lignes as l (l.produit_id)}
					<li><b>{l.produit}</b> : {l.demande} colis</li>
				{/each}
			</ul>
			<p>À livrer <b>{jourLong(c.jour_livraison)}</b>.</p>
			{#if c.etat === 'annulee'}
				<p class="motif">Commande annulée : {c.motif_annulation}</p>
			{:else}
				{#if c.limite_reponse && !p.reponse}
					<p>
						Réponse attendue avant <b>{instantCourt(c.limite_reponse)}</b> ; après, appelez la coordination.
					</p>
				{/if}
				<p class="horaires"><b>Rappel des horaires.</b> {c.horaires}</p>
			{/if}

			{#if p.reponse}
				<p class="envoyee">
					{#if p.reponse.reponse === 'partie'}
						Baisse envoyée : {baisses(p)} · motif : {p.reponse.motif_libelle}{p.reponse.mot
							? ` · « ${p.reponse.mot} »`
							: ''}
					{:else if p.reponse.reponse === 'non'}
						Motif envoyé : {p.reponse.motif}
					{:else}
						Vous avez répondu « Je livrerai ».
					{/if}
					<span class="qui">({quand(p.reponse)})</span>
				</p>
			{:else if p.peut_repondre}
				<form method="POST" action="?/repondre" class="ligne-boutons">
					<input type="hidden" name="commande" value={c.id} />
					<input type="hidden" name="ferme" value={data.fermeId} />
					<input type="hidden" name="reponse" value="livrerai" />
					<input type="hidden" name="cle" value={cle()} />
					<button type="submit">Je livrerai</button>
				</form>
				<details open={form?.commande === c.id && form?.reponse === 'partie'}>
					<summary>Je livrerai une partie</summary>
					<form method="POST" action="?/repondre">
						<input type="hidden" name="commande" value={c.id} />
						<input type="hidden" name="ferme" value={data.fermeId} />
						<input type="hidden" name="reponse" value="partie" />
						<input type="hidden" name="cle" value={cle()} />
						<p class="aide">
							Baissez les quantités que vous ne pouvez pas livrer. On ne peut que baisser : pour
							autre chose, appelez la coordination.
						</p>
						{#each p.lignes as l (l.produit_id)}
							<label class="quantite">
								<span>
									<b>{l.produit}</b><br /><span class="discret">commandé : {l.demande}</span>
								</span>
								<input
									type="number"
									inputmode="numeric"
									name="q-{l.produit_id}"
									min="0"
									max={l.demande}
									value={l.demande}
									required
								/>
							</label>
						{/each}
						<label>
							Motif (obligatoire)
							<select name="motif" required>
								<option value="">Choisir…</option>
								{#each data.motifs as m (m.code)}
									<option value={m.code}>{m.libelle}</option>
								{/each}
							</select>
						</label>
						<label>
							Un mot (facultatif)
							<input type="text" name="mot" maxlength="500" />
						</label>
						<button type="submit">Envoyer la baisse</button>
					</form>
				</details>
				<details open={form?.commande === c.id && form?.reponse === 'non'}>
					<summary>Je ne peux pas</summary>
					<form method="POST" action="?/repondre">
						<input type="hidden" name="commande" value={c.id} />
						<input type="hidden" name="ferme" value={data.fermeId} />
						<input type="hidden" name="reponse" value="non" />
						<input type="hidden" name="cle" value={cle()} />
						<label>
							Pourquoi ? (la coordination cherchera une autre ferme)
							<input type="text" name="motif" maxlength="500" required />
						</label>
						<button type="submit">Envoyer</button>
					</form>
				</details>
			{:else if c.etat === 'envoyee'}
				<p class="motif">L’heure limite est passée : appelez la coordination.</p>
			{/if}
		</article>
	{/each}
</section>

<section class="bloc">
	<h2>Commandes des clients</h2>
	<p>
		Rien ne change pour vos bons de commande : vous les recevez et vous les consultez dans Socleo,
		comme aujourd’hui. Plus tard, ils viendront d’Ouvre ta ferme.
	</p>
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
	.carte {
		border: 1px solid #d6d6d6;
		border-left: 6px solid #6b4fa0;
		background: #f7f4fb;
		border-radius: 4px;
		padding: 0.8rem;
		margin: 0.75rem 0;
	}
	.carte.annulee {
		border-left-color: #888;
		background: #f2f2f2;
	}
	.tete {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.4rem;
	}
	.etiquette {
		font-weight: 600;
		color: #4b3577;
	}
	.statut {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background: #fff3cd;
	}
	.statut-livrerai {
		background: #dff0e6;
	}
	.statut-partie {
		background: #fde8cf;
	}
	.statut-non,
	.statut-sans_reponse {
		background: #f8d7d4;
	}
	.statut-annulee {
		background: #e2e2e2;
	}
	.lignes {
		margin: 0.5rem 0;
		padding-left: 1.2rem;
	}
	.horaires {
		background: #fff;
		border: 1px solid #ddd;
		padding: 0.5rem;
		border-radius: 4px;
	}
	.envoyee,
	.motif {
		color: #333;
	}
	.qui,
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.ligne-boutons {
		margin: 0.5rem 0;
	}
	details {
		margin: 0.5rem 0;
	}
	summary {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 1rem;
		border: 1px solid var(--vert);
		border-radius: 4px;
		color: var(--vert);
		background: #fff;
		cursor: pointer;
	}
	details form {
		margin-top: 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		max-width: 30rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.quantite {
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}
	.quantite input {
		width: 6rem;
	}
	input,
	select {
		font-size: 16px;
		min-height: 44px;
	}
	button {
		min-height: 44px;
		align-self: flex-start;
	}
</style>
