# Liste « utilisable à 100 % » : ce que Le Cageot doit couvrir avant la bascule

Statut : **première version, 19/12/2026**, écrite à la demande de François (« Lance la liste utilisable à 100 % »), en avance sur l'étape 14 où D-151 la plaçait. Réglage : Opus 5.5 · Élevé (modèle lu sur la session, effort réglé sur Élevé au début du fil, avant tout travail). Décision D-161. Sans code, rien envoyé à OTF, aucune donnée réelle. **Mise à jour du 1/1/2027** (D-237, Opus 5.6 · Élevé) : usages à confirmer cherchés dans les exports de l'étape 10 bis.

**À quoi sert cette liste.** François l'a posé le 18/12/2026 (D-151) : Zandoly et Socleo restent en service jusqu'à ce que Le Cageot, version modifiée d'OTF, soit « utilisable à 100 % » ; il les remplace alors tous les deux d'un coup. Cette liste dit ce que « 100 % » veut dire : **chaque fonction de Zandoly et de Socleo dont l'association se sert aujourd'hui**, avec ce qu'OTF fait déjà et le lot qui la couvre. Elle donne une ligne d'arrivée à la preuve de concept (étape 13) et une base de discussion pour l'architecture avec OTF (étape 14).

**Sources**, dans ce dépôt sauf mention contraire :
- les cartes des outils : [../outils/zandoly.md](../outils/zandoly.md), celle de Socleo (espace privé, D-234), [../outils/comparatif.md](../outils/comparatif.md), [../outils/couverture.md](../outils/couverture.md) ;
- ce que l'association fait vraiment : les procédures ([../procedures/](../procedures/)), le tableau des tâches ([../inventaire-des-taches/tableau-des-taches.md](../inventaire-des-taches/tableau-des-taches.md), tâches T-01 à T-38), les réponses de l'employé de la coordination du 8/12/2026 ([questions-ouvertes.md](questions-ouvertes.md)) ;
- ce qu'OTF fait déjà : la table de correspondance ([../cooperation-otf/table-correspondance-otf.md](../cooperation-otf/table-correspondance-otf.md), D-154, relue à l'écran le 19/12/2026), l'étude d'écart sur la vente ([../outils/ecart-otf-vente.md](../outils/ecart-otf-vente.md), D-136), la carte d'OTF ([../outils/otf-vente.md](../outils/otf-vente.md)) ;
- les lots : la méthode de la preuve de concept ([../cooperation-otf/methode-preuve-de-concept.md](../cooperation-otf/methode-preuve-de-concept.md) § 6, D-149).

## 1. L'essentiel
1. **La liste compte 66 fonctions** utilisées aujourd'hui, ou dont l'usage reste à confirmer : 57 sont utilisées d'après une procédure, une tâche, une réponse de l'employé de la coordination ou les exports des outils ; 9 restent **à confirmer** (§ 6). Par prudence, une fonction à confirmer compte dans la liste tant que personne n'a dit qu'elle ne sert pas. 23 autres fonctions des deux outils sont **hors liste** parce que rien ne montre que l'association s'en sert, sauf deux signalées au § 5 (D-237).
2. **Ce qu'OTF fait déjà** (colonne « OTF aujourd'hui ») : 12 fonctions « OTF l'a », 28 « en partie », 26 « ne l'a pas ». OTF couvre déjà presque toute la vente aux clients : boutique en ligne, saisie et modification des commandes, factures des clients, avoirs, relances, facture électronique, site, e-mailing, comptabilité.
3. **Qui la couvre** (colonne « Couverte par ») :
   - **47 par un lot de la preuve de concept** (13.1 à 13.7) : tout Zandoly (offres, planification, mercuriale, rapports) et, de Socleo, la répartition entre fermes, les bons de commande aux fermes, le stock par lot, les tournées, la préparation, la livraison et les caisses ;
   - **12 par OTF tel qu'il est** : à vérifier à l'écran seulement ;
   - **2 par OTF, à construire par OTF** : les factures d'apport aux fermes et leur paiement (D-142), plus la facture du client avec la ferme d'origine sur chaque ligne, dont notre lot 13.6 fournit la donnée (U-56, comptée avec 13.6) ; ce n'est pas notre travail, mais **la bascule en dépend** ;
   - **5 manques de la vente, à traiter à l'étape 14** : commandes récurrentes des professionnels, ligne « transport » ajoutée seule, frais d'emballage par colis, adhésions des fermes, accès du comptable et exports vers l'expert-comptable si OTF ne les couvre pas tels quels.
