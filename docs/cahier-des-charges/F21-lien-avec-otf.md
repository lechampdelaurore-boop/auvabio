# F21 — Lien avec OTF

Statut : **brouillon à valider**. Cette fiche tient lieu de section 5 de la fiche principale (« Liens avec OTF et accès API »). Elle vaut pour les voies de la section 2 (numérotation de D-032) : en voie 1, ce « branchement » parle à l'API ; en voie 3, le même contrat est branché à l'intérieur du code d'OTF (principe d'architecture, § 2.4). Marques de source : [README](README.md) § 1.2. Sources : docs/outils/otf-vente.md (§ 5, documentation de l'API lue en entier le 14/11/2026). **Mise à jour du 18/12/2026 (D-142, D-149)** : Le Cageot étant intégré au code source d'OTF, cette fiche est **sans objet pour la preuve de concept**, qui n'utilise pas l'API ; elle était gardée pour ce qui resterait relié par l'API. **28/12/2026 (D-218) : fiche dépassée**, gardée pour mémoire : rien du Cageot ne passera par l'API d'OTF.

## 1. Objectif
Échanger avec OTF **juste ce qu'il faut**, dans le respect strict de ses règles (quotas, lecture seule sans accord écrit, un jeton par ferme), sans jamais dépendre d'OTF pour continuer à travailler (E2.3), et sans jamais créer de doublon.

## 2. Utilisateurs
Aucun utilisateur direct : la fonction tourne seule. Administration technique (surveille, renouvelle les accès) ; coordination (voit l'état de la synchronisation et traite les écarts).

## 3. Ce que l'on sait de l'API d'OTF [D]
- Documentation en bêta, peut changer sans préavis ; une racine versionnée ; HTTPS et JSON.
- **Lecture** ouverte aux structures abonnées ; **écriture** réservée aux structures de la bêta (sinon refus « écriture pas ouverte »).
- Limites par structure, toutes clés confondues, d'après la documentation relue le 17/12/2026 (D-129) : **8 par seconde**, **100 par minute**, par jour **100 avec l'offre Gestion**, 2 000 avec Pilotage, 500 sinon ; le fichier pour les IA et le code publiés par OTF le 16/12/2026 disent autre chose pour la minute et le jour (200 par minute, 500 avec Gestion, 5 000 avec Pilotage) : on retient le plus bas, question posée à OTF (complément de D-129) (le 14/11, elle disait 4 par seconde, 30 par minute et 1 000 avec Pilotage ; 8 par seconde avait été indiqué oralement le 29/11/2026) ; jusqu'à 500 éléments par appel ; relecture incrémentale « identifiant supérieur à » ; journal des appels de 14 jours visible des administrateurs.
- Authentification : clé personnelle créée par un administrateur (valable un an, liée à la personne qui l'a créée), ou OAuth2 avec PKCE pour une application qui agit pour plusieurs structures (accès sur demande à OTF, jeton d'une heure). Une clé ou un jeton = une seule structure. Droits limités par domaines (paramètres, production, vente, gestion), chacun en lecture et en écriture.
- Ressources utiles : ventes et articles, clients et groupes, produits, catégories, unités, catalogues et offres de catalogue, prix personnalisés, boutiques et boutiques collectives (commandes réparties en autant de ventes que de producteurs), points de retrait, encaissements, **mouvements de stock d'un produit** (le produit est un filtre obligatoire), factures (lecture), et côté production : séries, récoltes, **prévisionnels de récolte**.
- Absent : tournées, lots et DLC, marges, factures fournisseur, duplication de commandes.
- Imports CSV dans l'application : produits (une réimportation écrase toutes les valeurs), clients, prix, tiers, plan de culture ; pas d'import de commandes en CSV ; import de ventes par document avec détection de doublon (offre Gestion, annoncé).

## 4. Règles métier
### 4.1 Sécurité et accès
| N° | Règle | Source |
|---|---|---|
| F21-R01 | Accès par l'identifiant d'application attribué par OTF ; **un jeton par ferme** (et un pour l'association) ; jetons stockés chiffrés, jamais dans le dépôt, jamais dans les journaux, jamais vus ni saisis par Claude | règle 5 du projet ; E3.3 |
| F21-R02 | **Lecture seule** tant qu'OTF n'a pas autorisé l'écriture **par écrit** pour notre usage. Le 29/11/2026, accord **oral** d'OTF rapporté par François le 29/11/2026, confirmation écrite à obtenir avant toute écriture réelle (D-024) : le cadrage prévoit donc l'écriture (boutique, F21-R19), mais aucune écriture réelle n'a lieu avant la confirmation écrite, avec son périmètre et ses quotas (Q-051). L'autorisation écrite est consignée dans DECISIONS.md avec sa date et son périmètre | règle 5 du projet |
| F21-R03 | Une clé personnelle expire au bout d'un an et dépend de la personne qui l'a créée : alerte 30 jours avant ; préférence pour OAuth2 (accès de l'application, pas d'une personne), à demander à OTF | [D] ; E5 ; Q-029 |
| F21-R04 | Droits demandés au plus juste : lecture « vente » pour l'association ; lecture « production » pour les fermes qui veulent partager leurs prévisionnels de récolte | [D] ; [S] |

### 4.2 Quotas
| N° | Règle | Source |
|---|---|---|
| F21-R05 | Jamais plus de **8 requêtes par seconde** (écrit dans la documentation de l'API relue le 17/12/2026, D-129 ; indiqué oralement par OTF le 29/11/2026 ; la documentation lue le 14/11 disait 4) ni 30 par minute (la documentation en permet 100 depuis ; le réglage reste plus bas par prudence) ; la limite est un réglage (D-024) ; une file d'attente unique par structure garantit ces limites même si plusieurs fonctions demandent en même temps | [D] ; règle du projet |
| F21-R06 | **Budget quotidien** par structure : 100 appels avec Gestion. Le module réserve une part fixe à chaque échange (proposition : 60 % pour les ventes, 20 % pour les clients et produits, 20 % de réserve) et s'arrête à 90 % avec une alerte | [D] ; [S] pour la répartition |
| F21-R07 | Toujours en **lecture incrémentale** (depuis le dernier identifiant lu) et par lots de 500 ; jamais de relecture complète en journée | [D] ; [S] |
| F21-R08 | La lecture des mouvements de stock d'OTF (un produit par appel) n'est pas utilisée en routine : le stock est tenu par le module | [D] ; [S] |
| F21-R09 | Si le budget de l'offre Gestion ne suffit pas (calcul à faire sur données fictives à l'étape 9.3), la question de l'offre Pilotage est posée au bureau avec le chiffre | Q-029 ; budget |

### 4.3 Ce qui est échangé (proposition, selon le cadre commun § 4.4 et D-014)
| Échange | Sens | Fréquence proposée | Sans écriture autorisée |
|---|---|---|---|
| Clients, groupes, points de retrait | OTF → module | 1 fois par jour, incrémental | — |
| Produits et prix du catalogue de vente | OTF → module | 1 fois par jour | — |
| Ventes (commandes passées dans la boutique de l'association) | OTF → module | toutes les 30 minutes les jours de vente, jusqu'à la fermeture, puis 1 fois | — |
| Factures et encaissements | OTF → module | 1 fois par jour | — |
| Prévisionnels de récolte des fermes qui le veulent | OTF (structure de chaque ferme) → module | 1 fois par semaine | — |
| Disponibilités de la boutique (F06-R15) | module → OTF | à chaque publication **et à chaque changement validé, sans attendre** (F21-R19) | fichier d'import (produits ou prix) préparé et contrôlé, importé par un humain, **si** l'import le permet sans écraser d'autres valeurs ; sinon publication dans le module seulement |
| Ventes livrées à facturer (si les commandes sont prises dans le module, F07-R02) | module → OTF | après chaque livraison | état préparé pour saisie ou import par document ; contrôle humain |
| Prix clients (F19-R12) | module → OTF | à chaque changement de règle | fichier d'import de prix |
| Tiers « fermes » pour la comptabilité | module → OTF | à chaque nouvelle ferme | fichier d'import de tiers |
| Offres, planification par lots et stock, pour la répartition faite côté OTF (D-077) | module → OTF (OTF lit l'API du module) | à la demande d'OTF, au moment de répartir | sans objet : OTF lit, le module ne change rien chez OTF |
| Attributions et sorties de stock issues de la répartition (D-077) | OTF → module | à chaque répartition validée | à définir avec OTF : écriture dans le module par son API, avec les mêmes contrôles que les écrans |

### 4.4 Fiabilité de l'échange
| N° | Règle | Source |
|---|---|---|
| F21-R10 | Chaque échange est **rejouable sans effet double** : une clé unique par objet (par exemple numéro de commande + date + client) empêche de créer deux fois la même chose | E2.3 |
| F21-R11 | En cas d'erreur ou de refus : nouvel essai avec attente croissante (1, 5, 15, 60 minutes), puis alerte ; jamais de boucle d'appels | [S] |
| F21-R12 | OTF injoignable : le module continue avec ses propres données ; un bandeau indique « dernières données OTF de telle heure » ; resynchronisation automatique au retour | E2.3 |
| F21-R13 | Chaque échange est journalisé (*Synchronisation OTF* : sens, objet, nombre d'éléments, nombre d'appels, résultat) et consultable 12 mois | E3.5 ; [S] |
| F21-R14 | **Table de correspondance** des identifiants (client OTF ↔ client du module, produit OTF ↔ produit du module) ; un élément OTF sans correspondance est mis en attente « à rapprocher », jamais créé en double | F01-R06 ; [S] |
| F21-R15 | Une écriture refusée par OTF (« écriture pas ouverte ») bascule d'elle-même en « fichier à importer par un humain » | [D] ; [S] |
| F21-R16 | Un changement de l'API (version) est détecté par des appels de contrôle quotidiens peu coûteux ; en cas d'écart, l'échange s'arrête proprement et alerte | [D] documentation en bêta ; [S] |
| F21-R19 | **Disponibilités de la boutique OTF en direct** : si les clients commandent dans la boutique d'OTF, chaque changement validé de disponibilité doit y être écrit **sans attendre** (F06-R15). Cela suppose l'accord d'OTF pour l'écriture des disponibilités (F21-R02 : accord **oral** d'OTF rapporté par François le 29/11/2026, confirmation écrite à obtenir avant toute écriture réelle) et un budget d'appels suffisant (F21-R06 : 100 par jour avec l'offre Gestion) : les changements proches sont regroupés en un seul appel (lots de 500), et le besoin est chiffré sur la semaine fictive de l'étape 9.3. Tant que la confirmation écrite manque, l'import de fichier par une personne est trop lent pour une vente en cours : ce point pèse dans le choix de la voie (fiche principale § 2.2) | François (29/11/2026) ; D-023, D-024 ; Q-029, Q-051 |
| F21-R18 | **Copie locale** : le module garde sa propre copie à jour des données d'OTF ; aucun écran n'attend une réponse d'OTF pour s'afficher (PERF-M2) | D-015 |
| F21-R17 | Un environnement de test (ferme de démonstration d'OTF ou structure de test ; depuis le 17/12/2026 : structure de test du bac à sable d'OTF, créée en libre-service, D-129) est utilisé avant toute mise en service ; jamais d'essai sur les vraies structures | Q-029 ; [S] |

## 5. Données
*Synchronisation OTF*, table de correspondance ; copies en lecture de *Client*, ventes, factures.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **État du lien OTF** (administration, coordination) : dernier échange par objet, appels utilisés aujourd'hui sur le budget, erreurs, éléments « à rapprocher ».
2. **À rapprocher** : client ou produit OTF sans correspondance ; choix « c'est celui-ci » ou « nouveau ».
3. **Fichiers à importer dans OTF** : fichiers préparés, contrôle, case « importé par moi le … ».

## 7. Cas d'erreur et garde-fous
- Quota proche : arrêt à 90 % et alerte ; les échanges non urgents attendent le lendemain.
- Jeton expiré ou révoqué : alerte, aucune tentative répétée.
- Réponse incohérente (vente déjà lue) : ignorée grâce à la clé unique.
- Fichier d'import préparé qui écraserait des valeurs (cas des produits d'OTF) : le module ne le propose pas, ou seulement avec toutes les colonnes remplies et un contrôle humain.

## 8. Critères de recette (données fictives, sur un environnement de test)
- F21-T01 : 1 000 demandes simultanées à la file : jamais plus de 8 par seconde ni 30 par minute (mesure au journal).
- F21-T02 : budget de 100 appels : à 90 appels, arrêt et alerte.
- F21-T03 : la même vente lue deux fois : une seule commande dans le module.
- F21-T04 : OTF coupé 2 h un jour de vente : le module continue ; à la reprise, toutes les ventes manquantes sont lues une fois.
- F21-T05 : une écriture refusée « écriture pas ouverte » : un fichier à importer apparaît, aucune boucle d'appels.
- F21-T06 : un nouveau client OTF sans correspondance : il apparaît dans « à rapprocher », aucune création en double.
- F21-T07 : aucun jeton n'apparaît dans les journaux ni dans les exports (recherche automatique).

## 9. Questions ouvertes
Q-029 (questions à OTF : écriture, quotas, OAuth2, environnement de test, structure unique ou par ferme), plus les dix questions de la section 2.5 de la fiche principale. Liste à jour au 17/12/2026 : [../cooperation-otf/code-otf-libre.md](../cooperation-otf/code-otf-libre.md) § 4 (17 questions, D-129). Pour le lot 14 (commandes réparties, coordonnées des clients, colis, accès, quotas) : Q-066 et [../cooperation-otf/questions-lot-14.md](../cooperation-otf/questions-lot-14.md) (D-105).

## 10. Ce qui est mieux qu'aujourd'hui
Aujourd'hui, aucun lien entre les outils : recopie à la main. Demain, un lien unique, sûr, économe en appels, qui ne crée jamais de doublon et ne bloque jamais le travail si OTF tombe.
