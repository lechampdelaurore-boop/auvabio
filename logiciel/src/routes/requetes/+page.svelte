<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const ETATS: Record<string, string> = {
		brouillon: 'brouillon',
		envoyee: 'en contrôle',
		validee_en_partie: 'validée en partie',
		renvoyee: 'renvoyée',
		validee: 'validée',
		annulee: 'annulée',
		en_attente: 'en attente',
		a_refaire: 'à refaire'
	};
	const heure = (iso: string) =>
		new Date(iso).toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			dateStyle: 'short',
			timeStyle: 'short'
		});
	const signe = (n: number | null) => (n === null ? '—' : n > 0 ? `+${n}` : String(n));
	const saisie = (l: { quantite: number | null; non_trouve: boolean }) =>
		l.non_trouve ? 'non trouvé' : String(l.quantite);
</script>

<svelte:head>
	<title>Requêtes · Le Cageot</title>
</svelte:head>

<p><a href={resolve('/')}>← Accueil</a></p>
<h1>Requêtes</h1>

{#if data.fait}
	<p class="succes" role="status">Enregistré.</p>
{/if}
{#if form?.erreur}
	<p class="erreur" role="alert">{form.erreur}</p>
{/if}

<h2>À contrôler</h2>
{#each data.aControler as q (q.id)}
	<section class="bloc" aria-label={`Requête du ${heure(q.saisie_le)}`}>
		<p>
			<strong>{q.type}</strong>, saisie le {heure(q.saisie_le)} · {ETATS[q.etat]}
			{#if q.en_retard}<span class="retard">en retard</span>{/if}
		</p>
		<table>
			<thead>
				<tr>
					<th scope="col">N°</th><th scope="col">Quoi</th><th scope="col">Saisi</th>
					<th scope="col">Officiel</th><th scope="col">Écart</th><th scope="col">État</th>
					<th scope="col"><span class="invisible">Décision</span></th>
				</tr>
			</thead>
			<tbody>
				{#each q.lignes as l (l.id)}
					<tr>
						<td>{l.numero}</td><td>{l.cible}</td><td>{saisie(l)}</td><td>{l.theorique ?? '—'}</td>
						<td><span class={`ecart ${l.couleur}`}>{signe(l.ecart)}</span></td>
						<td>{ETATS[l.etat]}</td>
						<td class="actions">
							{#if l.etat === 'en_attente'}
								<form method="POST" action="?/validerLigne">
									<input type="hidden" name="id" value={q.id} />
									<input type="hidden" name="version" value={q.version} />
									<input type="hidden" name="ligne_id" value={l.id} />
									<input type="hidden" name="cle" value={`${data.cle}-v-${l.id}`} />
									<button type="submit" class="petit">Valider la ligne {l.numero}</button>
								</form>
								<form method="POST" action="?/renvoyerLigne">
									<input type="hidden" name="ligne_id" value={l.id} />
									<input type="hidden" name="cle" value={`${data.cle}-r-${l.id}`} />
									<input
										name="commentaire"
										required
										aria-label={`Commentaire ligne ${l.numero}`}
										placeholder="Commentaire"
									/>
									<button type="submit" class="secondaire petit">Renvoyer</button>
								</form>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<form method="POST" action="?/validerSansEcart">
			<input type="hidden" name="id" value={q.id} />
			<input type="hidden" name="version" value={q.version} />
			<input type="hidden" name="cle" value={`${data.cle}-s-${q.id}`} />
			<button type="submit">Valider toutes les lignes sans écart</button>
		</form>
	</section>
{:else}
	<p class="bloc">Rien à contrôler.</p>
{/each}

<h2>Mes requêtes</h2>
{#each data.miennes as q (q.id)}
	<section class="bloc" aria-label={`Ma requête du ${heure(q.saisie_le)}`}>
		<p><strong>{q.type}</strong>, saisie le {heure(q.saisie_le)} · {ETATS[q.etat]}</p>
		<ul>
			{#each q.lignes as l (l.id)}
				<li>
					Ligne {l.numero} : {l.cible}, {saisie(l)} · {ETATS[l.etat]}
					{#if l.commentaire_controle}<em> « {l.commentaire_controle} »</em>{/if}
					{#if l.etat === 'renvoyee' || l.etat === 'a_refaire'}
						<form method="POST" action="?/corrigerLigne" class="en-ligne">
							<input type="hidden" name="ligne_id" value={l.id} />
							<input type="hidden" name="cle" value={`${data.cle}-c-${l.id}`} />
							<input
								name="quantite"
								type="number"
								min="0"
								step="1"
								required
								aria-label={`Nouvelle quantité ligne ${l.numero}`}
							/>
							<button type="submit" class="petit">Corriger</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
		{#if q.etat === 'brouillon' || q.etat === 'renvoyee'}
			<form method="POST" action="?/envoyer" class="en-ligne">
				<input type="hidden" name="id" value={q.id} />
				<input type="hidden" name="version" value={q.version} />
				<input type="hidden" name="cle" value={`${data.cle}-e-${q.id}`} />
				<button type="submit">Envoyer en contrôle</button>
			</form>
		{/if}
	</section>
{:else}
	<p class="bloc">Aucune requête saisie.</p>
{/each}

<style>
	table {
		border-collapse: collapse;
		width: 100%;
		margin-bottom: 0.8rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.4rem 0.5rem;
		border-bottom: 1px solid #e5e5e5;
		vertical-align: top;
	}
	.ecart {
		font-weight: 600;
		padding: 0.1rem 0.4rem;
		border-radius: 3px;
	}
	.vert {
		color: #0b694d;
		background: #e7f1ee;
	}
	.orange {
		color: #8a4b00;
		background: #fff1dc;
	}
	.rouge {
		color: #a12b1f;
		background: #fdecea;
	}
	.retard {
		color: #a12b1f;
		font-weight: 600;
		margin-left: 0.5rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.actions form,
	.en-ligne {
		display: inline-flex;
		gap: 0.4rem;
		align-items: center;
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
