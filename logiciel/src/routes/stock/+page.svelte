<script lang="ts">
	import { resolve } from '$app/paths';
	import RegleQuinzeJours from '#lib/composants/RegleQuinzeJours.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const TYPES: Record<string, string> = {
		courte_duree: 'courte durée',
		longue_conservation: 'longue conservation',
		achat_revente: 'achat-revente',
		depot_vente: 'dépôt-vente',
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
	const ETATS_JUSTIFICATIF: Record<string, string> = {
		brouillon: 'brouillon, à relire',
		relu: 'relu, prêt à envoyer',
		envoye: 'envoyé à la ferme'
	};
	const total = $derived(data.lots.reduce((n, l) => n + l.niveau, 0));
	// Étiquettes des lots affichés et non vides (ETQ-04) : même type et même date que la liste.
	const nonVides = $derived(data.lots.filter((l) => l.niveau > 0).length);
	const lienEtiquettes = $derived(
		new URLSearchParams({
			...(data.typeDemande ? { type: data.typeDemande } : {}),
			...(data.jour ? { au: data.jour } : {})
		}).toString()
	);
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
		Type
		<select name="type">
			<option value="">tous</option>
			{#each Object.entries(TYPES) as [code, nom] (code)}
				<option value={code} selected={data.typeDemande === code}>{nom}</option>
			{/each}
		</select>
	</label>
	<label>
		Lot
		<input name="lot" value={data.recherche} placeholder="L-26-00001" autocomplete="off" />
	</label>
	<button type="submit">Afficher</button>
</form>
{#if data.exporter}
	<p>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
		<a class="bouton secondaire" href={`${resolve('/rapports/csv')}?tableau=stock`} download>
			Exporter le stock en CSV
		</a>
		<span class="discret">tous les lots non vides, inscrit au journal des accès</span>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</p>
	{#if nonVides > 0}
		<p>
			<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
			<a class="bouton secondaire" href={`${resolve('/stock/etiquettes')}?${lienEtiquettes}`}>
				Imprimer les étiquettes des {nonVides} lot{nonVides > 1 ? 's' : ''} affiché{nonVides > 1
					? 's'
					: ''}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</p>
	{/if}
{/if}

{#if data.recherche}
	<section class="bloc" aria-label="Traçabilité du lot">
		{#if data.trace}
			<h2>Lot {data.trace.lot.numero}</h2>
			<p>
				{data.trace.lot.produit} · {data.trace.lot.ferme} · {TYPES[data.trace.lot.type_stock]} · entré
				le {jour(data.trace.lot.entre_le)} · {data.trace.lot.zone ?? 'zone à préciser'} ·
				<strong>{data.trace.lot.niveau} colis</strong>
			</p>
			{#if data.exporter}
				<p>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- adresse construite avec resolve -->
					<a
						class="bouton"
						href={`${resolve('/stock/etiquettes')}?lot=${encodeURIComponent(data.trace.lot.numero)}`}
					>
						Imprimer l’étiquette
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</p>
			{/if}
			{#if data.trace.photos.length}
				<p class="photos">
					{#each data.trace.photos as ph (ph.id)}
						<a href={resolve('/photos/[id]', { id: ph.id })} target="_blank" rel="noopener">
							<img
								src={resolve('/photos/[id]', { id: ph.id })}
								alt={`Photo du ${heure(ph.prise_le)}`}
								loading="lazy"
							/>
						</a>
					{/each}
				</p>
			{/if}
			<ul>
				{#each data.trace.mouvements as m (m.id)}
					<li>
						{heure(m.prend_effet_le)} : {MOUVEMENTS[m.type]}{m.quantite !== 0
							? ` (${m.quantite > 0 ? '+' : ''}${m.quantite})`
							: ''}{m.motif ? `, « ${m.motif} »` : ''}
						{#each data.trace.charges.filter((c) => c.mouvement_id === m.id) as c (c.id)}
							<span class="charge">
								· lot de {c.age_jours} jour{c.age_jours > 1 ? 's' : ''} : {c.texte}{c.retenue !==
								c.proposee
									? ` (proposition changée${c.motif_changement ? ` : « ${c.motif_changement} »` : ''})`
									: ''}
								{#if data.coordination}
									<br /><small>À reporter dans l’outil de vente : {c.outil_de_vente}.</small>
								{/if}
							</span>
						{/each}
						{#if data.coordination && m.type === 'perte' && !data.justificatifs.some((j) => j.mouvement_id === m.id)}
							<form method="POST" action="?/preparerJustificatif" class="en-ligne">
								<input type="hidden" name="mouvement_id" value={m.id} />
								<input type="hidden" name="lot" value={data.recherche} />
								<input type="hidden" name="cle" value={`${data.cle}-j-${m.id}`} />
								<button type="submit" class="secondaire petit">Justificatif pour la ferme</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
			{#if data.coordination}
				<form method="POST" action="?/perte" class="perte" aria-label="Perte du lot">
					<h3>Perte, déclassement ou non-conformité</h3>
					<input type="hidden" name="lot_id" value={data.trace.lot.id} />
					<input type="hidden" name="lot" value={data.recherche} />
					<input type="hidden" name="cle" value={`${data.cle}-perte-${data.trace.lot.id}`} />
					<label>
						Colis
						<input name="quantite" type="number" min="1" step="1" required class="court" />
					</label>
					<label>
						Motif
						<input
							name="motif"
							required
							maxlength="500"
							placeholder="Abîmé, déclassé, non conforme…"
						/>
					</label>
					{#if data.proposition}
						<RegleQuinzeJours
							proposition={data.proposition}
							suffixe={`lot ${data.trace.lot.numero}`}
						/>
					{/if}
					<button type="submit" class="petit">Enregistrer la perte</button>
				</form>
				{#each data.justificatifs as j (j.id)}
					<form method="POST" class="justificatif" aria-label="Justificatif de perte">
						<h3>Justificatif de perte · {ETATS_JUSTIFICATIF[j.etat]}</h3>
						<input type="hidden" name="id" value={j.id} />
						<input type="hidden" name="version" value={j.version} />
						<input type="hidden" name="lot" value={data.recherche} />
						<input type="hidden" name="cle" value={`${data.cle}-jv-${j.id}-${j.version}`} />
						<textarea
							name="texte"
							rows="7"
							readonly={j.etat === 'envoye'}
							aria-label="Texte du justificatif">{j.texte}</textarea
						>
						{#if j.etat !== 'envoye'}
							<p class="gestes-justificatif">
								<button type="submit" formaction="?/modifierJustificatif" class="secondaire petit">
									Enregistrer le texte
								</button>
								{#if j.etat === 'brouillon'}
									<button type="submit" formaction="?/relireJustificatif" class="petit">
										J’ai relu
									</button>
								{:else}
									<button type="submit" formaction="?/envoyerJustificatif" class="petit">
										Envoyer à la ferme
									</button>
								{/if}
							</p>
						{/if}
					</form>
				{/each}
			{/if}
		{:else}
			<p>Aucun lot « {data.recherche} » parmi ceux que vous pouvez voir.</p>
		{/if}
	</section>
{/if}

{#if !data.coordination && data.justificatifs.length}
	<section class="bloc" aria-label="Justificatifs de perte reçus">
		<h2>Justificatifs de perte reçus</h2>
		{#each data.justificatifs as j (j.id)}
			<pre class="texte">{j.texte}</pre>
		{/each}
	</section>
{/if}

<div class="defile">
	<table>
		<caption>{data.lots.length} lots, {total} colis</caption>
		<thead>
			<tr>
				<th scope="col">Lot</th><th scope="col">Produit</th><th scope="col">Ferme</th>
				<th scope="col">Type</th><th scope="col">Entré le</th><th scope="col">Âge</th>
				<th scope="col">DLC</th>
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
					<td>{jour(l.entre_le)}</td>
					<td class="nombre">
						{#if l.age_jours === null}—{:else}{l.age_jours} j{#if l.seuil_age && l.niveau > 0}
								<span class={`age ${l.seuil_age}`}>
									{l.seuil_age === 'j15' ? 'J+15' : 'J+12'}
								</span>{/if}{/if}
					</td>
					<td>{jour(l.limite_le)}</td><td>{l.zone ?? '—'}</td>
					<td class="nombre">{l.niveau}</td>
					{#if data.coordination}
						<td class="gestes">
							<form method="POST" action="?/mouvement">
								<input type="hidden" name="lot_id" value={l.id} />
								<input type="hidden" name="cle" value={`${data.cle}-m-${l.id}`} />
								<select name="type" aria-label={`Mouvement du lot ${l.numero}`}>
									<option value="sortie">Sortie</option>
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
				<tr><td colspan="10">Aucun lot.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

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
	.discret {
		color: #555;
		font-size: 0.9rem;
		margin-left: 0.5rem;
	}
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
		min-height: 44px;
	}
	.defile {
		position: relative;
		overflow-x: auto;
	}
	form input,
	form select {
		min-height: 44px;
		font-size: 16px;
		box-sizing: border-box;
	}
	.filtres input,
	.filtres select,
	td input,
	td select {
		min-height: 44px;
		font-size: 16px;
		box-sizing: border-box;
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
		min-height: 44px;
		color: #0b694d;
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
	.photos img {
		width: 6rem;
		height: 6rem;
		object-fit: cover;
		margin-right: 0.4rem;
		border-radius: 3px;
	}
	.justificatif textarea {
		width: 100%;
		font: inherit;
	}
	.texte {
		white-space: pre-wrap;
		font: inherit;
		background: #fff;
		padding: 0.6rem;
	}
	.gestes-justificatif,
	.en-ligne {
		display: inline-flex;
		gap: 0.4rem;
		align-items: center;
	}
	.vide {
		color: #777;
	}
	/* Règle des 15 jours : J+12 en avance, J+15 passé à la charge de l'association (D-108). */
	.age {
		display: inline-block;
		margin-left: 0.3rem;
		padding: 0 0.3rem;
		border-radius: 0.2rem;
		font-size: 0.85rem;
		font-weight: 600;
	}
	.age.j12 {
		background: #fff3cd;
		color: #664d03;
	}
	.age.j15 {
		background: #f8d7da;
		color: #58151c;
	}
	.charge {
		display: block;
		margin-left: 1rem;
	}
	.perte {
		border-top: 1px solid #e5e5e5;
		margin-top: 0.6rem;
		padding-top: 0.4rem;
	}
	.perte label {
		margin-right: 0.6rem;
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
		min-height: 44px;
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