4. **Aucune fonction utilisée n'est sans place** : chacune tombe dans un lot, chez OTF tel qu'il est, chez OTF à construire, ou à l'étape 14. La liste ne demande donc aucun lot nouveau ; elle ajoute aux lots 13.3, 13.6 et 13.7 quelques points que le découpage ne nommait pas (§ 4).
5. **Limite principale** : les relevés de Zandoly et de Socleo ont été faits sans compte administrateur (14/11/2026). Des fonctions réservées aux administrateurs, surtout la comptabilité de Socleo, peuvent manquer. L'extraction de Socleo (étape 10 bis), qui montrera quels modules contiennent des données, et l'entretien de l'étape 1 compléteront la liste (§ 6).

## 2. Comment lire la liste
| Colonne | Sens |
|---|---|
| N° | U-01 à U-66, dans l'ordre des domaines |
| Fonction aujourd'hui | ce que l'association fait avec l'outil, en mots simples |
| Outil | **Z** = Zandoly, **S** = Socleo |
| Usage | **utilisée**, avec sa source (procédure, tâche T-xx, question Q-xxx) ; **à confirmer** : l'outil le permet, mais rien ne dit que nous nous en servons |
| OTF aujourd'hui | **l'a** : OTF le fait, au plus avec un réglage ; **en partie** : OTF en fait une partie ; **ne l'a pas** : rien de tel dans le code lu. D'après la table de correspondance et l'étude d'écart |
| Couverte par | le lot de la preuve de concept (13.1 à 13.7) ; **OTF** (tel qu'il est) ; **OTF à construire** (D-142) ; **étape 14** (manque de la vente, à convenir à l'architecture) |
| Fiche | fiche du cahier des charges où sont les règles |

Une ligne est **couverte** quand sa fonction tourne dans Le Cageot, en données inventées, et que François l'a validée sur le serveur d'essai (PC-16). La bascule (étape 16) demande que **toutes** les lignes le soient, et que les lignes « OTF à construire » soient en service chez OTF.

## 3. La liste, domaine par domaine

### 3.1 Offres et planification des fermes (Zandoly)
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-01 | Chaque ferme saisit son offre par date de livraison et par débouché : produit, prix, quantité, conditionnement | Z | utilisée (T-01) | ne l'a pas | 13.2 | F05 |
| U-02 | L'offre se verrouille seule à l'heure limite ; la ferme duplique une offre pour la reconduire | Z | utilisée (T-01, carte de Zandoly) | ne l'a pas | 13.2 | F03, F05 |
| U-03 | La coordination valide les offres et corrige un prix | Z | utilisée (T-01, Q-003) | ne l'a pas | 13.2 | F05 |
| U-04 | Consulter les offres par date, famille, produit, ferme et débouché, avec le total des colis | Z | utilisée (répartitions du matin et du soir) | ne l'a pas | 13.2 | F05, F09 |
| U-05 | Planification collective de la campagne : par ferme, produit planifiable et débouché, quantité par mois de mai à avril, prix moyen | Z | utilisée (T-04, une fois par an, en septembre, Q-056) | en partie : OTF planifie la production d'une seule ferme ; son prévisionnel n'a pas de mois | 13.4 | F04 |
| U-06 | Rapport de planification, par mois ou par semaine | Z | utilisée (répartitions) | ne l'a pas | 13.4 | F04, F22 |
| U-07 | Rapport de répartition : planifié, offert et vendu par ferme et par produit, en semaine et en synthèse, pour le calcul au prorata | Z | utilisée (répartition du soir, étape 6 ; ventes importées à la main, T-34, Q-022) | en partie : les ventes sont dans OTF, le rapprochement avec la planification et les offres est à créer | 13.4 | F04, F09, F22 |
| U-08 | Stocks de longue conservation : quantité initiale, palox, entrepôt, ventes | Z | à confirmer (Q-023) ; a servi en 2024-2025, plus de trace depuis le printemps 2025 (D-237) | ne l'a pas : le stock d'OTF est un nombre par produit | 13.5 | F12 |

