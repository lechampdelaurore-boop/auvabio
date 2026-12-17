# Scénarios du lot 10 : rapports (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-128. Tout est **inventé** : fermes, produits, quantités, ventes. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) et le **jeu du [lot 10 bis](lot-10bis.md)** (§ 1 : conditionnements de référence, planification 2026-2027, ventes des semaines du 23/11, 30/11 et 7/12 « à jour au vendredi 11/12 à 9 h 20 », offres de la semaine du 14/12). Chaque scénario porte un identifiant S10-xx ; les tests du lot 10 les rejouent.

Le rapport compte dans l'**unité du produit planifiable** (carotte, poireau, pomme de terre : kg ; laitue : pièces). Chaque quantité se répartit jour par jour : planifié du mois ÷ jours du mois ; ventes de la semaine ÷ 7 (RAP-04, RAP-06). Les quantités s'affichent arrondies au kg ; les calculs se font sans arrondi.

## 1. Rappel des chiffres utiles
- Planification de décembre (31 jours) : carotte 2 480 kg (Alouettes 1 240, Bouleau 620, Combe 620) ; poireau 1 550 kg (Combe) ; pomme de terre 2 170 kg (Écureuils) ; laitue : rien (mai à octobre).
- Ventes en kg : carotte (colis 10 kg) 620, 660, 500 ; poireau (colis 5 kg) 220, 240, 180 ; pomme de terre (sac 25 kg) 900, 1 000, 750, pour les semaines du 23/11, 30/11 et 7/12. La semaine du 30/11 compte 1 jour en novembre et 6 en décembre.
- Offres de la semaine du 14/12, en kg : Alouettes carotte 200 (20 colis de 10 kg) ; Bouleau carotte 50 (10 colis de 5 kg) ; Combe poireau 150 (30 colis de 5 kg) ; le brouillon de Genêt ne compte pas.

## 2. Scénarios

### 2.1 Écran « Rapports » (lot 10.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10-01 | Claire ouvre « Rapports » depuis l'accueil | cinq cartes : « Consultation des offres » → Offres reçues, vue par produit ; « Mercuriale » → Mercuriale ; « Rapport planification » → Planification en cours ; « Rapport répartition (planifié, offert, vendu) » → Planifié, offert, vendu ; « Stocks longue conservation » → Stock, longue conservation ; une note : chaque tableau s'exporte en fichier CSV | RAP-01 |

### 2.2 « Planifié, offert, vendu » (lots 10.2 et 10.3), lu le lundi 14/12/2026 à 8 h 30
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10-02 | Claire ouvre le rapport sans rien choisir | période : décembre 2026 (mois en cours) ; « Ventes à jour au vendredi 11/12 à 9 h 20 : période incomplète » ; trois produits, par nom : carotte, poireau, pomme de terre ; la laitue n'apparaît pas | RAP-02, RAP-06, RAP-08 |
| S10-03 | Carotte, décembre | planifié **2 480 kg** (environ 248 colis) ; offert **250 kg** ; vendu **1 066 kg** (660 × 6/7 + 500 = 1 065,7) ; taux de réalisation **43 %** ; taux d'offre **10 %** ; par ferme : Alouettes 1 240 / 200 / 16 % ; Bouleau 620 / 50 / 8 % ; Combe 620 / 0 / 0 % | RAP-03 à RAP-07 |
| S10-04 | Poireau et pomme de terre, décembre | poireau : planifié 1 550, offert 150, vendu **386** (240 × 6/7 + 180), réalisation 25 %, offre 10 % ; pomme de terre : planifié 2 170 (environ 87 sacs), offert 0, vendu **1 607** (1 000 × 6/7 + 750), réalisation 74 %, offre 0 % | RAP-03 à RAP-07 |
| S10-05 | Claire choisit la semaine du 7/12 | carotte : planifié **560** (Alouettes 280, Bouleau 140, Combe 140), offert 0, vendu **500**, réalisation 89 % ; « période incomplète » (ventes à jour au 11/12, la semaine finit le 13/12) | RAP-02, RAP-04, RAP-06 |
| S10-06 | Claire choisit novembre | carotte : planifié 2 480, vendu **714** (620 + 660 × 1/7) ; poireau : vendu 254 (220 + 240 × 1/7) ; aucune offre ; période complète (finie le 30/11, ventes à jour au 11/12) | RAP-04, RAP-06 |
| S10-07 | Claire choisit la campagne 2026-2027 entière | carotte : planifié **19 840 kg** (2 480 × 8 mois), offert 250, vendu 1 780 ; période incomplète | RAP-02 |
| S10-08 | Chloé Combe a signalé un aléa « moins, 100 % » sur la carotte (lot 6) ; Claire relit décembre | Combe grisée sous la carotte, marquée « sans disponibilité » ; ses 620 kg planifiés restent comptés ; rien d'autre ne change | RAP-04, F04-R14 |
| S10-09 | Une ligne d'offre de 4 colis d'un produit « Carotte, vrac » sans poids net, pour Alouettes le 14/12 | elle n'est pas comptée ; le rapport dit « 1 ligne d'offre non comptée (conditionnement sans poids ni nombre de pièces) » sous la carotte | RAP-05 |
| S10-10 | Claire demande du 01/01/2026 au 31/03/2027, puis du 20/12 au 10/12 | refus : « au plus 400 jours » ; « la fin de la période est avant son début » | RAP-02 |

### 2.3 Exports CSV (lots 10.2 et 10.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S10-11 | Claire exporte « Planifié, offert, vendu » de décembre | fichier `planifie-offert-vendu-2026-12-01-2026-12-31.csv` ; première ligne : `Produit planifiable;Ferme;Unité;Planifié;Offert;Vendu;Taux d'offre (%);Taux de réalisation (%);Sans disponibilité` ; carotte : `Carotte;Alouettes;kg;1240;200;;16;;non` … puis `Carotte;Total;kg;2480;250;1065,7;10;43;` ; 8 lignes de chiffres (carotte : 3 fermes et le total ; poireau et pomme de terre : 1 ferme et le total) ; au journal des accès : « export planifie_offert_vendu : 8 lignes », par Claire | RAP-09, RAP-10 |
| S10-12 | Béatrice Bureau exporte le stock | fichier `stock-2026-12-14.csv` ; une ligne par lot non vide du jeu de base : 6 lignes (L-26-00007, vide, n'y est pas), avec numéro, produit, ferme, type, zone, colis, entré le, âge en jours, DLC ; au journal des accès, par Béatrice | RAP-09, RAP-10 |
| S10-13 | Claire exporte les offres reçues de la livraison du lundi 14/12 (magasin) et la planification en cours 2026-2027 | offres : une ligne par ferme et produit (Alouettes, P1, 20 colis, envoyée) ; planification : une ligne par ferme, produit planifiable et débouché, douze colonnes de mois de mai à avril, dans l'unité du produit planifiable ; chaque export au journal des accès | RAP-09, RAP-10 |
| S10-14 | Anne Alouettes (ferme) ou Bastien Bâtiment demande le rapport ou un export | refus : action réservée à la coordination et au bureau ; rien au journal des exports | RAP-10 |
