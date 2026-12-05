/** Valeur texte d'un champ de formulaire ; chaîne vide s'il manque ou si c'est un fichier. */
export function champ(donnees: FormData, nom: string): string {
	const valeur = donnees.get(nom);
	return typeof valeur === 'string' ? valeur : '';
}