### 3.2 Référentiels, comptes et droits
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-09 | Fiches produits : code, nom, famille, unité, conditionnement, kilos par colis, variantes (restauration collective, transformation, palox, calibre) | Z, S | utilisée (carte de Zandoly, D-134) | en partie : produits et variantes, catégories, unités ; ni conditionnement partagé, ni débouché réservé, ni type de caisse | 13.1 | F01 |
| U-10 | Produits planifiables et familles | Z | utilisée | en partie : les familles, OTF les a ; le produit planifiable répond en partie à l'espèce d'OTF | 13.1 | F01 |
| U-11 | Fiches des fermes en tant que fournisseurs, avec l'option qui masque leur nom sur les documents du client | S | utilisée (fournisseurs ; option de masque citée par la répartition du matin, étape 8) | en partie : fiche ferme d'un réseau, ferme rattachée à un groupe (A-01) ; OTF a décidé que chaque ferme aura un compte (D-249) | 13.1 | F01 |
| U-12 | Fiches des clients : familles de clients (restauration collective, magasins, transformateurs…), groupes, adresses de livraison et de facturation | S | utilisée (Membres) | en partie : clients et groupes de clients, OTF les a ; le débouché comme groupe de clients est à convenir (A-05) | 13.1 | F01, F07 |
| U-13 | Comptes et droits des personnes : fermes, coordination, livreurs extérieurs (droits « chargement » et « livraison »), comptable | Z, S | utilisée (T-33, D-098) | en partie : membres et rôles par structure ; pas de rôle « ferme » qui ne voit que sa ferme | 13.1 | F02 |
| U-14 | Zones de stockage du bâtiment (chambre froide, chambre chaude, entrepôt) | S | utilisée (inventaire hebdomadaire) | ne l'a pas | 13.1 | F01, F12 |

### 3.3 Mercuriale et disponibilités
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-15 | Mercuriale d'une date de livraison : produits, prix et quantités offertes par famille et par débouché | Z | utilisée (T-10) | en partie : catalogue par date avec produit, prix, colisage et quantité disponible ; pas de versions publiées | 13.3 | F06 |
| U-16 | Publier les quantités disponibles et les tarifs fournisseurs dans l'outil de vente (offres des fermes plus stock du bâtiment), trois fois par semaine, par recopie | S | utilisée (T-10, procédure de la mercuriale) | en partie : quantité disponible par offre de catalogue ; dans Le Cageot, la recopie disparaît | 13.3 | F06 |
| U-17 | Éditer et envoyer une mercuriale par débouché aux clients | S | utilisée (T-10, mesure du temps) ; outil exact à confirmer | en partie : catalogues et e-mailing vers des groupes de clients | 13.3 | F06, F10 |
| U-18 | Ouvrir et fermer les commandes par secteur de livraison, à des heures différentes ; délai de commande par produit | S | utilisée (T-15, Q-019) | en partie : dates de livraison avec ouverture et fermeture des commandes ; débouché et limite des offres des fermes à ajouter | 13.2 | F03, F07 |
| U-19 | Disponibilité affichée au client ; commande refusée au-delà du disponible | S | utilisée (boutique en ligne) | en partie : quantité disponible, refus au-delà ; ni avertissement, ni liste d'attente | 13.3 | F06, F07 |
| U-20 | Tarif fournisseur, prix de vente et marge en pourcentage sur chaque produit | S | utilisée (catalogue des produits, procédure de la mercuriale) | en partie : prix professionnel, prix par catalogue ; ni tarif fournisseur, ni marge par ligne, ni date d'effet | 13.3 | F06, F19 |

