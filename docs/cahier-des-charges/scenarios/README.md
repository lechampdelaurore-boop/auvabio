# Scénarios de test en données fictives (sous-étape 9.3)

Statut : **rédigé le 5/12/2026** (Opus 5.5 · Élevé), décision D-045. Ces scénarios disent, chiffres à l'appui, ce que Le Cageot doit faire ; chaque scénario deviendra un test automatique (DURE-03). Tout est **inventé** : aucune ferme, aucun produit, aucun prix ni volume réel. Les noms des fermes sont ceux de la maquette, vérifiés absents de la liste réelle des fournisseurs.

| Fichier | Contenu | Lots |
|---|---|---|
| ce fichier, § 1 | jeu de données de base (bac à sable, F25-R22) | tous |
| [lots-0-a-4.md](lots-0-a-4.md) | scénarios détaillés des lots faisables avant les retours sur la maquette | 0 à 4 |
| [lot-05.md](lot-05.md) | offres des fermes : saisie, contrôle de vraisemblance, reprise, validation, changement de disponibilité (D-120) | 5 |
| [lot-07.md](lot-07.md) | prix communs (saisie datée, prix particulier d'un débouché, garde-fou) et mercuriale (calcul, versions publiées, changements, tableau prêt à recopier) (D-121) | 7 |
| [lot-08.md](lot-08.md) | commandes de stock aux fermes (préparer, envoyer avec heure limite et rappel des horaires, réponses « Je livrerai », « Je livrerai une partie », « Je ne peux pas », suivi et manque) (D-122) | 8 |
| [lot-06.md](lot-06.md) | planification par lots (campagne, ventes estimées, lots du conseil d'administration, positionnement des fermes, réunion plénière et parts, réponses, planification calculée, aléas) (D-123) | 6 |
| [lot-09.md](lot-09.md) | relevé d'inventaire du bâtiment (jours et zones de relevé, zones en retard, scanner, compteur, relevés envoyés) (D-125) | 9 |
| [lot-10.md](lot-10.md) | rapports (écran « Rapports », planifié, offert, vendu par mois, semaine ou campagne, exports CSV au journal des accès) (D-128) | 10 |
| [lot-10bis.md](lot-10bis.md) | aide aux entrées en stock (ventes de la semaine, offres, stock, commandé, planifié, proposition au prorata, minimum de livraison, brouillon de commande de stock) (D-124) | 10 bis |
| [lot-11.md](lot-11.md) | étiquette de lot (contenu, code-barres Code 128, plusieurs étiquettes, format A4 ou rouleau, droits) (D-130) | 11 |
| [lot-13.md](lot-13.md) | reprise de Zandoly, répétition générale : jeu « R » de même structure que la copie, liste fermée, extraction de la sauvegarde, simulation et cas à trancher, écriture dans une base d'essai, relance sans doublon, totaux de contrôle (D-133) | 13 |
| [lot-14.md](lot-14.md) | véhicules et jauge, lecture des commandes, tournées, préparation, livraison et caisses (D-107) | 14 |
| [lot-14-ecrans.md](lot-14-ecrans.md) | écrans du lot 14 : tournées de la coordination, préparer et bon papier, tournée du livreur, suivi des tournées et soldes d'emballages (D-131) | 14 |
| [semaine-type.md](semaine-type.md) | une semaine entière, de l'offre au relevé de stock, résultats attendus | 3 à 8 (parties marquées « après les retours ») |
| ce fichier, § 2 et § 3 | jeu de performance de cinq campagnes ; fichiers fictifs pour la reprise | performance (§ 9 du cadre commun), lot 13 |

## 1. Jeu de données de base
Chargé par une commande dans un Cageot de test ; c'est aussi le contenu du **bac à sable** (F25-R22). Un test automatique vérifie qu'aucun nom de ce jeu n'apparaît dans une liste de noms réels tenue hors dépôt (F25-T11).

### 1.1 Fermes
| Nom | Nom court | État | Secteur |
|---|---|---|---|
| Ferme des Alouettes | Alouettes | active | Nord |
| Ferme du Bouleau | Bouleau | active | Nord |
| Ferme de la Combe | Combe | active | Sud |
| Ferme du Dolmen | Dolmen | active | Sud |
| Ferme des Écureuils | Écureuils | active | Est |
| Ferme du Genêt | Genêt | active | Est |
| Ferme du Houx | Houx | suspendue | Nord |
| Ferme des Iris | Iris | sortie | Sud |

### 1.2 Personnes et rôles
| Personne (fictive) | Rôle |
|---|---|
| Anne Alouettes, Bruno Bouleau, Chloé Combe, Denis Dolmen, Émile Écureuils, Gaëlle Genêt | ferme (chacun la sienne) |
| Paul Alouettes | ferme (Alouettes, deuxième utilisateur, F02-R05) |
| Claire Coordination | coordination |
| Ugo Coordination | coordination (suppléant, CTRL-06) |
| Bastien Bâtiment | bâtiment (chauffeur-livreur) |
| Béatrice Bureau | bureau (lecture) |
| Adam Admin | administration |
| Assistant A | accès de service, rôle coordination, niveau 1 (lire) |

### 1.3 Référentiels
- **Familles** : Racines, Poireaux et alliacées, Courges, Salades.
- **Emballages** : PB (petite basse), PH (petite haute), GB (grande basse), GH (grande haute).
- **Produits planifiables et produits** (unité de stock kg sauf mention) :

| Produit planifiable | Produit | Conditionnement | Poids par colis | Caisse | Zone par défaut |
|---|---|---|---|---|---|
| Carotte | P1 Carotte colis 10 kg | colis 10 kg | 10 000 g | PH | chambre froide |
| Carotte | P2 Carotte colis 5 kg | colis 5 kg | 5 000 g | PB | chambre froide |
| Poireau | P3 Poireau colis 5 kg | colis 5 kg | 5 000 g | GB | chambre froide |
| Courge butternut | P4 Butternut colis 10 kg | colis 10 kg | 10 000 g | GH | chambre chaude |
| Pomme de terre | P5 Pomme de terre sac 25 kg | sac 25 kg | 25 000 g | sans caisse | entrepôt |
| Laitue | P6 Laitue pièce x12 | colis de 12 pièces (unité pièce) | 4 800 g | « caisse à préciser » | chambre froide |

- **Débouchés** : magasin, restauration collective, transformation.
- **Site** : plateforme principale ; **zones** : chambre froide (ordre de relevé 1), chambre chaude (2), entrepôt (3).

### 1.4 Calendrier (valeurs fictives)
| Tournée type | Livraison clients | Limite des offres | Bon de commande | Débouchés |
|---|---|---|---|---|
| T-LUN | lundi | vendredi 10 h | vendredi 16 h | magasin |
| T-MER | mercredi | lundi 12 h | lundi 18 h | magasin, restauration collective |
| T-JEU | jeudi | mardi 12 h | mardi 18 h | magasin, transformation |

Livraison des fermes : secteurs Nord et Est, le jour même de la livraison clients, 7 h à 9 h ; secteur Sud, **la veille**, 14 h à 17 h (cas « la ferme livre un autre jour que le client », E-22).

### 1.5 Stock de départ (lundi 7/12/2026, 8 h)
| Lot | Produit | Ferme | Type | Entré le | DLC | Zone | Colis |
|---|---|---|---|---|---|---|---|
| L-26-00001 | P1 | Alouettes | courte durée | 1/12 | — | chambre froide | 6 |
| L-26-00002 | P1 | Bouleau | courte durée | 3/12 | — | chambre froide | 10 |
| L-26-00003 | P3 | Combe | courte durée | 4/12 | — | chambre froide | 8 |
| L-26-00004 | P4 | Dolmen | longue conservation | 15/10 | — | chambre chaude | 40 |
| L-26-00005 | P5 | Écureuils | longue conservation | 20/10 | — | entrepôt | 30 |
| L-26-00006 | P6 | Genêt | courte durée | 6/12 | 10/12 | chambre froide | 4 |
| L-26-00007 | P2 | Alouettes | courte durée | 25/11 | — | chambre froide | 0 (vidé le 5/12) |

## 2. Jeu de performance de cinq campagnes
Engendré par un programme (jamais saisi à la main), **deux fois plus gros** que les ordres de grandeur du cadre commun § 8, pour garder de la marge :

| Objet | Volume engendré |
|---|---|
| Fermes | 120 (dont 20 inactives) |
| Utilisateurs | 250 |
| Produits planifiables | 400 |
| Produits | 2 000 (dont 400 inactifs) |
| Campagnes | 5 |
| Planifications | 4 000 par campagne, au mois ou à la semaine |
| Dates de vente | 3 par semaine × 52 semaines × 5 campagnes |
| Offres | 60 par date de vente, 10 lignes chacune |
| Lots de stock | 50 000 sur cinq campagnes ; 500 ouverts à un instant donné |
| Mouvements | 300 000 |
| Requêtes | 5 000, de 5 à 40 lignes |
| Lignes d'historique | 2 millions |

Seuils à tenir : cadre commun § 9 (PERF-T01 à PERF-T08) ; pour les lots 0 à 4, PERF-T01 (écrans en moins de 1 s) et PERF-T06 (écran du bâtiment sur téléphone d'entrée de gamme) suffisent.

## 3. Fichiers fictifs pour essayer la reprise (lot 13)
Mêmes noms de fichiers et de colonnes que l'extraction de Zandoly (structure seulement, voir le [plan de reprise](../plan-reprise-zandoly.md)), contenu engendré : 30 fermes, 900 produits, 2 000 planifications (F23-T01), plus les cas à trancher volontairement glissés : 3 produits rattachés à deux produits planifiables, 5 produits rattachés à aucun, 2 offres sans débouché, 1 stock de longue conservation dont la quantité restante ne correspond pas aux sorties. Résultat attendu : la simulation de reprise liste exactement ces 11 cas, et les totaux repris sont identiques à ceux des fichiers. Détail chiffré et scénarios : [lot-13.md](lot-13.md) (jeu « R », D-133).
