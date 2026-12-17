# Scénarios du lot 7 : prix communs et mercuriale (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-121. Tout est **inventé** : fermes, produits, quantités, **prix**, heures. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, personnes, produits P1 à P6, lots L-26-00001 à 00007, calendrier fictif) et les dates de vente D1, D2, D3 du [lot 5](lot-05.md#11-dates-de-vente-utilisées-calendrier-fictif-du-jeu-de-base). Chaque scénario porte un identifiant (S07-01…) repris tel quel par le test automatique. Modèle : [modèle des données § 12](../modele-des-donnees.md#12-lot-7--prix-communs-et-mercuriale-d-119-d-121). « Refus » veut dire : rien ne change, un message clair s'affiche, une ligne est écrite au journal. Sauf mention « suite de S07-xx », chaque scénario part du jeu du § 1.

## 1. Jeu du lot 7

### 1.1 Prix fictifs (saisis par Claire, coordination, valables à partir du 1/12/2026)
| Produit | Unité | Prix de l'unité | Prix du colis |
|---|---|---|---|
| P1 Carotte colis 10 kg | kg | 1,20 € | 12,00 € |
| P2 Carotte colis 5 kg | kg | 1,20 € (commun) | 6,00 € |
| P3 Poireau colis 5 kg | kg | 2,10 € | 10,50 € |
| P4 Butternut colis 10 kg | kg | 1,60 € | 16,00 € |
| P5 Pomme de terre sac 25 kg | kg | 0,90 € | 22,50 € |
| P6 Laitue pièce x12 | pièce | 0,95 € | 11,40 € |

### 1.2 Offres de la date de vente D1 (lundi 14/12/2026, magasin)
| Ferme | État | Lignes |
|---|---|---|
| Alouettes | validée | P1 12 colis, P3 6 colis |
| Combe | envoyée (pas encore validée) | P1 5 colis |
| Dolmen | validée | P4 20 colis |
| Genêt | brouillon | P6 3 colis |

### 1.3 Stock (jeu de base)
P1 : 16 colis (L-26-00001, 6 ; L-26-00002, 10) ; P3 : 8 ; P4 : 40 ; P5 : 30 ; P6 : 4 (L-26-00006, DLC 10/12) ; P2 : 0. Ajouté pour S07-13 : L-26-00008, P1, Alouettes, **transit**, 5 colis.

## 2. Scénarios

### 2.1 Prix (lot 7.2, écran 7.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S07-01 | Jeudi 10/12 : Claire saisit le prix de P1 : 1,20 € le kg, valable à partir d'aujourd'hui | prix du colis 12,00 € ; la saisie garde le jour, l'heure et Claire ; l'historique du produit la montre | E-04, PRX-02, PRX-04 |
| S07-02 | Claire ouvre la saisie de P6 et de P5 | unité proposée : la pièce pour P6 (12 pièces, colis 11,40 € à 0,95 €), le kilo pour P5 (sac 22,50 € à 0,90 €) ; pour P5, l'unité « pièce » est refusée (pas de nombre de pièces) | PRX-02 |
| S07-03 | Anne (Alouettes) tente de fixer un prix par l'API ; Béatrice (bureau) aussi | refus pour les deux (droits) ; les deux peuvent lire les prix | E-04, PRX-01 |
| S07-04 | Claire saisit pour P2 un prix particulier au débouché restauration collective : 1,05 € le kg | P2 coûte 5,25 € le colis pour D3 (restauration, 16/12) et reste à 6,00 € pour D2 (magasin, 16/12) | PRX-03 |
| S07-05 | Claire saisit pour P1 un nouveau prix, 1,30 € le kg, valable à partir du 16/12 | D1 (14/12) garde 12,00 € le colis ; D2 (16/12) passe à 13,00 € ; l'ancien prix reste dans l'historique | PRX-04 |
| S07-06 | Le 10/12, Claire saisit un prix valable à partir du 1/12 | refus : « un prix ne peut pas valoir pour un jour passé » | PRX-04 |
| S07-07 | Claire tape 21,00 € le kg pour P3 (avant 2,10 €) | confirmation demandée : « P3 : 21,00 € le kg, avant 2,10 € » ; sans confirmation, rien n'est écrit ; confirmée, le prix est saisi | PRX-05 |
| S07-08 | Claire retire le prix de P5 à partir du 12/12 | P5 n'a plus de prix pour D1 ; l'historique montre « prix retiré » | PRX-04, MER-08 |
| S07-09 | Anne ouvre son offre pour D1 (P1 12 colis, P3 6 colis) | chaque ligne montre son prix (12,00 € et 10,50 € le colis) et son montant (144,00 € et 63,00 €) ; total 207,00 € HT, commission incluse ; le libellé complet « Prix de vente client HT, commission incluse » une seule fois ; aucun champ de prix modifiable | E-04, E-35, E-37, MER-11 |

