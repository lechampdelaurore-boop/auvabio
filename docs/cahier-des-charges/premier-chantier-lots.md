# Premier chantier de code : découpage en lots (D-033)

Statut : **découpage proposé le 5/12/2026**, rédigé en Opus 5.5 · Élevé dans le fil d'enchaînement lancé par François ; décision D-042. Il précise la ROADMAP, étape 11 (§ 3.12), pour le seul premier chantier : le « nouveau Zandoly » indépendant, avec le stock collectif, sans lien avec Socleo (D-033). Données fictives seulement ; aucun nom réel.

## 1. Règles du découpage
- **Le plus stable d'abord** : les lots 0 à 4 ne dépendent pas des retours de Romain et des fermes sur la maquette ; ils sont faits avant. Les écrans qui attendent ces retours (offre, planification, mercuriale et prix, rapports, étiquette) ne sont pas codés avant eux (ROADMAP § 2).
- **Aucun code avant le oui de François sur la technique** (langage, base de données, hébergement).
- **Un lot = une ou plusieurs PR**, une à la fois, dans `logiciel/` (D-038). Chaque PR passe lint, typage, tests et construction ; sorties collées dans la PR ; fusion seulement si tout est vert (instructions du projet, règle 8).
- **Chaque critère de recette** (Fxx-Tnn, CTRL-Tnn) d'un lot devient un **test automatique** (DURE-03), en données fictives (F25-R11, F25-T11).
- **Rien d'écrit en dur** (DURE-05) : horaires, tournées, zones, seuils, modèles de messages sont des réglages, avec des valeurs de départ fictives au dépôt ; les vraies valeurs se saisissent hors dépôt.
- **Multi-fermes dès le départ** (instructions du projet, règle 15) : une ferme ne voit jamais les données d'une autre (F02-R02), vérifié côté serveur.
- **API d'abord** (F25-R01) : chaque geste d'écran passe par une action de l'API ; l'écran n'a aucun droit de plus que l'API.

## 2. Lots faisables avant les retours sur la maquette

