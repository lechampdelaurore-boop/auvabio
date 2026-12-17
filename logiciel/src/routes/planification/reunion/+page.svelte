<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		libelleUnite,
		MOIS_COURTS,
		nombre,
		PARTS_ECRAN,
		textePart,
		texteQuantite
	} from '#lib/metier/planification.js';
	import type { Lot, ProduitDeCampagne } from '#lib/planification/types.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const cle = () => crypto.randomUUID();
	const c = $derived(data.campagne);
	const actifs = $derived((c?.lots ?? []).filter((l) => l.etat === 'actif'));
	const supprimes = $derived((c?.lots ?? []).filter((l) => l.etat === 'supprime'));
	const lotAnnule = $derived(
		data.annuler ? (c?.lots ?? []).find((l) => l.id === data.annuler!.lot) : undefined
	);
	const nomFerme = (id: string) => data.fermes.find((f) => f.id === id)?.nom ?? '';
	const sansEstimation = $derived(
		data.produits.filter(
			(p) =>
				!(c?.produits ?? []).some((x) => x.produit_planifiable_id === p.id && x.ventes_estimees)
		)
	);

	const lienCampagne = (id: string) => `?campagne=${encodeURIComponent(id)}`;
	const lienGrand = (grand: boolean) =>
		`?campagne=${encodeURIComponent(c?.id ?? '')}${grand ? '&grand=1' : ''}#reunion`;
	const unite = (l: { unite: Lot['unite'] }, q: number) =>
		`${nombre(q)} ${libelleUnite(l.unite, q)}`;
	const periode = (l: Lot) => `${data.mois[l.mois_debut - 1]} à ${data.mois[l.mois_fin - 1]}`;
	const titreLot = (l: Lot) => `Lot ${l.numero} · ${l.produit} · ${l.debouche ?? 'tous débouchés'}`;
	const detailLot = (l: Lot) => `${unite(l, l.quantite_mois)} par mois, ${periode(l)}`;
	const partDe = (l: Lot, fermeId: string) =>
		l.parts?.find((p) => p.ferme_id === fermeId)?.part ?? 0;
	const demandeDe = (l: Lot, fermeId: string) =>
		l.demandes?.find((d) => d.ferme_id === fermeId && d.etat === 'attente');
	const optionsPart = (actuelle: number) =>
		(PARTS_ECRAN as readonly number[]).includes(actuelle)
			? [...PARTS_ECRAN]
			: [...PARTS_ECRAN, actuelle].sort((a, b) => a - b);
	const avant = (p: number) => (p === 0 ? 'aucune part' : textePart(p));
	const libellePart = (p: number) => (p === 0 ? '—' : p === 100 ? '1' : textePart(p));
	const sommeTexte = (l: Lot) =>
		l.plus_que_le_lot ? `${l.somme_parts} % : plus que le lot` : `${l.somme_parts} %`;
	const demandeTexte = (part: number) => (part === 100 ? 'lot entier' : 'demi-lot');
	const titreProduit = (p: ProduitDeCampagne) => {
		const ref = p.unite_par_colis
			? ` · 1 colis ≈ ${nombre(p.unite_par_colis)} ${libelleUnite(p.unite)}`
			: '';
		return `en ${libelleUnite(p.unite)}${ref}`;
	};
	const totalLigne = (q: number[] | null) => (q ? nombre(q.reduce((s, v) => s + v, 0)) : '');
	const decoule = (lignes: NonNullable<typeof c>['planification'][number]['lignes']) =>
		lignes
			.map((l) => `${l.produit} : ${texteQuantite(l.total, l.unite, l.unite_par_colis)}`)
			.join(' ; ');
	const lotsDe = (fermeId: string) =>
		actifs
			.filter((l) => partDe(l, fermeId) > 0)
			.map((l) => `lot ${l.numero} (${l.produit}) : ${textePart(partDe(l, fermeId))}`)
			.join(', ');
	const envoyer = (e: Event) => (e.currentTarget as HTMLSelectElement).form?.requestSubmit();
</script>

<svelte:head>
	<title>Planification collective · Le Cageot</title>
</svelte:head>

<p class="liens">
	<a href={resolve('/')}>← Accueil</a>
	<a href={resolve('/planification/commune')}>Planification en cours et aléas</a>
</p>
<h1 id="haut">Planification collective <span class="annee">{c?.libelle ?? ''}</span></h1>
<p class="aide">
	Une fois par an, en septembre. Le conseil d’administration fixe les lots, les fermes envoient
	leurs demandes, la réunion plénière tranche. Aucune règle automatique.
