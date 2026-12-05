<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const TYPES: Record<string, string> = {
		courte_duree: 'courte durée',
		longue_conservation: 'longue conservation',
		achat_revente: 'achat-revente',
		transit: 'transit'
	};
	const MOUVEMENTS: Record<string, string> = {
		entree: 'entrée',
		sortie: 'sortie',
		transfert: 'transfert de zone',
		recalage: 'recalage par relevé',
		perte: 'perte',
		retour_ferme: 'retour à la ferme',
		correction: 'correction'
	};
	const jour = (iso: string | null) =>
		iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) : '—';
	const heure = (iso: string) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			dateStyle: 'short',
			timeStyle: 'short'
		});
	const total = $derived(data.lots.reduce((n, l) => n + l.niveau, 0));
</script>

<svelte:head>
	<title>Stock · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Stock</h1>

{#if data.fait}
	<p class="succes" role="status">Enregistré.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<form method="GET" class="bloc filtres">
	<label>
		Stock au
		<input type="date" name="au" value={data.jour} />
	</label>
	<label class="case">
		<input type="checkbox" name="vides" value="masquer" checked={data.masquerVides} />
		Masquer les lots vides
	</label>
	<label>
		Lot
		<input name="lot" value={data.recherche} placeholder="L-26-00001" autocomplete="off" />
	</label>
	<button type="submit">Afficher</button>
</form>

{#if data.recherche}
	<section class="bloc" aria-label="Traçabilité du lot">
		{#if data.trace}
			<h2>Lot {data.trace.lot.numero}</h2>
			<p>
				{data.trace.lot.produit} · {data.trace.lot.ferme} · {TYPES[data.trace.lot.type_stock]} · entré
				le {jour(data.trace.lot.entre_le)} · {data.trace.lot.zone ?? 'zone à préciser'} ·
				<strong>{data.trace.lot.niveau} colis</strong>
			</p>
			<ul>
				{#each data.trace.mouvements as m (m.id)}
					<li>
						{heure(m.prend_effet_le)} : {MOUVEMENTS[m.type]}{m.quantite !== 0
							? ` (${m.quantite > 0 ? '+' : ''}${m.quantite})`
							: ''}{m.motif ? `, « ${m.motif} »` : ''}
					</li>
				{/each}
			</ul>
		{:else}
			<p>Aucun lot « {data.recherche} » parmi ceux que vous pouvez voir.</p>
		{/if}
	</section>
{/if}

<table>
	<caption>{data.lots.length} lots, {total} colis</caption>
	<thead>
		<tr>
			<th scope="col">Lot</th><th scope="col">Produit</th><th scope="col">Ferme</th>
			<th scope="col">Type</th><th scope="col">Entré le</th><th scope="col">DLC</th>
			<th scope="col">Zone</th><th scope="col">Colis</th>
			{#if data.coordination}<th scope="col"><span class="invisible">Gestes</span></th>{/if}
		</tr>
	</thead>
	<tbody>
		{#each data.lots as l (l.id)}
			<tr class:vide={l.niveau === 0}>
				<td>
					<form method="GET">
						<input type="hidden" name="lot" value={l.numero} />
						<button type="submit" class="lien">{l.numero}</button>
					</form>
				</td>
				<td>{l.produit}</td><td>{l.ferme}</td><td>{TYPES[l.type_stock]}</td>
				<td>{jour(l.entre_le)}</td><td>{jour(l.limite_le)}</td><td>{l.zone ?? '—'}</td>
				<td class="nombre">{l.niveau}</td>
				{#if data.coordination}
					<td class="gestes">
						<form method="POST" action="?/mouvement">
							<input type="hidden" name="lot_id" value={l.id} />
							<input type="hidden" name="cle" value={`${data.cle}-m-${l.id}`} />
							<select name="type" aria-label={`Mouvement du lot ${l.numero}`}>
								<option value="sortie">Sortie</option>
								<option value="perte">Perte</option>
								<option value="retour_ferme">Retour à la ferme</option>
								<option value="correction">Correction (±)</option>
							</select>
							<input
								name="quantite"
								type="number"
								step="1"
								required
								class="court"
								aria-label={`Colis du lot ${l.numero}`}
							/>
							<input name="motif" placeholder="Motif" aria-label={`Motif du lot ${l.numero}`} />
							<button type="submit" class="petit">Enregistrer</button>
						</form>
						<form method="POST" action="?/transferer">
							<input type="hidden" name="lot_id" value={l.id} />
							<input type="hidden" name="version" value={l.version} />
							<input type="hidden" name="cle" value={`${data.cle}-t-${l.id}-${l.version}`} />
							<select name="zone_id" aria-label={`Nouvelle zone du lot ${l.numero}`}>
								{#each data.zones.filter((z) => z.id !== l.zone_id) as z (z.id)}
									<option value={z.id}>{z.nom}</option>
								{/each}
							</select>
							<button type="submit" class="secondaire petit">Changer de zone</button>
						</form>
					</td>
				{/if}
			</tr>
		{:else}
			<tr><td colspan="9">Aucun lot.</td></tr>
		{/each}
	</tbody>
</table>

{#if data.coordination}
	<form method="POST" action="?/entrer" class="bloc">
		<h2>Faire entrer un lot</h2>
		<input type="hidden" name="cle" value={`${data.cle}-entree`} />
		<label>
			Produit
			<select name="produit_id" required>
				{#each data.produits as p (p.id)}<option value={p.id}>{p.nom}</option>{/each}
			</select>
		</label>
		<label>
			Ferme d’origine
			<select name="ferme_id" required>
				{#each data.fermes as f (f.id)}<option value={f.id}>{f.nom}</option>{/each}
			</select>
		</label>
		<label>Colis <input name="quantite" type="number" min="1" step="1" required /></label>
		<label>
			Type
			<select name="type_stock">
				{#each Object.entries(TYPES) as [code, nom] (code)}<option value={code}>
						{nom}
					</option>{/each}
			</select>
		</label>
		<label>
			Zone
			<select name="zone_id">
				<option value="">celle du produit</option>
				{#each data.zones as z (z.id)}<option value={z.id}>{z.nom}</option>{/each}
			</select>
		</label>
		<label>DLC ou DDM <input name="limite_le" type="date" /></label>
		<button type="submit">Faire entrer</button>
	</form>
{/if}

<style>
	.filtres {
		display: flex;
		flex-wrap: wrap;
		gap: 0.8rem;
		align-items: end;
	}
	.case {
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		margin: 1rem 0;
		background: #fff;
	}
	caption {
		text-align: left;
		padding: 0.4rem 0;
	}
	th,
	td {
		text-align: left;
		padding: 0.4rem 0.5rem;
		border-bottom: 1px solid #e5e5e5;
		vertical-align: top;
	}
	.nombre {
		text-align: right;
		font-weight: 600;
	}
	.lien {
		background: none;
		border: none;
		padding: 0;
		min-height: 0;
		color: #0b694d;
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
	.vide {
		color: #777;
	}
	.gestes form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin-bottom: 0.3rem;
	}
	.court {
		width: 5rem;
	}
	.petit {
		min-height: 0;
		padding: 0.3rem 0.6rem;
		font-size: 0.9rem;
	}
	.invisible {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
