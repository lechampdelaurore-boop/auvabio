<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		caisses,
		colis,
		ETATS_OFFRE,
		heure,
		instantCourt,
		jourLong,
		phrase
	} from '#lib/offres/affichage.js';
	import { MOTIFS_CHANGEMENT, totauxOffre } from '#lib/metier/offres.js';
	import { formaterEuros, LIBELLE_PRIX, montantOffre, phrasePrix } from '#lib/metier/prix.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Ligne = { produit_id: string; produit: string; quantite: string };
	const produitsParId = $derived(new Map(data.produits.map((p) => [p.id, p])));

	/** Lignes de départ : celles renvoyées par un envoi à confirmer, sinon celles de l'offre, sinon les habituelles. */
	function lignesDeDepart(): Ligne[] {
		const nom = (id: string) =>
			data.offre?.lignes.find((l) => l.produit_id === id)?.produit ??
			data.produits.find((p) => p.id === id)?.libelle ??
			data.produits_habituels.find((p) => p.produit_id === id)?.produit ??
			'';
		const renvoyees = form && 'lignes' in form ? form.lignes : undefined;
		if (Array.isArray(renvoyees)) {
			return (renvoyees as { produit_id: string; quantite: number }[]).map((l) => ({
				produit_id: l.produit_id,
				produit: nom(l.produit_id),
				quantite: String(l.quantite)
			}));
		}
		const lignes: Ligne[] = (data.offre?.lignes ?? []).map((l) => ({
			produit_id: l.produit_id,
			produit: l.produit,
			quantite: String(l.quantite)
		}));
		// Les produits habituels sont déjà listés, sans quantité (F05 § 6, écran 2).
		if (!data.offre || data.offre.etat === 'brouillon')
			for (const h of data.produits_habituels)
				if (!lignes.some((l) => l.produit_id === h.produit_id))
					lignes.push({ produit_id: h.produit_id, produit: h.produit, quantite: '' });
		return lignes;
	}

	// État de l'écran, repris des données à chaque chargement (après un envoi, une reprise…).
	let lignes = $state<Ligne[]>([]);
	let mot = $state('');
	let recherche = $state('');
	$effect.pre(() => {
		lignes = lignesDeDepart();
		mot = (form && 'mot' in form ? (form.mot as string) : undefined) ?? data.offre?.mot ?? '';
	});

	const quantite = (l: Ligne) => {
		const n = Number(l.quantite.replace(',', '.'));
		return Number.isFinite(n) && n > 0 ? n : 0;
	};
	const refusees = $derived(
		new Map(
			(data.offre?.lignes ?? []).filter((l) => l.refusee).map((l) => [l.produit_id, l.refus_motif])
		)
	);
	const aEnvoyer = $derived(
		lignes
			.filter((l) => quantite(l) > 0)
			.map((l) => ({ produit_id: l.produit_id, quantite: quantite(l) }))
	);
	// Mêmes totaux que le serveur (OFF-03), recalculés à chaque frappe.
	const totaux = $derived(
		totauxOffre(
			aEnvoyer.map((l) => {
				const p = produitsParId.get(l.produit_id);
				return {
					quantite: l.quantite,
					poidsColisGrammes: p?.poids ?? null,
					caisse: p?.caisse ?? null,
					caisseAPreciser: p?.caisseAPreciser ?? false,
					refusee: refusees.has(l.produit_id)
				};
			})
		)
	);
	// Montant pour information (lot 7, E-35) : prix de vente client, commission incluse.
	const montant = $derived(
		montantOffre(
			aEnvoyer.map((l) => ({
				quantite: l.quantite,
				prixColis: data.prix[l.produit_id]?.prix_colis_centimes ?? null,
				refusee: refusees.has(l.produit_id)
			}))
		)
	);
	/** « 12,00 € le colis (1,20 € le kg) », ou « prix pas encore fixé ». */
	const prixDe = (id: string) => {
		const p = data.prix[id];
		if (!p || p.prix_colis_centimes === null) return 'prix pas encore fixé';
		return p.unite === 'colis'
			? `${formaterEuros(p.prix_colis_centimes)} le colis`
			: `${formaterEuros(p.prix_colis_centimes)} le colis (${phrasePrix(p.centimes, p.unite)})`;
	};
	const texteMontant = (m: { centimes: number; incomplet: boolean }) =>
		m.centimes === 0 && m.incomplet
			? ''
			: `${m.incomplet ? 'au moins ' : ''}${formaterEuros(m.centimes)} HT, commission incluse`;
	const entiers = $derived(
		lignes.every((l) => l.quantite.trim() === '' || /^\d{1,4}$/.test(l.quantite.trim()))
	);

	const normaliser = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
	const trouves = $derived(
		recherche.trim().length < 3
			? []
			: data.produits
					.filter(
						(p) =>
							normaliser(p.libelle).includes(normaliser(recherche.trim())) &&
							!lignes.some((l) => l.produit_id === p.id)
					)
					.slice(0, 12)
	);
	function ajouter(p: { id: string; libelle: string }) {
		lignes.push({ produit_id: p.id, produit: p.libelle, quantite: '' });
		recherche = '';
	}

	const ETATS_DEMANDE: Record<string, string> = {
		en_attente: 'en attente de la coordination',
		validee: 'validée',
		renvoyee: 'refusée',
		a_refaire: 'à refaire : l’offre a changé entre-temps'
	};
	const nomDeLaLigne = (id: string) =>
		data.offre?.lignes.find((l) => l.id === id)?.produit ?? 'produit retiré';

	const aConfirmer = $derived(form && 'aConfirmer' in form ? form.aConfirmer : null);
	const envoyee = $derived(data.offre && data.offre.etat !== 'brouillon');
	const vide = $derived(!data.offre || data.offre.lignes.length === 0);
