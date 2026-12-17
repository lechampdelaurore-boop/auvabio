<script lang="ts">
	import { resolve } from '$app/paths';
	import { instantCourt, jourLong } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Produit = (typeof data.vue.produits)[number];
	type LigneFerme = Produit['fermes'][number];

	const cle = () => crypto.randomUUID();
	const k = (p: Produit, f: LigneFerme) => `${p.produit_planifiable_id}|${f.ferme_id}`;
	/** « 7/12 » d'un lundi AAAA-MM-JJ. */
	const court = (jour: string) => `${Number(jour.slice(8, 10))}/${Number(jour.slice(5, 7))}`;
	const nb = (n: number) => n.toLocaleString('fr-FR');

	// Quantités choisies, au départ la proposition (ENT-10) ; la coordination les change.
	// Après un refus de « Préparer », on reprend les quantités et les motifs envoyés.
	type Renvoi = { quantites?: Record<string, number>; motifs?: Record<string, string> };
	const depart = () => {
		const envoyees = (form as Renvoi | null)?.quantites;
		return Object.fromEntries(
			data.vue.produits.flatMap((p) =>
				p.fermes.map((f) => [k(p, f), envoyees?.[k(p, f)] ?? f.propose] as const)
			)
		) as Record<string, number>;
	};
	const motifEnvoye = (fermeId: string) => (form as Renvoi | null)?.motifs?.[fermeId] ?? '';
	let quantites = $state(depart());
	let ouverts = $state<Record<string, boolean>>({});

	const valeur = (cle: string) => {
		const v = Number(quantites[cle]);
		return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
	};
	const totalProduit = (p: Produit) => p.fermes.reduce((s, f) => s + valeur(k(p, f)), 0);
	const modifie = (p: Produit, f: LigneFerme) => valeur(k(p, f)) !== f.propose;
	const remettre = (p: Produit) => {
		for (const f of p.fermes) quantites[k(p, f)] = f.propose;
	};

	// Par ferme (ENT-11, ENT-12) : totaux d'après les quantités choisies.
	const fermes = $derived.by(() => {
		const parId: Record<
			string,
			{ id: string; nom: string; minimum: number | null; total: number; sansOffre: boolean }
		> = {};
		for (const p of data.vue.produits)
			for (const f of p.fermes) {
				const x = (parId[f.ferme_id] ??= {
					id: f.ferme_id,
					nom: f.ferme,
					minimum: f.minimum,
					total: 0,
					sansOffre: false
				});
				x.total += valeur(k(p, f));
			}
		for (const f of data.vue.fermes) {
			const x = parId[f.ferme_id];
			if (x) x.sansOffre = f.planifiee_sans_offre;
		}
		return Object.values(parId)
			.filter((f) => f.total > 0 || f.sansOffre)
			.map((f) => ({
				...f,
				sousMinimum: f.minimum !== null && f.total > 0 && f.total < f.minimum
			}))
			.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
	});
	const sousMinimum = $derived(fermes.filter((f) => f.sousMinimum));
	const rien = $derived(fermes.every((f) => f.total === 0));

	const ETATS: Record<string, string> = {
		a_faire_entrer: 'a-faire',
		risque: 'risque',
		couvert: 'couvert',
		ventes_non_saisies: 'sans-ventes'
	};
	const SIGNAUX: Record<string, string> = {
		sans_disponibilite: 'sans disponibilité',
		a_deja_reduit: 'a déjà réduit',
		ferme_inactive: 'ferme inactive',
		planifiee_sans_offre: 'planifiée, aucune offre',
		offre_sous_planifie: 'offre sous le planifié'
	};

	const aJourAu = $derived(data.vue.ventes_a_jour_au);
	const incomplete = $derived(data.vue.produits.some((p) => p.ventes.some((v) => v.incomplete)));
	const nomsAFaire = $derived(data.vue.produits.filter((p) => p.besoin > 0).map((p) => p.produit));
	const nomsRisque = $derived(data.vue.produits.filter((p) => p.manque > 0).map((p) => p.produit));
	const nomsSansOffre = $derived(
		data.vue.fermes.filter((f) => f.planifiee_sans_offre).map((f) => f.ferme)
	);

	// Saisie des ventes : une semaine, une case par produit, la valeur connue d'abord.
	const semainesSaisie = $derived([...data.vue.semaines_ventes].reverse());
	const derniereSemaine = () => data.vue.semaines_ventes.at(-1) ?? data.semaine;
	let semaineSaisie = $state(derniereSemaine());
	const venteConnue = (p: Produit, s: string) =>
		p.ventes.find((v) => v.semaine === s)?.colis ?? null;
	const maintenant = $derived(`${data.maintenant.jour}T${data.maintenant.heure}`);

	// Autre semaine (navigation sans rechargement) : on repart de la proposition.
	$effect.pre(() => {
		quantites = depart();
		ouverts = {};
		semaineSaisie = derniereSemaine();
	});

	const lienSemaine = (s: string) => `${resolve('/entrees')}?semaine=${encodeURIComponent(s)}`;
