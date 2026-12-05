<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Code de connexion · Le Cageot</title>
</svelte:head>

<h1>Code de connexion</h1>

<form method="POST" class="bloc formulaire">
	<p>Ouvrez votre application d'authentification et tapez le code à 6 chiffres de « Le Cageot ».</p>
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}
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
	<button type="submit">Se connecter</button>
	<p><a href={resolve('/connexion')}>Recommencer</a></p>
</form>
