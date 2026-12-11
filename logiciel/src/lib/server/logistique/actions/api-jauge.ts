// Forme des jauges et des fractions dans l'API du lot 14 (F25-R02) : fractions écrites « 2/3 », poids en grammes.
import { afficherFraction, ecrireFraction, type Fraction } from '../../../logistique/fraction';
import { type Jauge, texteIncomplete } from '../../../logistique/jauge';

const fr = (f: Fraction | null) => (f ? ecrireFraction(f) : null);

export function jaugeVersApi(j: Jauge, profil = false) {
	return {
		volume_gh: {
			au_plus_haut: fr(j.volume.auPlusHaut),
			affiche: afficherFraction(j.volume.auPlusHaut),
			point: j.volume.point,
			dont_transit: fr(j.volume.dontTransit),
			disponible: fr(j.volume.disponible),
			pourcentage: j.volume.pourcentage,
			couleur: j.volume.couleur
		},
		poids: {
			au_plus_haut_grammes: j.poids.auPlusHaut,
			point: j.poids.point,
			dont_transit_grammes: j.poids.dontTransit,
			disponible_grammes: j.poids.disponible,
			pourcentage: j.poids.pourcentage,
			couleur: j.poids.couleur
		},
		couleur: j.couleur,
		reserve: { volume_gh: fr(j.reserve.volume), poids_grammes: j.reserve.poidsGrammes },
		incomplete: j.incomplete,
		texte_incomplete: texteIncomplete(j),
		colis_non_comptes: j.colisNonComptes,
		manques: j.manques,
		...(profil
			? {
					profil: j.profil.map((p) => ({
						point: p.point,
						volume_gh: fr(p.volume),
						poids_grammes: p.poidsGrammes
					}))
				}
			: {})
	};
}

export { fr as fractionVersApi };
