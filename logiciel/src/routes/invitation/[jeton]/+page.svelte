<script lang="ts">
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Activer mon compte · Le Cageot</title>
</svelte:head>

<h1>Activer mon compte</h1>

{#if form?.secret}
	<form method="POST" action="?/code" class="bloc formulaire">
		<h2>2. Relier votre application d'authentification</h2>
		<p>
			Dans votre application d'authentification (sur votre téléphone), ajoutez un compte avec cette
			clé, puis tapez le code à 6 chiffres qu'elle affiche.
		</p>
		<p class="cle" aria-label="Clé à recopier">{form.secret}</p>
		<!-- Lien otpauth: vers l'application d'authentification, hors du site : resolve() ne s'applique pas. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<p><a href={form.adresse}>Ouvrir directement dans l'application (sur ce téléphone)</a></p>
		{#if form.erreur}
			<p class="erreur" role="alert">{form.erreur}</p>
		{/if}
		<input type="hidden" name="secret" value={form.secret} />
		<input type="hidden" name="adresse_configuration" value={form.adresse} />
		<label>
			Code
			<input
				name="code"
				inputmode="numeric"
				autocomplete="one-time-code"
				pattern="[0-9 ]*"
				maxlength="7"
				required
			/>
		</label>
		<button type="submit">Activer mon compte</button>
	</form>
{:else}
	<form method="POST" action="?/motDePasse" class="bloc formulaire">
		<h2>1. Choisir votre mot de passe</h2>
		<p>12 caractères au moins. Une phrase facile à retenir convient très bien.</p>
		{#if form?.erreur}
			<p class="erreur" role="alert">{form.erreur}</p>
		{/if}
		<label>
			Mot de passe
			<input
				name="mot_de_passe"
				type="password"
				autocomplete="new-password"
				minlength="12"
				required
			/>
		</label>
		<label>
			Le même, une seconde fois
			<input
				name="confirmation"
				type="password"
				autocomplete="new-password"
				minlength="12"
				required
			/>
		</label>
		<button type="submit">Continuer</button>
	</form>
{/if}
