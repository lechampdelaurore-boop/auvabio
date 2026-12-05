# Plan de reprise des données de Zandoly dans Le Cageot

Statut : **plan rédigé le 5/12/2026** (Opus 5.5 · Élevé), décision D-044 ; précise la fiche [F23](F23-reprise-des-donnees.md) pour le premier chantier (D-033) et s'appuie sur le [modèle des données](modele-des-donnees.md). Aucune donnée réelle ici : ni nom, ni chiffre, ni volume. Les totaux de contrôle réels sont tenus **hors dépôt**, dans l'espace privé du projet (dossier « reprise-zandoly »), calculés à partir de l'extraction du 3/12/2026.

## 1. Principes
1. **Rien ne se perd** : tout ce qui a été extrait reste dans une **archive figée** consultable (CSV et données brutes), même ce qui n'est pas repris (F23-R03).
2. **On reprend ce qui sert à travailler** ; l'historique détaillé reste dans l'archive, et seuls des **totaux** (par ferme, produit et mois) entrent dans Le Cageot pour comparer (F23-R06).
3. **Chaque objet repris a son contrôle** : nombre de lignes et totaux identiques à la source, ou écart expliqué par écrit (F23-R07).
4. **Le stock de départ vient de l'inventaire complet du jour de bascule**, pas d'un calcul (F23-T03) : dans l'extraction, la « quantité restante » de quelques stocks de longue conservation ne correspond pas à « quantité initiale moins sorties ».
5. **Personne n'est importé comme utilisateur** : chaque personne reçoit une invitation et crée son accès avec la double authentification ; les comptes de Zandoly servent seulement de liste des personnes à inviter.
6. **Le programme de reprise ne contient aucune donnée** ; il s'essaie sur des fichiers fictifs de même structure, au dépôt, puis tourne sur les vraies données hors dépôt (F23-R11). Il commence toujours par une **simulation** qui produit un rapport d'écarts, sans rien écrire (F25-R25).

## 2. Sources
| Source | Contenu | État |
|---|---|---|
| Extraction du 3/12/2026, compte de ferme puis compte coordinateur (étape 10 bis) | référentiels, offres, planifications, stocks de longue conservation, ventes jusqu'au 30/10/2026, mercuriale et consultation des offres de chaque date, rapports de répartition et de planification, historiques partiels | fait, contrôlé (liste de couverture privée) |
| Copie complète de la base demandée à l'éditeur le 4/12/2026 | historique complet des modifications, prix, paramétrage, pièces jointes | en attente de réponse |
| Dernière extraction, la veille de la bascule | mêmes tables, pour reprendre les offres et planifications à jour | à faire au moment de la bascule, même méthode en lecture seule |
| Inventaire complet du jour de bascule | stock de départ, lot par lot | à faire à la bascule (F23-R08) |

## 3. Correspondance objet par objet
Ordre de reprise : de haut en bas (chaque objet dépend des précédents).

