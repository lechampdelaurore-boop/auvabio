# F04 — Planification commune des cultures

Statut : **brouillon à valider**. Planification par lots (E-08 à E-17, F04-R13 à R15) **figée pour le lot 6** le 17/12/2026 (D-123, modèle des données § 14) : elle remplace la saisie libre des § 6 et 7 ; « Planifié, offert, vendu », taux de réalisation et prévisions (F04-R02, R05, R06, R12) viennent au lot 10. **Codée** le 17/12/2026 (lot 6 : serveur, écrans de la ferme et de la coordination). Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Permettre à chaque ferme d'annoncer, pour la campagne, ce qu'elle compte produire pour chaque produit planifiable et chaque débouché, mois par mois ; donner à l'association la vue d'ensemble (planifié, offert, vendu) ; et fournir la **base de la répartition** des ventes entre les fermes (F09).

## 2. Utilisateurs
Fermes (saisissent) ; production (anime, relance, valide, arbitre) ; coordination (lit, s'en sert pour répartir) ; bureau et commercial (lisent).

## 3. Ce qui se fait aujourd'hui
- Zandoly : une fiche par campagne + ferme + produit planifiable + débouché (environ deux mille fiches) ; quantité totale, unité (kilo ou unité), prix moyen, quantités par mois de mai à avril ; journal des modifications ; un compte « commercial » de l'association modifie aussi des fiches [C] carte Zandoly.
- Rapport planification (par mois ou par semaine, lent : jusqu'à 10 s) et rapport répartition (planifié / offert / vendu par ferme et produit, rapport ventes / planification) [C] ; la colonne « Ventes » est à zéro lors du relevé, mise à jour rare (souvent le dimanche) d'après les vidéos [C] ; Q-022.
- OTF planifie les cultures d'**une** ferme (plan de culture, assolement), pas entre fermes [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F04-R01 | Une ligne de planification = ferme × campagne × produit planifiable × débouché, avec 12 quantités mensuelles (mai à avril) dans l'unité du produit planifiable | [C] Zandoly |
| F04-R02 | La planification peut aussi se lire **par semaine** (répartition linéaire des quantités du mois sur ses semaines, sauf saisie hebdomadaire) | [C] rapport par semaine dans Zandoly ; [S] pour la règle de calcul |
| F04-R03 | La campagne a une **période de saisie** ; après la clôture, une modification demande l'accord de la production et reste tracée | [C] « durée de saisie » des produits planifiables ; [S] ; Q-003 |
| F04-R04 | Seuls les produits planifiables **actifs** peuvent être planifiés | [C] Zandoly |
| F04-R05 | Les **ventes** de la vue « planifié / offert / vendu » sont alimentées **automatiquement** par les attributions validées (F09), le jour même, et non à la main | [C] défaut de Zandoly ; [S] |
| F04-R06 | Indicateur par ferme et par produit planifiable : **taux de réalisation** = vendu ÷ planifié, sur la période choisie | [C] « ventes / planif. » de Zandoly |
| F04-R07 | Ce taux sert à la règle de répartition au prorata (F09-R07) | [C] procédures de répartition ; Q-006 |
| F04-R08 | Vue d'ensemble : la somme planifiée par produit et par mois comparée aux besoins estimés (ventes de la même période l'an passé), pour repérer les manques et les excès avant la saison | [S] ; utile pour la production ; Q-003 |
| F04-R09 | Prix moyen indicatif : facultatif ; **jamais** utilisé comme prix de vente | [C] champ de Zandoly ; [S] |
| F04-R10 | Copier la planification de la campagne précédente, puis l'ajuster | [S] |
| F04-R11 | Le bureau peut fixer des **règles de planification** (par exemple une part de marché par ferme et par produit) : à décider | Q-006 |
| F04-R12 | **Prévisions** (ambition AMB-01, par étapes) : chaque semaine, le module compare planifié, offert et vendu (campagne en cours et précédentes) et annonce, par produit planifiable, les manques ou surplus probables **au moins six semaines à l'avance** (« manque probable de carottes en février ») ; c'est une indication pour la production et les fermes, jamais une décision automatique | D-018 ; [S] |
| F04-R13 | **Aléa de planification** (E-15, E-16, déjà montré dans la maquette) : la ferme signale par une requête qu'elle aura plus ou moins que planifié, pour un mois, avec une ampleur **en pourcentage** (une estimation), un motif (mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre) et un commentaire ; la coordination est informée sans coup de téléphone. La planification ne change pas d'elle-même. L'employé de la coordination juge ces messages très utiles : ils disent ce que la planification seule ne dit pas, les produits planifiés mais non disponibles (T-05, 13/12/2026) | E-15, E-16 (François, 4/12/2026) ; T-05 |
| F04-R14 | **Fermes sans disponibilité mises à l'écart des vues** (proposition de l'employé de la coordination, T-08, **validée** par François le 13/12/2026, D-112) : quand une ferme n'a plus de disponibilité sur un produit planifiable (aléa à −100 % ou disponible réel à zéro, F12-R26), elle reste dans la planification, qui ne change pas d'elle-même (F04-R13), mais elle est **grisée et rangée en bas** dans la planification commune, « Planifié, offert, vendu » et l'aide aux entrées en stock, avec un filtre « masquer les fermes sans disponibilité ». Aujourd'hui, cette information se lit dans un tableau à part | [C] employé de la coordination (13/12/2026) ; [S] pour la présentation |
| F04-R15 | **Unité de la planification** (Q-067, D-110) : lots fixés par le conseil d'administration, positionnement des fermes, planification de chaque ferme, vue commune et « Planifié, offert, vendu » se comptent **dans l'unité du produit planifiable, kg ou pièces**, comme dans Zandoly ; une seule unité par produit sur tous les écrans de planification. À côté, l'**équivalent approximatif en colis** est affiché quand le produit planifiable a un conditionnement de référence (quantité ÷ poids ou nombre de pièces de ce colis, arrondi, marqué « environ ») ; il n'est jamais saisi | François (13/12/2026) ; T-07 ; E-09 |
| F04-R16 | **Rupture totale déclarée par la ferme** (« j'ai pris la grêle, je n'ai plus de courges », demande du conseil d'administration du 18/12/2026, D-146) : une seule déclaration, pour un ou plusieurs produits planifiables et une période, vaut un aléa « moins 100 % » pour chaque mois et chaque produit (F04-R13), avec les effets de F04-R14 ; la planification ne change pas d'elle-même. Détail : fiche [F26](F26-absences-contraintes-ruptures.md), § 4.3 | CA (18/12/2026) ; F26-R20 à R27 |

## 5. Données
Crée et modifie : *Planification*. Lit : *Campagne*, *Produit planifiable*, *Débouché*, *Attribution* (ventes), *Ligne d'offre* (offert).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Ma planification** (ferme) : tableau produit planifiable × mois, un onglet par débouché ; total de l'année ; bouton « Reprendre la campagne précédente ».
2. **Planification commune** (production) : par produit planifiable, une ligne par ferme ; totaux ; filtre par famille ; repérage des produits sans planification.
3. **Planifié / offert / vendu** : par période (semaine, mois, campagne), débouché, produit planifiable ; par ferme ; taux de réalisation ; affichage en moins de 2 secondes.

## 7. Cas d'erreur et garde-fous
- Quantité négative ou non numérique : refus.
- Quantité anormale (plus de dix fois la ligne de l'an passé, ou plus de dix fois la moyenne des fermes) : demande de confirmation.
- Saisie après la clôture : bouton « Demander une modification », tracé.
- Doublon (même ferme, campagne, produit planifiable, débouché) : refus, ouverture de la ligne existante.

## 8. Critères de recette (données fictives)
- F04-T01 : la ferme A planifie 100 kg de produit planifiable « P » en juin pour le débouché « magasin » ; la vue commune affiche 100 kg en juin pour P.
- F04-T02 : en juin, 60 kg de P attribués à la ferme A sont validés (F09) ; la vue affiche vendu 60, taux 60 %.
- F04-T03 : planification lue par semaine : juin à 4 semaines pleines donne 25 kg par semaine (règle F04-R02 à confirmer).
- F04-T04 : tentative de doublon : refus et ouverture de la ligne existante.
- F04-T05 : « Reprendre la campagne précédente » copie les lignes avec leurs quantités, en brouillon.
- F04-T06 : produit P planifié à 100 en février, ventes de février de la campagne précédente à 150 : dès la mi-décembre, alerte « manque probable d'environ 50 en février ».
- F04-T07 : produit planifiable P en kg, conditionnement de référence en colis de 10 kg ; lot de 500 kg par mois : l'écran affiche « 500 kg (environ 50 colis) » ; sans conditionnement de référence, seulement « 500 kg ».

## 9. Questions ouvertes
Q-003 (qui valide, clôture), Q-006 (règle de répartition et parts), Q-022 (origine des ventes de Zandoly), Q-067 réglée le 13/12/2026 : kg ou pièces, colis affichés à côté (F04-R15, D-110).

## 10. Ce qui est mieux qu'aujourd'hui
Les ventes sont à jour tout de suite (plus de colonne « ventes » à zéro), le rapport est rapide, et le taux de réalisation sert directement à la répartition sans calcul sur brouillon.