| Lot | PR prévues | Contenu | Règles couvertes | Tests automatiques (critère de fin) |
|---|---|---|---|---|
| **0. Socle** | 0.1 squelette ; 0.2 base et historique ; 0.3 comptes et droits ; 0.4 API d'abord ; 0.5 exports et sauvegardes | Application vide aux couleurs de la charte (E-01), accueil qui annonce le lien prévu avec OTF (E-31) ; jobs automatiques ; recette de conteneur pour relancer ailleurs (E2.4) ; base avec migrations ; historique non effaçable (qui, quand, quoi, avant, après) ; suppression douce ; rôles ferme, coordination, bâtiment et chauffeur-livreur, bureau en lecture, administration ; double authentification ; isolation des fermes ; catalogue des actions versionné, clé unique par écriture, mode simulation, niveaux d'autorisation ; export complet en formats ouverts ; journal des accès et exports ; sauvegarde et **restauration essayée automatiquement** ; jeu de données fictives (bac à sable) | F02-R01, R02, R04, R05, R06, R08 ; F24-R03, R07, R08 ; F25-R01, R02, R03, R06, R11, R21, R22, R25, R27 ; F01-R07 ; E1, E2.4, E3.1, E3.2 ; DURE-01 à DURE-06 | F02-T01, T04, T05 ; F24-T03, T04 ; F25-T01 (pour les actions déjà écrites), T02, T05, T11, T13 ; une restauration de sauvegarde retrouve toutes les données fictives |
| **1. Référentiels** | 1.1 fermes ; 1.2 produits, conditionnements, caisses ; 1.3 sites, zones, débouchés, import | Fermes (états active, suspendue, sortie ; **nom court**, E-29 ; nom masquable aux clients) et leurs utilisateurs ; produits planifiables, produits (produit planifiable + conditionnement), unité de stock et poids par colis, anciennes références ; **type de caisse PB, PH, GB, GH fixé par conditionnement** (E-05, E-06) ; débouchés ; sites et zones, zone par défaut ; emballages consignés ; écrans d'administration sobres côté coordination ; **outil d'import** de la liste des produits, essayé sur un fichier fictif (le vrai import se fait hors dépôt, à la reprise) | F01-R01 à R03, R05 à R13 ; F01-R04 et Q-005 restent ouverts (variantes) | F01-T01 à T06 |
| **2. Circuit des requêtes** | 2.1 | Un seul circuit « saisir, puis envoyer en contrôle » : requête, lignes, stock ou valeur théorique au moment de la saisie, écart en couleur ; validation en un geste des lignes sans écart, une par une sinon ; renvoi avec commentaire ; validation partielle ; **personne ne valide sa propre saisie** ; suppléant ; réglages (quelles saisies, quels rôles, quel écart) ; listes « Mes requêtes » et « À contrôler » ; droit S « saisir pour contrôle » | Cadre commun § 12 : CTRL-01 à CTRL-07, CTRL-09, CTRL-10, CTRL-12 ; F02-R13 ; F25-R12, R16 | CTRL-T02 à CTRL-T05, CTRL-T07 (sur un type de requête d'essai) ; F25-T09 |
| **3. Stock** | 3.1 lots et mouvements ; 3.2 relevé en requête ; 3.3 hors ligne du bâtiment | Stock **par lot**, types (courte durée, achat-revente, longue conservation), mouvements datés et motivés, aucune disparition automatique, niveau à une date, traçabilité de la ferme au lot ; **pas de règle des 15 jours / 7 jours** (E-20) ; relevé du chauffeur-livreur sur téléphone envoyé en contrôle, le relevé validé **recale** le stock (D-035) ; lots non prévus (E-25) ; **photo** prise à l'appareil photo et rattachée au lot (E-26, E-27) ; justificatif de perte pré-rempli **en brouillon** (E-28, rien ne part sans relecture) ; pas de « demande de relevé » (E-24) ; **application installable et hors ligne** : file d'envoi sur le téléphone, chaque saisie envoyée une seule fois, rien d'effacé avant l'envoi réussi, compteur « en attente d'envoi », alerte à 24 h, avertissement si deux relevés du même lot (E-30) ; écran bâtiment minimal d'après la maquette | F12-R01 à R04, R10, R12, R15, R16, R18 ; CTRL-08, CTRL-13 ; F11-R13 (hors ligne) ; D-035 ; E-24 à E-30 | F12-T01, T04, T06, T07, T09 ; CTRL-T01, CTRL-T06, CTRL-T08 ; coupure de réseau simulée pendant 2 h sans perte ni doublon (fiche principale § 1, essais) |
| **4. Calendrier en réglages** | 4.1 | Tournées types (jours de livraison, heure limite des offres, bon de commande, jour et lieu de livraison selon le secteur de la ferme), dates de vente générées à l'avance, indisponibilité d'une ferme, jours fériés, changement de calendrier daté sans toucher les dates ouvertes ; **valeurs de départ fictives au dépôt**, vraies valeurs saisies hors dépôt d'après le pense-bête V3 | F03-R01 à R03, R07, R08, R11 ; E-22 (données du rappel du calendrier) ; DURE-05 ; Q-001 ne bloque pas (un changement = un réglage) | F03-T01, T03, T04 |

Taille estimée : **12 à 14 PR** (lot 0 : 5, lot 1 : 3, lot 2 : 1, lot 3 : 3, lot 4 : 1). Estimation non mesurée, à recaler après le lot 0 (D-016, rythme du forfait).

### Ce que François fait pendant ces lots
1. Dire oui ou non au choix de la technique, avant le lot 0.
2. Créer le compte d'hébergement et y saisir lui-même les secrets, au plus tard à la fin du lot 3 (jusque-là, tout tourne dans les jobs automatiques de GitHub, sans hébergeur).
3. Essayer le relevé hors ligne sur un vrai téléphone dans la chambre froide (fin du lot 3).

## 3. Lots qui attendent les retours sur la maquette

| Lot | Contenu | Ce qui le débloque |
|---|---|---|
| 5. Offres | offre pour toute livraison ouverte, date puis débouché, rappel du calendrier (E-21, E-22) ; reprise de l'offre précédente ; changement de disponibilité en requête (D-022) ; affichage téléphone et ordinateur pour la ferme (E-03) | retours des producteurs sur la maquette |
| 6. Planification par lots | planification collective une fois par an, lots fixés par le conseil d'administration, positionnement des fermes en requête, écran de réunion, aléa en pourcentage (E-08 à E-17) | retours, puis réponses aux cinq questions encore ouvertes de la maquette |
| 7. Mercuriale et prix | mercuriale calculée, prix communs saisis par la coordination et affichés aux fermes pour information (E-04) ; **tableau prêt à recopier dans Socleo** (D-033) | retours ; qui saisit les prix, un prix par débouché ou non |
| 8. Commandes de stock | bloc distinct dans « Mes commandes » de la ferme, réponse « Je livrerai », « Je livrerai une partie » (baisse seulement, motif, avant l'heure limite, coordination prévenue sans acceptation) ou « Je ne peux pas », rappel des horaires en réglage (E-18, E-19, F12-R24, F12-R25, D-084) | horaires et heure limite de réponse à confirmer (Q-059) ; peut suivre le lot 3 |
| 9. Inventaire | inventaire par zone, comptage par code-barres, envoi en contrôle (F13, selon besoin, D-033) | procédure d'inventaire vérifiée avec Romain |
| 10. Rapports | rapports de planification et de répartition, exports | savoir lesquels servent et d'où viennent les ventes du rapport de répartition (Q-022) |
| 10 bis. Aide aux entrées en stock | écran qui rassemble ventes, offres, planification, stock et minimum par ferme, puis prépare la commande de stock (F12-R19 à R23, D-082) | après les lots 5 (offres), 6 (planification) et 8 (commandes de stock) ; ventes lues dans l'outil de vente ou importées ; Q-058 |
| 11. Étiquette de lot | étiquette à code-barres imprimée par la coordination (E-23) | format et imprimante |
| 12. Connecteur pour assistant IA | connecteur en lecture seule (F25-R07, R08, R26) | après les lots 0 à 4 ; aucun blocage métier |
| 13. Reprise et mise en service | reprise des données de Zandoly (F23, [plan de reprise](plan-reprise-zandoly.md)), travail en parallèle, arrêt de Zandoly | copie complète de la base reçue le 6/12/2026 et vérifiée (D-075) ; Q-057 (pilote), accord du bureau |

Les « commandes » de Zandoly (D-033) ne sont pas découpées : elles continuent après le 30/10/2026 (la copie complète de la base du 5/12/2026 en contient jusqu'à début décembre, D-075) et leur rôle actuel est à confirmer avec Romain avant tout code.

## 4. Ce qui n'est pas dans ce chantier
Lien avec Socleo (D-033 : recopie manuelle, tableau prêt à saisir) ; lien avec OTF (D-032, D-033 : attend l'accord écrit d'OTF) ; règle des 15 jours / 7 jours (E-20, Q-011 ; tranchée le 9/12/2026 par D-081, à ajouter au lot 3 plus tard) ; répartition des commandes entre les fermes (reste dans Socleo, D-035).