| Ordre | Zandoly (table) | Le Cageot | Transformation | Contrôle |
|---|---|---|---|---|
| 1 | groupes de produits | Famille | une famille par groupe | même nombre |
| 2 | unités | (liste d'unités du code) | correspondance kg, pièce, colis à valider une fois pour toutes | chaque unité utilisée a sa correspondance |
| 3 | entrepôts | Site et Zone | un site par plateforme ; zones créées par la coordination (chambre froide, chambre chaude, entrepôt) | chaque entrepôt a sa zone |
| 4 | fournisseurs (groupe « producteur ») | Ferme | nom ; **nom court créé par la coordination** (E-29) ; référence Zandoly gardée ; état « active » sauf indication | nombre de fermes = nombre de fournisseurs producteurs ; les autres groupes (« groupe de producteurs », « autre ») sont listés et tranchés un par un (ferme, compte technique ou rien) |
| 5 | produits planifiables (+ produits rattachés) | Produit planifiable | nom, famille, unité de planification, actif | même nombre ; actifs et inactifs |
| 6 | articles (+ contenances, fournisseurs, étiquettes, codes-barres) | Produit + Conditionnement | le conditionnement est lu dans les contenances et le libellé ; **type de caisse** pris dans le recueil des fiches d'agréage (docs/referentiels/agreage-caisses.md ; correspondance produit par produit hors dépôt) ; « caisse à préciser » quand rien n'est connu ; débouché réservé lu dans les suffixes (RHD, TRANSFO…) **seulement après la réponse à Q-005** ; articles désactivés repris comme produits inactifs | même nombre de produits, actifs et inactifs ; chaque produit actif a un produit planifiable, ou figure dans la liste des cas à trancher (§ 4) |
| 7 | campagnes de production | Campagne | dates et état | même nombre |
| 8 | planifications (+ quantités par période) | Planification reprise, en lecture | une ligne par ferme × campagne × produit planifiable × débouché, avec ses quantités **au mois ou à la semaine**, comme saisies ; la nouvelle planification se fait ensuite par lots (E-09) | même nombre ; pour chaque planification, somme des périodes = quantité totale (vérifié exact sur l'extraction) ; totaux par campagne et par débouché identiques |
| 9 | offres (+ lignes) | Offre reprise, en lecture | état : brouillon, envoyée (« soumise »), annulée ; les offres **à venir** au jour de bascule deviennent des offres actives | même nombre par état ; totaux par date de livraison identiques au rapport « consultation des offres » de l'archive |
| 10 | stocks de longue conservation (+ sorties) | Lot de type « longue conservation » + mouvements de sortie, pour l'historique | **le niveau de départ est celui de l'inventaire du jour de bascule** ; l'écart avec la « quantité restante » de Zandoly est noté lot par lot | nombre de fiches ; somme des sorties ; liste des écarts expliqués |
| 11 | commandes (ventes jusqu'au 30/10/2026) | archive + totaux par ferme × produit × mois | pas de reprise ligne à ligne tant que leur rôle n'est pas confirmé avec Romain | nombre de lignes et totaux par mois identiques à l'archive |
| 12 | mercuriale et consultation des offres de chaque date | archive seulement | — | servent de référence pour vérifier le calcul de la mercuriale du Cageot (lot 7) |
| 13 | comptes utilisateurs, contacts, adresses | liste des personnes à inviter (hors dépôt) ; adresses des fermes si utiles à la livraison | aucune importation de compte (principe 5) | chaque ferme active a au moins une personne invitée |
| 14 | historiques des fiches, journal d'activité, rapports, paramétrage lisible | archive seulement | — | — |
| 15 | prix et listes de prix | à reprendre de la copie de la base, si elle arrive (lot 7, prix communs, E-04) | — | — |

Les clients ne sont pas dans Zandoly (ils sont dans Socleo) ; Le Cageot n'en a pas besoin pour les lots 0 à 4 (D-033 : pas de lien avec Socleo).

## 4. Cas à trancher avant la reprise (listes tenues hors dépôt)
| Cas | Qui tranche | Remarque |
|---|---|---|
| Produits rattachés à plusieurs produits planifiables | coordination | le Cageot rattache un produit à un seul produit planifiable (F01-R02) |
| Produits actifs rattachés à aucun produit planifiable | coordination | à rattacher ou à laisser hors planification |
| Fournisseurs qui ne sont pas des fermes (groupe, comptes « autres ») | coordination | ferme, compte technique ou rien |
| Offres sans débouché | coordination | débouché « magasin » proposé par défaut, à confirmer |
| Sens des suffixes des produits (RHD, TRANSFO, HL, PALOX, EAN, « Conversion ») | Romain (Q-005, F01-R04) | décide des débouchés réservés |
| Nom court de chaque ferme | coordination, avec chaque ferme | obligatoire (E-29) |
| Rôle actuel des « commandes » de Zandoly | Romain | décide si une partie est reprise ligne à ligne |

## 5. Outil de reprise (lot 13 du premier chantier)
- Un programme dans `logiciel/`, lancé par une personne habilitée, qui lit les CSV de l'extraction et écrit dans Le Cageot **par son API** (mêmes contrôles et même historique que les écrans, F25-R01), avec une clé par ligne : relancé, il ne crée aucun doublon.
- Il produit d'abord une **simulation** : ce qu'il créerait, les cas à trancher, les totaux attendus et obtenus. Rien n'est écrit avant l'accord de la personne qui lance la reprise.
- Il s'essaie au dépôt sur des **fichiers fictifs** de même structure (même noms de colonnes), avec les tests F23-T01 à F23-T04.
- Les vraies données restent hors dépôt ; le rapport de reprise aussi.

## 6. Répétition générale et bascule
1. **Répétition générale** dans un Cageot de test : reprise complète de l'extraction, comparaison des totaux avec ceux de l'espace privé ; écart nul ou expliqué (F23-R07). Recommencée jusqu'à un résultat propre.
2. **Date de bascule** choisie par le bureau, un jour sans tournée, hors pleine saison si possible (F23-R08).
3. Veille de la bascule : dernière extraction de Zandoly en lecture seule ; reprise finale ; inventaire complet le jour même, qui fixe le stock de départ.
4. **Travail en parallèle** pendant 2 à 4 semaines (durée à décider par le bureau) avec retour en arrière possible (F23-R09).
5. Arrêt de l'abonnement de Zandoly seulement après la fin du travail en parallèle et l'accord écrit du bureau (F23-R10).