### 3.4 Commandes des clients
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-21 | Boutique en ligne : le client choisit sa date de livraison, commande, voit ses commandes et ses factures | S | utilisée (plus de la moitié des commandes, Q-018) | l'a : boutique en ligne, compte client | OTF | F07 |
| U-22 | Saisir une commande reçue par courriel ou par téléphone, et une commande tardive | S | utilisée (T-14, Q-019) | l'a : écran « Nouvelle vente » | OTF | F07 |
| U-23 | Modifier une commande ou une ligne jusqu'à la facture ; états brouillon, annulée, livrée | S | utilisée | l'a | OTF | F07 |
| U-24 | Dupliquer une commande vers une autre date, au tarif d'origine | S | utilisée (répartition du soir, étape 8) | l'a : duplication d'une vente vers une autre date | OTF | F08 |
| U-25 | Commande type ou commandes récurrentes d'un client professionnel | S | à confirmer (Q-020 : nombre de clients inconnu ; souhait d'une commande préparée d'avance) ; aucune commande répétée à l'identique en novembre 2026 (D-237) | ne l'a pas pour les professionnels | étape 14 | F08 |
| U-26 | Ajouter la ligne « transport » à chaque livraison, avec ses exceptions | S | utilisée, à la main (T-16, Q-025) | en partie : frais de livraison de la boutique personnelle, avec franco ; rien sur une vente saisie | étape 14 | F07, F19 |
| U-27 | Frais d'emballage d'un client grossiste | S | utilisée, à la main (T-16) | ne l'a pas (pas de frais par colis) ; ces frais reviennent à la ferme qui a fourni les colis (D-249) | étape 14 | F19 |
| U-28 | Remises « bons plans » à partir d'un nombre de caisses | S | utilisée (T-16, répartition du soir, étape 9) | l'a : paliers de prix par volume, affichés « dès N colis » | OTF | F19 |
| U-29 | Prix propres à un client ou à un groupe de clients, dont les clients sous appel d'offres | S | utilisée (répartition du matin, étape 10) | en partie : prix par client ou par groupe, sans dates | 13.3 | F19 |
| U-30 | Lire les commandes d'un jour par client, par ferme ou par produit, avec poids et montants ; filtres enregistrés | S | utilisée (répartitions) | en partie : liste des ventes, synthèse par produit d'un jour ; pas de lecture par ferme | 13.6 | F07, F09, F22 |

### 3.5 Répartition entre les fermes et bons de commande
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-31 | La ferme qui fournit est notée sur chaque ligne de vente ; « modifier le fournisseur » ; ferme principale d'un produit | S | utilisée (répartitions, étapes 7 et 12) | ne l'a pas : aucune ferme sur une ligne de vente (A-06) ; maquette d'OTF du 2/1/2027, pas codée (D-249) | 13.6 | F09 |
| U-32 | Mode logistique de chaque ligne : livraison directe, transit à la date réelle de la ferme, sortie de stock | S | utilisée (répartition du soir, étape 3) | ne l'a pas | 13.6 | F09, F12 |
| U-33 | Répartir au prorata de la planification, le stock d'abord et le lot le plus ancien en premier ; arbitrer entre clients quand il manque (priorité aux clients conventionnés) | S, Z | utilisée, à la main (répartitions) | ne l'a pas | 13.6 | F09 |
| U-34 | Manque : quantité mise à zéro avec le motif « aléa » ou « commandé en avance », produit laissé au compte de régulation | S | utilisée (répartition du matin, étapes 7 à 9) | ne l'a pas : une seule quantité par ligne, sans motif | 13.6 | F09 |
| U-35 | Découper une ligne entre deux fermes ou deux lots ; changer la référence du produit d'une ligne | S | utilisée (répartition du soir, étapes 7 et 8) | en partie : la ligne se modifie, sans part par ferme | 13.6 | F09 |
| U-36 | Envoyer les bons de commande aux fermes par courriel : précommande de midi, envoi du soir, seulement ce qui a changé | S | utilisée (T-12, Q-027) | ne l'a pas | 13.6 | F10 |
| U-37 | Prévenir les clients touchés par un manque, avec un modèle de courriel | S | utilisée (T-13) | en partie : e-mailing vers des groupes ; pas de modèle de manque | 13.6 | F10 |