</script>

<svelte:head>
	<title>Entrées en stock · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Entrées en stock, semaine du {jourLong(data.semaine)}</h1>
<p class="aide">
	Pour décider quoi faire entrer en stock cette semaine, et chez qui : ventes, offres, planification
	et stock au même endroit. Le Cageot propose, vous décidez. Tout est compté en colis du
	conditionnement de référence de chaque produit.
</p>
<nav class="semaines" aria-label="Autre semaine">
	<!-- eslint-disable svelte/no-navigation-without-resolve -- lienSemaine() appelle resolve() -->
	<a class="bouton secondaire" href={lienSemaine(data.precedente)}>
		← Semaine du {court(data.precedente)}
	</a>
	{#if data.semaine !== data.cetteSemaine}
		<a class="bouton secondaire" href={lienSemaine(data.cetteSemaine)}>Cette semaine</a>
	{/if}
	<a class="bouton secondaire" href={lienSemaine(data.suivante)}>
		Semaine du {court(data.suivante)} →
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
</nav>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur && !form.ou}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<section class="bloc ventes-a-jour" class:attention={!aJourAu || incomplete}>
	{#if aJourAu}
		<p>
			Ventes à jour au <b>{instantCourt(aJourAu)}</b>.
			{#if incomplete}
				La dernière semaine est incomplète : le besoin est sans doute sous-estimé. Importez les
				ventes les plus récentes.
			{/if}
		</p>
	{:else}
		<p>
			Aucune vente saisie pour les {data.vue.semaines_moyenne} semaines précédentes : rien à calculer.
		</p>
	{/if}
	{#if data.coordination}
		<p><a href="#ventes">Saisir ou importer les ventes</a></p>
	{/if}
</section>

<ul class="tuiles">
	<li class:alerte={nomsAFaire.length > 0}>
		<span>À faire entrer</span>
		<strong>{data.vue.compteurs.a_faire_entrer}</strong>
		<span class="discret">{nomsAFaire.join(', ') || 'aucun produit'}</span>
	</li>
	<li class:alerte={nomsRisque.length > 0}>
		<span>Risque de rupture</span>
		<strong>{data.vue.compteurs.risques}</strong>
		<span class="discret">{nomsRisque.join(', ') || 'aucun'}</span>
	</li>
	<li class:alerte={nomsSansOffre.length > 0}>
		<span>Planifiées sans offre</span>
		<strong>{data.vue.compteurs.planifiees_sans_offre}</strong>
		<span class="discret">{nomsSansOffre.join(', ') || 'aucune'}</span>
	</li>
	<li class:alerte={sousMinimum.length > 0}>
		<span>Sous leur minimum</span>
		<strong>{sousMinimum.length}</strong>
		<span class="discret">{sousMinimum.map((f) => f.nom).join(', ') || 'aucune'}</span>
	</li>
</ul>

<form method="POST" action="?/preparer" id="preparer">
	<input type="hidden" name="cle" value={cle()} />
	{#each data.vue.produits as p (p.produit_planifiable_id)}
		{#each p.fermes as f (f.ferme_id)}
			<input type="hidden" name="q|{k(p, f)}" value={valeur(k(p, f))} />
		{/each}
	{/each}

	<section class="bloc">
		<h2>Par produit</h2>
		{#if data.vue.produits.length === 0}
			<p>Aucun produit planifié, offert ou en stock cette semaine.</p>
		{:else}
			<div class="defile">
				<table class="produits">
					<thead>
						<tr>
							<th>Produit</th>
							<th class="nombre">
								Ventes<br /><span class="discret">
									{data.vue.semaines_ventes.map(court).join(' · ')}
								</span>
							</th>
							<th class="nombre">Prévues</th>
							<th class="nombre">Offres</th>
							<th class="nombre">Stock</th>
							<th class="nombre">Commandé</th>
							<th class="nombre">À faire entrer</th>
							<th>État</th>
						</tr>
					</thead>
					<tbody>
						{#each data.vue.produits as p (p.produit_planifiable_id)}
							{@const ouvert = ouverts[p.produit_planifiable_id] ?? false}
							<tr class="produit">
								<td>
									<button
										type="button"
										class="deplier"
										aria-expanded={ouvert}
										onclick={() => (ouverts[p.produit_planifiable_id] = !ouvert)}
									>
										<span aria-hidden="true">{ouvert ? '▾' : '▸'}</span>
										<b>{p.produit}</b>
									</button>
									<span class="discret cond">{p.conditionnement_reference}</span>
								</td>
								<td class="nombre" data-titre="Ventes">
									<div>
										{p.ventes.map((v) => (v.colis === null ? '—' : nb(v.colis))).join(' · ')}
										{#if p.ventes.some((v) => v.incomplete)}
											<span class="discret">(incomplète)</span>
										{/if}
									</div>
								</td>
								<td class="nombre" data-titre="Prévues">
									<b>{p.prevues === null ? '—' : nb(p.prevues)}</b>
								</td>
								<td class="nombre" data-titre="Offres">{nb(p.offres)}</td>
								<td class="nombre" data-titre="Stock">
									<div>
										{nb(p.stock)}
										{#if p.longue_conservation > 0}
											<span class="discret bloc-ligne">
												+ {nb(p.longue_conservation)} en longue conservation
											</span>
										{/if}
									</div>
								</td>
								<td class="nombre" data-titre="Commandé">{nb(p.commande)}</td>
								<td class="nombre" data-titre="À faire entrer"><b>{totalProduit(p)}</b></td>
								<td data-titre="État">
									<span class="etat etat-{ETATS[p.etat]}">{p.etat_texte}</span>
								</td>
							</tr>
							{#if ouvert}
								<tr class="detail">
									<td colspan="8">
										{#if p.non_convertis > 0}
											<p class="discret">
												{p.non_convertis} ligne{p.non_convertis > 1 ? 's' : ''} sans conversion possible
												vers le colis de référence, non comptée{p.non_convertis > 1 ? 's' : ''}.
											</p>
										{/if}
										<div class="defile">
											<table class="fermes">
												<thead>
													<tr>
														<th>Ferme</th>
														<th class="nombre">Planifié</th>
														<th class="nombre">Offert</th>
														<th class="nombre">Écart</th>
														<th class="nombre">Commandé</th>
														<th class="nombre">Entré</th>
														<th class="nombre">Min.</th>
														<th class="nombre">À faire entrer</th>
														<th>Signal</th>
													</tr>
												</thead>
												<tbody>
													{#each p.fermes as f (f.ferme_id)}
														<tr class:grisee={f.sans_disponibilite_depuis || !f.ferme_active}>
															<td class="nom-ferme"><b>{f.ferme}</b></td>
															<td class="nombre" data-titre="Planifié">{nb(f.planifie)}</td>
															<td class="nombre" data-titre="Offert">{nb(f.offert)}</td>
															<td class="nombre" data-titre="Écart" class:negatif={f.ecart < 0}>
																{f.ecart > 0 ? '+' : ''}{nb(f.ecart)}
															</td>
															<td class="nombre" data-titre="Commandé">
																{#if f.commande_demande}
																	{nb(f.commande_demande)} / {nb(f.commande_promis)}
																{:else}
																	—
																{/if}
															</td>
															<td class="nombre" data-titre="Entré">
																{f.entre ? nb(f.entre) : '—'}
															</td>
															<td class="nombre" data-titre="Min.">{f.minimum ?? '—'}</td>
															<td class="nombre" data-titre="À faire entrer">
																<div>
																	{#if data.coordination}
																		<input
																			type="number"
																			inputmode="numeric"
																			min="0"
																			max="10000"
																			aria-label="À faire entrer, {p.produit}, {f.ferme}"
																			bind:value={quantites[k(p, f)]}
																		/>
																		{#if modifie(p, f)}
																			<span class="discret bloc-ligne">
																				modifié (proposé : {f.propose})
																			</span>
																		{/if}
																	{:else}
																		<b>{f.propose}</b>
																	{/if}
																</div>
															</td>
															<td data-titre="Signal" class:vide={f.signaux.length === 0}>
																<div>
																	{#each f.signaux as s (s)}
																		<span class="signal">{SIGNAUX[s] ?? s}</span>
																	{/each}
																</div>
															</td>
														</tr>
													{/each}
												</tbody>
											</table>
										</div>
										<p class="pied">
											<span>
												Total : <b>{totalProduit(p)}</b> colis pour un besoin de {p.besoin}.
											</span>
											{#if p.manque > 0}
												<span class="manque">
													Il manque {p.manque} colis même si chaque ferme livre tout son reste : chercher
													ailleurs, ou prévenir les clients.
												</span>
											{/if}
											{#if data.coordination && p.fermes.some((f) => modifie(p, f))}
												<button type="button" class="lien" onclick={() => remettre(p)}>
													Remettre la proposition
												</button>
											{/if}
										</p>
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
			</div>
			<p class="discret">
				Planifié : planification de la semaine, convertie. Offert : offres envoyées ou validées.
				Commandé : demandé / promis. Entré : lots entrés cette semaine. Min. : minimum par
				livraison. Prévues = moyenne des {data.vue.semaines_moyenne} semaines précédentes. Besoin = prévues
				− offres − stock − commandé. À faire entrer : le besoin, partagé entre les fermes au prorata de
				ce qu’elles ont planifié et pas encore offert ni livré en commande de stock.
			</p>
		{/if}
		{#if data.vue.sans_reference.length > 0}
			<h3>Sans conditionnement de référence</h3>
			<p class="discret">
				Pas de calcul possible : donnez-leur un conditionnement de référence dans
				<a href={resolve('/referentiels/[ecran]', { ecran: 'produits-planifiables' })}>
					Produits planifiables
				</a>.
			</p>
			<ul>
				{#each data.vue.sans_reference as s (s.produit_planifiable_id)}
					<li>{s.produit}</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="bloc">
		<h2>Par ferme</h2>
		{#if fermes.length === 0}
			<p>Aucune ferme à solliciter cette semaine.</p>
		{:else}
			<div class="defile">
				<table class="par-ferme">
					<thead>
						<tr>
							<th>Ferme</th>
							<th class="nombre">À faire entrer</th>
							<th class="nombre">Minimum</th>
							<th>Signal</th>
						</tr>
					</thead>
					<tbody>
						{#each fermes as f (f.id)}
							<tr>
								<td><b>{f.nom}</b></td>
								<td class="nombre" data-titre="À faire entrer"><b>{f.total}</b></td>
								<td class="nombre" data-titre="Minimum">{f.minimum ?? '—'}</td>
								<td class:vide={!f.sousMinimum && !f.sansOffre}>
									{#if f.sousMinimum}
										<span class="signal fort">sous son minimum</span>
										{#if data.coordination}
											<label class="motif">
												Motif pour la garder (ou passez-la à 0)
												<input
													type="text"
													name="motif|{f.id}"
													maxlength="500"
													value={motifEnvoye(f.id)}
												/>
											</label>
										{/if}
									{/if}
									{#if f.sansOffre}
										<span class="signal">aucune offre cette semaine</span>
										<span class="discret bloc-ligne">
											l’appeler, ou lui demander de mettre à jour sa disponibilité
										</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
		{#if data.coordination}
			<div class="preparer">
				<label>
					Jour de livraison (le stock se livre {data.phraseJours})
					<select name="jour" required>
						{#each data.jours as j (j)}
							<option value={j} selected={j === data.jourPropose}>{jourLong(j)}</option>
						{/each}
					</select>
				</label>
				<button type="submit" disabled={rien}>Préparer la commande de stock</button>
			</div>
			{#if form?.ou === 'preparer'}
				<p class="erreur" role="alert">{form.erreur}</p>
			{/if}
			<p class="discret">
				Crée un brouillon dans <a href={resolve('/commandes-stock')}>Commandes de stock</a>, à
				relire et envoyer : aucune ferme ne le voit avant l’envoi. Le minimum se règle sur la fiche
				de chaque ferme, dans
				<a href={resolve('/referentiels/[ecran]', { ecran: 'fermes' })}>Fermes</a>.
			</p>
		{/if}
	</section>
</form>

{#if data.coordination}
	<section class="bloc" id="ventes">
		<h2>Ventes</h2>
		<p class="aide">
			En colis du conditionnement de référence, par semaine (du lundi au dimanche). Tant qu’aucun
			lien n’existe avec l’outil de vente, saisissez-les ou importez le fichier exporté. « À jour au
			» : jusqu’à quand l’outil de vente les connaissait.
		</p>
		<details open={form?.ou === 'ventes'}>
			<summary>Saisir les ventes d’une semaine</summary>
			{#if form?.ou === 'ventes'}
				<p class="erreur" role="alert">{form.erreur}</p>
			{/if}
			<form method="POST" action="?/ventes" class="colonne">
				<input type="hidden" name="cle" value={cle()} />
				<input type="hidden" name="vue" value={data.semaine} />
				<div class="ligne">
					<label>
						Semaine du
						<select name="semaine" bind:value={semaineSaisie}>
							{#each semainesSaisie as s (s)}
								<option value={s}>{jourLong(s)}</option>
							{/each}
						</select>
					</label>
					<label>
						À jour au
						<input type="datetime-local" name="a_jour_au" value={maintenant} required />
					</label>
				</div>
				<div class="saisie-ventes">
					{#each data.vue.produits as p (p.produit_planifiable_id)}
						<label>
							{p.produit} <span class="discret">({p.conditionnement_reference})</span>
							{#key semaineSaisie}
								<input
									type="number"
									inputmode="numeric"
									min="0"
									max="100000"
									name="v-{p.produit_planifiable_id}"
									value={venteConnue(p, semaineSaisie) ?? ''}
								/>
							{/key}
						</label>
					{/each}
				</div>
				<button type="submit">Enregistrer les ventes</button>
			</form>
		</details>
		<details open={form?.ou === 'import'}>
			<summary>Importer un fichier</summary>
			{#if form?.ou === 'import'}
				<p class="erreur" role="alert">{form.erreur}</p>
			{/if}
			<form method="POST" action="?/importer" enctype="multipart/form-data" class="colonne">
				<input type="hidden" name="cle" value={cle()} />
				<input type="hidden" name="vue" value={data.semaine} />
				<p class="discret">
					Un tableau CSV (séparateur « ; ») avec une ligne d’en-tête : <code>
						produit;semaine;colis
					</code>. Produit : le nom du produit planifiable ; semaine : le lundi (07/12/2026 ou
					2026-12-07) ; colis : un nombre entier. Une seule ligne fautive refuse tout le fichier,
					lignes citées. Une semaine déjà saisie est remplacée.
				</p>
				<label>
					Fichier
					<input type="file" name="fichier" accept=".csv,text/csv" required />
				</label>
				<label class="court">
					À jour au
					<input type="datetime-local" name="a_jour_au" value={maintenant} required />
				</label>
				<button type="submit">Importer</button>
			</form>
		</details>
	</section>
{/if}

<style>
	.aide {
		max-width: 46rem;
		color: #444;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	h3 {
		font-size: 1.05rem;
		margin: 1rem 0 0.25rem;
	}
	.semaines {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.5rem 0 1rem;
	}
	.bouton {
		display: inline-flex;
		align-items: center;
		padding: 0 1rem;
		box-sizing: border-box;
		min-height: 44px;
	}
	.ventes-a-jour {
		border-left: 6px solid #2e7d4f;
	}
	.ventes-a-jour.attention {
		border-left-color: #c66a00;
		background: #fff8ec;
	}
	.ventes-a-jour p {
		margin: 0.25rem 0;
	}
	.tuiles {
		list-style: none;
		padding: 0;
		margin: 0 0 1rem;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
		gap: 0.75rem;
	}
	.tuiles li {
		background: #fff;
		border: 1px solid #ddd;
		border-radius: 6px;
		padding: 0.6rem 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.tuiles li.alerte {
		border-left: 5px solid #c66a00;
	}
	.tuiles strong {
		font-size: 1.6rem;
	}
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.bloc-ligne {
		display: block;
	}
	.cond {
		display: block;
		margin-left: 1.4rem;
	}
	.defile {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		width: 100%;
	}
	th,
	td {
		text-align: left;
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid #eee;
		vertical-align: top;
	}
	th {
		white-space: nowrap;
	}
	.nombre {
		text-align: right;
	}
	tr.produit td {
		border-top: 1px solid #ccc;
	}
	tr.detail > td {
		background: #f6f7f6;
		padding: 0.5rem 0.75rem 0.75rem 1.5rem;
	}
	table.fermes {
		width: auto;
		min-width: 100%;
	}
	tr.grisee td {
		color: #777;
	}
	.negatif {
		color: #a33;
	}
	.deplier {
		background: none;
		border: none;
		color: inherit;
		padding: 0;
		min-height: 44px;
		cursor: pointer;
		font: inherit;
		text-align: left;
	}
	.deplier span {
		display: inline-block;
		width: 1.2rem;
	}
	.etat {
		justify-self: start;
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background: #e8e8e8;
		display: inline-block;
	}
	.etat-a-faire {
		background: #fde8cf;
	}
	.etat-risque {
		background: #f8d7d4;
	}
	.etat-couvert {
		background: #dff0e6;
	}
	.signal {
		display: inline-block;
		padding: 0.05rem 0.45rem;
		border-radius: 999px;
		background: #fff3cd;
		margin: 0 0.25rem 0.25rem 0;
	}
	.signal.fort {
		background: #f8d7d4;
	}
	.pied {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		margin: 0.5rem 0 0;
	}
	.manque {
		color: #a33;
		font-weight: 600;
	}
	.lien {
		background: none;
		border: none;
		color: #0b694d;
		text-decoration: underline;
		padding: 0 0.25rem;
		min-height: 44px;
		cursor: pointer;
		font: inherit;
	}
	input,
	select {
		font-size: 16px;
		min-height: 44px;
		min-width: 0;
		box-sizing: border-box;
	}
	td input[type='number'] {
		width: 5.5rem;
		text-align: right;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.motif {
		margin-top: 0.35rem;
		max-width: 22rem;
	}
	.preparer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-end;
		margin-top: 1rem;
	}
	button {
		min-height: 44px;
	}
	details {
		margin-top: 0.75rem;
	}
	summary {
		min-height: 44px;
		display: flex;
		align-items: center;
		cursor: pointer;
		font-weight: 600;
		color: #0b694d;
	}
	summary::before {
		content: '▸';
		display: inline-block;
		width: 1.2rem;
	}
	details[open] > summary::before {
		content: '▾';
	}
	.colonne {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		align-items: flex-start;
	}
	.ligne {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.saisie-ventes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 0.5rem 1rem;
		width: 100%;
	}
	.court {
		max-width: 16rem;
	}
	code {
		white-space: nowrap;
	}
	/* Téléphone et tablette : chaque ligne devient une fiche, sans défilement de côté. */
	@media (max-width: 900px) {
		table.produits,
		table.produits > tbody,
		table.produits > tbody > tr,
		table.produits > tbody > tr > td,
		table.fermes,
		table.fermes tbody,
		table.fermes tr,
		table.fermes td,
		table.par-ferme,
		table.par-ferme tbody,
		table.par-ferme tr,
		table.par-ferme td {
			display: block;
		}
		table.produits > thead,
		table.fermes thead,
		table.par-ferme thead {
			display: none;
		}
		table.produits > tbody > tr > td,
		table.fermes td,
		table.par-ferme td {
			border: none;
			padding: 0.15rem 0;
			text-align: left;
		}
		table.produits > tbody > tr > td[data-titre],
		table.fermes td[data-titre],
		table.par-ferme td[data-titre] {
			display: grid;
			grid-template-columns: 8.5rem 1fr;
			gap: 0.5rem;
		}
		table.produits > tbody > tr > td[data-titre]::before,
		table.fermes td[data-titre]::before,
		table.par-ferme td[data-titre]::before {
			content: attr(data-titre);
			color: #555;
		}
		tr.produit {
			border-top: 1px solid #ccc;
			padding: 0.5rem 0;
		}
		tr.produit td {
			border-top: none;
		}
		tr.detail > td {
			padding: 0.5rem 0.75rem;
		}
		table.fermes tr,
		table.par-ferme tr {
			border-bottom: 1px solid #ddd;
			padding: 0.4rem 0;
		}
		table.fermes td.vide,
		table.par-ferme td.vide {
			display: none;
		}
		table.fermes {
			min-width: 0;
		}
		td input[type='number'] {
			text-align: left;
		}
	}
</style>
