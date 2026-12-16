// Mise en forme commune aux écrans des offres (lot 5 ; maquette validée v25, D-119) : jours et heures de Paris.

export const ETATS_OFFRE: Record<string, string> = {
	brouillon: 'brouillon, pas encore envoyée',
	envoyee: 'envoyée, à valider',
	validee: 'validée'
};

/** « lundi 14 décembre » d'un jour AAAA-MM-JJ. */
export const jourLong = (jour: string) =>
	new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
		timeZone: 'UTC',
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});

/** « vendredi 11/12 à 10 h » (ou « à 10 h 30 ») d'un instant, à l'heure de Paris. */
export function instantCourt(iso: string) {
	const d = new Date(iso);
	const jour = d.toLocaleDateString('fr-FR', {
		timeZone: 'Europe/Paris',
		weekday: 'long',
		day: '2-digit',
		month: '2-digit'
	});
	const [h, m] = d
		.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
		.split(':');
	return `${jour} à ${Number(h)} h${m === '00' ? '' : ` ${m}`}`;
}

/** « 07:00 » → « 7 h », « 14:30 » → « 14 h 30 ». */
export const heure = (hhmm: string) => {
	const [h, m] = hhmm.split(':');
	return `${Number(h)} h${m === '00' ? '' : ` ${m}`}`;
};

/** Nombre de colis, avec l'accord. */
export const colis = (n: number) => `${n.toLocaleString('fr-FR')} colis`;

/** Totaux par type de caisse, rangés par code : « caisses 6 GB, 12 PH, 4 à préciser » ou « aucune caisse ». */
export function caisses(parType: Record<string, number>, aPreciser = 0) {
	const morceaux = [
		...Object.entries(parType)
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([code, n]) => `${n} ${code}`),
		...(aPreciser ? [`${aPreciser} à préciser`] : [])
	];
	return morceaux.length ? `caisses ${morceaux.join(', ')}` : 'aucune caisse';
}

/** Première lettre en capitale, pour afficher une raison renvoyée par le serveur. */
export const phrase = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