### 2.2 Mercuriale (lot 7.2, écrans 7.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S07-10 | Vendredi 11/12, 11 h : Claire ouvre la mercuriale de D1 | P1 : offert 17 dont 5 à valider, stock 16, disponible 33, 12,00 € ; P3 : 6, 8, 14, 10,50 € ; P4 : 20, 40, 60, 16,00 € ; P5 : 0, 30, 30, 22,50 € ; bandeau « 5 colis viennent d'offres pas encore validées » ; le brouillon de Genêt ne compte pas | F06-T01, MER-01, MER-02, MER-05 |
| S07-11 | Claire ouvre D2 (magasin) puis D3 (restauration), toutes deux le 16/12 | le stock de P4 (40) paraît dans les deux, avec la mention « stock commun à tous les débouchés » | MER-03 |
| S07-12 | (D1) Le lot L-26-00006 de P6 a une DLC au 10/12, avant la livraison du 14/12 | P6 n'a pas de ligne (aucune offre comptée, aucun stock vendable) | F06-R02, MER-03 |
| S07-13 | Le lot L-26-00008 de P1 (transit, 5 colis) est au stock | il ne compte pas : P1 reste à 16 colis de stock | MER-03 |
| S07-14 | (suite de S07-10) Claire refuse la ligne P1 de Combe (« calibre non conforme ») | P1 : offert 12, disponible 28 ; le bandeau « à valider » disparaît | F06-T02, MER-02 |
| S07-15 | (D1) Une commande d'un client existe dans l'outil de vente | rien n'est retranché ; l'écran affiche « commandes prises : pas encore lues dans l'outil de vente » | MER-04, D-077 |
| S07-16 | (suite de S07-10) Claire publie D1 (aucune version avant) | version 1, publiée le 11/12 à 11 h 05 par Claire, 4 lignes ; tableau prêt à recopier, première ligne « P1 Carotte colis 10 kg · colis 10 kg · 33 · 1,20 € le kg · 12,00 € » ; aucun nom de ferme dans la version ni dans le tableau | F06-T06, MER-06, MER-10 |
| S07-17 | (suite de S07-16) 11 h 30 : un changement de disponibilité d'Alouettes, P1 de 12 à 14, est validé | la mercuriale recalculée montre « P1 : 33 → 35 » ; « Ne voir que les changements et alertes » ne garde que P1 ; la version 1 n'a pas changé | F06-T03, MER-06, MER-07 |
| S07-18 | (suite de S07-16) Claire corrige la ligne P4 de Dolmen de 20 à 200 colis, puis publie | disponible 240 contre 60 : la publication demande une confirmation « P4 : 60 → 240 » ; confirmée, version 2 | F06 § 7, MER-08 |
| S07-19 | (suite de S07-16) Ugo (coordination) a ouvert la mercuriale avant la version 1 ; il publie en disant n'avoir vu aucune version | refus pour conflit : « la version 1 a été publiée entre-temps par Claire » ; rien n'est publié | MER-09, E2.1 |
| S07-20 | (suite de S07-08) Claire ouvre D1 | P5 en alerte « Prix client manquant pour P5 » ; publiée, la version n'a pas de ligne P5 ; l'écran le dit | F06 § 7, MER-08 |
| S07-21 | Une date de vente annulée ; une date de vente dont la livraison est passée | publication refusée pour les deux ; la mercuriale reste lisible | MER-09 |
| S07-22 | Béatrice (bureau) ouvre la mercuriale de D1 ; Anne (Alouettes) l'appelle par l'API | Béatrice la lit sans bouton « Publier » ; Anne reçoit un refus (droits) | MER-09, MER-11 |
| S07-23 | (suite de S07-16) Claire saisit pour P1 un prix de 1,25 € le kg valable dès le 11/12 | la mercuriale de D1 montre « P1 : 12,00 € → 12,50 € » ; la version 1 garde 12,00 € | MER-06, MER-07 |
| S07-24 | P7 « Carotte colis 10 kg restauration » (réservé à la restauration collective, lot 5) a du stock | il paraît dans la mercuriale de D3, jamais dans celle de D1 ou D2 | MER-01 |
| S07-25 | Un lot de P3 a une DLC au 16/12, deux jours après la livraison de D1 | la ligne P3 porte « DLC proche » | MER-03 |
