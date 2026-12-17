<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		formaterEuros,
		LIBELLE_PRIX,
		LIBELLES_UNITE,
		lireEuros,
		montantSaisi,
		phrasePrix,
		prixDuColis,
		type UnitePrix
	} from '#lib/metier/prix.js';
	import { instantCourt } from '#lib/offres/affichage.js';
	import type { PageProps } from './$types';
	import type { ProduitPrix } from './+page.server';

	let { data, form }: PageProps = $props();

	const lecture = $derived(data.lecture);
	const debouche = $derived(lecture.debouches.find((x) => x.id === lecture.debouche_id) ?? null);
	/** Le prix saisi pour l'écran choisi : le particulier si un débouché est choisi, sinon le commun. */
	const saisi = (p: ProduitPrix) => (lecture.debouche_id ? p.particulier : p.commun);
	const aVenir = (p: ProduitPrix) =>
		lecture.debouche_id ? p.particulier_a_venir : p.commun_a_venir;
	const valeurDepart = (p: ProduitPrix) => {
		const s = saisi(p);
		return s && !s.retire ? montantSaisi(s.centimes) : '';
	};
	const uniteDepart = (p: ProduitPrix): UnitePrix => saisi(p)?.unite ?? p.unite_proposee;

	// Ce qui est tapé, par produit, pour le prix du colis calculé à côté.
	let tape: Record<string, string> = $state({});
	let unites: Record<string, UnitePrix> = $state({});
	const colisDe = (p: ProduitPrix) => {
		const texte = tape[p.produit_id] ?? valeurDepart(p);
		const centimes = lireEuros(texte);
		if (texte.trim() === '' || centimes === null || centimes === 0) return null;
		return prixDuColis(centimes, unites[p.produit_id] ?? uniteDepart(p), {
			uniteStock: p.unite_stock,
			poidsColisGrammes: p.poids_colis_grammes,
			unitesParColis: p.unites_par_colis
		});
	};
	const jourCourt = (jour: string) =>
		new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
			timeZone: 'UTC',
			day: '2-digit',
			month: '2-digit'
		});
	const lienHistorique = (id: string) => resolve('/prix/historique') + `?produit=${id}`;
	const decrire = (v: ProduitPrix['commun']) =>
		v
			? v.retire
				? `retiré depuis le ${jourCourt(v.valable_du)}`
				: phrasePrix(v.centimes, v.unite)
			: 'aucun';
</script>

<svelte:head>
	<title>Prix · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>{LIBELLE_PRIX}</h1>
