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
	import { trouverLot, JOURS_RELEVES_MONTRES } from '#lib/metier/releve.js';
	import { NOMS_JOURS } from '#lib/metier/jours.js';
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

	// Lot 9 (D-125) : jours de relevé, relevés envoyés, lot cherché par le code-barres ou le numéro.
	interface Calendrier {
		jour: string;
		jour_de_releve: boolean;
		prochain_jour: string | null;
		jours: number[];
		zones: {
			zone_id: string;
			zone: string;
			a_relever_aujourdhui: boolean;
			relevee_aujourdhui: boolean;
		}[];
	}
	interface ReleveEnvoye {
		id: string;
		type: string;
		etat: string;
		zone_id: string | null;
		saisie_le: string;
		lignes: { cible: string; libelle: string; etat: string; commentaire_controle: string | null }[];
	}
	let calendrier = $state<Calendrier | null>(null);
	let envoyes = $state<ReleveEnvoye[]>([]);
	let recherche = $state('');
	let trouve = $state('');
	let enVue = $state('');
	let scanner = $state<{ flux: MediaStream; arret: boolean } | null>(null);
	let video = $state<HTMLVideoElement | null>(null);
	let produitCherche = $state('');
	const peutScanner =
		typeof window !== 'undefined' &&
		'BarcodeDetector' in window &&
		!!navigator.mediaDevices?.getUserMedia;

	const lotsDeLaZone = $derived(
		(instantane?.lots ?? [])
			.filter((l) => l.zone_id === zoneId)
			.sort((a, b) => a.numero.localeCompare(b.numero))
	);
	const comptesFaits = $derived(
		lotsDeLaZone.filter((l) => {
			const c = comptes[l.id];
			return c && (c.nonTrouve || c.quantite !== '');
		}).length
	);
	const produitsTrouves = $derived.by(() => {
		const q = normaliser(produitCherche);
		if (q.length < 3 || !instantane) return [];
		return instantane.produits.filter((p) => normaliser(p.nom).includes(q)).slice(0, 20);
	});
	const ETATS_RELEVE: Record<string, string> = {
		envoyee: 'en contrôle',
		validee: 'validé',
		validee_en_partie: 'validé en partie',
		renvoyee: 'renvoyé',
		annulee: 'annulé',
		brouillon: 'brouillon'
	};
	const nomDeZone = (id: string | null) => instantane?.zones.find((z) => z.id === id)?.nom ?? '';
	const jourCourt = (jour: string) =>
		`${NOMS_JOURS[(new Date(`${jour}T12:00:00Z`).getUTCDay() + 6) % 7]} ${Number(jour.slice(8, 10))}/${Number(jour.slice(5, 7))}`;
	const phraseJours = (jours: number[]) => {
		const noms = jours.map((j) => NOMS_JOURS[j - 1]);
		return noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : (noms[0] ?? '');
	};
	const photosEnAttente = $derived(
		file.reduce((n, r) => n + r.lignes.reduce((m, l) => m + l.photos.length, 0), 0)
	);
	const tropVieux = $derived(enAttenteDepuisTrop(file, maintenant));
	function normaliser(t: string) {
		return t
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim();
	}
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
			lire<{ id: string; nom: string; actif: boolean; ordre_releve: number }[]>('zones.lister'),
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
			zones: (zones as { id: string; nom: string; actif: boolean; ordre_releve: number }[])
				.filter((z) => z.actif)
				.sort((a, b) => a.ordre_releve - b.ordre_releve || a.nom.localeCompare(b.nom, 'fr'))
				.map((z) => ({ id: z.id, nom: z.nom })),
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
		await lireCalendrierEtEnvoyes();
	}

	/** Jours de relevé et relevés envoyés : seulement avec du réseau, rien n'en dépend pour compter. */
	async function lireCalendrierEtEnvoyes() {
		const [c, miennes] = await Promise.all([
			lire<Calendrier>('stock.releves.calendrier'),
			lire<ReleveEnvoye[]>('requetes.lister_miennes')
		]);
		if (c && 'jour' in c) {
			calendrier = c;
			const aFaire = c.zones.find((z) => z.a_relever_aujourdhui);
			if (aFaire && !file.some((r) => r.zone_id === aFaire.zone_id)) zoneId = aFaire.zone_id;
		}
		if (Array.isArray(miennes)) {
			const depuis = Date.now() - JOURS_RELEVES_MONTRES * 86_400_000;
			envoyes = miennes.filter(
				(q) =>
					q.type === 'releve_stock' &&
					q.etat !== 'brouillon' &&
					new Date(q.saisie_le).getTime() >= depuis
			);
		}
	}

	// ——— Compter (INV-08) ———
	function changer(id: string, pas: number) {
		const c = comptes[id];
		if (!c || c.nonTrouve) return;
		const n = c.quantite === '' ? 0 : Number(c.quantite);
		c.quantite = String(Math.max(0, (Number.isFinite(n) ? n : 0) + pas));
	}

	// ——— Trouver un lot (INV-07) ———
	function allerAuLot(saisie: string) {
		const r = trouverLot(saisie, zoneId, instantane?.lots ?? []);
		if (r.cas === 'zone') {
			trouve = '';
			enVue = r.lot.id;
			recherche = '';
			requestAnimationFrame(() => {
				const champ = document.getElementById(`compte-${r.lot.id}`);
				champ?.scrollIntoView({ block: 'center' });
				champ?.focus();
			});
		} else if (r.cas === 'autre_zone')
			trouve = `${r.lot.numero} est attendu en ${nomDeZone(r.lot.zone_id)}.`;
		else if (r.cas === 'plusieurs')
			trouve = `Plusieurs lots finissent par ${r.saisie} : tapez plus de chiffres.`;
		else
			trouve = `Aucun lot en stock ne porte ce numéro (${r.cas === 'vide' ? r.numero : r.saisie}) : s’il est là, ajoutez-le comme lot non prévu.`;
	}

	async function ouvrirScanner() {
		trouve = '';
		try {
			const flux = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: 'environment' }
			});
			scanner = { flux, arret: false };
			const Detecteur = (
				window as unknown as {
					BarcodeDetector: new () => {
						detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
					};
				}
			).BarcodeDetector;
			const detecteur = new Detecteur();
			const lireEnBoucle = async () => {
				if (!video || !scanner) return;
				video.srcObject = flux;
				await video.play().catch(() => {});
				const etat = scanner;
				while (!etat.arret) {
					const codes = await detecteur.detect(video).catch(() => []);
					if (codes.length) {
						fermerScanner();
						allerAuLot(codes[0].rawValue);
						return;
					}
					await new Promise((r) => setTimeout(r, 250));
				}
			};
			requestAnimationFrame(() => void lireEnBoucle());
		} catch {
			scanner = null;
			trouve = 'L’appareil photo n’est pas disponible : tapez le numéro du lot.';
		}
	}
	function fermerScanner() {
		if (!scanner) return;
		scanner.arret = true;
		for (const piste of scanner.flux.getTracks()) piste.stop();
		scanner = null;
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
		produitCherche = '';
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
		trouve = '';
		recherche = '';
		message = 'Relevé gardé sur le téléphone.';
		await relireFile();
		await envoyer();
		await lireCalendrierEtEnvoyes();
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
			fermerScanner();
			window.removeEventListener('online', auRetour);
			clearInterval(minuterie);
		};
	});
