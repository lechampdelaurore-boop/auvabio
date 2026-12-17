<!-- Règle des 15 jours (D-081) dans un formulaire de perte : Le Cageot propose qui porte la perte, la personne
     confirme (choix coché d'avance) ou change, avec un motif. Champs envoyés : « charge » et « motif_charge ». -->
<script lang="ts">
	import { texteDeLaCharge, type Charge, type PropositionVue } from '#lib/metier/regle-15-jours.js';

	let { proposition, suffixe }: { proposition: PropositionVue; suffixe: string } = $props();

	const jour = (iso: string) =>
		new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });
	const autre = $derived<Charge>(proposition.proposee === 'ferme' ? 'association' : 'ferme');
	let choix = $state<'confirmer' | 'changer'>('confirmer');
</script>

{#if proposition.applicable && proposition.proposee}
	<fieldset class="regle">
		<legend>Règle des 15 jours</legend>
		<p>
			Lot entré le {jour(proposition.entre_le)}, il y a {proposition.age_jours} jour{(proposition.age_jours ??
				0) > 1
				? 's'
				: ''}. Le Cageot propose : <strong>{proposition.texte}</strong>.
		</p>
		<label class="choix">
			<input
				type="radio"
				name="charge"
				value={proposition.proposee}
				checked={choix === 'confirmer'}
				onchange={() => (choix = 'confirmer')}
				aria-label={`Confirmer la proposition, ${suffixe}`}
			/>
			Confirmer : {proposition.proposee === 'ferme' ? 'la ferme' : 'l’association'}
		</label>
		<label class="choix">
			<input
				type="radio"
				name="charge"
				value={autre}
				checked={choix === 'changer'}
				onchange={() => (choix = 'changer')}
				aria-label={`Changer la proposition, ${suffixe}`}
			/>
			Changer : {texteDeLaCharge(autre, null)}
		</label>
		{#if choix === 'changer'}
			<input
				name="motif_charge"
				required
				maxlength="500"
				placeholder="Motif du changement"
				aria-label={`Motif du changement, ${suffixe}`}
			/>
		{/if}
	</fieldset>
{:else}
	<p class="regle-non">{proposition.texte}.</p>
{/if}

<style>
	.regle {
		border: 1px solid #d9c98a;
		background: #fffbea;
		padding: 0.4rem 0.6rem;
		margin: 0.4rem 0;
	}
	.regle p {
		margin: 0 0 0.3rem;
	}
	.choix {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		min-height: 44px;
	}
	/* Cible assez grande au doigt (téléphone) : le choix entier se touche, le rond est agrandi. */
	.choix input {
		width: 22px;
		height: 22px;
		min-height: 0;
		flex: none;
	}
	.regle-non {
		color: #555;
		font-size: 0.9rem;
	}
</style>
