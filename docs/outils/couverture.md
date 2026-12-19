# Liste de couverture : ce qui a été lu et parcouru

Statut : **relevé du 14/11/2026**, lecture seule. Cette liste dit, pour chaque source, ce qui a été lu en entier et ce qui reste « non vu » (et pourquoi). Elle ne contient aucune donnée réelle (ni nom, ni prix, ni adresse, ni identifiant). Les notes détaillées, qui peuvent citer des données réelles, restent hors du dépôt.

Règle suivie : une chose lisible est lue. Seuls restent « non vus » les éléments réservés aux administrateurs et les écrans de saisie, qu'on n'ouvre pas pour ne rien enregistrer.

## 1. Aide en ligne de Socleo : 833 sections, 19 rubriques, toutes lues en entier
| Rubrique | Sections | Lu |
|---|---|---|
| Commandes | 100 | oui |
| Produits | 101 | oui |
| Membres | 83 | oui |
| Comptabilité | 74 | oui |
| Paramétrage | 55 | oui |
| Site | 116 | oui |
| Facturation électronique | 44 | oui |
| Livraisons | 39 | oui |
| Tournées | 17 | oui |
| Stock | 61 | oui |
| Fabrication | 26 | oui |
| Offres | 37 | oui |
| Contrats | 17 | oui |
| Demandes | 6 | oui |
| Activités | 27 | oui |
| Caisse | 20 | oui |
| Socleo et vous | 8 | oui |
| Interopérabilité (API « Circuit ouvert ») | 1 | oui |
| Tutoriels | 1 | oui (liste de manuels ; voir §1 bis) |

## 1 bis. Manuels officiels de Socleo (déposés par François)
| Manuel | Pages | Lu |
|---|---|---|
| Coordinateur, vente aux professionnels | 39 | oui, en entier |
| Producteur | 26 | oui, en entier |
| API « Circuit ouvert » 2.4.0 | 30 | oui (procédure et actions ; annexes survolées) |
| Module fabrication (v7) | 37 | oui, en entier |
| Chorus Pro | 5 | oui, en entier |
| Intégration du paiement Axepta | 3 | oui, en entier |
| Coordinateur, vente aux particuliers | 36 | oui |
| Accès comptable | 7 | oui, en entier |
| Réception des bons de commande par e-mail (passerelle) | 4 | oui, en entier |
| Notes des autres prestataires de paiement, manuel de nom de domaine | | non reçus ; peu utiles au cadrage |
| Guide de facturation électronique | | article de l'aide, déjà lu (rubrique Facturation électronique) |

Complément du 19/12/2026 (étape 8) : l'aide complète n'est plus publique (elle est dans l'interface, après connexion) ; lus sur le site public de Socleo : « Exporter les quantités disponibles des fournisseurs », « Calcul de la quantité disponible des produits », « Import des références externes », « Nouvelles actions de masse sur les produits » ; relu le manuel technique Circuit ouvert 2.4.0 (action SET_PRODUITS). Lus le même jour dans l'aide intégrée, après connexion de François (compte de l'association, lecture seule) : « Exporter et importer les produits », « Remplir le fichier d'import des produits », « Gérer les tarifs fournisseur », « Quantité disponible - Produit en rupture » ; et la liste des produits (références), comparée à Zandoly (D-158).

Limite : l'aide décrit l'offre complète de Socleo. Certaines fonctions sont « sur demande » ou réservées à certaines offres ; sans compte administrateur, on ne sait pas lesquelles sont activées chez nous.

## 2. Documentation d'Ouvre ta ferme : 49 pages, toutes lues en entier
- Généralités : accueil de la documentation, aide, conception.
- Ressources humaines.
- Vente : prix, marché (caisse), vente externe, solde externe, cagnotte, tiers partenaires, facturation, produits.
- Communication : site internet.
- Boutiques : réglages, boutique collective.
- AMAP : démarrer, permanences, adhérents, producteurs, producteur, contrats, souscriptions, règlements, adhésions, formulaire.
- Facturation électronique : questions fréquentes, usages, mise en route.
- Comptabilité : index, démarrer, banque, cahiers de caisse, cahiers reliés à un compte de paiement, import des ventes, comptabilité d'engagement, justificatifs, autoconsommation, immobilisations, TVA, trames, livre des recettes.
- Imports : séries, produits, tiers, clients, clients d'AMAP (import et export), prix.
- Éditeur de texte.
- **Documentation de l'API : 8 pages lues en entier** (introduction, vue d'ensemble de l'authentification, clé personnelle, OAuth2, scopes, erreurs, limites et journal, vue d'ensemble des routes avec toutes les ressources). Non lue : la référence détaillée route par route (scope, paramètres, corps), qui est derrière une autre page ; à lire quand le module sera cadré. **17/12/2026 : lecture commencée, voir § 2 bis.**

## 2 bis. Sources publiques d'OTF lues le 17/12/2026 (D-126, D-129)
Lu en entier :
- **Dépôt public du code d'OTF** (publication du 16/12/2026) : la liste complète des dossiers et des fichiers (15 368 entrées) ; la présentation, les règles de contribution, le guide d'installation, le fichier de contexte pour les IA et les consignes de relecture des demandes de fusion.
- **Documentation de l'API** : introduction, authentification (vue d'ensemble, clé personnelle, OAuth2, scopes, erreurs), limites et journal, vue d'ensemble des routes ; dans la référence de la vente (38 pages) : boutique collective (producteurs, rayons), boutiques (boutiques, catalogues, points de retrait, ventes de boutique), offres de catalogue, commandes de boutique collective.
- **Parcours « Construire »**, pages publiques et pages réservées aux personnes connectées (navigateur connecté de François, lecture seule) : démarrer, kit, bac à sable, contribuer, proposer une contribution, liste des contributions (vide), discussion, nouveautés, ce qui n'est pas publié.

