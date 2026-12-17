# F22 — Tableaux de bord et rapports

Statut : **brouillon à valider**. Écran « Rapports » de la maquette validée, rapport « Planifié, offert, vendu » (F22-R01) et exports CSV (F22-R14, sans PDF) **figés pour le lot 10** le 17/12/2026 (D-128, modèle des données § 17), **codés au lot 10** (PR 143, 144 et 146) ; les autres rapports attendent leurs données (outil de vente, lots suivants). Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Donner à chacun, en un coup d'œil, les chiffres utiles pour décider : ce qui a été planifié, offert et vendu ; ce qui a manqué ; ce qui a été perdu ; ce que rapporte chaque débouché ; où en sont le stock, les caisses, les tournées. Remplacer les rapports lents de Zandoly et l'écran de statistiques de Socleo.

## 2. Utilisateurs
Bureau (tout, en lecture) ; production (planification, fermes) ; coordination (opérations) ; commercial (clients) ; fermes (leurs propres chiffres) ; comptabilité (valorisations).

## 3. Ce qui se fait aujourd'hui
- Zandoly : rapport planification, consultation des offres, mercuriale, rapport répartition (planifié / offert / vendu, avec ventes rarement à jour), jusqu'à 10 secondes d'attente [C].
- Socleo : vue Synthèse, Statistiques (graphiques, extraction), montants client, fournisseur, marge ; état mensuel de valorisation du stock [C] [D].
- Pense-bête : les fermes veulent « consulter leurs statistiques de vente » et « le comparatif planification / ventes » [C].

## 4. Rapports prévus
| N° | Rapport | Pour qui | Contenu | Source |
|---|---|---|---|---|
| F22-R01 | Planifié / offert / vendu | production, bureau, fermes (les leurs) | par produit planifiable, ferme, débouché, semaine ou mois ; taux de réalisation | [C] Zandoly ; F04 |
| F22-R02 | Ventes | bureau, commercial, fermes (les leurs) | par ferme, produit, client, débouché, tournée, période ; quantités, chiffre d'affaires | [D] Socleo ; [C] pense-bête |
| F22-R03 | Marge | bureau | par produit, famille, débouché, client, mois ; marge en euros et en pourcentage ; remises par qui les supporte | [D] ; F19 |
| F22-R04 | Taux de service | bureau, commercial | servi ÷ commandé par client et par produit ; manques par motif ; compteur de manques par client (F09-R20) | [S] |
| F22-R05 | Écarts à la règle de répartition | bureau | liste mensuelle des écarts (F09-R15) avec motif et auteur | [S] |
| F22-R06 | Pertes et non-conformités | bureau, production | par ferme, produit, cause, coût et qui le porte | [S] ; F14 |
| F22-R07 | Stock | coordination, bureau, comptabilité | niveau et valeur par zone et par type, âge des lots, lots proches de la DLC, courte durée de plus de 12 jours, écarts d'inventaire | [D] ; F12, F13 |
| F22-R08 | Tournées | coordination, bureau | par tournée : clients, poids, kilomètres, heures, coût estimé, dépassements de capacité ; **remplissage au départ** (volume en équivalent GH et poids, en % de la capacité) et écart avec l'état du camion constaté au chargement (F16-R11), pour affiner les capacités | [S] ; F15 ; D-086 |
| F22-R09 | Caisses | coordination | soldes par client et par ferme, caisses perdues | [S] ; F18 |
| F22-R10 | Régularité des fermes | production | offres envoyées à l'heure, bons de commande lus, écarts de réception | [S] |
| F22-R11 | Relevés et paiements | bureau, comptabilité | montants dus, payés, contestés, par période | F20 |
| F22-R12 | État du système | bureau, administration | sauvegardes, tests de restauration, lien OTF, alertes ouvertes (vert, orange, rouge) | fiche principale E4.3 |
| F22-R18 | Bilan de campagne par ferme (ambition AMB-04, par étapes) | bureau, fermes (le leur) | en une page : planifié, offert, livré, vendu, payé, pertes, caisses, écarts à la règle ; PDF prêt pour l'assemblée générale | D-018 ; [S] |
| F22-R19 | Dossier d'appel d'offres de la restauration collective (ambition AMB-17) | commercial, bureau | en quelques minutes : volumes disponibles par produit et par période (planification F04, prévisions F04-R12), prix (F19), part de produits bio et provenance des produits, indicateurs utiles aux obligations EGalim des cantines (liste à confirmer, Q-047) ; export tableur ; les dossiers réels restent hors dépôt | D-019 ; Q-047 |
| F22-R20 | Tableau de bord du bureau (ambition AMB-18) | bureau | une page à jour toute seule : chiffre d'affaires, marge, part de chaque débouché, retards de paiement des clients (lus dans OTF, F21) et paiements dus aux fermes, pertes, taux de service ; s'affiche en moins de 2 secondes (PERF-03) | D-019 ; F22-R17 |

## 5. Règles métier
| N° | Règle | Source |
|---|---|---|
| F22-R13 | Chaque rapport s'affiche en **moins de 2 secondes**, même avec plusieurs années de données (PERF-03) ; les totaux sont tenus à jour au fil des opérations (PERF-M1) | D-015 ; défaut de Zandoly |
| F22-R14 | Chaque rapport s'exporte en CSV et en PDF | E5.4 ; [S] |
| F22-R15 | Une ferme ne voit que ses propres chiffres et, si le bureau le décide, des totaux anonymes de l'association (Q-034) | E3.2 |
| F22-R16 | Les chiffres viennent des mêmes données que les opérations (pas de recopie ni de mise à jour du dimanche) | [C] défaut de Zandoly |
| F22-R17 | Tableau de bord d'accueil par rôle : 4 à 6 chiffres clés et les alertes ouvertes | [S] |

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
Un écran « Rapports » avec la liste ci-dessus, des filtres déjà réglés (période en cours, débouché de l'utilisateur), un bouton d'export ; un tableau de bord d'accueil par rôle.

## 7. Cas d'erreur et garde-fous
- Rapport demandé sur une très longue période : calcul en arrière-plan, message quand c'est prêt.
- Export contenant des données de plusieurs fermes : réservé au bureau et à la comptabilité, tracé (E3.5).

## 8. Critères de recette (données fictives)
- F22-T01 : avec les données de F09-T03, le rapport planifié / offert / vendu affiche pour la ferme A : planifié 50, offert 50, vendu 50.
- F22-T02 : la ferme B ouvre le rapport des ventes : elle ne voit que ses lignes.
- F22-T03 : rapport des ventes d'une campagne entière : affiché en moins de 2 secondes sur un jeu de test de la taille prévue.
- F22-T04 : export CSV du rapport de marge par le bureau : tracé au journal.
- F22-T05 : bilan de campagne de la ferme fictive A : une page PDF avec planifié, livré et payé ; la ferme B ne peut pas l'ouvrir.
- F22-T06 : dossier d'appel d'offres fictif pour 10 produits sur un trimestre : volumes, prix et part bio sortis en moins de 5 minutes, en tableur.
- F22-T07 : le tableau de bord du bureau montre, en données fictives, un client avec 45 jours de retard de paiement et la part de chaque débouché, sans aucune saisie.

## 9. Questions ouvertes
Q-034 (ce que les fermes voient), Q-047 (appels d'offres, EGalim).

## 10. Ce qui est mieux qu'aujourd'hui
Des chiffres à jour tout de suite, rapides, exportables, et pour la première fois la marge, le taux de service et les pertes par cause.
