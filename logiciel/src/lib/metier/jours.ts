// Jours du calendrier (M-07) : une date de vente est un jour local « AAAA-MM-JJ », sans heure ; une heure limite
// est un instant, calculé à l'heure de Paris (heure d'été comprise).

const JOUR = /^\d{4}-\d{2}-\d{2}$/;

export function estUnJour(jour: string) {
	if (!JOUR.test(jour)) return false;
	const d = new Date(`${jour}T12:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === jour;
}

const midi = (jour: string) => new Date(`${jour}T12:00:00Z`);

export function ajouterJours(jour: string, n: number) {
	const d = midi(jour);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

/** 1 = lundi … 7 = dimanche. */
export function jourDeSemaine(jour: string) {
	return ((midi(jour).getUTCDay() + 6) % 7) + 1;
}

export const NOMS_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

/** Les jours de « du » à « au », bornes comprises. */
export function joursEntre(du: string, au: string) {
	const jours: string[] = [];
	for (let j = du; j <= au; j = ajouterJours(j, 1)) jours.push(j);
	return jours;
}

/** Décalage de Paris par rapport au temps universel, en minutes, à un instant donné. */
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

/** L'instant d'un jour et d'une heure (« 10:00 » ou « 10:00:00 ») à Paris. */
export function instantDeParis(jour: string, heure: string) {
	const [h, m = '0', s = '0'] = heure.split(':');
	const utc = new Date(
		`${jour}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')}Z`
	);
	const premier = new Date(utc.getTime() - decalageDeParis(utc) * 60_000);
	// Au changement d'heure, le décalage à l'instant trouvé peut différer : on corrige une fois.
	return new Date(utc.getTime() - decalageDeParis(premier) * 60_000);
}

/** Jour de Paris d'un instant. */
export const jourDeParis = (instant: Date) =>
	new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(instant);

/** Dimanche de Pâques d'une année (calcul grégorien de Meeus). */
export function paques(annee: number) {
	const a = annee % 19;
	const b = Math.floor(annee / 100);
	const c = annee % 100;
	const d = Math.floor(b / 4);
	const e = b % 4;
	const f = Math.floor((b + 8) / 25);
	const g = Math.floor((b - f + 1) / 3);
	const h = (19 * a + b - d - g + 15) % 30;
	const i = Math.floor(c / 4);
	const k = c % 4;
	const l = (32 + 2 * e + 2 * i - h - k) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const mois = Math.floor((h + l - 7 * m + 114) / 31);
	const jour = ((h + l - 7 * m + 114) % 31) + 1;
	return `${annee}-${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
}

/** Les onze jours fériés légaux de France métropolitaine d'une année, pour les proposer au réglage. */
export function joursFeriesDeFrance(annee: number) {
	const p = paques(annee);
	const fixe = (mm: string, jj: string) => `${annee}-${mm}-${jj}`;
	return [
		{ jour: fixe('01', '01'), nom: 'Jour de l’an' },
		{ jour: ajouterJours(p, 1), nom: 'Lundi de Pâques' },
		{ jour: fixe('05', '01'), nom: 'Fête du travail' },
		{ jour: fixe('05', '08'), nom: 'Victoire 1945' },
		{ jour: ajouterJours(p, 39), nom: 'Ascension' },
		{ jour: ajouterJours(p, 50), nom: 'Lundi de Pentecôte' },
		{ jour: fixe('07', '14'), nom: 'Fête nationale' },
		{ jour: fixe('08', '15'), nom: 'Assomption' },
		{ jour: fixe('11', '01'), nom: 'Toussaint' },
		{ jour: fixe('11', '11'), nom: 'Armistice 1918' },
		{ jour: fixe('12', '25'), nom: 'Noël' }
	].sort((x, y) => x.jour.localeCompare(y.jour));
}
