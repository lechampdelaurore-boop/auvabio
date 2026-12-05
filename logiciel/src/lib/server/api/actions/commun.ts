// Outils communs aux actions des référentiels.
const SUIVI = new Set(['creeLe', 'creePar', 'modifieLe', 'modifiePar']);

/** Fiche telle que l'API la rend : noms de champs en snake_case, sans les champs de suivi internes. */
export function versApi(fiche: object) {
	return Object.fromEntries(
		Object.entries(fiche)
			.filter(([cle]) => !SUIVI.has(cle))
			.map(([cle, valeur]) => [cle.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`), valeur])
	);
}
