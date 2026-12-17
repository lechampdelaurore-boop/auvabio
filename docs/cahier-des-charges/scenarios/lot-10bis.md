# Scénarios du lot 10 bis : aide aux entrées en stock (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-124. Tout est **inventé** : fermes, produits, ventes, quantités, minimums. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, personnes, produits P1 à P6, stock du § 1.5, calendrier du § 1.4) et les conditionnements de référence du [lot 6](lot-06.md) (§ 1.1). Chaque scénario porte un identifiant (S10B-01…) repris tel quel par le test automatique. Modèle : [modèle des données § 15](../modele-des-donnees.md#15-lot-10-bis--aide-aux-entrées-en-stock-d-119-d-124). Écran : maquette principale validée (v25, D-119), « Entrées en stock ».

Toutes les quantités de l'écran sont en **colis du conditionnement de référence** du produit planifiable (carotte : colis 10 kg ; poireau : colis 5 kg ; pomme de terre : sac 25 kg ; laitue : colis de 12 pièces). Un colis d'un autre conditionnement se convertit par son poids net ou son nombre de pièces (un colis de carotte de 5 kg = ½ colis de 10 kg).

## 1. Jeu du lot 10 bis

### 1.1 Réglage et minimums
| Réglage | Valeur de départ |
|---|---|
| `entrees.semaines_moyenne` | 3 (ventes prévues = moyenne des trois semaines précédentes) |

Minimum de livraison (colis par livraison, réglé par Claire sur la fiche de la ferme, Q-058) : Alouettes 4, Bouleau 3, Combe 15, Écureuils 8, Genêt 3 ; Dolmen : aucun.

### 1.2 Planification 2026-2027 (lots fictifs ajoutés pour ce jeu)
| Lot | Produit planifiable | Quantité par mois | Mois | Parts |
|---|---|---|---|---|
| 1 | Carotte, tous débouchés | 2 480 kg | août à mars | Alouettes ½, Bouleau ¼, Combe ¼ |
| 2 | Poireau, tous débouchés | 1 550 kg | octobre à février | Combe 1 |
| 3 | Laitue, magasin | 1 240 pièces | mai à octobre | Alouettes 1 |
| 4 | Pomme de terre, tous débouchés | 2 170 kg | septembre à avril | Écureuils 1 |

Planifié de la semaine du lundi 14/12/2026 (7 jours de décembre, mois de 31 jours, arrondi au colis le plus proche) : carotte Alouettes 280 kg = **28** colis, Bouleau 140 kg = **14**, Combe **14** ; poireau Combe 350 kg = **70** ; pomme de terre Écureuils 490 kg = **20** (19,6) ; laitue : rien (hors période).

