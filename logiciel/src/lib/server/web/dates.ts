// Dates des écrans : un jour choisi à Paris devient un instant (M-07).
import { instantDeParis } from '../../metier/jours';

/** Dernière seconde du jour « AAAA-MM-JJ » à Paris. */
export const finDuJourAParis = (jour: string) => instantDeParis(jour, '23:59:59');
