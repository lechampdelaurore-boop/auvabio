<script lang="ts">
	import { startAuthentication } from '@simplewebauthn/browser';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let erreurCle = $state('');
	let enCours = $state(false);

	async function demander(corps: unknown) {
		const r = await fetch(resolve('/connexion/cle-physique'), {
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

	async function utiliserCle() {
		erreurCle = '';
		enCours = true;
		try {
			const options = await demander({ etape: 'options' });
			if (!options.ok) throw new Error(options.erreur);
			const reponse = await startAuthentication({ optionsJSON: options.corps as never });
			const fin = await demander({ etape: 'verifier', reponse });
			if (!fin.ok) throw new Error(fin.erreur);
			await goto(resolve('/'), { invalidateAll: true });
		} catch (e) {
			erreurCle =
				e instanceof Error && e.name === 'NotAllowedError'
					? 'Opération annulée ou délai dépassé : réessayez.'
					: e instanceof Error
						? e.message
						: 'Clé non reconnue.';
		} finally {
			enCours = false;
		}
	}
</script>

<svelte:head>
	<title>Code de connexion · Le Cageot</title>
</svelte:head>

<h1>Second temps de la connexion</h1>

{#if data.cles > 0}
	<section class="bloc formulaire" aria-label="Clé physique">
		<p>Branchez votre clé physique (ou approchez-la du téléphone), puis touchez-la.</p>
		{#if erreurCle}
			<p class="erreur" role="alert">{erreurCle}</p>
		{/if}
		<button type="button" onclick={utiliserCle} disabled={enCours}>Utiliser ma clé physique</button>
	</section>
{/if}

{#if !data.cleExigee}
	<form method="POST" class="bloc formulaire">
		<p>
			Ouvrez votre application d'authentification et tapez le code à 6 chiffres de « Le Cageot ».
		</p>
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
	</form>
{:else}
	<p class="bloc">
		Votre rôle exige la clé physique. Clé perdue ? Demandez au bureau ou à l’administration de la
		retirer de votre compte : vous pourrez alors vous connecter avec votre code.
	</p>
{/if}
<p><a href={resolve('/connexion')}>Recommencer</a></p>
