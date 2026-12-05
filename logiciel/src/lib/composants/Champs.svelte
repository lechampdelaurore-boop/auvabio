<!-- Champs d'un formulaire, tirés des paramètres d'une action du catalogue (lot 1.4, D-057). -->
<script lang="ts">
	import type { ChampFormulaire } from '#lib/server/web/referentiels.js';

	let { champs, valeurs = {} }: { champs: ChampFormulaire[]; valeurs?: Record<string, unknown> } =
		$props();

	const initiale = (nom: string) => {
		const v = valeurs[nom];
		if (v === null || v === undefined) return '';
		if (typeof v === 'boolean') return v ? 'oui' : 'non';
		return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
	};
	const libelle = (c: ChampFormulaire) => c.description + (c.obligatoire ? ' *' : '');
</script>

{#each champs as c (c.nom)}
	<label>
		{libelle(c)}
		{#if c.options}
			<select name={c.nom} required={c.obligatoire} value={initiale(c.nom)}>
				<option value="">—</option>
				{#each c.options as o (o.valeur)}
					<option value={o.valeur}>{o.libelle}</option>
				{/each}
			</select>
		{:else if c.valeurs}
			<select name={c.nom} required={c.obligatoire} value={initiale(c.nom)}>
				<option value="">—</option>
				{#each c.valeurs as v (v)}
					<option value={v}>{v}</option>
				{/each}
			</select>
		{:else if c.type === 'booleen'}
			<select name={c.nom} value={initiale(c.nom)}>
				<option value="">—</option>
				<option value="oui">oui</option>
				<option value="non">non</option>
			</select>
		{:else if c.type === 'entier'}
			<input name={c.nom} type="number" step="1" required={c.obligatoire} value={initiale(c.nom)} />
		{:else}
			<input name={c.nom} type="text" required={c.obligatoire} value={initiale(c.nom)} />
		{/if}
	</label>
{/each}
