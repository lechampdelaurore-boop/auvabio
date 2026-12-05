<script lang="ts">
	import { startRegistration } from '@simplewebauthn/browser';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let nom = $state('');
	let message = $state('');
	let erreur = $state('');
	let enCours = $state(false);

	const jour = (iso: string | null) =>
		iso
			? new Date(iso).toLocaleString('fr-FR', {
					timeZone: 'Europe/Paris',
					dateStyle: 'short',
					timeStyle: 'short'
				})
			: 'jamais';

	async function demander(corps: unknown) {
		const r = await fetch(resolve('/compte/cle-physique'), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(corps)
		});
		const recu = (await r.json()) as Record<string, unknown>;
		return {
			ok: r.ok,
			corps: recu,
			erreur: typeof recu.erreur === 'string' ? recu.erreur : 'erreur'
		};
	}

	async function ajouter(evenement: SubmitEvent) {
		evenement.preventDefault();
		erreur = '';
		message = '';
		enCours = true;
		try {
			const options = await demander({ etape: 'options' });
			if (!options.ok) throw new Error(options.erreur);
			const reponse = await startRegistration({ optionsJSON: options.corps as never });
			const fin = await demander({ etape: 'verifier', nom, reponse });
			if (!fin.ok) throw new Error(fin.erreur);
			message = `Clé « ${nom} » ajoutée.`;
			nom = '';
			await invalidateAll();
		} catch (e) {
			erreur =
				e instanceof Error && e.name === 'NotAllowedError'
					? 'Opération annulée ou délai dépassé : réessayez.'
					: e instanceof Error && e.name === 'InvalidStateError'
						? 'Cette clé est déjà enregistrée sur votre compte.'
						: e instanceof Error
							? e.message
							: 'La clé n’a pas pu être ajoutée.';
		} finally {
			enCours = false;
		}
	}
</script>

<svelte:head>
	<title>Mon compte · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Mon compte</h1>

{#if data.attendue}
	<p class="erreur" role="alert">
		Votre rôle demande une clé physique : ajoutez-en une ci-dessous (une seconde, rangée à part, est
		conseillée en cas de perte).
	</p>
{/if}
{#if data.fait === 'retiree'}
	<p class="succes" role="status">Clé retirée : elle ne permet plus de se connecter.</p>
{/if}
{#if message}
	<p class="succes" role="status">{message}</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<section class="bloc" aria-label="Clés physiques">
	<h2>Clés physiques</h2>
	<p class="aide">
		Une clé physique (USB ou sans contact) remplace le code de l’application d’authentification au
		second temps de la connexion. Elle ne se copie pas et ne se laisse pas piéger par un faux site.
	</p>
	{#if data.cles.length}
		<ul>
			{#each data.cles as c (c.id)}
				<li>
					<strong>{c.nom}</strong> · ajoutée le {jour(c.ajoutee_le)} · dernière utilisation : {jour(
						c.derniere_utilisation
					)}
					<form method="POST" action="?/retirer" class="en-ligne">
						<input type="hidden" name="id" value={c.id} />
						<input type="hidden" name="cle" value={`${data.cle}-${c.id}`} />
						<button type="submit" class="secondaire">Retirer</button>
					</form>
				</li>
			{/each}
		</ul>
	{:else}
		<p>Aucune clé physique.</p>
	{/if}
	<form onsubmit={ajouter} class="formulaire">
		{#if erreur}
			<p class="erreur" role="alert">{erreur}</p>
		{/if}
		<label>
			Nom de la clé
			<input bind:value={nom} required maxlength="80" placeholder="par exemple : clé bleue" />
		</label>
		<button type="submit" disabled={enCours}>Ajouter une clé physique</button>
	</form>
</section>

<style>
	.aide {
		color: #555;
		font-size: 0.9rem;
	}
	.en-ligne {
		display: inline;
		margin-left: 0.5rem;
	}
</style>