</script>

<svelte:head>
	<title>Mon offre · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/offres')}>← Mes offres</a></p>
<h1>Offre du {jourLong(data.rappel.jour_plateforme)}</h1>
<p class="sous-titre">
	{data.rappel.debouche} · tournée {data.rappel.tournee} · ferme {data.ferme.nom_court}
</p>

<section class="bloc rappel" aria-label="Rappel du calendrier">
	<p>
		<strong>Heure limite :</strong>
		{instantCourt(data.rappel.limite_offres)}
	</p>
	<p><strong>Bon de commande :</strong> {instantCourt(data.rappel.bon_commande)}</p>
	<p>
		<strong>Votre livraison :</strong>
		{#if data.rappel.livraison_ferme}
			{jourLong(data.rappel.livraison_ferme.jour)}, de {heure(data.rappel.livraison_ferme.debut)} à
			{heure(data.rappel.livraison_ferme.fin)}, {data.rappel.livraison_ferme.site}
		{:else}
			jour et heures non réglés pour votre secteur : demandez à la coordination
		{/if}
	</p>
	<p class="discret">Clients livrés {jourLong(data.rappel.livraison_clients)}.</p>
</section>

{#if data.fait === 'envoyee'}
	<p class="succes" role="status">
		Offre envoyée. Vous pouvez encore la changer jusqu’à l’heure limite.
	</p>
{:else if data.fait === 'enregistree'}
	<p class="succes" role="status">
		{envoyee
			? 'Nouvelle version envoyée : la coordination la validera de nouveau.'
			: 'Brouillon enregistré. Pensez à l’envoyer avant l’heure limite.'}
	</p>
{/if}
{#if form && 'demande' in form}
	<p class="succes" role="status">
		Demande envoyée à la coordination. {form.demande}.
	</p>
{/if}
{#if form && 'repris' in form}
	<p class="succes" role="status">
		Votre dernière offre est reprise en brouillon : revoyez les quantités, puis envoyez.
		{#if form.omis?.length}Plus proposé : {form.omis.join(' ; ')}.{/if}
	</p>
{/if}
{#if form && 'erreur' in form && form.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

{#if data.offre}
	<p class="etat etat-{data.offre.etat}">
		État : <strong>{ETATS_OFFRE[data.offre.etat]}</strong>
	</p>
{/if}

{#if !data.modifiable}
	<section class="bloc">
		<p class="note">{phrase(data.raison ?? '')}</p>
		{#if data.offre}
			<ul class="lecture">
				{#each data.offre.lignes as l (l.id)}
					<li class:refusee={l.refusee}>
						<span>{l.produit}<br /><span class="prix">{prixDe(l.produit_id)}</span></span>
						<strong>{colis(l.quantite)}</strong>
						{#if l.refusee}<span class="motif">Refusée : {l.refus_motif}</span>{/if}
					</li>
				{/each}
			</ul>
			<p>
				Total : {colis(data.offre.totaux.colis)} · {data.offre.totaux.kg.toLocaleString('fr-FR')} kg ·
				{caisses(data.offre.totaux.caisses, data.offre.totaux.caissesAPreciser)}{texteMontant(
					data.offre.montant
				)
					? ` · ${texteMontant(data.offre.montant)}`
					: ''}
			</p>
			<p class="discret">Prix : {LIBELLE_PRIX}, pour information.</p>
			{#if data.offre.mot}<p>Votre mot : « {data.offre.mot} »</p>{/if}
		{/if}
	</section>

	{#if data.changement_possible && data.offre}
		<form method="POST" action="?/changer" class="bloc changer">
			<h2>Changer ma disponibilité</h2>
			<p class="discret">
				Une récolte change après l’heure limite ? Votre demande part à la coordination, qui la
				valide ou la refuse. Votre offre ne change qu’une fois la demande validée.
			</p>
			<input type="hidden" name="cle" value={data.cle} />
			<label for="ch-produit" class="titre-champ">Produit</label>
			<select id="ch-produit" name="produit" required>
				{#each data.offre.lignes.filter((l) => !l.refusee) as l (l.id)}
					<option value={l.produit_id}>{l.produit} ({colis(l.quantite)})</option>
				{/each}
			</select>
			<label for="ch-quantite" class="titre-champ">Nouvelle quantité, en colis</label>
			<input
				id="ch-quantite"
				name="quantite"
				class="quantite"
				inputmode="numeric"
				autocomplete="off"
				required
				placeholder="0"
			/>
			<p class="discret">0 si vous ne livrez plus ce produit.</p>
			<label for="ch-motif" class="titre-champ">Motif</label>
			<select id="ch-motif" name="motif" required>
				<option value="" disabled selected>Choisissez le motif</option>
				{#each MOTIFS_CHANGEMENT as m (m)}<option value={m}>{phrase(m)}</option>{/each}
			</select>
			<label for="ch-commentaire" class="titre-champ">
				Précision <span>(facultatif)</span>
			</label>
			<textarea id="ch-commentaire" name="commentaire" rows="2" maxlength="500"></textarea>
			<button type="submit">Envoyer la demande</button>
		</form>
	{/if}

	{#if data.changements.length}
		<section class="bloc">
			<h2>Mes demandes de changement</h2>
			<ul class="demandes">
				{#each data.changements as c (c.requete_id)}
					<li>
						<strong>{nomDeLaLigne(c.ligne_offre_id)}</strong> : {c.avant ?? '?'} → {c.demandee ?? 0}
						colis · <span class="etat-demande">{ETATS_DEMANDE[c.etat] ?? c.etat}</span>
						{#if c.commentaire_controle}<br /><span class="discret">
								Coordination : {c.commentaire_controle}
							</span>{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{:else}
	{#if vide && lignes.every((l) => !l.quantite)}
		<form method="POST" action="?/reprendre" class="bloc reprendre">
			<input type="hidden" name="cle" value={data.cle} />
			<p>Gagnez du temps : reprenez les produits et les quantités de votre dernière offre.</p>
			<button type="submit">Reprendre ma dernière offre</button>
		</form>
	{/if}

	<form method="POST" action="?/envoyer" class="bloc saisie">
		<input type="hidden" name="cle" value={data.cle} />
		<input type="hidden" name="version" value={data.offre?.version ?? 0} />
		<input type="hidden" name="lignes" value={JSON.stringify(aEnvoyer)} />

		{#if aConfirmer}
			<div class="confirmer" role="alert">
				<p><strong>Quantité inhabituelle : est-ce bien ce que vous voulez offrir ?</strong></p>
				<ul>
					{#each aConfirmer as c (c.produit_id)}<li>{c.message}</li>{/each}
				</ul>
				<p>Corrigez la quantité, ou confirmez.</p>
				<button
					type="submit"
					name="confirmer"
					value="oui"
					formaction={form && 'envoyer' in form && form.envoyer ? '?/envoyer' : '?/enregistrer'}
				>
					Oui, je confirme
				</button>
			</div>
		{/if}

		<p class="discret">
			Quantités en colis entiers. Laissez vide ce que vous n’offrez pas. Prix : {LIBELLE_PRIX},
			décidé par le groupe prix, pour information.
		</p>
		{#if lignes.length === 0}
			<p>Aucun produit pour l’instant : ajoutez-en un ci-dessous.</p>
		{/if}
		<ul class="lignes">
			{#each lignes as l, i (l.produit_id)}
				{@const p = produitsParId.get(l.produit_id)}
				<li class:refusee={refusees.has(l.produit_id)}>
					<label for="q-{i}" class="produit">
						{l.produit}
						{#if p?.etiquette}<span class="caisse">{p.etiquette}</span>{/if}
						<span class="prix">{prixDe(l.produit_id)}</span>
					</label>
					<input
						id="q-{i}"
						class="quantite"
						type="text"
						inputmode="numeric"
						autocomplete="off"
						placeholder="0"
						bind:value={l.quantite}
						aria-label="Colis de {l.produit}"
					/>
					{#if refusees.has(l.produit_id)}
						<span class="motif">Refusée par la coordination : {refusees.get(l.produit_id)}</span>
					{/if}
				</li>
			{/each}
		</ul>
		{#if !entiers}
			<p class="erreur" role="alert">Une quantité est un nombre entier de colis (de 0 à 9 999).</p>
		{/if}

		<label for="recherche" class="titre-champ">Ajouter un produit</label>
		<input
			id="recherche"
			type="search"
			autocomplete="off"
			placeholder="Tapez 3 lettres, par exemple « car »"
			bind:value={recherche}
		/>
		{#if trouves.length}
			<ul class="trouves">
				{#each trouves as p (p.id)}
					<li>
						<button type="button" class="secondaire" onclick={() => ajouter(p)}>
							+ {p.libelle}
						</button>
					</li>
				{/each}
			</ul>
		{:else if recherche.trim().length >= 3}
			<p class="discret">Aucun produit trouvé pour ce débouché.</p>
		{/if}

		<label for="mot" class="titre-champ">
			Un mot pour la coordination <span>(facultatif)</span>
		</label>
		<textarea
			id="mot"
			name="mot"
			rows="2"
			maxlength="500"
			placeholder="Par exemple : livraison vers 15 h ; pensez à ma commande de stock"
			bind:value={mot}></textarea>

		<div class="total">
			<p>
				<strong>{colis(totaux.colis)}</strong>
				· {totaux.kg.toLocaleString('fr-FR')} kg{totaux.poidsIncomplet ? ' au moins' : ''}
				· {caisses(totaux.caisses, totaux.caissesAPreciser)}
				{#if texteMontant(montant)}<br />{texteMontant(montant)}{/if}
			</p>
			<div class="boutons">
				<button type="submit" disabled={!entiers || aEnvoyer.length === 0}>
					{envoyee ? 'Envoyer la nouvelle version' : 'Envoyer mon offre'}
				</button>
				{#if !envoyee}
					<button type="submit" class="secondaire" formaction="?/enregistrer" disabled={!entiers}>
						Enregistrer le brouillon
					</button>
				{/if}
			</div>
		</div>
	</form>
{/if}

<style>
	.changer {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.changer h2 {
		margin: 0;
		font-size: 1.15rem;
	}
	.changer select,
	.changer textarea {
		width: 100%;
		min-height: 48px;
		box-sizing: border-box;
	}
	.changer .quantite {
		max-width: 10rem;
	}
	.changer button {
		align-self: flex-start;
		margin-top: 0.5rem;
	}
	.demandes {
		margin: 0;
		padding-left: 1.2rem;
	}
	.demandes li {
		margin: 0.4rem 0;
	}
	.sous-titre {
		margin-top: -0.5rem;
		color: #444;
	}
	.rappel p {
		margin: 0.3rem 0;
	}
	.discret {
		color: #555;
		font-size: 0.95rem;
	}
	.etat {
		font-size: 1.05rem;
	}
	.etat-envoyee strong {
		color: #8a5a00;
	}
	.etat-validee strong {
		color: var(--vert);
	}
	.note {
		background: #fff6e0;
		padding: 0.6rem 0.8rem;
		border-radius: 4px;
	}
	.lignes,
	.lecture,
	.trouves {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.lignes li {
		display: grid;
		grid-template-columns: 1fr 6rem;
		align-items: center;
		gap: 0.25rem 0.75rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid #eee;
	}
	.produit {
		font-weight: 500;
	}
	.caisse {
		display: inline-block;
		margin-left: 0.4rem;
		padding: 0 0.35rem;
		border: 1px solid #999;
		border-radius: 3px;
		font-size: 0.85rem;
		font-weight: 600;
	}
	.quantite {
		width: 100%;
		box-sizing: border-box;
		text-align: right;
		min-height: 44px;
	}
	.refusee {
		opacity: 0.85;
	}
	.motif {
		grid-column: 1 / -1;
		color: #a12b1f;
		font-size: 0.95rem;
	}
	.lecture li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 0.4rem 0;
		border-bottom: 1px solid #eee;
	}
	.titre-champ {
		display: block;
		margin: 1.25rem 0 0.35rem;
		font-weight: 600;
	}
	.titre-champ span {
		font-weight: 400;
		color: #555;
	}
	#recherche,
	textarea {
		width: 100%;
		min-height: 48px;
		box-sizing: border-box;
		padding: 0.6rem 0.7rem;
		border: 1px solid #c9c9c9;
		border-radius: 4px;
		font-family: inherit;
	}
	.trouves {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-top: 0.5rem;
	}
	.trouves button {
		width: 100%;
		text-align: left;
	}
	.prix {
		display: block;
		color: #555;
		font-size: 0.95rem;
		font-weight: 400;
	}
	.total {
		margin-top: 1.25rem;
		padding-top: 0.75rem;
		border-top: 2px solid var(--vert-clair);
	}
	.boutons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.confirmer {
		background: #fff6e0;
		border: 1px solid #e0b84d;
		border-radius: 4px;
		padding: 0.75rem 1rem;
		margin-bottom: 1rem;
	}
	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	@media (max-width: 480px) {
		.boutons button {
			width: 100%;
		}
	}
</style>