### 1.3 Ventes (colis du conditionnement de référence)
Saisies par Claire le vendredi 11/12/2026, « ventes à jour au vendredi 11/12 à 9 h 20 » (fichier exporté de l'outil de vente).

| Semaine du | Carotte | Poireau | Pomme de terre |
|---|---|---|---|
| 23/11 | 62 | 44 | 36 |
| 30/11 | 66 | 48 | 40 |
| 7/12 | 50 | 36 | 30 |

### 1.4 Offres de la semaine du 14/12
| Ferme | Date de vente | État | Lignes |
|---|---|---|---|
| Alouettes | lundi 14/12, magasin | envoyée | P1 Carotte colis 10 kg : 20 |
| Bouleau | mercredi 16/12, magasin | validée | P2 Carotte colis 5 kg : 10 (= 5 colis de 10 kg) |
| Combe | jeudi 17/12, magasin | envoyée | P3 Poireau colis 5 kg : 30 |
| Genêt | jeudi 17/12, magasin | brouillon | P1 : 15 (pas comptée) |

Stock le lundi 14/12 à 8 h : celui du jeu de base (§ 1.5), inchangé : carotte 16 colis (L-26-00001 : 6, L-26-00002 : 10, L-26-00007 : 0), poireau 8, laitue 4 ; pomme de terre 30 sacs et butternut 40 colis **en longue conservation** (montrés à part, pas comptés).

## 2. Scénarios

### 2.1 Ventes (lot 10 bis.2, écran 10 bis.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10B-01 | Claire saisit les ventes du § 1.3, « à jour au vendredi 11/12 à 9 h 20 » | ventes enregistrées ; l'écran affiche « Ventes à jour au vendredi 11/12 à 9 h 20 » | ENT-03, ENT-04 |
| S10B-02 | Claire saisit des ventes de butternut, puis −3 colis de carotte, puis une semaine qui commence un mardi | refus dans chaque cas, avec le motif : « Courge butternut n'a pas de conditionnement de référence » ; « nombre de colis de 0 à 100 000 » ; « une semaine commence un lundi » | ENT-03 |
| S10B-03 | Claire importe un fichier de trois lignes dont une porte un produit planifiable inconnu (« Navet ») | tout le fichier est refusé, la ligne fautive est citée ; rien n'est enregistré | ENT-03 |

### 2.2 L'écran de la semaine du 14/12 (lundi 14/12, 8 h 30)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10B-04 | Claire ouvre « Entrées en stock », semaine du 14/12 | carotte : ventes 62 · 66 · 50, la semaine du 7/12 marquée « incomplète » (ventes à jour au vendredi 11/12, avant la fin de la semaine) ; ventes prévues **59** ; offres **25** (Alouettes 20, Bouleau 10 colis de 5 kg = 5) ; stock **16** ; à faire entrer **18** ; état « à faire entrer : 18 » ; l'offre en brouillon de Genêt ne compte pas | ENT-04 à ENT-08 |
| S10B-05 | Claire déplie la carotte | une ligne par ferme : Alouettes planifié 28, offert 20, écart −8, proposé **5** ; Bouleau 14, 5, −9, **5** ; Combe 14, 0, −14, **8**, signalée « planifiée, aucune offre » ; total 18 pour un besoin de 18 (partage au prorata du reste, 18 × 8/31, 9/31 et 14/31, reste attribué au plus grand reliquat) | ENT-09, ENT-10 |
| S10B-06 | Poireau et pomme de terre | poireau : prévues 43, offres 30, stock 8, à faire entrer 5, Combe **5** ; pomme de terre : prévues 35, offres 0, stock 0 (« + 30 colis en longue conservation »), besoin 35, Écureuils **20** (tout son planifié), état « risque de rupture : manque 15 » | ENT-07, ENT-10 |
| S10B-07 | Laitue et butternut | laitue : stock 4, « ventes non saisies » : aucune proposition ; butternut : rangée dans « Sans conditionnement de référence », avec un lien vers la fiche du produit planifiable | ENT-02, ENT-06 |
| S10B-08 | Les quatre compteurs en tête | à faire entrer : 3 (carotte, poireau, pomme de terre) ; risque de rupture : 1 (pomme de terre) ; planifiées sans offre : 1 (Écureuils, aucune offre cette semaine) ; sous leur minimum : 1 (Combe : 8 + 5 = 13 colis pour un minimum de 15) | ENT-11, ENT-12 |
| S10B-09 | Claire passe Combe carotte de 8 à 10 et Bouleau de 5 à 3 | les deux lignes portent « modifié (proposé : 8) » et « modifié (proposé : 5) » ; Combe : 15, n'est plus sous son minimum ; Bouleau : 3, égal à son minimum ; total carotte 18 ; « Remettre la proposition » revient aux valeurs proposées | ENT-10, ENT-12 |

### 2.3 Préparer la commande de stock
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10B-10 | Sans rien changer, Claire prépare la commande de stock pour le jeudi 17/12, sans motif pour Combe | refus : « Combe : 13 colis, sous son minimum de 15 : donnez un motif pour la garder, ou passez-la à 0 » | ENT-12, ENT-13 |
| S10B-11 | Même chose avec le motif « elle livre aussi ses œufs ce jour-là » | un brouillon de commande de stock pour le jeudi 17/12 : Alouettes P1 5 ; Bouleau P1 5 ; Combe P1 8 et P3 5 ; Écureuils P5 20 ; aucune ferme ne le voit ; le motif est gardé au journal avec la préparation ; Claire l'envoie ensuite depuis « Commandes de stock » (lot 8) | ENT-13, CST-03, F12-T12 |
| S10B-12 | Claire choisit le mercredi 16/12, ou met 3 colis de butternut | refus : « le stock se livre le lundi ou le jeudi (réglage) » ; « Courge butternut n'a pas de conditionnement de référence » | ENT-13, CST-02 |
| S10B-13 | Après l'envoi de la commande (S10B-11), Claire rouvre l'écran | carotte : commandé 18 (5, 5, 8) ; besoin 59 − 25 − 16 − 18 = 0 : « couvert » ; poireau et pomme de terre de même (pomme de terre : manque 15 toujours signalé) | ENT-08, ENT-14 |
| S10B-14 | Combe répond « Je livrerai une partie » : carotte 8 → 4 (lot 8) | carotte : commandé 14 (Combe : demandé 8, promis 4) ; besoin 4 ; Combe n'est plus proposée pour la carotte cette semaine (« a déjà réduit ») ; proposition Alouettes **2**, Bouleau **2** (reste 3 et 4) : c'est le report du manque sur d'autres fermes, par une nouvelle commande à préparer | ENT-10, ENT-14, CST-10 |
| S10B-15 | Lundi 14/12 à 10 h, un lot de 5 colis de P1 d'Alouettes entre en stock (réception) | Alouettes, carotte : « entré : 5 » ; stock carotte 21 | ENT-14 |

### 2.4 Aléa, ventes corrigées, droits, « ma journée », traces
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10B-16 | Dans le jeu du § 1 (avant S10B-11), Combe a signalé un aléa « carotte, moins, 100 % » | Combe grisée pour la carotte, « sans disponibilité (aléa du …) », rien ne lui est proposé ; Alouettes **8**, Bouleau **9** (tout leur reste) ; « risque de rupture : manque 1 » | ENT-09, PLA-11, F04-R14 |
| S10B-17 | Claire corrige la semaine du 7/12 (carotte 56, poireau 40, pomme de terre 33), « à jour au lundi 14/12 à 7 h » | la marque « incomplète » disparaît ; prévues : carotte 61, poireau 44, pomme de terre 36 ; le journal garde l'avant et l'après | ENT-03, ENT-04 |
| S10B-18 | Béatrice (bureau) ouvre l'écran, puis essaie de saisir des ventes et de préparer ; Anne (ferme) essaie d'ouvrir l'écran ; Claire met −1 comme minimum de Bouleau | Béatrice lit tout ; ses deux gestes sont refusés (droits) ; Anne est refusée (droits) ; le minimum négatif est refusé | ENT-15 |
| S10B-19 | « Ma journée » de Claire, lundi 14/12 à 8 h | « Entrées en stock, semaine du 14/12 : 3 produits à faire entrer, 1 risque de rupture » | ENT-11 |
| S10B-20 | Le journal | chaque saisie de ventes (avant, après, à jour au), chaque minimum changé et chaque préparation (lignes, motifs des fermes gardées sous leur minimum) : qui, quand | ENT-15 |
