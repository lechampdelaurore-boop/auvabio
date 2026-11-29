# F15 — Tournées et collecte

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Construire chaque tournée du jour (livraison des clients et, s'il y a lieu, collecte chez des fermes ou à un point de rendez-vous) à partir des tournées types et des commandes, vérifier qu'elle tient dans le camion et dans la journée, et ne laisser **aucun client de côté sans le dire**.

## 2. Utilisateurs
Coordination (construit, valide) ; chauffeur-livreur (lit et suit sa tournée sur téléphone) ; bureau (décide d'une aide extérieure) ; livreur extérieur (lit sa tournée).

## 3. Ce qui se fait aujourd'hui
- Socleo : une vingtaine de plans de tournée par secteur et par jour (Allier nord, sud, est ; Haute-Loire ; Puy-de-Dôme ; clients de la plateforme, avec une catégorie « non livré ») ; états nouvelle, en cours, en pause, terminée [C] carte Socleo.
- Plans fixes depuis la vue client d'une date (« Écran dédié », module à la demande) : clients inclus à gauche, exclus (« non livrés ») à droite ; glisser-déposer ; carte à vol d'oiseau ; export GPX ; optimisation par un partenaire ; une tournée sauvegardée ne se réordonne plus (supprimer et refaire) ; un client « non livré » est **exclu sans avertissement visible** ; éditions : synthèse transporteur, bons de livraison dans l'ordre [D].
- Le soir : nombre de commandes et poids ; repères : jusqu'à 12 clients, un seul chauffeur ; camion d'environ 900 kg ; au-delà de 2 tonnes, plusieurs chargements ; message au chauffeur dès 16 h si la tournée est trop grande ou éparpillée ; décision d'aide extérieure (prestataire ou heures supplémentaires) mal attribuée [C] vidéo (Répartition du soir, étape 16).
- Collecte : le livreur de l'Allier retrouve des fermes à un point de rendez-vous (10 h-13 h) ; des fermes livrent à une plateforme secondaire dans l'Allier avant 8 h [C] pense-bête.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F15-R01 | Une **tournée type** : nom, jours, véhicule habituel, liste ordonnée d'arrêts habituels (clients et points de collecte), horaires de départ et de retour | [C] plans de Socleo ; [S] |
| F15-R02 | La **tournée du jour** est créée automatiquement à partir de la tournée type et des commandes de la date ; un client ajouté hors tournée type est placé à la position la plus logique et signalé | [S] |
| F15-R03 | Un client avec commande mais **sans tournée** apparaît dans une liste « à placer » ; la tournée ne peut pas être validée tant que la liste n'est pas vide (ou chaque client marqué « retrait à la plateforme », « transporteur », « reporté » avec motif) | [D] défaut des « non livrés » ; [S] |
| F15-R04 | **Contrôles de charge** : poids total et nombre de colis par tournée comparés à la capacité du véhicule ; nombre de clients comparé au repère d'un seul chauffeur ; alerte en orange à 90 %, en rouge au-delà | [C] repères 12 clients, 900 kg, 2 tonnes (règle maison) ; [S] pour les seuils |
| F15-R05 | Alerte **à 16 h** la veille si une tournée dépasse les repères : message préparé pour le chauffeur et pour la personne qui décide de l'aide extérieure | [C] ; Q-028 |
| F15-R06 | Créneaux de livraison de chaque client (fiche client) ; un arrêt hors créneau est signalé | [D] créneaux de Socleo ; [S] |
| F15-R07 | L'ordre des arrêts se change **à tout moment**, même après enregistrement (glisser-déposer), jusqu'au départ ; après le départ, seul le chauffeur peut le changer, et c'est tracé | [D] défaut (ordre figé) ; [S] |
| F15-R08 | Proposition d'ordre optimisé (distance) en option ; jamais imposée | [D] optimisation de Socleo ; [S] |
| F15-R09 | **Collecte** : un arrêt peut être un point de rendez-vous ou une ferme, avec la liste des bons de commande à collecter ; le chauffeur réceptionne (F11-R14) | [C] pense-bête ; Q-016 |
| F15-R10 | Documents : feuille de route (ordre, adresses, créneaux, consignes, colis, caisses à reprendre) et bons de livraison dans l'ordre ; dans le plan papier (E2.2) | [D] synthèse transporteur ; fiche principale E2.2 ; Q-033 |
| F15-R11 | Export de l'itinéraire (format GPX ou lien de carte) | [D] |
| F15-R12 | Un livreur extérieur reçoit l'accès à **sa** tournée du jour seulement (F02-R07) | [S] |
| F15-R13 | Coût de la tournée (kilomètres, heures) noté à la fin pour le tableau de bord (F22) | [S] |

## 5. Données
*Tournée type*, *Tournée du jour*, *Arrêt de tournée* ; lit *Commande*, *Client*, *Bon de commande ferme*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Tournées du jour** : une carte par tournée : nombre de clients, poids, colis, jauge de charge, alertes ; liste « à placer ».
2. **Détail d'une tournée** : liste ordonnée (glisser-déposer), carte, créneaux ; bouton « Valider la tournée ».
3. **Tournées types** : paramètres.
4. Côté chauffeur : feuille de route (voir F17).

## 7. Cas d'erreur et garde-fous
- Client avec commande absent de toute tournée : validation bloquée tant qu'il n'est pas placé ou motivé.
- Dépassement de capacité : alerte, pas de blocage (le bureau peut décider de partir en deux fois).
- Suppression d'une tournée qui a des arrêts : impossible ; on la vide d'abord.

## 8. Critères de recette (données fictives)
- F15-T01 : tournée type « T-Allier » avec 8 clients habituels ; 9 clients ont commandé (dont 1 hors tournée type) : la tournée du jour a 9 arrêts, le neuvième est signalé.
- F15-T02 : le client K a commandé et n'a ni tournée ni retrait : la tournée ne peut pas être validée, K est dans la liste « à placer ».
- F15-T03 : poids total 950 kg pour une capacité de 900 kg : alerte rouge ; à 16 h la veille, message préparé.
- F15-T04 : après enregistrement, la coordination change l'ordre de deux arrêts : accepté sans supprimer la tournée.
- F15-T05 : un point de rendez-vous de collecte avec deux bons de commande de fermes apparaît dans la feuille de route.

## 9. Questions ouvertes
Q-015 (organisation des tournées, véhicules), Q-016 (collecte), Q-028 (qui décide de l'aide), Q-033 (documents).

## 10. Ce qui est mieux qu'aujourd'hui
Plus aucun client exclu en silence ; contrôle de charge automatique ; ordre modifiable sans tout refaire ; collecte et livraison dans la même tournée.
