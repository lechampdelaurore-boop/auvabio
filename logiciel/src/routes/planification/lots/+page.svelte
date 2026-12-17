<script lang="ts">
	import { resolve } from '$app/paths';
	import { nombre, textePart, texteQuantite, libelleUnite } from '#lib/metier/planification.js';
	import type { Lot } from '#lib/planification/types.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const cle = () => crypto.randomUUID();
	let ouverts = $state<Record<string, boolean>>({});

	const produits = $derived(
		[...new Set(data.lots.map((l) => l.produit_planifiable_id))].map((id) => {
			const lots = data.lots.filter((l) => l.produit_planifiable_id === id);
			return { id, nom: lots[0].produit, lots };
		})
	);
	const mesLots = $derived(data.lots.filter((l) => (l.mes_parts ?? []).length > 0));
	const refusees = $derived(
		data.lots.flatMap((l) =>
			(l.mes_demandes ?? []).filter((d) => d.etat === 'refusee').map((d) => ({ l, d }))
		)
	);
	const enAttente = $derived(
		data.lots.filter((l) => (l.mes_demandes ?? []).some((d) => d.etat === 'attente')).length
	);
	const toutes = (ouvrir: boolean) => {
		for (const p of produits) ouverts[p.id] = ouvrir;
	};

	const lien = (campagne: string) =>
		`?campagne=${encodeURIComponent(campagne)}${data.plusieursFermes ? `&ferme=${encodeURIComponent(data.fermeId)}` : ''}`;
	const unite = (l: Lot, q: number) => `${nombre(q)} ${libelleUnite(l.unite, q)}`;
	const periode = (l: Lot) => `${data.mois[l.mois_debut - 1]} à ${data.mois[l.mois_fin - 1]}`;
	const debouche = (l: Lot) => l.debouche ?? 'tous débouchés';
	const lotTexte = (l: Lot) =>
		`Lot ${l.numero} · ${l.produit} · ${debouche(l)}, ${unite(l, l.quantite_mois)} par mois, ${periode(l)}`;
	const details = (l: Lot) => {
		const morceaux = [
			`${texteQuantite(l.total, l.unite, l.unite_par_colis)} sur ${l.nombre_de_mois} mois`
		];
		if (l.colis_mois !== null) morceaux.push(`environ ${nombre(l.colis_mois)} colis par mois`);
		if (l.autres_demandes)
			morceaux.push(
				l.autres_demandes === 1 ? '1 autre demande' : `${l.autres_demandes} autres demandes`
			);
		if (l.reste > 0 && l.reste < 100) morceaux.push(`reste ${textePart(l.reste)} du lot`);
		return morceaux.join(' · ');
	};
	const ventes = (l: Lot) => {
		if (!l.ventes_estimees) return '';
		const mois = l.ventes_estimees.filter((v) => v > 0).length;
		const total = l.ventes_estimees.reduce((s, v) => s + v, 0);
		return `Ventes estimées : ${texteQuantite(total, l.unite, l.unite_par_colis)} sur ${mois} mois.`;
	};
	const maPart = (l: Lot) => (l.mes_parts ?? [])[0];
	const maDemande = (l: Lot) => (l.mes_demandes ?? []).find((d) => d.etat === 'attente');
	const resumeProduit = (lots: Lot[]) => {
		const morceaux = [lots.length === 1 ? '1 lot' : `${lots.length} lots`];
		if (lots.some((l) => maPart(l))) morceaux.push('à vous');
		if (lots.some((l) => maDemande(l))) morceaux.push('demandé');
		return morceaux.join(' · ');
	};
	const texteDemande = (part: number) => (part === 100 ? 'lot entier' : 'demi-lot');
</script>

<svelte:head>
	<title>Planification collective · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/planification')}>← Ma planification</a></p>