### 3.6 Stock du bâtiment
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-38 | Entrée en stock d'une livraison de ferme, par lot, avec numéro de lot et date limite | S | utilisée (inventaire, étape 7 ; répartition du soir, étape 3) | ne l'a pas | 13.5 | F11, F12 |
| U-39 | État du stock par lot et par zone, en colis ou en unités ; stock plus transit ; dates limites en alerte | S | utilisée (inventaire hebdomadaire) | en partie : un nombre par produit, avec son journal ; ni lot, ni zone, ni date limite | 13.5 | F12 |
| U-40 | Approvisionnement : à recevoir, à expédier, niveau à une date, risque de rupture | S | utilisée (procédure de la mercuriale, étape 2) | ne l'a pas | 13.5 | F12 |
| U-41 | Activer le stock par lot d'un produit ; rapprocher une ligne de vente d'un lot, le plus ancien d'abord | S | utilisée (répartition du matin, étapes 3 et 4) | ne l'a pas | 13.5 | F12 |
| U-42 | Inventaire : saisir le compte par lot, daté de la veille s'il est fait le matin ; recopier le relevé papier du bâtiment | S | utilisée (T-20, T-21) | ne l'a pas : le stock d'un produit se règle d'un coup | 13.5 | F13 |
| U-43 | Pertes, colis non conformes, déclassements, règle des 15 jours : sortie de stock ou commande au compte de régulation | S | utilisée (T-22, inventaire, étapes 6 et 8) | ne l'a pas | 13.5 | F14 |
| U-44 | Commandes de stock aux fermes (lundi et jeudi en saison) | S | utilisée : convenues par téléphone, puis saisies dans Socleo avant la livraison de la ferme (T-02, exports, D-237) | ne l'a pas | 13.5 | F12 |
| U-45 | Éditer des étiquettes de produits ou de répartition | S | à confirmer (menu Produits) ; ne se voit pas dans les exports (D-237) | en partie : étiquettes de colisage par vente, au nom d'un seul producteur | 13.5 | F12, F16 |

### 3.7 Préparation, tournées, livraison, caisses
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-46 | Bon de préparation des commandes du jour | S | utilisée (T-24) | en partie : préparation commande par commande, synthèse par produit d'un jour | 13.7 | F16 |
| U-47 | Plans de tournée par secteur et par jour, ordre de passage, tournée enregistrée | S | utilisée (T-25, Q-015) | ne l'a pas : une « tournée » d'OTF est une zone de livraison | 13.7 | F15 |
| U-48 | Bons de livraison dans l'ordre de la tournée ; synthèse transporteur ; impression des documents de tournée | S | utilisée (T-35) | en partie : bon de livraison de chaque vente, sans ordre de tournée ni synthèse transporteur | 13.7 | F15, F16 |
| U-49 | Poids et nombre de commandes du lendemain, pour décider d'un second chauffeur ou d'un second chargement | S | utilisée (répartition du soir, étape 16) | en partie : synthèse par produit d'un jour | 13.7 | F15 |
| U-50 | Suivi des livraisons au téléphone : emballages, réserves, réceptionnaire, signature | S | utilisée par les livreurs (Q-017, D-098) | en partie : la vente passe à l'état « livrée » | 13.7 | F17 |
| U-51 | Écran « Chargement » du camion | S | à confirmer (D-098) ; ne se voit pas dans les exports (D-237) | ne l'a pas | 13.7 | F16 |
| U-52 | Emballages réemployables : caisses rendues saisies au retour, solde chez chaque client, calcul des emballages | S | utilisée (T-28, saisies du livreur, D-098) | ne l'a pas | 13.7 | F18 |

### 3.8 Facturation, paiements, comptabilité
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-53 | Factures des clients deux fois par mois, le 15 et le 31, d'après le livré | S | utilisée (T-29, Q-031) | en partie : facture du mois de tous les clients d'un geste ; la quinzaine se fait en choisissant les ventes | OTF | F20 |
| U-54 | Avoirs ; facture non modifiable une fois émise | S | utilisée | l'a | OTF | F20 |
| U-55 | Versements des clients, plusieurs modes de paiement ; relance des impayés quinze jours après l'échéance | S | utilisée (T-30, Q-032) | l'a : encaissements, relances | OTF | F20 |
| U-56 | La ferme d'origine sur chaque ligne de la facture du client (D-139) | S | utilisée (fournisseur par ligne) | ne l'a pas | 13.6 (la donnée) et OTF à construire (la facture) | F09, F20 |
| U-57 | Facture d'apport mensuelle à chaque ferme, moins la commission ou la prestation (D-139) | S | utilisée (T-31) | ne l'a pas | OTF à construire | F20 |
| U-58 | Versements « autre mode » déduits du règlement des fermes (prestation, adhésion) ; paiement des fermes par fichier de virement SEPA | S | utilisée (T-31) | ne l'a pas | OTF à construire ; le paiement des fermes est à confirmer avec OTF à l'étape 14 | F20 |
| U-59 | Accès du comptable, exports comptables, archives comptables | S | à confirmer (T-32) ; un accès existe et a servi en 2026, pas en novembre (D-237) | l'a : la comptabilité est dans OTF, avec rôles et droits | étape 14 | F20 |
| U-60 | Facture électronique : réception et émission | S | à confirmer (module en phase pilote chez Socleo ; obligations de l'association à confirmer avec l'expert-comptable) ; ne se voit pas dans les exports (D-237) | l'a : par la même plateforme agréée | OTF | F20 |
| U-61 | Adhésions des fermes et « commandes groupées » payées par les fermes | S | utilisée pour suivre les adhésions de l'année (exports, D-237) ; leur paiement et celui des commandes groupées se font en ligne, hors de Socleo, d'après le pense-bête de 2025 (T-09, Q-026) | en partie : adhésions | étape 14 | F02, F20 |

