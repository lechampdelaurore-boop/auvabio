# Scénarios des écrans du lot 14 : préparation et tournée (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-131. Tout est **inventé**. Données de départ : le [jeu du lot 14](lot-14.md#1-jeu-du-lot-14) (véhicules V1 à V4, caisses, clients Alpha à Thêta, tournées types T-Sud, T-Nord, T-Est, commandes C-01 à C-08 du jeudi 17/12/2026 dans la source fictive). Personnes : Claire Coordination, Bastien Bâtiment (chauffeur-livreur), Béatrice Bureau. Chaque scénario porte un identifiant S14E-xx ; les essais des écrans du lot 14 les rejouent. Les règles de calcul déjà essayées au lot 14 (S14-01 à S14-40) ne sont pas répétées : ici, ce que chaque écran montre et permet.

## 1. Tournées (coordination, lot 14.9)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14E-01 | Claire ouvre « Tournées » pour le jeudi 17/12, rien n'est encore lu | « Commandes du jour pas encore lues » ; bouton « Lire les commandes » ; le compteur d'appels du jour est affiché | LOG-08 |
| S14E-02 | Elle lit les commandes, puis « Préparer les tournées du jour » | trois cartes : T-Sud (V1, 4 clients), T-Nord (V2, 2 clients et la collecte), T-Est (V3, 1 client) ; en tête « À placer » : Client Thêta, 1 colis ; « Valider les tournées de jeudi » impossible : « il reste 1 client à placer » | LOG-08, S14-18 |
| S14E-03 | Chaque carte montre sa jauge | volume et poids au plus haut, pourcentages, couleur ; T-Sud « incomplète » tant que P6 (caisse à préciser, chez Gamma) est à bord, avec P6 nommé ; rien n'est deviné | LOG-08, LOG-05 |
| S14E-04 | Claire place Thêta dans T-Sud, en position 2 | Thêta en 2e, marqué « hors tournée type » ; « À placer » vide ; la jauge de T-Sud se recalcule ; le journal dit « Thêta ajouté à T-Sud (rang 2), par Claire » | LOG-08, S14-19 |
| S14E-05 | Elle remonte Gamma d'un rang, puis le déplace vers T-Est, puis le retire | chaque geste change la carte et s'inscrit au journal ; retiré, Gamma revient dans « À placer » | LOG-08 |
| S14E-06 | Elle choisit pour Gamma « Reporter » sans motif, puis avec « client fermé » ; pour un autre « Retrait à la plateforme » | refus « motif obligatoire », puis accepté ; une carte « Retrait à la plateforme » sans véhicule ni jauge reçoit le client | LOG-08, S14-20 |
| S14E-07 | « Valider les tournées de jeudi », puis T-Sud « Partie » | validées ; un changement ensuite remet « à valider de nouveau » ; partie : la jauge au départ est gardée, un arrêt livré ne se déplace plus | LOG-08, S14-23 |
| S14E-08 | Onglet « Les tournées types » : Claire ajoute Thêta en fin de T-Sud | la tournée type change ; la tournée du jour déjà préparée ne bouge pas | LOG-09 |
| S14E-09 | « Synthèse transporteur » de T-Est | page à imprimer : Êta signalé (adresse manquante) avant l'impression ; ni jauge, ni chargement en plus | LOG-13, S14-25 |
| S14E-10 | Réglages : V4 reçoit une capacité de 50 GH ; le poids à vide de PB est effacé | la jauge d'une tournée avec V4 montre un pourcentage ; avec PB sans poids, la jauge en poids est « incomplète : poids à vide de PB inconnu » | LOG-10, LOG-05 |

## 2. Préparer et bon papier (bâtiment, lot 14.10)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14E-11 | Bastien ouvre « Préparer » T-Sud au téléphone, tri par produit | en tête de chaque lot son total (P1 de Bouleau : 4 colis pour Alpha), « Tout pris » ; avancement 0 sur N ; le transit 03 vers 63 (P3 d'Alouettes, P2 de Bouleau) dans un bloc à part | LOG-11, LOG-12 |
| S14E-12 | Lot P4 de Dolmen (2 pour Alpha, 3 pour Gamma) : « pris 3 sur 5 » | le lot reste « à finir » ; les clients restent à cocher | LOG-12 |
| S14E-13 | Il coche Alpha et Gamma, passe au tri par client, puis en unités | mêmes coches ; quantités en unités (kg ou pièces) | LOG-11, S14-28 |
| S14E-14 | Manque de 2 colis sur la ligne P2 de Bouleau pour Bêta (9 colis), puis refus à l'agréage d'1 colis sans photo, puis avec photo | manque noté ; refus « photo obligatoire » puis noté ; « Préparation terminée » annonce les lignes non cochées, demande confirmation, puis fige la liste ; une seule requête à la coordination | LOG-11, S14-30, S14-31 |
| S14E-15 | Filtre « stock seulement », puis « Bon papier » | « LISTE PARTIELLE », le filtre, « n lignes sur N » ; page sans menu, à imprimer | LOG-13, S14-33 |