{#if !data.campagne}
	<h1>Planification collective</h1>
	<p>Aucune campagne de planification pour l’instant.</p>
{:else}
	<h1>Planification collective {data.campagne.libelle}</h1>

	{#if data.autres.length > 0}
		<!-- eslint-disable svelte/no-navigation-without-resolve -- lien() ne change que les paramètres de l'adresse -->
		<p>
			{#each data.autres as c (c.id)}
				<a href={lien(c.id)}>Voir la campagne {c.libelle}</a>
			{/each}
		</p>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/if}

	{#if data.fait}
		<p class="succes" role="status">{data.fait}.</p>
	{/if}
	{#if form?.erreur}
		<p class="erreur" role="alert">{form.erreur}</p>
	{/if}

	{#if data.campagne.positionnement_ouvert}
		<p class="note ouvert">
			Positionnement ouvert. Les lots sont fixés par le conseil d’administration : quantité et
			période imposées. Demandez un lot entier ou un demi-lot : la coordination reçoit votre
			demande, la réunion plénière tranche, et vous voyez la réponse ici.
		</p>
	{:else}
		<p class="note">
			Le positionnement n’est pas ouvert. Il ouvre une fois par an, en général en septembre.
		</p>
	{/if}

	<section class="bloc">
		<h2>Mes lots {data.campagne.libelle}</h2>
		{#if mesLots.length === 0}
			<p>Aucun lot attribué pour l’instant.</p>
		{:else}
			<ul>
				{#each mesLots as l (l.id)}
					<li>{lotTexte(l)} : <b>{maPart(l)?.part_texte}</b></li>
				{/each}
			</ul>
		{/if}
		{#if enAttente > 0}
			<p>
				<span class="statut">
					{enAttente === 1 ? '1 demande en attente' : `${enAttente} demandes en attente`}
				</span>
			</p>
		{/if}
		{#each refusees as r (r.d.id)}
			<p class="refus">Lot {r.l.numero} ({r.l.produit}) : non retenu. {r.d.motif_refus}</p>
		{/each}
	</section>

	{#if produits.length > 0}
		<section class="bloc">
			<h2>Les lots</h2>
			{#if produits.length > 1}
				<p class="replier">
					<button type="button" class="lien" onclick={() => toutes(true)}>Tout déplier</button>
					<button type="button" class="lien" onclick={() => toutes(false)}>Tout replier</button>
				</p>
			{/if}
			{#each produits as p (p.id)}
				<details class="produit" bind:open={ouverts[p.id]}>
					<summary><b>{p.nom}</b> <span class="discret">{resumeProduit(p.lots)}</span></summary>
					{#if ventes(p.lots[0])}
						<p class="discret">{ventes(p.lots[0])}</p>
					{/if}
					{#each p.lots as l (l.id)}
						{@const part = maPart(l)}
						{@const demande = maDemande(l)}
						<div class="lot">
							<p>
								<b>Lot {l.numero} : {unite(l, l.quantite_mois)} par mois</b>, {periode(l)} · {debouche(
									l
								)}<br />
								<span class="discret">{details(l)}</span>
							</p>
							<div class="actions">
								{#if part}
									<span class="statut ok">À vous : {part.part_texte}</span>
								{:else if demande}
									<span class="statut">Demandé : {texteDemande(demande.part_demandee)}</span>
									<form method="POST" action="?/retirer">
										<input type="hidden" name="cle" value={cle()} />
										<input type="hidden" name="ferme" value={data.fermeId} />
										<input type="hidden" name="demande" value={demande.id} />
										<button type="submit" class="secondaire">Retirer</button>
									</form>
								{:else if l.reste <= 0}
									<span class="statut gris">Attribué</span>
								{:else if data.campagne.positionnement_ouvert}
									{#each [100, 50] as valeur (valeur)}
										<form method="POST" action="?/demander">
											<input type="hidden" name="cle" value={cle()} />
											<input type="hidden" name="ferme" value={data.fermeId} />
											<input type="hidden" name="lot" value={l.id} />
											<input type="hidden" name="part" value={valeur} />
											<button type="submit" class:secondaire={valeur === 50}>
												{valeur === 100 ? 'Lot entier' : 'Demi-lot'}
											</button>
										</form>
									{/each}
								{/if}
							</div>
						</div>
					{/each}
				</details>
			{/each}
		</section>
	{/if}
{/if}

<style>
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}
	.note {
		max-width: 44rem;
		border-left: 6px solid #999;
		background: #f4f4f4;
		padding: 0.6rem 0.8rem;
	}
	.note.ouvert {
		border-left-color: #0b694d;
		background: #e7f1ee;
	}
	.replier {
		display: flex;
		justify-content: flex-end;
		gap: 1rem;
	}
	.lien {
		background: none;
		border: none;
		color: #0b694d;
		text-decoration: underline;
		min-height: 44px;
		padding: 0 0.25rem;
		cursor: pointer;
	}
	.produit {
		border: 1px solid #d6d6d6;
		border-radius: 4px;
		margin: 0.5rem 0;
		padding: 0 0.8rem;
		background: #fff;
	}
	.produit summary {
		min-height: 44px;
		box-sizing: border-box;
		padding: 0.4rem 0;
		cursor: pointer;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.5rem;
		list-style: none;
	}
	.produit summary::-webkit-details-marker {
		display: none;
	}
	.produit summary::before {
		content: '▸';
	}
	details[open] > summary::before {
		content: '▾';
	}
	details > p:first-of-type {
		margin-top: 0.25rem;
	}
	.lot {
		border-top: 1px solid #e3e3e3;
		padding: 0.5rem 0;
	}
	.lot p {
		margin: 0 0 0.4rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.statut {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background: #fff3cd;
	}
	.statut.ok {
		background: #dff0e6;
	}
	.statut.gris {
		background: #eee;
	}
	.refus {
		border-left: 6px solid #b3261e;
		background: #fbeceb;
		padding: 0.4rem 0.6rem;
	}
	.discret {
		color: #555;
	}
</style>
