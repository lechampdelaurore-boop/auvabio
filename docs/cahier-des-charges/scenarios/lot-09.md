# Scénarios du lot 9 : relevé d'inventaire du bâtiment (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-125. Tout est **inventé** : personnes, zones, lots, heures. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (Bastien Bâtiment, Claire Coordination, Béatrice Bureau, Anne Alouettes ; zones chambre froide, chambre chaude, entrepôt, dans cet ordre de relevé ; lots L-26-00001 à L-26-00007 du § 1.5). Chaque scénario porte un identifiant S09-xx et cite les règles du [modèle des données § 16](../modele-des-donnees.md) qu'il couvre.

Rappel du stock par zone (jeu de base) : chambre froide L-26-00001 (P1, Alouettes), L-26-00002 (P1, Bouleau), L-26-00003 (P3, Combe), L-26-00006 (P6, Genêt), et L-26-00007 vide ; chambre chaude L-26-00004 (P4, Dolmen) ; entrepôt L-26-00005 (P5, Écureuils).

## 1. Jeu du lot 9

### 1.1 Réglages
| Réglage | Valeur de départ |
|---|---|
| `stock.releve.jours` | mardi et vendredi |
| `stock.releve.zones_par_jour` | vide : toutes les zones chaque jour de relevé |
| `stock.releve.alerte_jours` | 21 |

### 1.2 Relevés déjà faits (requêtes de relevé, saisies par Bastien)
| Relevé | Zone | Saisi le | État |
|---|---|---|---|
| R0 | chambre chaude | vendredi 20/11/2026 à 7 h 10 | validé par Claire |
| R1 | chambre froide | vendredi 11/12/2026 à 7 h 20 | validé par Claire |

L'entrepôt n'a jamais été relevé.

## 2. Scénarios

### 2.1 Jours et zones de relevé (lot 9.2)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S09-01 | Mardi 15/12 à 7 h, Bastien lit le calendrier des relevés | jour de relevé ; à relever, dans l'ordre : chambre froide (dernier relevé vendredi 11/12 à 7 h 20, validé), chambre chaude (vendredi 20/11, 25 jours), entrepôt (jamais) | INV-01, INV-02, INV-04 |
| S09-02 | Bastien envoie le relevé R2 de la chambre froide saisi à 7 h 30 ; à 8 h, il relit | chambre froide : « relevée aujourd'hui à 7 h 30 », en contrôle ; à relever : chambre chaude, entrepôt | INV-03, INV-04 |
| S09-03 | Bastien laisse un relevé de l'entrepôt en brouillon ; Claire annule un autre relevé de l'entrepôt | l'entrepôt n'a toujours aucun relevé : il reste à relever | INV-03 |
| S09-04 | Mercredi 16/12 à 9 h | pas un jour de relevé ; prochain jour : vendredi 18/12 ; rien « à relever » ; un relevé de la chambre chaude saisi ce mercredi compte quand même comme son dernier relevé | INV-01, INV-04 |
| S09-05 | Claire règle les zones par jour : mardi la chambre froide ; vendredi la chambre chaude et l'entrepôt. Mardi 15/12 à 8 h, puis vendredi 18/12 à 7 h | mardi : plus rien à relever (chambre froide relevée à 7 h 30) ; vendredi : chambre chaude et entrepôt à relever, pas la chambre froide | INV-02 |
| S09-06 | Jeudi 17/12 à 9 h, Claire et Béatrice lisent « ma journée » | zones en retard : chambre chaude (27 jours depuis le 20/11) et entrepôt (jamais relevé) ; la chambre froide n'y est pas | INV-05 |
| S09-07 | Claire passe le délai d'alerte à 30 jours | seul l'entrepôt reste en retard | INV-05 |
| S09-08 | Claire crée une zone « quai » sans aucun lot ; elle désactive ensuite l'entrepôt | « quai » n'apparaît ni à relever ni en retard ; l'entrepôt non plus une fois désactivé | INV-02 |
| S09-09 | Un réglage illisible (jours « 0 » et « 8 », délai « 0 ») | la valeur de départ s'applique (mardi et vendredi ; 21 jours) ; rien ne casse | INV-01, INV-05 |
| S09-10 | Anne (ferme) demande le calendrier des relevés | refus : réservé au bâtiment, à la coordination et au bureau ; Bastien, Claire et Béatrice le lisent | INV-10 |

### 2.2 Relever le stock sur le téléphone (lot 9.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S09-11 | Mardi 15/12, Bastien ouvre « Relever le stock », chambre froide | 4 lots dans l'ordre des numéros (L-26-00001, 00002, 00003, 00006), avec produit, conditionnement et ferme, **sans quantité attendue** ; « 0 sur 4 lots comptés » ; le lot vide L-26-00007 n'est pas dans la liste | INV-06, INV-08 |
| S09-12 | Sur L-26-00001 : +, +, −, −, − ; puis « Non trouvé » sur L-26-00006 | 1, 2, 1, 0, 0 (jamais sous 0) ; « 2 sur 4 lots comptés » (un lot à 0 est compté) | INV-08 |
| S09-13 | « Scanner », ou tape : « L-26-00002 », « 3 », « 4 », « 7 », « 99 », puis « 1 » une fois qu'un lot L-26-00011 existe aussi | L-26-00002 puis L-26-00003 mis en avant ; « L-26-00004 est attendu en chambre chaude » ; pour « 7 » (lot vide) comme pour « 99 » (inconnu) : « Aucun lot en stock ne porte ce numéro : s'il est là, ajoutez-le comme lot non prévu » ; « plusieurs lots finissent par 1 : tapez plus de chiffres » | INV-07 |
| S09-14 | Lot non prévu : Bastien tape « po », puis « poi » | rien avant trois lettres ; puis les produits dont le nom contient « poi » ; il choisit, laisse la ferme « à identifier », 3 colis | INV-08, E-25 |
| S09-15 | Bastien regarde « Mes relevés envoyés » après que Claire a renvoyé la ligne L-26-00002 de R2 avec « recompter, palette du fond » | R2 : « en contrôle », une ligne renvoyée avec « recompter, palette du fond » ; R1 : « validé » ; R0 n'y est plus (plus de 14 jours) | INV-09 |
| S09-16 | L'accueil le mardi 15/12 à 8 h | Bastien : « Relevé du stock aujourd'hui : chambre chaude, entrepôt » ; Claire et Béatrice : « Zones pas relevées depuis plus de 21 jours : chambre chaude (25 jours), entrepôt (jamais) » | INV-04, INV-05 |