</p>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}
{#if data.coordination && data.annuler && lotAnnule}
	<form method="POST" action="?/part" class="annuler">
		<input type="hidden" name="cle" value={cle()} />
		<input type="hidden" name="forme" value="annuler" />
		<input type="hidden" name="ancre" value="reunion" />
		<input type="hidden" name="campagne" value={c?.id} />
		<input type="hidden" name="lot" value={lotAnnule.id} />
		<input type="hidden" name="version" value={lotAnnule.version} />
		<input type="hidden" name="ferme" value={data.annuler.ferme} />
		<input type="hidden" name="part" value={data.annuler.part} />
		<span>
			Lot {lotAnnule.numero}, {nomFerme(data.annuler.ferme)} : revenir à {avant(data.annuler.part)} ?
		</span>
		<button type="submit" class="secondaire">Annuler ce changement</button>
	</form>
{/if}

<!-- eslint-disable svelte/no-navigation-without-resolve -- liens qui ne changent que les paramètres de l'adresse -->
{#if data.autres.length > 0 || (data.coordination && data.aCreer)}
	<div class="liens">
		{#each data.autres as a (a.id)}
			<a href={lienCampagne(a.id)}>Campagne {a.libelle}</a>
		{/each}
		{#if data.coordination && data.aCreer}
			<form method="POST" action="?/creerCampagne">
				<input type="hidden" name="cle" value={cle()} />
				<input type="hidden" name="annee" value={data.aCreer} />
				<button type="submit" class="secondaire">
					Créer la campagne {data.aCreer}-{data.aCreer + 1}
				</button>
			</form>
		{/if}
	</div>
{/if}

{#if !c}
	<p>Aucune campagne de planification pour l’instant.</p>
{:else}
	<div class="positionnement">
		<span class="statut" class:ok={c.positionnement_ouvert}>
			Positionnement des fermes : {c.positionnement_ouvert ? 'ouvert' : 'fermé'}
		</span>
		{#if data.coordination}
			<form method="POST" action="?/positionnement">
				<input type="hidden" name="cle" value={cle()} />
				<input type="hidden" name="campagne" value={c.id} />
				<input type="hidden" name="version" value={c.version} />
				<input type="hidden" name="ouvert" value={c.positionnement_ouvert ? '0' : '1'} />
				<button type="submit" class="secondaire">
					{c.positionnement_ouvert
						? 'Fermer le positionnement'
						: 'Ouvrir le positionnement aux fermes'}
				</button>
			</form>
		{/if}
		<span class="discret">
			{c.demandes_en_attente === 1
				? '1 demande en attente'
				: `${c.demandes_en_attente ?? 0} demandes en attente`}
		</span>
	</div>

	{#if !data.grand}
		<section class="bloc" id="estimations">
			<h2>1. Ventes estimées et lots, par mois</h2>
			<p class="aide">
				En kg ou en pièces selon le produit. Les ventes estimées viennent de la coordination ; le
				conseil d’administration fixe les lots. <span class="surligne">Surligné</span> : plus de lots
				que de ventes estimées ce mois-là.
			</p>
			{#if (c.produits ?? []).length === 0}
				<p>Ni ventes estimées ni lots pour l’instant.</p>
			{:else}
				<div class="defile">
					<table>
						<thead>
							<tr>
								<th>Produit</th>
								<th></th>
								{#each MOIS_COURTS as m (m)}<th class="nb">{m}</th>{/each}
								<th class="nb">Total</th>
							</tr>
						</thead>
						<tbody>
							{#each c.produits ?? [] as p (p.produit_planifiable_id)}
								<tr class="debut">
									<td rowspan="3">
										<b>{p.produit}</b><br /><span class="discret">{titreProduit(p)}</span>
									</td>
									<td>Ventes estimées</td>
									{#each p.ventes_estimees ?? Array<number | null>(12).fill(null) as v, i (i)}
										<td class="nb">{v === null ? '' : nombre(v)}</td>
									{/each}
									<td class="nb">{totalLigne(p.ventes_estimees)}</td>
								</tr>
								<tr>
									<td>Lots</td>
									{#each p.lots_par_mois as v, i (i)}
										<td class="nb" class:surligne={p.depasse[i]}>{v ? nombre(v) : ''}</td>
									{/each}
									<td class="nb">{totalLigne(p.lots_par_mois)}</td>
								</tr>
								<tr>
									<td>Attribué</td>
									{#each p.attribue_par_mois as v, i (i)}
										<td class="nb">{v ? nombre(v) : ''}</td>
									{/each}
									<td class="nb">{totalLigne(p.attribue_par_mois)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
			{#if data.coordination}
				{#if sansEstimation.length > 0}<details class="saisie">
						<summary>Taper les ventes estimées d’un produit</summary>
						<form method="POST" action="?/estimer">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="campagne" value={c.id} />
							<input type="hidden" name="ancre" value="estimations" />
							<label>
								Produit
								<select name="produit" required>
									<option value="">Choisir…</option>
									{#each sansEstimation as p (p.id)}
										<option value={p.id}>{p.nom}</option>
									{/each}
								</select>
							</label>
							<div class="douze">
								{#each data.mois as m, i (m)}
									<label>
										{m}<input type="number" inputmode="numeric" min="0" name="m-{i + 1}" />
									</label>
								{/each}
							</div>
							<button type="submit">Enregistrer</button>
						</form>
					</details>{/if}
				{#each (c.produits ?? []).filter((p) => p.ventes_estimees) as p (p.produit_planifiable_id)}
					<details class="saisie">
						<summary>Modifier les ventes estimées : {p.produit}</summary>
						<form method="POST" action="?/estimer">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="campagne" value={c.id} />
							<input type="hidden" name="ancre" value="estimations" />
							<input type="hidden" name="produit" value={p.produit_planifiable_id} />
							<input type="hidden" name="version" value={p.ventes_estimees_version} />
							<div class="douze">
								{#each data.mois as m, i (m)}
									<label>
										{m}<input
											type="number"
											inputmode="numeric"
											min="0"
											name="m-{i + 1}"
											value={p.ventes_estimees?.[i] ?? 0}
										/>
									</label>
								{/each}
							</div>
							<button type="submit">Enregistrer</button>
						</form>
					</details>
				{/each}
				{#if sansEstimation.length === 0}
					<p class="discret">Tous les produits ont leurs ventes estimées.</p>
				{/if}
			{/if}
		</section>
	{/if}

	<section class="bloc" class:grand={data.grand} id="reunion">
		<h2>2. Réunion plénière : répartir les lots entre les fermes</h2>
		<p class="liens">
			<a href={lienGrand(!data.grand)}>
				{data.grand ? 'Quitter le grand affichage' : 'Grand affichage pour la réunion'}
			</a>
		</p>
		<p class="aide">
			La part de chaque ferme (¼, ½, ¾, 1) s’enregistre dès qu’on la choisit ; « Annuler ce
			changement » reste proposé en haut de la page. <span class="demande">Orange</span> : la ferme a
			demandé ce lot.
		</p>
		{#if actifs.length === 0}
			<p>Aucun lot pour l’instant.</p>
		{:else}
			<div class="defile">
				<table class="grille">
					<thead>
						<tr>
							<th>Lot</th>
							{#each data.fermes as f (f.id)}<th>{f.nom}</th>{/each}
							<th>Total</th>
						</tr>
					</thead>
					<tbody>
						{#each actifs as l (l.id)}
							<tr>
								<td><b>{titreLot(l)}</b><br /><span class="discret">{detailLot(l)}</span></td>
								{#each data.fermes as f (f.id)}
									{@const part = partDe(l, f.id)}
									{@const demande = demandeDe(l, f.id)}
									<td
										class:demande={!!demande}
										title={demande ? `demandé : ${demandeTexte(demande.part_demandee)}` : ''}
									>
										{#if data.coordination}
											<form method="POST" action="?/part">
												<input type="hidden" name="cle" value={cle()} />
												<input type="hidden" name="campagne" value={c.id} />
												<input type="hidden" name="ancre" value="reunion" />
												<input type="hidden" name="lot" value={l.id} />
												<input type="hidden" name="version" value={l.version} />
												<input type="hidden" name="ferme" value={f.id} />
												<input type="hidden" name="ancienne" value={part} />
												<select
													name="part"
													aria-label="Part de {f.nom}, lot {l.numero}"
													onchange={envoyer}
												>
													{#each optionsPart(part) as o (o)}
														<option value={o} selected={o === part}>{libellePart(o)}</option>
													{/each}
												</select>
											</form>
										{:else}
											{libellePart(part)}
										{/if}
										{#if demande}<span class="petit">
												{demandeTexte(demande.part_demandee)}
											</span>{/if}
									</td>
								{/each}
								<td class:alerte={l.plus_que_le_lot}>{sommeTexte(l)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if data.coordination}
				<form method="POST" action="?/repondre" class="repondre">
					<input type="hidden" name="cle" value={cle()} />
					<input type="hidden" name="campagne" value={c.id} />
					<input type="hidden" name="ancre" value="reunion" />
					<button type="submit" disabled={!c.demandes_en_attente}>
						{c.demandes_en_attente
							? `Répondre aux ${c.demandes_en_attente} demandes d’après la répartition`
							: 'Aucune demande en attente'}
					</button>
					<span class="discret">
						Chaque ferme reçoit sa réponse : part attribuée, ou « non retenu en réunion plénière ».
					</span>
				</form>
			{/if}
		{/if}

		{#if data.coordination}
			<h3>Les lots</h3>
			{#each actifs as l (l.id)}
				<details class="saisie">
					<summary>{titreLot(l)} : {detailLot(l)}</summary>
					<form method="POST" action="?/modifierLot" class="lot">
						<input type="hidden" name="cle" value={cle()} />
						<input type="hidden" name="campagne" value={c.id} />
						<input type="hidden" name="ancre" value="reunion" />
						<input type="hidden" name="lot" value={l.id} />
						<input type="hidden" name="version" value={l.version} />
						<label>
							Par mois ({libelleUnite(l.unite)})<input
								type="number"
								inputmode="numeric"
								min="1"
								name="quantite"
								value={l.quantite_mois}
								required
							/>
						</label>
						<label>
							De<select name="debut">
								{#each data.mois as m, i (m)}<option
										value={i + 1}
										selected={i + 1 === l.mois_debut}
									>
										{m}
									</option>{/each}
							</select>
						</label>
						<label>
							À<select name="fin">
								{#each data.mois as m, i (m)}<option value={i + 1} selected={i + 1 === l.mois_fin}>
										{m}
									</option>{/each}
							</select>
						</label>
						<label>
							Débouché<select name="debouche">
								<option value="">tous débouchés</option>{#each data.debouches as d (d.id)}<option
										value={d.id}
										selected={d.id === l.debouche_id}
									>
										{d.nom}
									</option>{/each}
							</select>
						</label>
						<button type="submit">Enregistrer</button>
					</form>
					<div class="boutons">
						<form method="POST" action="?/creerLot">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="forme" value="dupliquer" />
							<input type="hidden" name="campagne" value={c.id} />
							<input type="hidden" name="ancre" value="reunion" />
							<input type="hidden" name="produit" value={l.produit_planifiable_id} />
							<input type="hidden" name="debouche" value={l.debouche_id ?? ''} />
							<input type="hidden" name="quantite" value={l.quantite_mois} />
							<input type="hidden" name="debut" value={l.mois_debut} />
							<input type="hidden" name="fin" value={l.mois_fin} />
							<button type="submit" class="secondaire">Dupliquer</button>
						</form>
						<form method="POST" action="?/modifierLot">
							<input type="hidden" name="cle" value={cle()} />
							<input type="hidden" name="campagne" value={c.id} />
							<input type="hidden" name="ancre" value="reunion" />
							<input type="hidden" name="lot" value={l.id} />
							<input type="hidden" name="version" value={l.version} />
							<input type="hidden" name="etat" value="supprime" />
							<button type="submit" class="secondaire">Supprimer</button>
						</form>
					</div>
				</details>
			{/each}
			{#if supprimes.length > 0}
				<h3>Lots supprimés</h3>
				{#each supprimes as l (l.id)}
					<form method="POST" action="?/modifierLot" class="supprime">
						<input type="hidden" name="cle" value={cle()} />
						<input type="hidden" name="campagne" value={c.id} />
						<input type="hidden" name="ancre" value="reunion" />
						<input type="hidden" name="lot" value={l.id} />
						<input type="hidden" name="version" value={l.version} />
						<input type="hidden" name="etat" value="actif" />
						<span>{titreLot(l)} : {detailLot(l)}</span>
						<button type="submit" class="secondaire">Remettre</button>
					</form>
				{/each}
			{/if}
			<details class="saisie" open={form?.forme === 'nouveau'}>
				<summary>Ajouter un lot décidé par le conseil d’administration</summary>
				<form method="POST" action="?/creerLot" class="lot">
					<input type="hidden" name="cle" value={cle()} />
					<input type="hidden" name="forme" value="nouveau" />
					<input type="hidden" name="campagne" value={c.id} />
					<input type="hidden" name="ancre" value="reunion" />
					<label>
						Produit<select name="produit" required>
							<option value="">Choisir…</option>{#each data.produits as p (p.id)}<option
									value={p.id}
								>
									{p.nom}
								</option>{/each}
						</select>
					</label>
					<label>
						Débouché<select name="debouche">
							<option value="">tous débouchés</option>{#each data.debouches as d (d.id)}<option
									value={d.id}
								>
									{d.nom}
								</option>{/each}
						</select>
					</label>
					<label>
						Par mois<input type="number" inputmode="numeric" min="1" name="quantite" required />
					</label>
					<label>
						De<select name="debut">
							{#each data.mois as m, i (m)}<option value={i + 1}>{m}</option>{/each}
						</select>
					</label>
					<label>
						À<select name="fin">
							{#each data.mois as m, i (m)}<option value={i + 1} selected={i === 11}>
									{m}
								</option>{/each}
						</select>
					</label>
					<button type="submit">Ajouter le lot</button>
				</form>
			</details>
		{/if}
	</section>

	{#if !data.grand}
		<section class="bloc" id="decoule">
			<h2>3. Planification {c.libelle} qui en découle</h2>
			{#if c.planification.length === 0}
				<p>Aucune part attribuée pour l’instant.</p>
			{:else}
				<div class="defile">
					<table>
						<thead><tr><th>Ferme</th><th>Lots attribués</th><th>Sur la campagne</th></tr></thead>
						<tbody>
							{#each c.planification as f (f.ferme_id)}
								<tr>
									<td><b>{f.ferme}</b></td>
									<td>{lotsDe(f.ferme_id)}</td>
									<td>{decoule(f.lignes)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
			<p class="discret">
				Aucune ressaisie : la planification de chaque ferme est calculée à partir des lots qui lui
				sont attribués.
			</p>
		</section>
	{/if}
{/if}

<!-- eslint-enable svelte/no-navigation-without-resolve -->

<style>
	.annee {
		white-space: nowrap;
	}
	.saisie label:has(> select[name='produit']) {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		max-width: 20rem;
	}
	.saisie select[name='produit'] {
		min-height: 44px;
		font-size: 16px;
	}
	.aide {
		max-width: 46rem;
		color: #444;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	h3 {
		margin: 1rem 0 0.4rem;
		font-size: 1.05rem;
	}
	.liens {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		align-items: center;
	}
	.liens a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.positionnement {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		margin: 0.5rem 0 1rem;
	}
	.statut {
		padding: 0.1rem 0.6rem;
		border-radius: 999px;
		background: #eee;
	}
	.statut.ok {
		background: #dff0e6;
	}
	.defile {
		overflow-x: auto;
		max-width: 100%;
	}
	table {
		border-collapse: collapse;
		font-size: 0.95rem;
	}
	th,
	td {
		border: 1px solid #e0e0e0;
		padding: 0.3rem 0.45rem;
		text-align: left;
		vertical-align: top;
	}
	.nb {
		text-align: right;
		white-space: nowrap;
	}
	tr.debut td {
		border-top: 2px solid #bbb;
	}
	.surligne {
		background: #fde2c8;
	}
	.demande {
		background: #fff0d9;
	}
	.alerte {
		background: #fbeceb;
		color: #8a1c14;
		font-weight: 600;
	}
	.grille select {
		min-height: 44px;
		min-width: 4.5rem;
		font-size: 16px;
	}
	.petit {
		display: block;
		font-size: 0.85rem;
		color: #8a5a00;
	}
	.grand table {
		font-size: 1.2rem;
	}
	.grand .grille select {
		font-size: 1.2rem;
	}
	.repondre {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		margin-top: 0.75rem;
	}
	.saisie {
		border: 1px solid #d6d6d6;
		border-radius: 4px;
		margin: 0.5rem 0;
		padding: 0 0.8rem;
		background: #fff;
	}
	.saisie summary {
		min-height: 44px;
		box-sizing: border-box;
		padding: 0.6rem 0;
		cursor: pointer;
	}
	.saisie form {
		padding-bottom: 0.6rem;
	}
	.lot {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: flex-end;
	}
	.lot label,
	.douze label {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.lot input,
	.lot select,
	.douze input {
		min-height: 44px;
		box-sizing: border-box;
		font-size: 16px;
	}
	.lot input {
		width: 8rem;
	}
	.douze {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.4rem;
		margin: 0.5rem 0;
	}
	.douze input {
		width: 100%;
	}
	@media (min-width: 700px) {
		.douze {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	.boutons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding-bottom: 0.6rem;
	}
	.supprime,
	.annuler {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		margin: 0.4rem 0;
	}
	.annuler {
		border-left: 6px solid #0b694d;
		background: #e7f1ee;
		padding: 0.4rem 0.8rem;
	}
	.discret {
		color: #555;
	}
</style>
