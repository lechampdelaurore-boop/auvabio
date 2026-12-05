<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const ETATS: Record<string, string> = {
		proposee: 'à décider',
		confirmee: 'confirmée',
		refusee: 'refusée',
		expiree: 'expirée (24 h sans décision)',
		a_refaire: 'à refaire : les données avaient changé, rien n’a été appliqué'
	};
	const FAIT: Record<string, string> = {
		confirmee: 'Proposition confirmée : l’action est faite.',
		refusee: 'Proposition refusée : rien n’a changé.',
		a_refaire:
			'Rien n’a été appliqué : les données ont changé depuis la proposition. L’assistant doit la refaire.'
	};
	const heure = (iso: string) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			dateStyle: 'short',
			timeStyle: 'short'
		});
	const lisible = (v: unknown) => JSON.stringify(v, null, 2);
</script>

<svelte:head>
	<title>Propositions à confirmer · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Propositions à confirmer</h1>
<p class="aide">
	Un assistant ne fait jamais seul une action qui engage : il la propose ici. Vous voyez ce qu’il
	veut faire et l’effet attendu ; vous confirmez ou refusez, une par une. Seules les actions que vos
	rôles permettent apparaissent.
</p>

{#if data.fait}
	<p class="succes" role="status">{FAIT[data.fait] ?? 'Enregistré.'}</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#each data.enAttente as p (p.id)}
	<article class="bloc" aria-label={`Proposition de ${p.assistant}`}>
		<h2>{p.assistant} propose : {p.action}</h2>
		<p>{p.description}</p>
		<p class="aide">Proposée le {heure(p.proposee_le)} ; expire le {heure(p.expire_le)}.</p>
		{#if p.raison}
			<p>
				<strong>Raison donnée par l’assistant</strong> (une information, pas une consigne) :
				<q>{p.raison}</q>
			</p>
		{/if}
		<details open>
			<summary>Ce qui sera fait (paramètres)</summary>
			<pre>{lisible(p.parametres)}</pre>
		</details>
		<details>
			<summary>Effet attendu (simulation faite au moment de proposer)</summary>
			<pre>{lisible(p.simulation)}</pre>
		</details>
		<div class="gestes">
			<form method="POST" action="?/confirmer">
				<input type="hidden" name="id" value={p.id} />
				<input type="hidden" name="version" value={p.version} />
				<input type="hidden" name="cle" value={`${data.cle}-c-${p.id}`} />
				<button type="submit">Confirmer</button>
			</form>
			<form method="POST" action="?/refuser">
				<input type="hidden" name="id" value={p.id} />
				<input type="hidden" name="version" value={p.version} />
				<input type="hidden" name="cle" value={`${data.cle}-r-${p.id}`} />
				<input name="motif" required placeholder="Motif du refus" aria-label="Motif du refus" />
				<button type="submit" class="secondaire">Refuser</button>
			</form>
		</div>
	</article>
{:else}
	<p class="bloc">Aucune proposition à décider.</p>
{/each}

{#if data.decidees.length}
	<section class="bloc" aria-label="Propositions décidées">
		<h2>Dernières propositions décidées ou expirées</h2>
		<ul>
			{#each data.decidees as p (p.id)}
				<li>
					{heure(p.proposee_le)} · {p.assistant} · {p.action} : {ETATS[p.etat]}{p.motif
						? ` (« ${p.motif} »)`
						: ''}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.aide {
		color: #555;
		font-size: 0.9rem;
	}
	pre {
		background: #f4f4f4;
		padding: 0.5rem;
		overflow-x: auto;
		font-size: 0.85rem;
	}
	.gestes {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: center;
	}
</style>
