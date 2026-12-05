<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const FAIT: Record<string, string> = {
		reactiver: 'Accès réactivé : l’alerte est réglée.',
		revoquer: 'Accès révoqué : l’alerte est réglée.',
		classer: 'Alerte classée avec votre motif.'
	};
	const ETATS_ACCES: Record<string, string> = {
		actif: 'actif',
		suspendu: 'suspendu',
		revoque: 'révoqué'
	};
	const ETATS_ALERTE: Record<string, string> = {
		traitee: 'réglée',
		classee: 'classée sans agir'
	};
	const heure = (iso: string | null) =>
		iso
			? new Date(iso).toLocaleString('fr-FR', {
					timeZone: 'Europe/Paris',
					dateStyle: 'short',
					timeStyle: 'short'
				})
			: '-';
	const etatDe = (id: string) => data.acces.find((a) => a.id === id)?.etat;
</script>

<svelte:head>
	<title>Alertes et assistants · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Alertes et assistants</h1>
<p class="aide">
	Un assistant qui se conduit de façon anormale (demande de tout exporter, série de retraits, refus
	répétés, propositions souvent refusées, trop d’appels, écriture hors des heures habituelles) est
	suspendu tout seul. Vérifiez avec sa personne responsable, puis réactivez-le ou révoquez-le :
	l’alerte se ferme d’elle-même.
</p>

{#if data.fait}
	<p class="succes" role="status">{FAIT[data.fait] ?? 'Enregistré.'}</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#each data.ouvertes as a (a.id)}
	<article class="bloc" aria-label="Alerte ouverte">
		<h2>{a.message}</h2>
		<p class="aide">
			Le {heure(a.creee_le)}{a.remontee ? ' · remontée au suppléant (délai dépassé)' : ''}.
		</p>
		<div class="gestes">
			{#if a.objet_type === 'acces_service' && etatDe(a.objet_id) === 'suspendu'}
				<form method="POST" action="?/reactiver">
					<input type="hidden" name="acces_id" value={a.objet_id} />
					<input type="hidden" name="cle" value={`${data.cle}-a-${a.id}`} />
					<button type="submit">Réactiver l’assistant</button>
				</form>
				<form method="POST" action="?/revoquer">
					<input type="hidden" name="acces_id" value={a.objet_id} />
					<input type="hidden" name="cle" value={`${data.cle}-r-${a.id}`} />
					<button type="submit" class="secondaire">Révoquer l’assistant</button>
				</form>
			{/if}
			<form method="POST" action="?/classer">
				<input type="hidden" name="id" value={a.id} />
				<input type="hidden" name="version" value={a.version} />
				<input type="hidden" name="cle" value={`${data.cle}-c-${a.id}`} />
				<input
					name="motif"
					required
					placeholder="Motif pour classer sans agir"
					aria-label="Motif pour classer sans agir"
				/>
				<button type="submit" class="secondaire">Classer</button>
			</form>
		</div>
	</article>
{:else}
	<p class="bloc">Aucune alerte ouverte.</p>
{/each}

<section class="bloc" aria-label="Accès des assistants">
	<h2>Accès des assistants</h2>
	{#if data.acces.length}
		<table>
			<thead>
				<tr>
					<th>Nom</th>
					<th>Rôle</th>
					<th>Niveau</th>
					<th>État</th>
					<th>Dernier appel</th>
					<th>Expire le</th>
					<th>Responsable</th>
				</tr>
			</thead>
			<tbody>
				{#each data.acces as a (a.id)}
					<tr>
						<td>{a.nom}</td>
						<td>{a.role}</td>
						<td>{a.niveau}</td>
						<td>{ETATS_ACCES[a.etat]}</td>
						<td>{heure(a.dernier_appel)}</td>
						<td>{heure(a.expire_le)}</td>
						<td>{a.responsable}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{:else}
		<p>Aucun accès d’assistant.</p>
	{/if}
</section>

{#if data.fermees.length}
	<section class="bloc" aria-label="Alertes fermées">
		<h2>Dernières alertes fermées</h2>
		<ul>
			{#each data.fermees as a (a.id)}
				<li>
					{heure(a.creee_le)} · {a.message} : {ETATS_ALERTE[a.etat]}{a.motif
						? ` (« ${a.motif} »)`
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
	.gestes {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: center;
	}
	table {
		border-collapse: collapse;
		width: 100%;
	}
	th,
	td {
		text-align: left;
		padding: 0.3rem 0.5rem;
		border-bottom: 1px solid #ddd;
	}
</style>