</script>

<svelte:head>
	<title>Relever le stock · Le Cageot</title>
	<link rel="manifest" href="/manifest.webmanifest" />
	<meta name="theme-color" content="#0b694d" />
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Relever le stock</h1>

{#if calendrier}
	<p class="bloc rappel" class:a-faire={calendrier.zones.some((z) => z.a_relever_aujourdhui)}>
		Relevé du stock : le <b>{phraseJours(calendrier.jours)}</b>.
		{#if calendrier.jour_de_releve}
			{@const aFaire = calendrier.zones.filter((z) => z.a_relever_aujourdhui)}
			{#if aFaire.length}
				Aujourd’hui : <b>{aFaire.map((z) => z.zone).join(', ')}</b> à relever.
			{:else}
				Aujourd’hui : tout est relevé.
			{/if}
		{:else if calendrier.prochain_jour}
			Prochain relevé : {jourCourt(calendrier.prochain_jour)}.
		{/if}
		La coordination contrôle dans la journée.
	</p>
{/if}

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
		<button type="button" class="secondaire" onclick={() => reessayer(r)}>Réessayer</button>
		<button type="button" class="secondaire" onclick={() => supprimer(r)}>
			Supprimer ce relevé
		</button>
	</section>
{/each}

{#if instantane}
	<div class="zones" role="group" aria-label="Zone">
		{#each instantane.zones as z (z.id)}
			{@const aFaire = calendrier?.zones.find((x) => x.zone_id === z.id)?.a_relever_aujourdhui}
			<button
				type="button"
				class="zone"
				aria-pressed={zoneId === z.id}
				onclick={() => {
					zoneId = z.id;
					trouve = '';
				}}
			>
				{z.nom}{#if aFaire}<span class="pastille" aria-label="à relever aujourd’hui"></span>{/if}
			</button>
		{/each}
	</div>

	<div class="trouver">
		<span><b>{comptesFaits} sur {lotsDeLaZone.length}</b> lots comptés</span>
		{#if peutScanner}
			<button type="button" class="secondaire" onclick={ouvrirScanner}>Scanner</button>
		{/if}
	</div>
	<form
		class="numero"
		onsubmit={(e) => {
			e.preventDefault();
			allerAuLot(recherche);
		}}
	>
		<label>
			Numéro du lot (ou ses derniers chiffres)
			<input type="text" inputmode="numeric" autocomplete="off" bind:value={recherche} />
		</label>
		<button type="submit" class="secondaire">Aller au lot</button>
	</form>
	{#if trouve}<p class="note" role="status">{trouve}</p>{/if}
	{#if scanner}
		<div class="scanner">
			<video bind:this={video} playsinline muted></video>
			<p>Visez le code-barres de l’étiquette du lot.</p>
			<button type="button" class="secondaire" onclick={fermerScanner}>Fermer</button>
		</div>
	{/if}

	<ul class="lots">
		{#each lotsDeLaZone as l (l.id)}
			{@const c = comptes[l.id]}
			{#if c}<li
					class="bloc lot"
					class:en-vue={enVue === l.id}
					class:fait={c.nonTrouve || c.quantite !== ''}
				>
					<p class="titre"><b>{l.produit}</b> <span class="numero-lot">{l.numero}</span></p>
					<p class="discret">{l.ferme}</p>
					{#if c.nonTrouve}
						<p class="ligne">
							<span class="non-trouve">Lot non trouvé</span>
							<button type="button" class="lien" onclick={() => (c.nonTrouve = false)}>
								Annuler
							</button>
						</p>
					{:else}
						<div class="ligne">
							<div class="pas">
								<button
									type="button"
									aria-label={`Moins, lot ${l.numero}`}
									onclick={() => changer(l.id, -1)}
								>
									−
								</button>
								<input
									id="compte-{l.id}"
									type="number"
									inputmode="numeric"
									min="0"
									step="1"
									placeholder="?"
									bind:value={c.quantite}
									aria-label={`Colis comptés, lot ${l.numero}`}
								/>
								<button
									type="button"
									aria-label={`Plus, lot ${l.numero}`}
									onclick={() => changer(l.id, 1)}
								>
									+
								</button>
							</div>
							<span>colis</span>
							<button
								type="button"
								class="lien"
								onclick={() => {
									c.nonTrouve = true;
									c.quantite = '';
								}}
							>
								Non trouvé
							</button>
						</div>
					{/if}
					<label class="bouton secondaire photo">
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
				</li>{/if}
		{:else}
			<li class="bloc">Aucun lot attendu dans cette zone.</li>
		{/each}
	</ul>

	<section class="bloc" aria-label="Lots non prévus">
		<h2>Lots non prévus</h2>
		<p class="discret">
			Du stock trouvé dans la zone mais absent de la liste (livraison non annoncée, par exemple). Il
			n’entre au stock qu’après la validation de la coordination.
		</p>
		{#each nonPrevus as n, i (i)}
			<p class="non-prevu">
				{n.libelle} : {n.quantite} colis{n.photos.length
					? `, ${pluriel(n.photos.length, 'photo')}`
					: ''}
				<button type="button" class="lien" onclick={() => nonPrevus.splice(i, 1)}>Retirer</button>
			</p>
		{/each}
		{#if nouveau.produitId}
			{@const choisi = instantane.produits.find((p) => p.id === nouveau.produitId)}
			<p>
				Produit : <b>{choisi?.nom}</b>
				<button type="button" class="lien" onclick={() => (nouveau.produitId = '')}>changer</button>
			</p>
		{:else}
			<label>
				Produit : tapez au moins trois lettres
				<input type="search" autocomplete="off" bind:value={produitCherche} />
			</label>
			{#if produitsTrouves.length}
				<ul class="choix">
					{#each produitsTrouves as p (p.id)}
						<li>
							<button type="button" class="secondaire" onclick={() => (nouveau.produitId = p.id)}>
								{p.nom}
							</button>
						</li>
					{/each}
				</ul>
			{:else if produitCherche.trim().length >= 3}
				<p class="discret">Aucun produit.</p>
			{/if}
		{/if}
		<label>
			Ferme (étiquette ou bon de livraison)
			<select bind:value={nouveau.fermeId}>
				<option value="">à identifier</option>
				{#each instantane.fermes as f (f.id)}<option value={f.id}>{f.nom}</option>{/each}
			</select>
		</label>
		<label>
			Nombre de colis
			<input type="number" inputmode="numeric" min="1" step="1" bind:value={nouveau.quantite} />
		</label>
		<label class="bouton secondaire photo">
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
		<button type="button" class="secondaire" onclick={ajouterNonPrevu}>Ajouter au relevé</button>
	</section>

	<button type="button" class="grand" onclick={enregistrer}>
		Envoyer en contrôle ({pluriel(comptesFaits, 'lot')}{nonPrevus.length
			? ` + ${nonPrevus.length} non prévu${nonPrevus.length > 1 ? 's' : ''}`
			: ''})
	</button>
	<p class="discret">
		Stock attendu copié le {heure(instantane.charge_le)}.
		<button type="button" class="lien" onclick={chargerStockAttendu}>Recopier</button>
		{#if file.length}
			<button type="button" class="lien" onclick={envoyer}>Envoyer maintenant</button>
		{/if}
	</p>
{:else if etat === 'hors_ligne'}
	<p class="bloc">
		Pas de réseau, et aucune copie du stock attendu sur ce téléphone : ouvrez cette page une
		première fois avec du réseau, avant d’entrer en chambre froide.
	</p>
{:else if etat !== 'non_connecte'}
	<p class="bloc">Chargement du stock attendu…</p>
{/if}

{#if envoyes.length}
	<section class="bloc" aria-label="Mes relevés envoyés">
		<h2>Mes relevés envoyés</h2>
		<ul class="envoyes">
			{#each envoyes as r (r.id)}
				{@const renvoyees = r.lignes.filter((x) => x.etat === 'renvoyee' || x.etat === 'a_refaire')}
				<li>
					<p>
						<b>{nomDeZone(r.zone_id) || 'Zone'}</b> · {heure(r.saisie_le)} · {pluriel(
							r.lignes.length,
							'ligne'
						)}
						<span class="etat etat-{r.etat}">{ETATS_RELEVE[r.etat] ?? r.etat}</span>
					</p>
					{#each renvoyees as x (x.cible)}
						<p class="discret">
							Ligne {x.libelle} renvoyée{x.commentaire_controle
								? ` : « ${x.commentaire_controle} »`
								: ''}
						</p>
					{/each}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.rappel {
		border-left: 6px solid #2e7d4f;
	}
	.rappel.a-faire {
		border-left-color: #c66a00;
		background: #fff8ec;
	}
	.compteur {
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
	.zones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	.zone {
		min-height: 48px;
		padding: 0 1rem;
		border: 2px solid #0b694d;
		border-radius: 999px;
		background: #fff;
		color: #0b694d;
		font: inherit;
		font-weight: 600;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.zone[aria-pressed='true'] {
		background: #0b694d;
		color: #fff;
	}
	.pastille {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		background: #c66a00;
		display: inline-block;
	}
	.trouver {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
	}
	.numero {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: flex-end;
		margin: 0.5rem 0;
	}
	.numero label {
		flex: 1 1 12rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	input,
	select {
		font-size: 16px;
		min-height: 48px;
		box-sizing: border-box;
		min-width: 0;
	}
	button {
		min-height: 48px;
	}
	.note {
		background: #fff8ec;
		border-left: 4px solid #c66a00;
		padding: 0.5rem 0.75rem;
	}
	.scanner {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		align-items: flex-start;
		margin: 0.5rem 0;
	}
	.scanner video {
		width: 100%;
		max-width: 28rem;
		border-radius: 6px;
		background: #000;
	}
	.lots {
		list-style: none;
		padding: 0;
	}
	.lot.en-vue {
		outline: 3px solid #c66a00;
	}
	.lot.fait {
		border-left: 5px solid #2e7d4f;
	}
	.titre {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		justify-content: space-between;
		margin: 0;
	}
	.numero-lot {
		font-family: ui-monospace, monospace;
		font-weight: 600;
	}
	.lot .discret {
		margin: 0.15rem 0 0.5rem;
	}
	.ligne {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
	}
	.pas {
		display: flex;
		align-items: stretch;
	}
	.pas button {
		width: 56px;
		min-height: 56px;
		font-size: 1.6rem;
		line-height: 1;
		padding: 0;
	}
	.pas input {
		width: 5rem;
		min-height: 56px;
		text-align: center;
		font-size: 1.3rem;
	}
	.non-trouve {
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		background: #f8d7d4;
	}
	.lien {
		background: none;
		border: none;
		color: #0b694d;
		text-decoration: underline;
		font: inherit;
		padding: 0 0.25rem;
		cursor: pointer;
	}
	.photo {
		position: relative;
		margin-top: 0.5rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: #fff;
		color: var(--vert);
		border: 1px solid var(--vert);
		min-height: 48px;
		padding: 0 1rem;
		box-sizing: border-box;
	}
	.choix {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.choix button {
		width: 100%;
		text-align: left;
	}
	section label {
		margin-top: 0.5rem;
	}
	.grand {
		width: 100%;
		font-size: 1.1rem;
		padding: 0.9rem;
		margin: 1rem 0 0.5rem;
	}
	.refus {
		border-left: 4px solid #a12b1f;
	}
	.envoyes {
		list-style: none;
		padding: 0;
	}
	.envoyes li {
		border-bottom: 1px solid #eee;
		padding: 0.4rem 0;
	}
	.envoyes p {
		margin: 0.15rem 0;
	}
	.etat {
		display: inline-block;
		padding: 0.05rem 0.5rem;
		border-radius: 999px;
		background: #fff3cd;
		margin-left: 0.25rem;
	}
	.etat-validee {
		background: #dff0e6;
	}
	.etat-renvoyee,
	.etat-annulee {
		background: #f8d7d4;
	}
	.invisible {
		position: absolute;
		width: 1px;
		height: 1px;
		min-height: 0;
		padding: 0;
		border: 0;
		opacity: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