## 3. Tournée du livreur (bâtiment, lot 14.11)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14E-16 | Bastien ouvre « Tournée » T-Sud | « 0 livraison faite sur 4 » ; clients dans l'ordre ; pour Alpha : adresse, GPS, produits, emballages déposés pré-remplis (PH, GH, GB) avec le solde avant → après | LOG-14 |
| S14E-17 | Chez Gamma : 2 GH reprises, « + Planches, palettes ou palox » : 1 palette EUR déposée ; note « livrer par l'entrée du personnel » ; réceptionnaire « Cuisinier » ; « Valider la livraison » | livrée ; solde de Gamma : GH et palette EUR mis à jour ; la note arrive dans « Notes des livreurs » | LOG-14, LOG-15, LOG-16 |
| S14E-18 | Chez Delta : « Client absent » sans photo, puis avec photo | refus « photo du dépôt obligatoire », puis livrée | LOG-14, S14-36 |
| S14E-19 | Chez Bêta : réserve « détérioré » de 1 colis, reprise, avec photo ; vente à la sauvette de 1 colis de P1 | à la validation, la réserve et la vente partent en requête ; « 3 livraisons faites sur 4 » | LOG-14, S14-37, S14-40 |
| S14E-20 | Chez Alpha : « Corriger la position » | une position proposée part en requête ; tant qu'elle n'est pas validée, le GPS garde l'ancienne | LOG-17 |
| S14E-21 | « Changer l'ordre des clients » : Delta avant Bêta | accepté, tracé avec l'auteur ; la coordination le voit au journal | LOG-14, S14-24 |
| S14E-22 | Fin de tournée : avant le dernier client, puis compteur +96 km et 1 GH ramenée | « il reste 1 client » ; puis terminée, 96 km, écart d'une GH en requête | LOG-14, S14-39 |
| S14E-28 | Chez Gamma, livré avec 2 GH reprises : au départ, le client rend 1 GH de plus ; « Corriger après coup », « Emballages », GH reprises + 1 | l'écran montre le solde de Gamma en GH avant et après (− 1) ; envoyé : Gamma reste « livré », repère « RECTIFIÉ » ; réceptionnaire et note inchangés ; un mouvement « rectification » de − 1 GH ; la fin de tournée proposera 3 GH ramenées pour Gamma | LOG-21 |
| S14E-29 | Chez Bêta, livré (réserve déjà validée) : « Corriger après coup », « Ajouter une réserve », produit manquant, 1 colis | une ligne nouvelle « ajoutée après validation » part à la coordination ; la réserve déjà validée ne bouge pas ; la caisse du colis manquant sort des caisses déposées dans le même rectificatif, montrée avant l'envoi | LOG-21, F17-R16 |
| S14E-30 | Fin de tournée de T-Sud envoyée ; Bastien fait « Corriger après coup » chez Alpha (1 PH reprise de plus), puis essaie de valider sa demande | rien ne change chez Alpha ; requête « rectification_livraison » à la coordination ; Bastien est refusé (sa propre saisie) ; Claire valide : solde d'Alpha − 1 PH, écart de la fin de tournée recalculé et montré | LOG-21, LOG-18 |

## 4. Suivi des tournées et soldes (coordination, lot 14.12)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S14E-23 | Claire ouvre « Suivi des tournées » du jeudi | réserves (1 à traiter), positions corrigées (1), ventes à la sauvette (1), anomalies (2), notes (1, pour information), fin de tournée de T-Sud (96 km, écart d'une GH) ; chaque ligne nomme la tournée | LOG-18 |
| S14E-24 | Elle valide la vente, renvoie la réserve avec un commentaire, valide la position | vente « à ajouter à la commande dans l'outil de vente » ; réserve revenue au livreur avec le commentaire ; position remplacée pour tous les livreurs | LOG-18, LOG-17 |
| S14E-25 | Bastien essaie de valider sa propre réserve | refus : personne ne valide sa propre saisie | LOG-18 |
| S14E-26 | « Soldes d'emballages » | une ligne par client et la ligne « Total chez les clients » ; un client à plus de 20 caisses en orange ; un solde négatif (Delta, PH, S14-38) en rouge | LOG-19 |
| S14E-27 | Béatrice Bureau ouvre « Tournées » et « Suivi » ; Bastien ouvre « Tournées » | Béatrice lit sans aucun bouton d'action ; Bastien est refusé | LOG-20 |
