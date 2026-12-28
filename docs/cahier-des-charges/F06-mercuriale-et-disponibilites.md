# F06 — Mercuriale et disponibilités publiées aux clients

Statut : **brouillon à valider** ; pour le code, le lot 7 suit le [modèle des données § 12](modele-des-donnees.md#12-lot-7--prix-communs-et-mercuriale-d-119-d-121) (MER-01 à MER-12, D-121) : disponible = offert + stock, sans retrancher les commandes tant qu'elles ne sont pas lues dans l'outil de vente (D-077). Marques de source : [README](README.md) § 1.2. Procédure actuelle : docs/procedures/mise-a-jour-de-la-mercuriale.md (très incertaine).

## 1. Objectif
Calculer automatiquement, pour chaque date de vente et chaque débouché, **ce qui peut être vendu** (offres validées des fermes + stock du bâtiment − ce qui est déjà réservé), au prix client, et le publier là où les clients commandent. C'est la fonction qui fait disparaître la recopie de Zandoly vers Socleo, trois fois par semaine.

## 2. Utilisateurs
Coordination (calcule, contrôle, publie) ; commercial (lit, ajuste les mises en avant) ; clients (voient la liste publiée) ; fermes (lisent selon Q-034).

## 3. Ce qui se fait aujourd'hui
- Zandoly : rapport « Mercuriale » par date, famille et débouché : produit, prix, quantité, unité, total [C].
- Socleo : la coordination lit le stock (Approvisionnement, colonne « Aujourd'hui »), additionne à la main offres + stock, puis saisit produit par produit la nouvelle quantité disponible et le tarif fournisseur dans la fenêtre « Disponibilité des produits » (boutons Calcul automatique, Exporter, Appliquer, Valider, Annuler) [C] vidéo du 8/09 (images seules) ; recoupé avec l'aide [D].
- Le tarif fournisseur sert ensuite à calculer le prix de vente (règle tarifaire à coefficient de marge) [D].
- Socleo décrit une action « Modifier la quantité disponible » avec « ajuster au stock du jour » [D], non essayée.
- Fautes de frappe sur les disponibilités repérées le lendemain à 9 h [C].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F06-R01 | Pour un produit, une date et un débouché : **disponible** = somme des restes des offres validées (F05-R12) + stock vendable du produit (F12) − commandes déjà prises non encore attribuées | [C] somme manuelle des vidéos ; [S] pour la formule exacte ; Q-023 |
| F06-R02 | Le stock vendable exclut les lots bloqués (non-conformité, DLC dépassée), les lots réservés, et les produits en stock de courte durée de plus de 15 jours si le bureau le décide | [S] ; [C] règle des 15 jours ; Q-011 |
| F06-R03 | Le prix client de chaque ligne vient de la règle de prix (F19) appliquée au prix retenu de la ferme ; s'il y a plusieurs fermes à des prix différents pour le même produit, le prix publié est **unique** et la règle de choix est décidée par le bureau (prix le plus haut, moyenne pondérée, prix fixé par l'association…) | [S] ; Q-004 |
| F06-R04 | La mercuriale a des **versions** : chaque publication est datée ; on voit ce qui a changé depuis la précédente (produits ajoutés, retirés, quantités changées) | [S] ; modèle « mise à jour suite à la mercuriale » vu dans les vidéos [C] |
| F06-R05 | Publication : la coordination contrôle l'écran des écarts puis publie ; **jamais de publication sans contrôle humain** tant que la confiance n'est pas établie (le bureau pourra ensuite autoriser la publication automatique) | [S] ; règle 5 du projet |
| F06-R06 | Où publier : dans la boutique OTF de l'association (si OTF autorise l'écriture des disponibilités, Q-029), ou dans un fichier d'import OTF préparé et vérifié, ou dans l'écran de commande du module (F07). Le choix dépend de la voie technique | fiche principale § 2 ; Q-029 |
| F06-R07 | La disponibilité publiée diminue en direct à chaque commande ; un produit à zéro devient « épuisé » (pas de commande au-delà, sauf règle de rupture F07-R06) | [D] pastilles de disponibilité de Socleo ; [S] |
| F06-R08 | Une mercuriale imprimable (PDF) et un tableau (CSV) peuvent être envoyés aux clients qui commandent par e-mail ou téléphone | [S] ; Q-018 |
| F06-R09 | Mises en avant et « bons plans » : marqués dans la mercuriale (F19) | [C] produits « BON PLAN » de Socleo ; Q-024 |
| F06-R10 | Alerte : produit planifié mais sans aucune offre pour la date ; produit offert mais absent de la mercuriale ; quantité publiée inférieure à la commande moyenne d'un client habituel | [S] |
| F06-R11 | Le nom des fermes n'apparaît pas dans la mercuriale vue par les clients (sauf choix du bureau) | [C] F01-R09 ; [S] |
| F06-R12 | Le disponible est **recalculé dès qu'une offre, une commande ou un mouvement de stock change** (et non à l'ouverture de l'écran) ; la mercuriale s'affiche en moins de 2 secondes (PERF-03, PERF-M1) | D-015 |
| F06-R13 | **Anti-gaspillage** (ambition AMB-19) : chaque matin, le module repère les surplus (offre non vendue, stock en trop) et les lots proches de leur date limite (F12-R05), et prépare une proposition de « bon plan » (produit, quantité, prix selon la règle du bureau) pour les clients qui ont accepté ce type d'offre ; la coordination valide en un geste, puis le bon plan paraît dans la mercuriale et le message part selon Q-043 | D-019 ; Q-024, Q-043 |
| F06-R14 | Un changement de disponibilité demandé par une ferme en cours de vente (F05-R18) ne change le disponible qu'**après validation** par la coordination ; il est alors recalculé aussitôt (F06-R12) | D-022 |
| F06-R15 | **Le site marchand d'abord** : la disponibilité affichée dans la boutique où commandent les clients est **toujours celle du module**. Tout changement validé (requête d'une ferme, colis non conforme, relevé de stock, commande) met à jour **d'abord** ce que les clients peuvent commander, en moins d'une minute (proposition), puis la mercuriale. Boutique du module : immédiat. Boutique d'OTF : écriture par l'API, sous conditions (F21-R19) ; tant qu'elle n'est pas possible, alerte « boutique pas à jour » et liste des changements à reporter par une personne | François (29/11/2026) ; D-023 ; Q-051 ; **28/12/2026 (D-218) : sans l'API** : la mise à jour se fait dans OTF même |