Lu pour les seuls points cités dans D-129 (lecture complète prévue à l'étape 3 ter de la roadmap) : dans le code, les limites d'appels de l'API, les schémas de la vente, de la boutique, du catalogue et du produit avec son stock, la préparation de commande, la facturation, les routes d'API des commandes de boutique collective, des producteurs d'une boutique collective et du stock, les branchements abstraits du paiement, de l'e-mail et de la plateforme de facture électronique.

Lu le 17/12/2026 au soir pour l'étude d'écart (D-136, [ecart-otf-vente.md](ecart-otf-vente.md)), même copie (`152b3aa`) : schémas complets de la vente, de la boutique, du catalogue, du produit et de la structure (dont le type « groupement de producteurs » et les réseaux) ; préparation, synthèse par produit, étiquettes et documents de vente, facturation mensuelle, achats, duplication de vente, création des commandes de boutique collective, frais de livraison, paliers de prix ; routes d'API des ventes, lignes, factures, clients, prix par client, dates de boutique, points de livraison, offres de catalogue ; notifications ; plafonds d'appels. Écrans vus sur l'installation locale (base de démonstration) : liste des ventes, synthèse par produit d'un jour, mode de préparation, facturation mensuelle des clients.

Pas encore lu, prévu par une étape de la roadmap :
- le reste de la référence de l'API (autres pages de la vente : clients, produits, ventes, règlements, factures, caisse, paniers ; production, gestion, général) : sous-étape 10.1 ;
- le reste du code d'OTF (production, comptabilité, caisse, AMAP, réseaux) : hors du périmètre de la vente, lu au besoin ;
- la feuille de route d'OTF : pas lisible avant le 2/1/2027.

Jamais ouvert : les pages des accès à l'API et des applications du compte (clés).

## 3. Écrans de Socleo parcourus (compte de consultation, lecture seule)
| Écran | Parcouru | Remarque |
|---|---|---|
| Commandes (5 vues, filtres, favoris, actions) | oui | Fenêtres cachées repérées : saisie de commande, duplication (fréquence et nombre), facturation (globale ou par client), calcul des emballages, export des données de réception |
| Etat (éditions) | oui | |
| Stock : État de stock | oui | Filtres complets lus (gestion des lots, DLC en alerte, zones, catégories) |
| Stock : Approvisionnement | oui | |
| Tournées | oui | Environ vingt plans de tournée existent ; aucune tournée à la date vue |
| Chargement, Livraisons | page ouverte seulement | Écrans mobiles qui s'ouvrent vides sur ordinateur ; non cliqués par prudence |
| Produits | oui | |
| Activités | oui | Vide sur la période |
| Demandes | oui | Vide sur la période |
| Membres | oui | Environ 380 fiches |
| Mon compte (vue du client) | oui | Commander, Mes achats, Mes informations, Mes demandes |
| Boutique (Commander) | oui | S'ouvre sur le choix de la date de livraison |
| Comptabilité, Caisse, Paramétrage, droits, rôles, Contrats, Offres, Fabrication | non vus | Absents du menu du compte consulté : réservés aux administrateurs, ou modules non activés |
| Écrans de saisie (nouvelle commande, fiche produit, fiche membre) | non ouverts | Pour ne rien enregistrer |

## 4. Écrans de Zandoly parcourus (compte de ferme)
Accueil, liste et fiche des offres, planification, stocks longue conservation, rapports (consultation des offres, mercuriale, planification, répartition), référentiel des produits, produits planifiables. Formulaires de nouvelle offre, nouvelle planification et nouveau stock ouverts puis quittés sans enregistrer.
Non vus : liste des utilisateurs (contient des adresses), droits, création de campagne, validation des offres, rapports réservés aux administrateurs, stocks des autres fermes.

## 5. Écrans d'Ouvre ta ferme parcourus (ferme de test vide)
- Menu complet relevé (production, vente, gestion, comptabilité, paramètres) : voir [otf-vente.md](otf-vente.md).
- Parcourus : ventes, clients, produits (choix du type), catalogues, boutiques, caisse, paramètres de commercialisation, fonctionnalités, export des données.
- Non vus : écrans avec des données (la ferme est vide), site internet, e-mailing, abonnement, intégrations (clés : jamais ouvertes).
- La ferme de démonstration publique d'OTF n'a pas été ouverte : à faire. 17/12/2026 : le bac à sable d'OTF donne aussi une structure de test avec des données d'exemple, à créer par François (ROADMAP 10.2).

## 6. Ce qui reste à faire pour une couverture complète
1. Refaire le relevé de Socleo et de Zandoly avec un compte administrateur, en lecture seule (décision de François).
2. Les neuf manuels de Socleo utiles sont lus. Restent non lus les notes de paiement en ligne des autres prestataires (hors Axepta) et le manuel de nom de domaine, peu utiles au cadrage.
3. Lire la référence détaillée des routes de l'API d'OTF (utile au volet C) : commencé le 17/12/2026 (§ 2 bis) ; le reste à la sous-étape 10.1 de la roadmap.
4. Ouvrir la ferme de démonstration d'OTF pour voir des écrans avec des données.
5. Lire le code publié d'OTF pour l'étude d'écart (ROADMAP étape 3 ter ; commencé le 17/12/2026, § 2 bis).
