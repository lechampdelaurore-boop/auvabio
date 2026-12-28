# F24 — Journal, alertes, exports et plan papier

Statut : **brouillon à valider**. Les exigences générales sont dans la section 1 de la fiche principale (E1.6 historique, E2.2 plan papier, E3.5 journal, E4 surveillance, E5.4 export) ; cette fiche dit seulement ce qui est propre aux fonctions du module. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Que rien ne se perde (historique), que personne ne rate une échéance (alertes), que tout se sorte à tout moment (exports), et que l'on puisse charger les camions même si tout est en panne (plan papier).

## 2. Utilisateurs
Tous reçoivent des alertes selon leur rôle ; bureau et administration pour le journal et les exports complets.

## 3. Catalogue des alertes [S], à valider (destinataires et canaux : Q-027)
| Alerte | Quand | À qui | Fonction |
|---|---|---|---|
| Offre à envoyer | la veille de l'heure limite à 18 h, puis le jour même à 8 h (D-213) | ferme | F03, F05 |
| Commande à confirmer | à l'envoi, le jour même à 18 h, puis le jour de l'heure limite à 8 h (D-213) | ferme | F12 |
| Fermes sans réponse, à appeler | à l'heure limite (D-213) | production, coordination | F05, F12 |
| Quantité d'offre inhabituelle | à la saisie | ferme, puis coordination | F05 |
| Produit planifié sans offre | à l'heure limite | production | F06 |
| Mercuriale non publiée | 1 h après l'heure limite des offres | coordination | F06 |
| Marge négative | avant publication | coordination, bureau | F19 |
| Client habituel sans commande | H−2 avant la fermeture | commercial | F07 |
| Client sans tournée | dès la commande | coordination | F07, F15 |
| Répartition non validée | à l'heure d'envoi des bons de commande | coordination | F09, F10 |
| Bon de commande non lu | 2 h avant la livraison de la ferme | coordination | F10 |
| Écart de réception | à la réception | coordination, ferme | F11 |
| DLC proche, DLC dépassée | J−3, J | coordination | F12 |
| Courte durée de 12 jours, de 15 jours | J+12, J+15 | coordination, ferme | F12, F14 |
| Lot à récupérer par la ferme non repris | J+7 de la décision | coordination, ferme | F14 |
| Stock sous le seuil | lundi et jeudi matin | coordination | F12 |
| Inventaire en retard | plus de trois semaines sans inventaire complet | coordination, bureau | F13 |
| Tournée trop chargée | 16 h la veille | coordination, chauffeur, bureau | F15 |
| Créneau de livraison dépassé | +30 min | coordination | F17 |
| Caisses non rendues | au-delà du seuil | coordination | F18 |
| Feu vert de facturation | dès que toutes les conditions sont remplies | facturation | F20 |
| Coordonnées bancaires changées | à chaque changement | bureau | F20 |
| Lien OTF : quota à 90 %, erreur, jeton à renouveler | aussitôt ; 30 jours avant | administration | F21 |
| Certificat bio expirant | J−30, puis J−7 | ferme, production, bureau | F01 |
| Écran trop lent | un seuil de vitesse dépassé pendant plus de 15 min | administration | cadre commun § 9 (PERF-S2) |
| Sauvegarde, restauration, panne | selon E4 | administration | fiche principale |

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F24-R01 | Chaque alerte a un destinataire principal et un suppléant ; une alerte non traitée remonte au suppléant au bout d'un délai | [S] ; E5 |
| F24-R02 | Une alerte se règle à la source (la traiter la fait disparaître) ; on ne « coche » pas une alerte sans agir, sauf motif | [S] |
| F24-R03 | Historique de chaque modification : qui, quand, quoi, avant, après ; non effaçable ; consultable depuis chaque fiche | E1.6 |
| F24-R04 | Tout message envoyé est conservé (F10-R11) | P12 |
| F24-R05 | **Plan papier** du jour (E2.2), produit chaque matin et à chaque changement de préparation : mercuriale du jour, bons de commande des fermes du jour, bons de préparation par tournée, feuilles de route, bons de livraison, liste des caisses à reprendre, fiche « Que faire si le logiciel ne répond plus » ; déposé sur le poste du bâtiment et envoyé à deux personnes au moins | fiche principale E2.2, E4.4 |
| F24-R06 | Les coordonnées utiles du plan papier sont dans la copie privée, jamais dans le dépôt | règle 5 du projet |
| F24-R07 | Chaque liste du module s'exporte en CSV ; un **export complet** (toutes les données, formats ouverts) est possible à tout moment par le bureau, et testé chaque trimestre | E5.4 |
| F24-R08 | Le journal des accès et des exports est gardé 12 mois au moins | E3.5 |
| F24-R09 | **Boîte à idées intégrée** (ambition AMB-20) : dans chaque écran, un bouton « Signaler un problème ou une idée » enregistre le texte, l'écran, l'heure et le rôle, sans copier les données affichées ; chaque signalement a un suivi visible par son auteur (reçu, en cours, fait, refusé avec motif) ; la liste est revue chaque mois par le bureau ; ce qui part vers le dépôt public (demandes d'évolution) est réécrit sans aucune donnée réelle | D-019 ; règle 5 du projet |

## 5. Données
*Message*, journal des modifications, journal des accès, alertes, plans papier.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Mes alertes** (en tête de l'accueil de chaque rôle).
2. **Historique** (onglet de chaque fiche).
3. **Plan papier** : dernier PDF produit, bouton « Refaire maintenant ».
4. **Exports** (bureau) : export complet, exports par domaine.

## 7. Cas d'erreur et garde-fous
- Plan papier non produit à l'heure : alerte à l'administration et à la coordination.
- Export complet échoué : alerte, nouvel essai.

## 8. Critères de recette (données fictives)
- F24-T01 : la ferme A n'a pas envoyé d'offre à H−1 : elle reçoit l'alerte ; à l'heure limite, la production reçoit la liste des fermes sans offre.
- F24-T02 : on coupe le module : le plan papier du matin suffit à préparer et charger une tournée fictive (exercice E6.5).
- F24-T03 : l'historique d'une ligne d'offre montre la quantité avant et après la correction, l'auteur et l'heure.
- F24-T04 : l'export complet relu par une personne extérieure au développement contient toutes les fermes, tous les produits, toutes les commandes du jeu de test.
- F24-T05 : depuis l'écran « Réceptionner », un utilisateur fictif signale une idée : elle apparaît dans la liste du bureau avec l'écran d'origine, sans aucune donnée de la réception ; l'auteur voit son état passer à « reçu ».

## 9. Questions ouvertes
Q-027 (canaux), Q-038 (appareils au bâtiment).

## 10. Ce qui est mieux qu'aujourd'hui
Les échéances sont rappelées au lieu d'être retenues de mémoire ; les messages sont gardés ; le plan papier permet de travailler même en panne.
