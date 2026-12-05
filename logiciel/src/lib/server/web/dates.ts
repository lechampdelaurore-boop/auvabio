// Dates des écrans : un jour choisi à Paris devient un instant (M-07).

/** Décalage de Paris par rapport à UTC, en minutes, à un instant donné (60 l'hiver, 120 l'été). */
function decalageDeParis(instant: Date) {
	const nom = new Intl.DateTimeFormat('en-US', {
		timeZone: 'Europe/Paris',
		timeZoneName: 'longOffset'
	})
		.formatToParts(instant)
		.find((p) => p.type === 'timeZoneName')?.value;
	const m = /GMT([+-])(\d{2}):(\d{2})/.exec(nom ?? '');
	return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
}

/** Dernière seconde du jour « AAAA-MM-JJ » à Paris. */
export function finDuJourAParis(jour: string) {
	const utc = new Date(`${jour}T23:59:59Z`);
	return new Date(utc.getTime() - decalageDeParis(utc) * 60_000);
}
