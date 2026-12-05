<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import type { RegleVue } from './+page.server';

	let { data, form }: PageProps = $props();

	const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
	const REGLES_FERIE: Record<string, string> = {
		avancer: 'avancer au jour ouvré d’avant',
		reculer: 'reculer au jour ouvré d’après',
		supprimer: 'supprimer la livraison'
	};
	const jour = (iso: string) =>
		new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', {
			timeZone: 'UTC',
			weekday: 'long',
			day: 'numeric',
			month: 'numeric'
		});
	const instant = (iso: string) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			weekday: 'long',
			day: 'numeric',
			month: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	const avant = (n: number) =>
		n === 0 ? 'le jour même' : n === 1 ? 'la veille' : `${n} jours avant`;
	const relatif = (n: number) =>
		n === 0
			? 'le jour même'
			: n === -1
				? 'la veille'
				: n < 0
					? `${-n} jours avant`
					: `${n} jours après`;
	const retour = $derived(`du=${data.du}&au=${data.au}`);
	const regleEnCours = (regles: RegleVue[]) =>
		regles.find((r) => r.valable_du <= data.aujourdhui) ?? regles.at(-1);
	const anneeSuivante = $derived(Number(data.aujourdhui.slice(0, 4)) + 1);
</script>

<svelte:head>
	<title>Calendrier · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Calendrier des ventes</h1>