### 3.9 Site, messages, documents, exports
| N° | Fonction aujourd'hui | Outil | Usage | OTF aujourd'hui | Couverte par | Fiche |
|---|---|---|---|---|---|---|
| U-62 | Site vitrine de l'association, qui ouvre la boutique et le compte client | S | utilisée (carte de Socleo, § 1) | l'a : site internet | OTF | F07 |
| U-63 | Messages en lot aux membres, message de bienvenue | S | à confirmer ; ne se voit pas dans les exports (D-237) | l'a : e-mailing | OTF | F10 |
| U-64 | Retrouver et télécharger les documents édités (bons de livraison, par date, client, fournisseur) | S | à confirmer (menu « Etat ») ; ne se voit pas dans les exports ; le pense-bête de 2025 y envoie aussi les fermes pour leurs bons, leurs statistiques et leurs factures (D-237) | l'a : documents PDF de chaque vente | OTF | F24 |
| U-65 | Exports en tableur : commandes, produits, niveaux de stock ; rapports et mercuriale de Zandoly | Z, S | utilisée dans Zandoly : la coordination en sort les rapports, surtout la mercuriale (D-237) ; dans Socleo, usage courant non établi | en partie : exports des ventes et des factures, archive complète ; nos exports de stock et de planification sont à créer | 13.4 et 13.5 | F24 |
| U-66 | Journal des modifications d'une offre ou d'une planification (qui, quand) | Z | à confirmer : le journal se remplit seul, rien ne dit s'il est lu (D-237) | en partie : historiques par domaine, rien de commun (A-07) | 13.2 et 13.4 | F24 |

## 4. Récapitulatif
### 4.1 Par lot
| Couverte par | Nombre | Lignes |
|---|---|---|
| 13.1 Le groupement et ses fermes | 6 | U-09 à U-14 |
| 13.2 Calendrier et offres | 6 | U-01 à U-04, U-18, U-66 |
| 13.3 Prix communs et mercuriale | 6 | U-15 à U-17, U-19, U-20, U-29 |
| 13.4 Planification collective | 4 | U-05 à U-07, U-65 |
| 13.5 Stock collectif | 9 | U-08, U-38 à U-45 |
| 13.6 Répartition et bons de commande | 9 | U-30 à U-37, U-56 (la donnée ; la facture est à OTF) |
| 13.7 Tournées, préparation, livraison | 7 | U-46 à U-52 |
| OTF tel qu'il est | 12 | U-21 à U-24, U-28, U-53 à U-55, U-60, U-62 à U-64 |
| OTF à construire (D-142) | 2 | U-57, U-58 (et la facture de U-56) |
| Étape 14 | 5 | U-25 à U-27, U-59, U-61 |
| **Total** | **66** | |

Une ligne qui touche deux lots (U-65 : 13.4 et 13.5 ; U-66 : 13.2 et 13.4) compte dans le premier nommé.

### 4.2 Ce que la liste ajoute aux lots
Le découpage du 18/12/2026 (méthode, § 6) couvre déjà chaque ligne. Il ne nommait pas ces points, que chaque lot reprend dans ses règles avant d'être codé :
- **13.3** : tarif fournisseur et marge sur chaque produit (U-20), prix propres à un client sous appel d'offres (U-29), envoi de la mercuriale par débouché (U-17) ;
- **13.6** : lecture des commandes d'un jour par ferme (U-30), modèles de courriel de manque (U-37), changement de la référence du produit d'une ligne (U-35) ;
- **13.7** : poids du lendemain pour décider d'un second chargement (U-49), synthèse transporteur (U-48).

