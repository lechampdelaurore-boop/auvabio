<script lang="ts">
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Installation · Le Cageot</title>
</svelte:head>

<h1>Premier compte</h1>

<form method="POST" class="bloc formulaire">
	<p>
		Ce compte reçoit les rôles « administration » et « bureau ». Cette page disparaît dès qu'il
		existe.
	</p>
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}
	<label>
		Nom affiché
		<input name="nom" required value={form?.nomAffiche ?? ''} />
	</label>
	<label>
		Adresse électronique
		<input name="adresse" type="email" autocomplete="email" required value={form?.adresse ?? ''} />
	</label>
	<label>
		Jeton d'installation (choisi lors de la mise en place du serveur)
		<input name="jeton_installation" type="password" autocomplete="off" required />
	</label>
	<button type="submit">Créer le premier compte</button>
</form>
