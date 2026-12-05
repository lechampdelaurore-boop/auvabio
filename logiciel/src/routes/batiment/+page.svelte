<script lang="ts">
	// Relevé du bâtiment sur téléphone, avec ou sans réseau (E-30, CTRL-08 ; D-063).
	// La page n'a besoin d'aucune donnée du serveur pour s'ouvrir : tout passe par l'API, et une copie du stock
	// attendu reste sur le téléphone pour la chambre froide.
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { appeler, lire } from '#lib/batiment/api.js';
	import { enAttenteDepuisTrop, envoyerFile } from '#lib/batiment/envoi.js';
	import {
		demanderMemoirePersistante,
		ecrireInstantane,
		fileDuTelephone,
		lireInstantane
	} from '#lib/batiment/memoire.js';
	import { reduirePhoto } from '#lib/batiment/photo.js';
	import type {
		Instantane,
		LigneEnAttente,
		PhotoEnAttente,
		ReleveEnAttente
	} from '#lib/batiment/types.js';

	let instantane = $state<Instantane | null>(null);
	let file = $state<ReleveEnAttente[]>([]);
	let zoneId = $state('');
	let comptes = $state<
		Record<string, { quantite: string; nonTrouve: boolean; photos: PhotoEnAttente[] }>
	>({});
	let nonPrevus = $state<LigneEnAttente[]>([]);
	let nouveau = $state({
		produitId: '',
		fermeId: '',
		quantite: '',
		photos: [] as PhotoEnAttente[]
	});
	let message = $state('');
	let erreur = $state('');
	let etat = $state<'inconnu' | 'en_ligne' | 'hors_ligne' | 'non_connecte'>('inconnu');
	let envoiEnCours = false;
	let maintenant = $state(new Date());

	const lotsDeLaZone = $derived(
		(instantane?.lots ?? [])
			.filter((l) => l.zone_id === zoneId)
			.sort((a, b) => a.numero.localeCompare(b.numero))
	);
	const photosEnAttente = $derived(
		file.reduce((n, r) => n + r.lignes.reduce((m, l) => m + l.photos.length, 0), 0)
	);
	const tropVieux = $derived(enAttenteDepuisTrop(file, maintenant));
	const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
	const heure = (iso: string) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			dateStyle: 'short',
			timeStyle: 'short'
		});

	async function relireFile() {
		file = (await fileDuTelephone.lister()).sort((a, b) => a.saisie_le.localeCompare(b.saisie_le));
	}

	/** Copie du stock attendu, à prendre avant d'entrer en chambre froide. */
	async function chargerStockAttendu() {
		const [zones, lots, produits, fermes] = await Promise.all([
			lire<{ id: string; nom: string; actif: boolean }[]>('zones.lister'),
			lire<
				{ id: string; numero: string; produit: string; ferme: string; zone_id: string | null }[]
			>('stock.lots.lister', { masquer_vides: true }),
			lire<{ id: string; libelle: string }[]>('produits.lister'),
			lire<{ id: string; nom_court: string; etat: string }[]>('fermes.lister')
		]);
		if ([zones, lots, produits, fermes].some((x) => x === null)) {
			etat = 'hors_ligne';
			return;
		}
		if ([zones, lots, produits, fermes].some((x) => !Array.isArray(x))) {
			etat = (zones as { statut?: number }).statut === 401 ? 'non_connecte' : etat;
			return;
		}
		const copie: Instantane = {
			charge_le: new Date().toISOString(),
			zones: (zones as { id: string; nom: string }[]).map((z) => ({ id: z.id, nom: z.nom })),
			lots: (lots as Instantane['lots']).map((l) => ({
				id: l.id,
				numero: l.numero,
				produit: l.produit,
				ferme: l.ferme,
				zone_id: l.zone_id
			})),
			produits: (produits as { id: string; libelle: string }[]).map((p) => ({
				id: p.id,
				nom: p.libelle
			})),
			fermes: (fermes as { id: string; nom_court: string; etat: string }[])
				.filter((f) => f.etat !== 'sortie')
				.map((f) => ({ id: f.id, nom: f.nom_court }))
		};
		await ecrireInstantane(copie);
		instantane = copie;
		etat = 'en_ligne';
		if (!zoneId && copie.zones.length) zoneId = copie.zones[0].id;
	}

	async function envoyer() {
		if (envoiEnCours) return;
		envoiEnCours = true;
		try {
			const bilan = await envoyerFile(fileDuTelephone, appeler);
			etat = bilan.arret ?? 'en_ligne';
			if (bilan.envoyes)
				message = `${pluriel(bilan.envoyes, 'relevé')} envoyé${bilan.envoyes > 1 ? 's' : ''} en contrôle.`;
		} finally {
			envoiEnCours = false;
			await relireFile();
		}
	}

	async function ajouterPhoto(evenement: Event, ajout: (p: PhotoEnAttente) => void) {
		const champ = evenement.currentTarget as HTMLInputElement;
		const fichier = champ.files?.[0];
		champ.value = '';
		if (!fichier) return;
		try {
			ajout({
				cle: `photo-${crypto.randomUUID()}`,
				contenu: await reduirePhoto(fichier),
				prise_le: new Date().toISOString()
			});
		} catch (e) {
			erreur = e instanceof Error ? e.message : 'photo illisible';
		}
	}

	// Une case de saisie par lot de la zone (créée hors du rendu : l'affichage ne modifie rien).
	$effect.pre(() => {
		for (const l of lotsDeLaZone) comptes[l.id] ??= { quantite: '', nonTrouve: false, photos: [] };
	});

	function ajouterNonPrevu() {
		const produit = instantane?.produits.find((p) => p.id === nouveau.produitId);
		const quantite = Number(nouveau.quantite);
		if (!produit || !Number.isInteger(quantite) || quantite < 1) {
			erreur = 'Lot non prévu : choisissez le produit et un nombre de colis.';
			return;
		}
		const ferme = instantane?.fermes.find((f) => f.id === nouveau.fermeId);
		nonPrevus.push({
			cible: `nouveau:${produit.id}${ferme ? `:${ferme.id}` : ''}`,
			libelle: `Lot non prévu · ${produit.nom} · ${ferme?.nom ?? 'ferme à identifier'}`,
			quantite,
			photos: nouveau.photos
		});
		nouveau = { produitId: '', fermeId: '', quantite: '', photos: [] };
		erreur = '';
	}

	async function enregistrer() {
		erreur = '';
		const lignes: LigneEnAttente[] = [];
		for (const l of lotsDeLaZone) {
			const c = comptes[l.id];
			if (!c) continue;
			if (c.nonTrouve) {
				lignes.push({ cible: l.numero, libelle: l.numero, non_trouve: true, photos: c.photos });
			} else if (c.quantite !== '') {
				const quantite = Number(c.quantite);
				if (!Number.isInteger(quantite) || quantite < 0) {
					erreur = `${l.numero} : un nombre entier de colis est attendu.`;
					return;
				}
				lignes.push({ cible: l.numero, libelle: l.numero, quantite, photos: c.photos });
			}
		}
		lignes.push(...nonPrevus);
		if (lignes.length === 0) {
			erreur = 'Rien à enregistrer : comptez au moins un lot.';
			return;
		}
		const zone = instantane?.zones.find((z) => z.id === zoneId);
		await fileDuTelephone.ajouter({
			cle: `tel-${crypto.randomUUID()}`,
			zone_id: zoneId,
			zone: zone?.nom ?? '',
			saisie_le: new Date().toISOString(),
			lignes: $state.snapshot(lignes),
			essais: 0,
			dernier_essai: null,
			erreur: null
		});
		comptes = {};
		nonPrevus = [];
		message = 'Relevé gardé sur le téléphone.';
		await relireFile();
		void envoyer();
	}

	async function supprimer(releve: ReleveEnAttente) {
		if (
			!confirm(
				`Supprimer pour de bon le relevé du ${heure(releve.saisie_le)} ? Il ne sera jamais envoyé.`
			)
		)
			return;
		await fileDuTelephone.retirer(releve.cle);
		await relireFile();
	}

	async function reessayer(releve: ReleveEnAttente) {
		await fileDuTelephone.mettreAJour({ ...releve, erreur: null });
		await relireFile();
		await envoyer();
	}

	onMount(() => {
		void (async () => {
			await demanderMemoirePersistante();
			instantane = (await lireInstantane()) ?? null;
			if (instantane && !zoneId && instantane.zones.length) zoneId = instantane.zones[0].id;
			await relireFile();
			await chargerStockAttendu();
			await envoyer();
		})();
		const auRetour = () => void envoyer();
		window.addEventListener('online', auRetour);
		const minuterie = setInterval(() => {
			maintenant = new Date();
			if (file.length) void envoyer();
		}, 30_000);
		return () => {
			window.removeEventListener('online', auRetour);
			clearInterval(minuterie);
		};
	});