{#if data.fait}
	<p class="succes" role="status">Enregistré.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<form method="GET" class="bloc filtres">
	<label>
		Du
		<input type="date" name="du" value={data.du} />
	</label>
	<label>
		Au
		<input type="date" name="au" value={data.au} />
	</label>
	<button type="submit">Afficher</button>
</form>

<table>
	<caption>{data.dates.length} dates de vente</caption>
	<thead>
		<tr>
			<th scope="col">Livraison clients</th><th scope="col">Tournée</th>
			<th scope="col">Débouché</th><th scope="col">Offres jusqu’au</th>
			<th scope="col">Bon de commande</th><th scope="col">Livraison des fermes</th>
			<th scope="col">État</th>
			{#if data.coordination}<th scope="col"><span class="invisible">Gestes</span></th>{/if}
		</tr>
	</thead>
	<tbody>
		{#each data.dates as d (d.id)}
			<tr class:fermee={d.etat !== 'ouverte'} class:absente={d.indisponible}>
				<td>
					{jour(d.jour)}
					{#if d.jour !== d.jour_prevu}
						<br /><small>au lieu du {jour(d.jour_prevu)} (férié)</small>
					{/if}
				</td>
				<td>{d.tournee}</td>
				<td>{d.debouche}</td>
				<td>{instant(d.limite_offres)}</td>
				<td>{instant(d.bon_commande)}</td>
				<td>
					{#each d.livraisons as l (l.secteur_id)}
						<div>{l.secteur} : {jour(l.jour)}, {l.debut}-{l.fin}, {l.site}</div>
					{:else}
						—
					{/each}
				</td>
				<td>
					{#if d.etat === 'annulee'}
						annulée{d.motif ? ` (${d.motif})` : ''}
					{:else if d.etat === 'fermee'}
						fermée{d.motif ? ` (${d.motif})` : ''}
					{:else if d.offres_ouvertes}
						offres ouvertes
					{:else}
						offres closes
					{/if}
					{#if d.indisponible}<br /><strong>vous êtes indisponible</strong>{/if}
				</td>
				{#if data.coordination}
					<td class="gestes">
						{#if d.etat === 'ouverte'}
							<form method="POST" action="?/fermer">
								<input type="hidden" name="id" value={d.id} />
								<input type="hidden" name="version" value={d.version} />
								<input type="hidden" name="retour" value={retour} />
								<input type="hidden" name="cle" value={`${data.cle}-f-${d.id}`} />
								<select
									name="etat"
									aria-label={`Fermer la date du ${d.jour}, ${d.tournee}, ${d.debouche}`}
								>
									<option value="fermee">Fermer</option>
									<option value="annulee">Annuler</option>
								</select>
								<input
									name="motif"
									required
									placeholder="Motif"
									aria-label={`Motif, ${d.jour}, ${d.tournee}, ${d.debouche}`}
								/>
								<button type="submit" class="secondaire petit">Valider</button>
							</form>
						{:else}
							<form method="POST" action="?/rouvrir">
								<input type="hidden" name="id" value={d.id} />
								<input type="hidden" name="version" value={d.version} />
								<input type="hidden" name="retour" value={retour} />
								<input type="hidden" name="cle" value={`${data.cle}-o-${d.id}`} />
								<button type="submit" class="secondaire petit">Rouvrir</button>
							</form>
						{/if}
					</td>
				{/if}
			</tr>
		{:else}
			<tr><td colspan="8">Aucune date de vente sur cette période.</td></tr>
		{/each}
	</tbody>
</table>

{#if data.coordination}
	<section class="bloc" aria-label="Livreurs extérieurs">
		<h2>Livreurs extérieurs</h2>
		<p class="aide">
			Un lien pour un jour et une tournée, à transmettre au livreur : il y voit la tournée du jour,
			sans compte. Le lien n’est montré qu’une fois et expire seul à minuit le soir de ce jour.
		</p>
		{#if form && 'lienLivreur' in form && form.lienLivreur}
			<p class="succes" role="status">
				Lien pour {form.pourLivreur} (à copier maintenant) :
				<input readonly value={form.lienLivreur} aria-label="Lien du livreur" size="60" />
			</p>
		{/if}
		<form method="POST" action="?/livreur" class="formulaire">
			<input type="hidden" name="cle" value={`${data.cle}-livreur`} />
			<label>Nom du livreur <input name="nom" required maxlength="80" /></label>
			<label>Jour <input name="jour" type="date" required min={data.aujourdhui} /></label>
			<label>
				Tournée
				<select name="tournee_id" required>
					{#each data.tournees.filter((t) => t.actif) as t (t.id)}
						<option value={t.id}>{t.nom}</option>
					{/each}
				</select>
			</label>
			<button type="submit">Créer le lien du livreur</button>
		</form>
		{#if data.livreurs.length}
			<ul>
				{#each data.livreurs as l (l.id)}
					<li>
						{l.jour} · {l.tournee} · {l.nom} : {l.etat === 'valable'
							? 'valable'
							: l.etat === 'expire'
								? 'expiré'
								: 'révoqué'} ({l.ouvertures} ouverture{l.ouvertures > 1 ? 's' : ''})
						{#if l.etat === 'valable'}
							<form method="POST" action="?/revoquerLivreur" class="en-ligne">
								<input type="hidden" name="id" value={l.id} />
								<input type="hidden" name="cle" value={`${data.cle}-rl-${l.id}`} />
								<button type="submit" class="secondaire">Révoquer</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

{#if data.ferme || data.coordination}
	<section class="bloc" aria-label="Indisponibilités">
		<h2>Indisponibilités des fermes</h2>
		<p class="aide">
			Une ferme indisponible ne reçoit ni rappel ni attribution pendant la période (congés, fin de
			récolte…).
		</p>
		<ul>
			{#each data.indisponibilites as i (i.id)}
				<li>
					{i.ferme} : du {jour(i.du)} au {jour(i.au)}{i.motif ? ` (${i.motif})` : ''}
					<form method="POST" action="?/retirer" class="en-ligne">
						<input type="hidden" name="id" value={i.id} />
						<input type="hidden" name="version" value={i.version} />
						<input type="hidden" name="retour" value={retour} />
						<input type="hidden" name="cle" value={`${data.cle}-r-${i.id}`} />
						<button type="submit" class="secondaire petit">Retirer</button>
					</form>
				</li>
			{:else}
				<li>Aucune indisponibilité en cours.</li>
			{/each}
		</ul>
		<form method="POST" action="?/declarer">
			<input type="hidden" name="retour" value={retour} />
			<input type="hidden" name="cle" value={`${data.cle}-declarer`} />
			{#if data.fermes.length === 1}
				<input type="hidden" name="ferme_id" value={data.fermes[0].id} />
			{:else}
				<label>
					Ferme
					<select name="ferme_id" required>
						{#each data.fermes as f (f.id)}<option value={f.id}>{f.nom}</option>{/each}
					</select>
				</label>
			{/if}
			<label>Du <input type="date" name="du" required /></label>
			<label>Au <input type="date" name="au" required /></label>
			<label>Motif <input name="motif" placeholder="facultatif" /></label>
			<button type="submit">Déclarer indisponible</button>
		</form>
	</section>
{/if}

{#snippet champsRegle(r: RegleVue | undefined, suffixe: string)}
	<label>
		Valable à partir du
		<input type="date" name="valable_du" required value={r ? '' : data.aujourdhui} />
	</label>
	<label>
		Livraison aux clients le
		<select name="jour_livraison" required>
			{#each JOURS as j, i (j)}
				<option value={i + 1} selected={r?.jour_livraison === i + 1}>{j}</option>
			{/each}
		</select>
	</label>
	<fieldset>
		<legend>Limite des offres</legend>
		<label>
			Jours avant
			<input
				type="number"
				name="limite_offres_jours"
				min="0"
				max="14"
				required
				class="court"
				value={r?.limite_offres_jours ?? 2}
			/>
		</label>
		<label>
			Heure
			<input
				type="time"
				name="limite_offres_heure"
				required
				value={r?.limite_offres_heure ?? '12:00'}
			/>
		</label>
	</fieldset>
	<fieldset>
		<legend>Bon de commande</legend>
		<label>
			Jours avant
			<input
				type="number"
				name="bon_commande_jours"
				min="0"
				max="14"
				required
				class="court"
				value={r?.bon_commande_jours ?? 2}
			/>
		</label>
		<label>
			Heure
			<input
				type="time"
				name="bon_commande_heure"
				required
				value={r?.bon_commande_heure ?? '18:00'}
			/>
		</label>
	</fieldset>
	<fieldset>
		<legend>Débouchés servis</legend>
		{#each data.debouches as d (d.id)}
			<label class="case">
				<input
					type="checkbox"
					name="debouche"
					value={d.id}
					checked={r?.debouches.some((x) => x.id === d.id) ?? false}
				/>
				{d.nom}
			</label>
		{/each}
	</fieldset>
	<fieldset>
		<legend>Livraison des fermes, par secteur</legend>
		<label>
			Lieu
			<select name="site_id">
				{#each data.sites as s (s.id)}
					<option value={s.id} selected={r?.livraisons[0]?.site_id === s.id}>{s.nom}</option>
				{/each}
			</select>
		</label>
		{#each data.secteurs as s (s.id)}
			{@const l = r?.livraisons.find((x) => x.secteur_id === s.id)}
			<div class="secteur">
				<label class="case">
					<input type="checkbox" name="secteur" value={s.id} checked={!!l} />
					{s.nom}
				</label>
				<select
					name={`jour_relatif_${s.id}`}
					aria-label={`Jour de livraison des fermes, ${s.nom}, ${suffixe}`}
				>
					<option value="0" selected={(l?.jour_relatif ?? 0) === 0}>le jour même</option>
					<option value="-1" selected={l?.jour_relatif === -1}>la veille</option>
					<option value="-2" selected={l?.jour_relatif === -2}>2 jours avant</option>
				</select>
				<input
					type="time"
					name={`debut_${s.id}`}
					value={l?.debut ?? '07:00'}
					aria-label={`Début, ${s.nom}, ${suffixe}`}
				/>
				<input
					type="time"
					name={`fin_${s.id}`}
					value={l?.fin ?? '09:00'}
					aria-label={`Fin, ${s.nom}, ${suffixe}`}
				/>
			</div>
		{/each}
	</fieldset>
{/snippet}

{#if data.coordination}
	<section class="bloc" aria-label="Tournées">
		<h2>Tournées</h2>
		<p class="aide">
			Une règle ne s’efface jamais : un changement est une nouvelle règle, valable à partir d’une
			date. Les dates de vente déjà engendrées gardent leurs heures, sauf si vous demandez de
			recalculer celles encore ouvertes.
		</p>
		{#each data.tournees as t (t.id)}
			{@const r = regleEnCours(t.regles)}
			<article class="tournee">
				<h3>{t.nom}{t.actif ? '' : ' (en pause)'}</h3>
				{#if r}
					<p>
						Livraison le {JOURS[r.jour_livraison - 1]} ; offres jusqu’à {avant(
							r.limite_offres_jours
						)}
						{r.limite_offres_heure} ; bon de commande {avant(r.bon_commande_jours)}
						{r.bon_commande_heure} ; {r.debouches.map((x) => x.nom).join(', ')}.
					</p>
					<ul>
						{#each r.livraisons as l (l.secteur_id)}
							<li>{l.secteur} : {relatif(l.jour_relatif)}, {l.debut}-{l.fin}</li>
						{/each}
					</ul>
				{/if}
				{#if t.regles.length > 1}
					<p class="aide">
						Règles : {t.regles.map((x) => `à partir du ${jour(x.valable_du)}`).join(' ; ')}
					</p>
				{/if}
				<form method="POST" action="?/pause" class="en-ligne">
					<input type="hidden" name="id" value={t.id} />
					<input type="hidden" name="version" value={t.version} />
					<input type="hidden" name="actif" value={t.actif ? 'non' : 'oui'} />
					<input type="hidden" name="retour" value={retour} />
					<input type="hidden" name="cle" value={`${data.cle}-p-${t.id}-${t.version}`} />
					<button type="submit" class="secondaire petit">
						{t.actif ? 'Mettre en pause' : 'Réactiver'}
					</button>
				</form>
				<details>
					<summary>Changer la règle de {t.nom}</summary>
					<form method="POST" action="?/changerRegle">
						<input type="hidden" name="id" value={t.id} />
						<input type="hidden" name="version" value={t.version} />
						<input type="hidden" name="retour" value={retour} />
						<input type="hidden" name="cle" value={`${data.cle}-cr-${t.id}-${t.version}`} />
						{@render champsRegle(r, t.nom)}
						<label class="case">
							<input type="checkbox" name="recalculer" value="oui" />
							Recalculer aussi les dates déjà engendrées et encore ouvertes
						</label>
						<button type="submit">Enregistrer la nouvelle règle</button>
					</form>
				</details>
			</article>
		{/each}
		<details>
			<summary>Nouvelle tournée</summary>
			<form method="POST" action="?/creerTournee">
				<input type="hidden" name="retour" value={retour} />
				<input type="hidden" name="cle" value={`${data.cle}-nt`} />
				<label>Nom <input name="nom" required maxlength="60" placeholder="T-VEN" /></label>
				{@render champsRegle(undefined, 'nouvelle tournée')}
				<button type="submit">Créer la tournée</button>
			</form>
		</details>
		<form method="POST" action="?/generer">
			<input type="hidden" name="retour" value={retour} />
			<input type="hidden" name="cle" value={`${data.cle}-g`} />
			<p class="aide">
				Les dates des semaines à venir s’engendrent seules, chaque heure. Ce bouton le fait tout de
				suite, après un changement.
			</p>
			<button type="submit" class="secondaire">Engendrer les dates maintenant</button>
		</form>
	</section>
{/if}

<section class="bloc" aria-label="Jours fériés">
	<h2>Jours fériés</h2>
	<ul>
		{#each data.feries as f (f.jour)}
			<li>{jour(f.jour)} {f.jour.slice(0, 4)}, {f.nom} : {REGLES_FERIE[f.regle]}</li>
		{:else}
			<li>Aucun jour férié réglé pour l’année à venir.</li>
		{/each}
	</ul>
	{#if data.feriesModifiables}
		<form method="POST" action="?/ferie">
			<input type="hidden" name="retour" value={retour} />
			<input type="hidden" name="cle" value={`${data.cle}-jf`} />
			<label>Jour <input type="date" name="jour" required /></label>
			<label>Nom <input name="nom" required maxlength="60" /></label>
			<label>
				Règle
				<select name="regle">
					{#each Object.entries(REGLES_FERIE) as [v, l] (v)}<option value={v}>{l}</option>{/each}
				</select>
			</label>
			<button type="submit" class="secondaire">Enregistrer le jour férié</button>
		</form>
		<form method="POST" action="?/remplirAnnee">
			<input type="hidden" name="retour" value={retour} />
			<input type="hidden" name="cle" value={`${data.cle}-ra-${anneeSuivante}`} />
			<input type="hidden" name="annee" value={anneeSuivante} />
			<label>
				Règle
				<select name="regle">
					{#each Object.entries(REGLES_FERIE) as [v, l] (v)}<option value={v}>{l}</option>{/each}
				</select>
			</label>
			<button type="submit" class="secondaire">
				Inscrire les jours fériés de {anneeSuivante}
			</button>
		</form>
	{/if}
</section>

<style>
	tr.fermee td {
		color: #777;
	}
	tr.absente td {
		background: #fff8e1;
	}
	.aide {
		color: #555;
		font-size: 0.9rem;
	}
	fieldset {
		border: 1px solid #ddd;
		margin: 0.5rem 0;
	}
	.secteur {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.tournee {
		border-top: 1px solid #e5e5e5;
		padding-top: 0.5rem;
	}
</style>
