# F13 — Inventaire et écarts

Statut : **brouillon à valider**. Relevé d'inventaire du bâtiment (F13-R01, R02, R03, R16, R17) **figé pour le lot 9** le 17/12/2026 tel que la maquette validée le montre (D-125, modèle des données § 16), **codé au lot 9** (PR 137 à 140) ; le reste attend la procédure d'inventaire vérifiée. Marques de source : [README](README.md) § 1.2. Procédure actuelle : docs/procedures/inventaire-hebdomadaire-du-stock.md (à vérifier).

## 1. Objectif
Compter régulièrement le stock réel, le comparer au stock du module **lot par lot**, guider l'enquête sur les écarts, et corriger proprement, sans jamais facturer avant que le stock soit validé.

## 2. Utilisateurs
Préparation et livraison (compte, sur téléphone ou tablette) ; coordination (rapproche, enquête, valide) ; bureau (lit les écarts et les pertes).

## 3. Ce qui se fait aujourd'hui [C] (vidéo du 6/10), recoupé avec l'aide [D]
- Le mardi après la tournée du préparateur ; en saison, chambre froide une semaine sur deux, en alternance avec chambre chaude et entrepôt ; inventaire complet s'il n'y en a pas eu depuis trois semaines ; d'un quart d'heure à plusieurs heures.
- Comptage dans un cahier (ferme, produit, lot, nombre de caisses), puis saisie dans Socleo ; surligneur jaune pour ce qui est vérifié, autre couleur pour les produits apportés sans commande.
- Enquête en cas d'écart : recompter, demander au préparateur (colis abîmés, palette à récupérer), relire les commandes annulées dont la sortie est restée valide, demander à la ferme.
- Écart non expliqué : commande au « compte de régulation », motif « disparu » ; jusqu'à la facturation (vers le 15) pour élucider, puis la perte est payée par l'association.
- **Ne pas facturer avant l'inventaire** : une commande facturée verrouille ses lots.
- Socleo : inventaire du matin à dater de la veille ; pas d'inventaire antérieur à un inventaire existant ; l'inventaire corrige des écarts, il ne déclare jamais d'entrées ; import d'inventaire qui clôture à zéro les lots absents du fichier [D].
- Pas de version mobile pour saisir sur place [C].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F13-R01 | Un inventaire couvre une ou plusieurs zones ; la liste à compter est générée par le module (lots attendus) et le comptage se fait **sur place**, sur téléphone ou tablette, hors ligne si besoin | [C] ; [S] |
| F13-R02 | Calendrier proposé : le mardi ; alternance chambre froide / chambre chaude + entrepôt ; inventaire complet obligatoire si le dernier date de plus de trois semaines (alerte) | [C] ; Q-012 |
| F13-R03 | Comptage **à l'aveugle** au choix (le compteur ne voit pas la quantité attendue) pour éviter de « recopier » le stock théorique | [S] |
| F13-R04 | Le comptage se fait en colis + unités ou en kg, au choix par produit | [C] colisage ; [D] |
| F13-R05 | Avant de rapprocher, le module vérifie que **toutes les réceptions** depuis le dernier inventaire sont contrôlées (F11-R03) ; sinon il les liste d'abord | [C] étape 1 de la procédure |
| F13-R06 | Lot compté = lot attendu : vert. Quantité égale mais **lot différent** (lots inversés) : le module propose l'échange des lots sur les sorties non facturées ; si déjà facturé, simple note au préparateur | [C] étape 4 |
| F13-R07 | Écart de quantité : le module ouvre une **enquête guidée** : recompter ; colis sortis abîmés ; palette à rendre ; commandes annulées dont la sortie est restée ; réception non conforme ; question à la ferme ; chaque piste se coche | [C] étape 5 |
| F13-R08 | **Produit en trop** : déclaré par une entrée de stock motivée « apparition » (jamais par l'inventaire seul) | [C] étape 7 ; [D] |
| F13-R09 | Écart non expliqué : mouvement « écart d'inventaire non expliqué » qui retire le produit du vendable ; l'écart reste **ouvert** jusqu'à la date de facturation du mois ; après, il est imputé selon la règle du bureau (association ou ferme) | [C] étape 6 ; Q-011 |
| F13-R10 | Produit non conforme découvert à l'inventaire : non-conformité (F14) ; s'il a été apporté sans commande par la ferme, à sa charge | [C] étape 8 |
| F13-R11 | L'inventaire est **validé** par la coordination ; à la validation, les corrections deviennent des mouvements datés **du moment du comptage** (fini « dater de la veille ») | [C] piège ; [S] |
| F13-R12 | Pendant un inventaire en cours, les sorties de la zone restent possibles et sont prises en compte (le module compare à l'heure du comptage de chaque lot) | [S] |
| F13-R13 | **Facturation bloquée** pour une période tant que le dernier inventaire de cette période n'est pas validé (proposition de la procédure) ; levée possible par le bureau avec motif | [C] « proposition à étudier » ; Q-012 |
| F13-R14 | Un import d'inventaire par fichier ne clôture jamais à zéro les lots absents ; il les signale | [D] constat de relevé |
| F13-R16 | Comptage par **lecture du code-barres** de l'étiquette de lot avec l'appareil photo, puis saisie du nombre (VITE-M8) | D-016 |
| F13-R15 | À la fin : liste pour le préparateur (lots inversés, mal rangés) et produits à recommander | [C] étape 11 |
| F13-R17 | Le comptage peut être fait par une personne et **envoyé en contrôle** à la coordination, qui rapproche et valide (circuit des requêtes, cadre commun § 12) ; la personne qui compte ne valide jamais son propre comptage | D-020 ; F13-R11 |
| F13-R18 | Changer de zone ou d'écran avec un comptage non enregistré demande **confirmation** ; aucun nombre tapé ne se perd sans avertissement | D-208 |

## 5. Données
Crée : *Inventaire*, *Mouvement de stock* (corrections), *Non-conformité*. Lit : *Lot*, *Réception*, *Attribution*, *Commande*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Préparer l'inventaire** : zones proposées selon l'alternance ; liste générée.
2. **Compter** (téléphone) : lot par lot, dans l'ordre de rangement ; gros boutons ; photo possible ; « lot non trouvé », « lot en plus ».
3. **Rapprocher** : vert / orange / rouge ; pour chaque écart, l'enquête guidée ; boutons « Échanger les lots », « Entrée apparition », « Écart non expliqué ».
4. **Valider** : récapitulatif des corrections, valeur des écarts (au prix ferme), liste pour le préparateur.
5. **Écarts ouverts** : liste jusqu'à la facturation.

## 7. Cas d'erreur et garde-fous
- Validation avec des réceptions non contrôlées : bloquée.
- Comptage d'un lot inconnu : demande de précision (produit, ferme), création d'un écart « apparition » à valider.
- Deux comptages du même lot : le second demande confirmation.
- Inventaire jamais validé depuis plus de trois semaines : alerte au bureau.

## 8. Critères de recette (données fictives)
- F13-T01 : attendu L1 = 6 colis ; compté 6 : vert.
- F13-T02 : attendu L1 (ferme A) 6 et L2 (ferme B) 4 ; compté L1 4 et L2 6 ; sorties non facturées : le module propose l'échange ; après échange, plus d'écart.
- F13-T03 : attendu 6, compté 5 ; l'enquête trouve une commande annulée dont la sortie est restée : la sortie est annulée, l'écart disparaît.
- F13-T04 : attendu 6, compté 5, rien trouvé : écart non expliqué de 1 colis, retiré du vendable, ouvert jusqu'à la facturation.
- F13-T05 : tentative de facturer la période avec un inventaire non validé : refus avec renvoi vers l'inventaire.
- F13-T06 : comptage fait sans réseau à 9 h : la correction est datée de 9 h, pas de la veille.

## 9. Questions ouvertes
Q-011 (qui porte les écarts), Q-012 (rythme d'inventaire, blocage de la facturation), Q-048 (requêtes de saisie à contrôler).

## 10. Ce qui est mieux qu'aujourd'hui
Comptage sur place sans cahier ; enquête guidée ; lots inversés corrigés en un clic ; plus de date « de la veille » ; plus de faux client de régulation ; facturation protégée.