</script>

<svelte:head>
	<title>Relevé du bâtiment · Le Cageot</title>
	<link rel="manifest" href="/manifest.webmanifest" />
	<meta name="theme-color" content="#0b694d" />
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Relevé du bâtiment</h1>

<p class="compteur" class:attente={file.length > 0} role="status" aria-live="polite">
	{#if file.length}
		{pluriel(file.length, 'relevé')} et {pluriel(photosEnAttente, 'photo')} en attente d’envoi
	{:else}
		Tout est envoyé
	{/if}
	· {etat === 'hors_ligne'
		? 'pas de réseau'
		: etat === 'non_connecte'
			? 'à reconnecter'
			: 'en ligne'}
</p>
{#if tropVieux}
	<p class="erreur" role="alert">
		Un relevé attend depuis plus de 24 h. Approchez-vous du réseau ; rien n’est perdu.
	</p>
{/if}
{#if etat === 'non_connecte'}
	<p class="erreur" role="alert">
		Votre connexion a expiré : <a href={resolve('/connexion')}>reconnectez-vous</a>. Rien n’est
		perdu.
	</p>
{/if}
{#if message}<p class="succes">{message}</p>{/if}
{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}

{#each file.filter((r) => r.erreur) as r (r.cle)}
	<section class="bloc refus" aria-label="Relevé refusé">
		<p>
			Relevé du {heure(r.saisie_le)} ({r.zone}) refusé : <strong>{r.erreur}</strong>
		</p>
		<button type="button" class="secondaire petit" onclick={() => reessayer(r)}>Réessayer</button>
		<button type="button" class="secondaire petit" onclick={() => supprimer(r)}>
			Supprimer ce relevé
		</button>
	</section>
{/each}

{#if instantane}
	<p class="discret">
		Stock attendu copié le {heure(instantane.charge_le)}.
		<button type="button" class="secondaire petit" onclick={chargerStockAttendu}>Recopier</button>
		{#if file.length}
			<button type="button" class="secondaire petit" onclick={envoyer}>Envoyer maintenant</button>
		{/if}
	</p>
	<label>
		Zone
		<select bind:value={zoneId}>
			{#each instantane.zones as z (z.id)}<option value={z.id}>{z.nom}</option>{/each}
		</select>
	</label>

	<ul class="lots">
		{#each lotsDeLaZone as l (l.id)}
			{@const c = comptes[l.id]}
			{#if c}<li class="bloc">
					<p><strong>{l.numero}</strong> · {l.produit} · {l.ferme}</p>
					<div class="saisie">
						<input
							type="number"
							inputmode="numeric"
							min="0"
							step="1"
							bind:value={c.quantite}
							disabled={c.nonTrouve}
							aria-label={`Colis comptés, lot ${l.numero}`}
						/>
						<label class="case">
							<input type="checkbox" bind:checked={c.nonTrouve} />
							Non trouvé
						</label>
						<label class="bouton secondaire petit">
							Photo{c.photos.length ? ` (${c.photos.length})` : ''}
							<input
								type="file"
								accept="image/*"
								capture="environment"
								class="invisible"
								aria-label={`Photo du lot ${l.numero}`}
								onchange={(e) => ajouterPhoto(e, (p) => c.photos.push(p))}
							/>
						</label>
					</div>
				</li>{/if}
		{:else}
			<li class="bloc">Aucun lot attendu dans cette zone.</li>
		{/each}
	</ul>

	<section class="bloc" aria-label="Lot non prévu">
		<h2>Lot non prévu</h2>
		{#each nonPrevus as n, i (i)}
			<p>
				{n.libelle} : {n.quantite} colis{n.photos.length
					? `, ${pluriel(n.photos.length, 'photo')}`
					: ''}
			</p>
		{/each}
		<label>
			Produit
			<select bind:value={nouveau.produitId}>
				<option value="">choisir</option>
				{#each instantane.produits as p (p.id)}<option value={p.id}>{p.nom}</option>{/each}
			</select>
		</label>
		<label>
			Ferme
			<select bind:value={nouveau.fermeId}>
				<option value="">à identifier</option>
				{#each instantane.fermes as f (f.id)}<option value={f.id}>{f.nom}</option>{/each}
			</select>
		</label>
		<label>
			Colis
			<input type="number" inputmode="numeric" min="1" step="1" bind:value={nouveau.quantite} />
		</label>
		<label class="bouton secondaire petit">
			Photo{nouveau.photos.length ? ` (${nouveau.photos.length})` : ''}
			<input
				type="file"
				accept="image/*"
				capture="environment"
				class="invisible"
				aria-label="Photo du lot non prévu"
				onchange={(e) => ajouterPhoto(e, (p) => nouveau.photos.push(p))}
			/>
		</label>
		<button type="button" class="secondaire" onclick={ajouterNonPrevu}>
			Ajouter ce lot non prévu
		</button>
	</section>

	<button type="button" class="grand" onclick={enregistrer}>Enregistrer le relevé</button>
{:else if etat === 'hors_ligne'}
	<p class="bloc">
		Pas de réseau, et aucune copie du stock attendu sur ce téléphone : ouvrez cette page une
		première fois avec du réseau, avant d’entrer en chambre froide.
	</p>
{:else if etat !== 'non_connecte'}
	<p class="bloc">Chargement du stock attendu…</p>
{/if}

<style>
	.compteur {
		position: sticky;
		top: 0;
		z-index: 1;
		padding: 0.6rem 0.8rem;
		background: #e7f1ee;
		color: #0b694d;
		font-weight: 600;
		border-radius: 4px;
	}
	.compteur.attente {
		background: #fff1dc;
		color: #8a4b00;
	}
	.discret {
		color: #555;
		font-size: 0.9rem;
	}
	.lots {
		list-style: none;
		padding: 0;
	}
	.saisie {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
	}
	.saisie input[type='number'] {
		width: 6rem;
		font-size: 1.2rem;
	}
	.case {
		display: flex;
		gap: 0.3rem;
		align-items: center;
	}
	.grand {
		width: 100%;
		font-size: 1.1rem;
		padding: 0.9rem;
		margin: 1rem 0 3rem;
	}
	.petit {
		min-height: 0;
		padding: 0.3rem 0.6rem;
		font-size: 0.9rem;
	}
	.refus {
		border-left: 4px solid #a12b1f;
	}
	.invisible {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