## 5. Données
Crée : *Mercuriale* (versions et lignes). Lit : *Ligne d'offre*, *Lot*, *Mouvement de stock*, *Commande*, *Règle de prix*, *Remise*. Écrit dans OTF : seulement selon F21.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Préparer la mercuriale** : date et débouché déjà choisis ; une ligne par produit : offres (détail par ferme au survol), stock, réservé, **disponible calculé**, prix client ; alertes en couleur ; colonne « changement depuis la dernière publication ».
2. **Contrôler et publier** : liste des seuls écarts et alertes ; bouton « Publier » ; récapitulatif de ce qui part et où.
3. **Mercuriale publiée** : vue client (sans nom de ferme), export PDF et CSV.

## 7. Cas d'erreur et garde-fous
- Écart fort avec la version précédente (quantité multipliée ou divisée par trois) : surligné, confirmation demandée.
- Publication vers OTF en échec ou quota atteint : la mercuriale reste publiée dans le module, une alerte est envoyée, nouvelle tentative sans doublon (E2.3).
- Une offre corrigée après publication : la mercuriale propose une nouvelle version, jamais de changement silencieux.
- Produit sans règle de prix : bloqué en publication avec le message « Prix client manquant pour P ».

## 8. Critères de recette (données fictives)
- F06-T01 : ferme A offre 10 colis de P, ferme B 5 colis, stock 3 colis, commandes déjà prises 2 colis : disponible 16 colis.
- F06-T02 : un lot de P de 3 colis passe en non-conformité : le disponible tombe à 13.
- F06-T03 : la ferme A corrige son offre de 10 à 12 avant l'heure limite : la mercuriale propose une version 2 avec « P : +2 ».
- F06-T04 : le client C commande 4 colis : le disponible publié passe à 9 (si F06-T02 appliqué).
- F06-T05 : OTF ne répond pas à la publication : la mercuriale est publiée dans le module, alerte reçue, et la reprise ne crée aucun doublon.
- F06-T06 : la mercuriale vue par le client ne contient aucun nom de ferme.
- F06-T07 : le lot fictif L3 de P arrive à J−3 avec 8 colis : un bon plan est proposé à la coordination ; validé, il paraît dans la mercuriale des clients qui l'acceptent, et pas chez les autres.
- F06-T08 : la baisse de l'offre de P (F05-T09) est validée à 10 h 00 : à 10 h 01, la boutique affiche le nouveau disponible et refuse une commande au-delà ; si la boutique est celle d'OTF et que l'écriture n'est pas ouverte, l'alerte « boutique pas à jour » et la liste des changements à reporter apparaissent aussitôt.

## 9. Questions ouvertes
Q-004 (prix publié quand plusieurs fermes), Q-011 (stock de plus de 15 jours), Q-018 (où commandent les clients), Q-023 (longue conservation), Q-043 (messages automatiques), Q-051 (mise à jour en direct de la boutique OTF), Q-024 (bons plans), Q-029 (écriture dans OTF), Q-034.

## 10. Ce qui est mieux qu'aujourd'hui
Plus de somme à la main ni de saisie produit par produit : le disponible est calculé, les écarts sont surlignés, la publication se fait en un contrôle et un clic, et les versions sont gardées.