### 4.3 Conditions de la bascule qui ne sont pas dans nos lots
- **OTF à construire** : la facture du client avec la ferme d'origine sur chaque ligne (U-56), les factures d'apport (U-57), et le paiement des fermes (U-58), si OTF le prend avec la facturation (à confirmer à l'étape 14). Sans elles, la bascule unique n'est pas possible : Socleo fait tout cela aujourd'hui.
- **Étape 14** : les cinq manques de la vente (U-25 à U-27, U-59, U-61) se règlent à l'architecture, par un réglage d'OTF, une demande à OTF ou une fonction du Cageot ; l'étude d'écart les a déjà nommés (L-14, L-17, F08, F20).

## 5. Fonctions des deux outils hors de la liste
Rien ne montre que l'association s'en sert : modules absents du menu consulté, écrans vides sur la période relevée, ou services payants non signalés. Une seule réponse contraire (entretien, extraction, relevé administrateur) fait passer la fonction dans la liste.

| Outil | Fonction | Pourquoi hors liste |
|---|---|---|
| S | Activités : agenda de relation client, relances périodiques | vide sur la période relevée |
| S | Demandes : demandes internes, de clients, de fournisseurs | vide sur la période relevée ; le besoin des non-conformités est couvert par U-43 (13.5) |
| S | Caisse (webcaisse, ticket Z) | absent du menu consulté, et du menu complet de la coordination (24/12/2026) |
| S | Contrats (abonnements de livraisons récurrentes) | absent du menu consulté, et du menu complet de la coordination (24/12/2026) ; le besoin est U-25 |
| S | Fabrication (ordres de fabrication pour transformateurs) | absent du menu consulté, et du menu complet de la coordination (24/12/2026) |
| S | Module Offres (remises datées, marchés publics) | **sert** (menu complet et exports du 24/12/2026, D-237), pour les prix propres à certains clients : déjà compté en U-29 |
| S | Tournées optimisées par un partenaire, export GPX | rien ne le montre ; les tournées sont construites à la main (Q-015) |
| S | Ordres de transport électroniques, casiers de distribution | rien ne le montre |
| S | Passerelle des bons de commande par courriel, lus par intelligence artificielle | service payant, non signalé chez nous |
| S | Chorus Pro | **sert très probablement** (D-237) : des clients publics sont suivis à part pour cela dans Socleo ; à confirmer auprès de la coordination, puis passe dans la liste (étape 14) ; OTF n'y envoie pas encore les factures, le dépôt à la main suffit à une bascule faite avant le 1er septembre 2027, ensuite il faut l'envoi par OTF, prévu sans date, ou le repli étudié (D-240) ; l'aide de Socleo le dit incompatible avec la facturation pour le compte des producteurs |
| S | Prélèvements SEPA des clients, rapprochement bancaire par un service tiers | rien ne le montre ; OTF a sa propre banque |
| S | Paiement en ligne des clients | rien ne le montre ; OTF l'a (Stripe, SumUp) |
| S | Crédit du compte client, fidélité, coupons | rien ne le montre |
| S | Copie de produits entre sites | sans objet chez nous |
| S | API « Circuit ouvert » | jamais demandée (D-033) |
| S | Disponibilités saisies par chaque fournisseur dans Socleo | inconnu (Q-021), et D-033 : on ne change rien dans Socleo ; le besoin est U-01 et U-16 |
| S | Import de commandes, de contacts, d'inventaire par fichier | aucune procédure ne s'en sert ; l'import de produits est seulement étudié pour la recopie (D-156) |
| S | Suppression automatique des produits à stock nul le 1er du mois, inventaire automatique des emballages | comportements de Socleo, pas des fonctions dont nous avons besoin |
| S | Saisie des fermes dans Socleo (manuel producteur : produits, disponibilités, bons de livraison) | rien ne montre que ces droits sont donnés aux fermes (question du comparatif § 7) ; elles saisissent leurs offres dans Zandoly (U-01) |
| S | Gestion du site (pages, éditeur, suivi d'audience, domaine) au-delà du site vitrine | partie de U-62 si elle sert ; sinon hors liste |
| S | Plusieurs points de retrait, permanences, modes de livraison à domicile ou en relais | rien ne le montre |
| Z | Aide intégrée, raccourcis | Zandoly n'en a pas |
| Z | Recherche globale de l'outil | outil de navigation, pas une fonction métier |

Ce qui n'est **ni dans Zandoly ni dans Socleo**, mais que Le Cageot apporte déjà dans ses lots (changement de disponibilité en cours de vente, absences et ruptures déclarées par les fermes, agréage, requêtes contrôlées, jauge des camions, consigne en option), n'entre pas dans la condition de D-151 : ces fonctions sont un gain, pas un préalable à la bascule. Elles restent dans le cahier des charges et dans leurs lots.

## 6. Usages à confirmer, et où les confirmer
Au 19/12/2026, 12 lignes étaient « à confirmer ». Elles ont été cherchées le 1/1/2027 (D-237) dans les exports de Socleo (commandes d'un seul mois, novembre 2026, produits, membres, stock) et dans la copie de la base de Zandoly. Le détail est gardé hors dépôt.

| Résultat | Lignes |
|---|---|
| **Sert** | U-44 (commandes de stock), U-61 (suivi des adhésions ; le paiement se fait hors de Socleo), U-65 (exports de Zandoly) |
| **Aucune trace en novembre 2026** | U-08 (longue conservation, plus rien depuis le printemps 2025), U-25 (commandes récurrentes), U-59 (accès du comptable : il existe et a servi plus tôt en 2026) |
| **Ne se voit pas dans ces exports** | U-45 (étiquettes), U-51 (chargement), U-60 (facture électronique), U-63 (messages en lot), U-64 (documents édités), U-66 (journal des modifications) |

« Aucune trace » ne veut pas dire « ne sert pas » : un seul mois de commandes a été lu. Les **9 lignes** des deux derniers groupes restent à confirmer. S'y ajoutent l'outil exact de l'envoi de la mercuriale (U-17) et Chorus Pro (§ 5). Ce qui les réglera :
1. **Huit questions courtes**, prêtes, que François posera à la coordination et au chauffeur-livreur à l'occasion, sans relance : U-17, U-25, U-45, U-51, U-59, U-60, U-63, U-64, U-66 et Chorus Pro.
2. **L'entretien de l'étape 1** avec les deux membres du bureau : U-08 (Q-023) et les commandes groupées (Q-026), que la coordination ne connaît pas.
3. **Les exports des autres mois** (étape 10 bis) : U-25 sera relue sur une période plus longue.
4. **Le relevé avec un compte administrateur** de Zandoly et de Socleo, quand François le décidera (étapes 2 et 3).

Choix de méthode de Claude (règle 4 du projet : ni métier, ni budget, ni contact extérieur) : une ligne à confirmer **reste dans la liste** jusqu'à ce qu'une de ces sources dise qu'elle ne sert pas ; c'est le choix prudent pour une bascule unique.

## 7. Comptage
Fait le 19/12/2026 par un script Python qui lit les tableaux du § 3 (colonnes « Usage », « OTF aujourd'hui », « Couverte par »), mesuré et non estimé :
- lignes : 66 ; utilisées : 54 ; à confirmer : 12 ; **au 1/1/2027 (recompté par script, D-237) : utilisées 57, à confirmer 9** ;
- OTF l'a : 12 ; en partie : 28 ; ne l'a pas : 26 ;
- couverte par un lot 13.x : 47 (13.1 : 6, 13.2 : 6, 13.3 : 6, 13.4 : 4, 13.5 : 9, 13.6 : 9, 13.7 : 7) ; OTF : 12 ; OTF à construire : 2 ; étape 14 : 5 ;
- fonctions hors liste (§ 5) : 23.

## 8. Ce qui n'est pas fait, et la suite
- **Pas vérifié** : l'usage des 9 lignes encore à confirmer (§ 6) ; les lignes « OTF l'a » restent à revoir à l'écran au début de chaque lot (PC-09) ; la facture de quinzaine dans OTF (U-53) n'a pas été essayée.
- **Pas dans cette version** : les fonctions que seul un compte administrateur montre ; les gestes de comptabilité de Socleo au-delà de la procédure de facturation mensuelle.
- **Mise à jour** : chaque note de lot (PC-10) dit quelles lignes le lot couvre ; une ligne passe « couverte » quand François a validé son écran sur le serveur d'essai. À l'étape 14 (sous-étape 14.2), la liste est relue avec OTF et devient la version qui sert de critère à la bascule (étape 16).
- **Avec OTF** : cette liste est publique et technique ; elle pourra être citée sur le canal (D-143) une fois ouvert. Rien n'est envoyé d'ici là.