<p class="discret">
	Décidés en commun par le groupe prix, puis saisis ici. Les fermes les voient dans leur offre, pour
	information, sans pouvoir les changer.
	{#if lecture.derniere_mise_a_jour}
		Dernière mise à jour : {instantCourt(lecture.derniere_mise_a_jour)}.
	{/if}
</p>

<form method="GET" class="filtres bloc">
	<label>
		Produit
		<input type="search" name="q" value={data.recherche} placeholder="trois lettres suffisent" />
	</label>
	<label>
		Prix
		<select name="debouche">
			<option value="" selected={!lecture.debouche_id}>commun à tous les débouchés</option>
			{#each lecture.debouches as d (d.id)}
				<option value={d.id} selected={d.id === lecture.debouche_id}>particulier : {d.nom}</option>
			{/each}
		</select>
	</label>
	<button type="submit" class="secondaire">Afficher</button>
</form>

{#if data.fait}
	<p class="succes" role="status">{data.fait}.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}
{#if form?.aConfirmer}
	<section class="bloc confirmer" aria-label="Prix à confirmer">
		<p><strong>Ces prix sont très différents des précédents :</strong></p>
		<ul>
			{#each form.aConfirmer as m (m)}
				<li>{m}</li>
			{/each}
		</ul>
		<form method="POST" action="?/enregistrer">
			<input type="hidden" name="saisies" value={form.saisies} />
			<input type="hidden" name="confirmer" value="1" />
			<input type="hidden" name="cle" value={data.cle} />
			<input type="hidden" name="debouche" value={lecture.debouche_id ?? ''} />
			<input type="hidden" name="q" value={data.recherche} />
			<button type="submit">Confirmer ces prix</button>
			<!-- eslint-disable svelte/no-navigation-without-resolve -- même page, paramètres seulement -->
			<a href="?{data.recherche ? `q=${encodeURIComponent(data.recherche)}` : ''}">Annuler</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</form>
	</section>
{/if}

<p>
	{lecture.produits.length} produit{lecture.produits.length > 1 ? 's' : ''}
	{debouche
		? `· prix particuliers au débouché « ${debouche.nom} » ; sans prix particulier, le prix commun s’applique`
		: '· prix commun à tous les débouchés'}.
</p>

<form method="POST" action="?/enregistrer">
	<input type="hidden" name="cle" value={data.cle} />
	<input type="hidden" name="debouche" value={lecture.debouche_id ?? ''} />
	<input type="hidden" name="q" value={data.recherche} />
	{#if data.peutSaisir && lecture.produits.length}
		<div class="barre-saisie bloc">
			<label>
				Valable à partir du
				<input type="date" name="valable_du" value={data.aujourdhui} min={data.aujourdhui} />
			</label>
			<button type="submit">Enregistrer les prix changés</button>
		</div>
	{/if}
	<div class="defile">
		<table>
			<thead>
				<tr>
					<th>Produit</th>
					<th>{debouche ? `Prix particulier (${debouche.nom})` : 'Prix HT'}</th>
					<th class="num">Prix du colis HT</th>
				</tr>
			</thead>
			<tbody>
				{#each lecture.produits as p (p.produit_id)}
					{@const prochain = aVenir(p)}
					{@const colis = colisDe(p)}
					<tr>
						<td class="produit">
							<strong>{p.produit}</strong>
							<br /><span class="discret">{p.conditionnement}</span>
							<br />
							<!-- eslint-disable svelte/no-navigation-without-resolve -- lienHistorique() appelle resolve() -->
							<a class="petit" href={lienHistorique(p.produit_id)}>historique</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</td>
						<td>
							{#if data.peutSaisir}
								<input type="hidden" name="o-{p.produit_id}" value={valeurDepart(p)} />
								<input type="hidden" name="ou-{p.produit_id}" value={uniteDepart(p)} />
								<input type="hidden" name="n-{p.produit_id}" value={p.produit} />
								<div class="saisie">
									<span class="montant-euros">
										<input
											class="montant"
											name="px-{p.produit_id}"
											inputmode="decimal"
											autocomplete="off"
											value={valeurDepart(p)}
											placeholder={debouche && p.commun && !p.commun.retire
												? montantSaisi(p.commun.centimes)
												: ''}
											aria-label="Prix de {p.produit}, en euros HT"
											oninput={(e) => (tape[p.produit_id] = e.currentTarget.value)}
										/>
										<span aria-hidden="true">€</span>
									</span>
									<select
										name="u-{p.produit_id}"
										aria-label="Unité du prix de {p.produit}"
										onchange={(e) => (unites[p.produit_id] = e.currentTarget.value as UnitePrix)}
									>
										{#each p.unites_permises as u (u)}
											<option value={u} selected={u === uniteDepart(p)}>{LIBELLES_UNITE[u]}</option>
										{/each}
									</select>
								</div>
							{:else}
								{decrire(saisi(p))}
							{/if}
							{#if debouche}
								<br /><span class="discret">prix commun : {decrire(p.commun)}</span>
							{/if}
							{#if prochain}
								<br /><span class="discret">
									{prochain.retire ? 'retiré' : phrasePrix(prochain.centimes, prochain.unite)} à partir
									du {jourCourt(prochain.valable_du)}
								</span>
							{/if}
						</td>
						<td class="num" data-titre="Colis HT">
							{#if colis !== null}
								{formaterEuros(colis)}
							{:else if p.en_vigueur?.prix_colis_centimes && (!data.peutSaisir || debouche)}
								{formaterEuros(p.en_vigueur.prix_colis_centimes)}
								{#if debouche}<br /><span class="discret">prix commun</span>{/if}
							{:else}
								<span class="discret">pas de prix</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if data.peutSaisir && lecture.produits.length > 10}
		<p><button type="submit">Enregistrer les prix changés</button></p>
	{/if}
</form>

<p class="discret">
	Vider une case retire le prix à partir du jour choisi. Un prix ne se modifie jamais : le nouveau
	remplace l’ancien à partir de son jour, l’ancien reste dans l’historique.
</p>

<style>
	.discret {
		color: #555;
		font-size: 0.95rem;
	}
	.petit {
		font-size: 0.95rem;
	}
	.filtres,
	.barre-saisie {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-end;
	}
	.filtres label,
	.barre-saisie label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	input,
	select,
	button {
		min-height: 44px;
		box-sizing: border-box;
		font-size: 1rem;
	}
	.saisie {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
	}
	.montant-euros {
		display: inline-flex;
		gap: 0.35rem;
		align-items: center;
		white-space: nowrap;
	}
	.montant {
		width: 6.5rem;
		text-align: right;
	}
	.confirmer {
		border-left: 5px solid #c9a227;
	}
	.confirmer form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
	}
	.confirmer a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.defile {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		text-align: left;
		padding: 0.5rem;
		border-bottom: 1px solid #eee;
		vertical-align: top;
	}
	.num {
		text-align: right;
		white-space: nowrap;
	}
	/* Au téléphone : le produit sur toute la largeur, le prix et le prix du colis en dessous. */
	@media (max-width: 640px) {
		thead {
			display: none;
		}
		tr {
			display: grid;
			grid-template-columns: 1fr auto;
			gap: 0.25rem 0.75rem;
			padding: 0.6rem 0;
			border-bottom: 1px solid #ddd;
		}
		td {
			border: 0;
			padding: 0.15rem 0;
		}
		td.produit {
			grid-column: 1 / -1;
		}
		td[data-titre]::before {
			content: attr(data-titre) ' : ';
			color: #555;
		}
	}
</style>
