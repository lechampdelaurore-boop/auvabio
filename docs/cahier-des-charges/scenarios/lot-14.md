# Scénarios du lot 14 : logistique et préparation (données fictives)

Statut : rédigé le 11/12/2026 (Opus 5.5 · Élevé), décision D-107. Tout est **inventé** : capacités, poids, coefficients, clients, adresses, quantités. Les vraies capacités des camions sont tenues hors dépôt et se saisissent dans les réglages (Q-060). Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, produits P1 à P6), complété ci-dessous. Chaque scénario porte un identifiant (S14-01…) repris tel quel par le test automatique ; la colonne « Couvre » renvoie aux critères de recette des fiches. Modèle : [modèle des données § 10](../modele-des-donnees.md#10-lot-14--logistique-et-préparation-ensemble-séparé-d-091-d-107).

## 1. Jeu du lot 14

### 1.1 Véhicules (valeurs fictives)
| Véhicule | Capacité | Charge utile | Réserve par défaut | Réserve par période |
|---|---|---|---|---|
| V1 | 60 GH | 900 kg | aucune | aucune |
| V2 | 40 GH | 600 kg | aucune | aucune |
| V3 | 80 GH | 1 200 kg | 20 GH et 200 kg | 10 GH et 200 kg du 1er novembre au 31 mars ; 30 GH et 200 kg du 1er avril au 31 octobre (S14-10) |
| V4 | non saisie | non saisie | — | — |

### 1.2 Caisses pour la jauge (valeurs fictives, sauf les coefficients donnés par François, D-089)
| Code | Coefficient en GH | Poids à vide | Place d'une caisse vide |
|---|---|---|---|
| GH | 1 | 2 000 g | celle d'une pleine |
| GB | 2/3 | 1 000 g | celle d'une pleine |
| PH | 1/2 | 1 000 g | celle d'une pleine |
| PB | 1/3 | 500 g | celle d'une pleine |

Produits : P1 (PH, 10 kg), P2 (PB, 5 kg), P3 (GB, 5 kg), P4 (GH, 10 kg), P5 (sans caisse, sac 25 kg, **encombrement 1/2 GH**), P6 (« caisse à préciser », 4,8 kg). Références dans l'outil de vente : « OTF-P1 » à « OTF-P6 ».

### 1.3 Clients fictifs (lus dans la source fictive)
| Client | Adresse (fictive) | Téléphone (fictif) | Observations |
|---|---|---|---|
| Client Alpha | 1 rue de l'Exemple, 00000 Fictiville | 00 00 00 00 01 | quai à l'arrière |
| Client Bêta | 2 rue de l'Exemple, 00000 Fictiville | 00 00 00 00 02 | appeler avant d'arriver |
| Client Gamma | 3 rue de l'Exemple, 00000 Fictiville | 00 00 00 00 03 | — |
| Client Delta | 4 rue de l'Exemple, 00000 Fictiville | 00 00 00 00 04 | — |
| Client Epsilon | 5 rue de l'Exemple, 00000 Fictiville | — | — |
| Client Zêta | 6 rue de l'Exemple, 00000 Fictiville | — | — |
| Client Êta | (adresse inconnue) | — | sert au cas « mention manquante » |
| Client Thêta | 8 rue de l'Exemple, 00000 Fictiville | — | n'est dans aucune tournée type |

### 1.4 Tournées types de livraison (jeudi)
| Tournée | Zone | Véhicule | Arrêts dans l'ordre |
|---|---|---|---|
| T-Sud | 63 | V1 | Alpha, Bêta, Gamma, Delta |
| T-Nord | 03 | V2 | Epsilon, Zêta, collecte « Point de rendez-vous Nord » (fermes Alouettes et Bouleau) |
| T-Est | 63 | V3 | Êta |
Chargement en plus récurrent de T-Nord : « caisses vides vers la plateforme principale », 20 GH vides, chargées à la collecte, déposées au retour.

### 1.5 Commandes du jeudi 17/12/2026 (source fictive)
| Commande | Client | Lignes (produit, ferme, colis, provenance : stock ou apport du jour) |
|---|---|---|
| C-01 | Alpha | P1 Bouleau 4 stock ; P4 Dolmen 2 stock ; P3 Alouettes 6 apport |
| C-02 | Bêta | P1 Alouettes 3 stock ; P2 Bouleau 9 apport |
| C-03 | Gamma | P4 Dolmen 3 stock ; P3 Combe 2 apport ; P6 Genêt 3 apport |
| C-04 | Delta | P5 Écureuils 4 stock |
| C-05 | Epsilon | P1 Bouleau 2 stock |
| C-06 | Zêta | P3 Combe 3 apport |
| C-07 | Thêta | P1 Alouettes 1 stock |
| C-08 | Êta | P4 Dolmen 1 stock |
Lignes de transit entre départements : P3 d'Alouettes pour Alpha et P2 de Bouleau pour Bêta (fermes remises à la collecte de T-Nord, zone 03 ; clients de T-Sud, zone 63) : « transit 03 vers 63 ».

## 2. Scénarios

### 2.1 Véhicules et jauge (lot 14.2)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14-01 | V1 ; 30 colis en GH et 30 en GB pesant 700 kg | 50 GH (83 %), 790 kg (88 %), vert | F15-T06 |
| S14-02 | on ajoute 4 colis de 10 kg en GH | 54 GH (90 %), 838 kg (93 %), orange | F15-T07 |
| S14-03 | 3 colis de P6 (« caisse à préciser ») dans la tournée | « incomplète : 3 colis non comptés », P6 nommé ; rien n'est deviné | F15-T08 |
| S14-04 | tournée avec V4 (sans capacité) | totaux en GH et en kg, sans pourcentage ni couleur | F15-T09 |
| S14-05 | 40 GH au départ, 10 livrés au 1er arrêt, 25 collectés au 2e | plus haut : 55 GH, atteint au 2e arrêt | F15-T10 |
| S14-06 | le coefficient de GB passe de 2/3 à 3/4 le 10/12 | une tournée du 9/12 garde 2/3 ; une du 10/12 prend 3/4 | F15-T11 |
| S14-07 | 9 PB, 2 PH, 3 GB | exactement 6 GH, sans arrondi | F15-T14 (équivalences) |
| S14-08 | même tournée de 50 GH avec V1 puis V2 | 83 % puis 125 % (rouge) | F15-T15 |
| S14-09 | V3 avant l'inscription de ses réserves par période (réserve par défaut seule) ; 57 GH et 700 kg | disponible 60 GH et 1 000 kg ; 95 %, orange ; réserve montrée à part | F15-T16 |
| S14-10 | V3 avec ses périodes : tournée de janvier, de juillet, puis réserve du jour 20 GH le 12/07 | disponible 70, 50, puis 60 GH ; le changement du jour est tracé | F15-T17 |
| S14-11 | « palettes vides » 4 GH et 40 kg, chargées au départ, déposées à l'arrêt 2 | la jauge augmente d'autant jusqu'à l'arrêt 2 | F15-T13 |
| S14-12 | 35 GH vides en chargement en plus | comptées à la place d'une GH vide, poids à vide compris | F15-T18 |

### 2.2 Lecture des commandes (lot 14.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14-13 | lecture des commandes du 17/12 dans la source fictive | 8 commandes, 13 lignes, 8 clients ; journal de lecture « complète » ; aucune écriture vers la source | LOG-03 |
| S14-14 | 1 000 appels demandés d'un coup au compteur | jamais plus de 8 par seconde ni 30 par minute (mesure sur l'horloge d'essai) | F21-T01 |
| S14-15 | budget de 100 appels : on en a fait 89 | le 90e passe, le 91e est refusé : arrêt et alerte ; le lendemain, le compteur repart | F21-T02 |
| S14-16 | la commande C-02 change dans la source (9 colis de P2 deviennent 7) | à la lecture suivante, la copie dit 7 ; la commande est marquée « changée » | F15-R20 |
| S14-17 | une ligne porte un produit dont la référence n'est rapprochée d'aucun produit du Cageot ; une autre n'a pas de provenance | la première est lue, signalée « produit inconnu », et rend la jauge incomplète ; la seconde est marquée « provenance à préciser », jamais devinée | LOG-05, D-105 |

### 2.3 Tournées du jour et garde-fous (lot 14.4)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14-18 | préparer le jeudi 17/12 | T-Sud : 4 arrêts ; T-Nord : 3 ; T-Est : 1 ; Thêta est « à placer » ; la validation est impossible | F15-T01, F15-T02 |
| S14-19 | Thêta est ajouté à T-Sud | 5 arrêts, Thêta « hors tournée type » | F15-T01 |
| S14-20 | sortir un client « reporté » sans motif, puis avec « client fermé » ; un autre « transporteur » | refus, puis accepté ; validation possible ; un déplacement ensuite remet « à valider de nouveau » | F15-T21 |
| S14-21 | T-Nord : la collecte charge les colis d'Alouettes et de Bouleau pour Alpha et Bêta | dans la jauge de T-Nord, de la collecte au retour, « dont transit » ; dans T-Sud, dès le départ | F15-T12 |
| S14-22 | créer une tournée ponctuelle T9, y déplacer Gamma depuis T-Sud, le mettre en premier | T-Sud et T9 recalculées ; la tournée type T-Sud garde Gamma | F15-T20 |
| S14-23 | T-Sud partie, Alpha livré : retirer, déplacer, changer le rang d'Alpha | refus, avec la raison ; la jauge montre ce qui reste à bord | F15-T22 |
| S14-24 | changer l'ordre de deux arrêts après le départ | accepté, tracé avec l'auteur ; la tournée n'est pas supprimée | F15-T04, F15-T20 |
| S14-25 | synthèse transporteur de T-Est (Êta sans adresse) et de T-Sud | chaque ligne : nom, adresse, colis, poids, téléphone, observations ; Êta signalé avant impression ; total colis et poids ; ni jauge, ni chargement en plus, ni réserve | F15-T14, F15-T19 |
| S14-26 | Delta est inscrit dans T-Sud et T-Est le jeudi | signalé | F15-R26 |
| S14-27 | supprimer T9 qui a des clients | confirmation demandée ; ses clients retournent « à placer » | F15-R26 |

### 2.4 Liste de préparation (lot 14.5)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14-28 | liste de T-Sud triée par produit, client, livraison, fournisseur, puis en unités, avec 5 coches faites | mêmes lignes, mêmes 5 coches | F16-T07 |
| S14-29 | provenance de chaque ligne ; filtre « apports du jour seulement » | stock ou apport du jour affiché ; le filtre ne montre que les apports ; l'avancement compte tout | F16-T08, F16-T11 |
| S14-30 | anomalies : manque de 2 colis, refus à l'agréage d'un colis avec photo, puis « Préparation terminée » | une seule requête, deux lignes ; personne ne valide sa propre saisie | F16-T09, F16-T10 |
| S14-31 | « Préparation terminée » avec 3 lignes non cochées | annonce « 3 lignes ne sont pas cochées », attend la confirmation ; ensuite la liste est figée ; « Rouvrir » prévient la coordination | F16-T13 |
| S14-32 | ligne de 6 colis : refus de 1, manque de 2, puis manque de 4 | les deux premiers acceptés ; le troisième refusé (« 3 colis au plus ») ; le manque de 2 validé : 4 colis prévus pour le client, « modifié à la préparation », jauge en baisse | F16-T14 |
| S14-33 | bon papier de T-Sud avec « stock seulement » | « LISTE PARTIELLE », le filtre, « n lignes sur N » ; le transit 03 vers 63 dans un bloc à part, hors de l'avancement | F16-T15, F16-R22 |

### 2.5 Livraison, caisses, fin de tournée (lot 14.6)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14-34 | Gamma : 3 GH (P4), 2 GB (P3), 3 caisses à préciser (P6) livrées ; 2 GH reprises | caisses déposées pré-remplies 3 GH et 2 GB ; pour P6, le type de caisse est demandé au livreur ; stock de caisses de Gamma mis à jour une seule fois, même si la validation est rejouée | F18-T06, F18-T03 |
| S14-35 | réserve de 3 colis sur une ligne de 2 ; « autre » sans commentaire ; « manquant » sans choix repris ou laissé | refus « 2 colis au plus » ; refus « préciser dans le commentaire » ; accepté, la caisse n'est pas comptée déposée | F17-T09, F17-T11 |
| S14-36 | client absent sans photo, puis avec photo | refus « photo du dépôt obligatoire », puis livré | F17-T11 |
| S14-37 | réserves sur T-Sud et T-Nord | toutes sur la même liste de requêtes de la coordination, avec la tournée | F17-T07 |
| S14-38 | Delta a 3 PH en compte et ne reçoit aucune PH ce jour ; le livreur en reprend 5 | avertissement, confirmation, livraison validée ; écart signalé | F18-T07 |
| S14-39 | T-Sud : tous les clients livrés, 2 GH reprises ; fin de tournée sans compteur ; puis compteur +96 km et 1 GH ramenée | refus « noter le compteur du camion au retour » ; terminée, 96 km, écart d'une GH en requête ; rouvrir une livraison rouvre la fin de tournée | F17-T13 |
| S14-40 | vente à la sauvette de 2 colis de P1 à Delta | requête « vente à la sauvette » ; 2 PH comptées déposées chez Delta | F17-T08 |
