<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Connexion · Le Cageot</title>
</svelte:head>

<h1>Connexion</h1>

<form method="POST" class="bloc formulaire">
	{#if data.active}
		<p class="succes" role="status">Votre compte est prêt. Connectez-vous.</p>
	{/if}
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}
	<label>
		Adresse électronique
		<input
			name="adresse"
			type="email"
			autocomplete="username"
			required
			value={form?.adresse ?? ''}
		/>
	</label>
	<label>
		Mot de passe
		<input name="mot_de_passe" type="password" autocomplete="current-password" required />
	</label>
	<button type="submit">Continuer</button>
</form>
