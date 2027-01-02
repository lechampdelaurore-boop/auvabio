# F01 — Référentiels communs

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2. Objets : [cadre commun](00-cadre-commun.md) § 5.

## 1. Objectif
Avoir **une seule liste** de fermes, de produits, de conditionnements, de débouchés, de lieux de stockage et d'emballages, partagée par toutes les fonctions, avec la correspondance vers OTF et vers les anciennes références de Zandoly et de Socleo. C'est la condition pour que la recopie disparaisse et que les erreurs de variante cessent.

## 2. Utilisateurs
- Coordination : crée et tient les fiches (produits, conditionnements, zones, emballages).
- Bureau : valide l'entrée et la sortie d'une ferme, les débouchés, les familles.
- Ferme : lit ; propose un nouveau produit (demande à la coordination).
- Tous : lisent.

## 3. Ce qui se fait aujourd'hui
- Zandoly : environ mille fiches produit dont un cinquième désactivées, unité de stock (kilo ou unité), conditionnement, facteur de conversion (kg par colis), ancien code proche des références de Socleo ; environ deux cents produits planifiables en vingt-sept familles ; variantes nombreuses (restauration collective, transformation, palox, étiquette EAN, conversion, botte, calibre) [C] carte Zandoly.
- Socleo : une fiche produit **par conditionnement**, neuf blocs (présentation, descriptif, tarification, commande en ligne, conditionnement, stock, composition, comptabilité, avancé), ferme principale et fermes secondaires, zone de stockage, DLC ou DDM [D] aide ; trois zones (chambre chaude, chambre froide, entrepôt) [C].
- Les deux outils ont des références différentes ; la table de correspondance réelle est inconnue [C] fichier de transmission ; Q-005.
- OTF : produits avec unité, conditionnement, colis de base en kg, prix professionnel et particulier, champ « distribution » (production ou achat-revente) [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F01-R01 | Un **produit planifiable** est le « type de produit » (par exemple « carotte ») ; on planifie et on répartit toujours sur le produit planifiable, jamais sur une variante | [C] procédure Répartition du soir, étape 6 |
| F01-R02 | Un **produit** = un produit planifiable + un conditionnement (+ éventuellement un débouché réservé et une étiquette). Deux conditionnements différents font deux produits, comme dans Socleo | [C] carte Socleo ; [D] |
| F01-R03 | Chaque produit porte en clair ce qui le distingue de ses variantes (« colis 10 kg, restauration collective, sans étiquette »), au lieu d'un suffixe codé | [S] ; défaut constaté dans Zandoly |
| F01-R04 | Le sens des suffixes actuels (RHD, TRANSFO, HL, PALOX, EAN, « Conversion ») doit être confirmé avant la reprise des données. Confirmé le 8/12/2026 (Q-005) : botte et poids, calibres, variétés et produits en conversion sont des produits distincts ; deux produits actifs peuvent donc partager produit planifiable, conditionnement et débouché s'ils ont des libellés différents (D-134) | Q-005 ; D-134 |
| F01-R05 | Chaque produit a une **unité de stock** (kg ou pièce) et un **poids par colis** ; toute quantité est convertible en colis et en kg | [C] Zandoly (facteur de conversion) |
| F01-R06 | Chaque produit garde ses **anciennes références** (Zandoly, Socleo) et sa **référence OTF**, pour la reprise (F23) et le lien (F21). Une référence ne peut pas désigner deux produits | [S] |
| F01-R07 | Un produit n'est jamais supprimé : il est **désactivé**. Il reste visible dans l'historique et peut être réactivé en début de saison (Socleo retire de lui-même les produits à stock nul le 1er du mois : le module ne le fait pas) | [C] procédure Répartition du matin ; [D] |
| F01-R08 | Une **ferme** a un état : active, suspendue (ne peut pas offrir), sortie (lecture de son historique seulement). La date de fin de certificat bio est suivie ; une alerte part 30 jours avant | [S] ; [D] certificat bio sur la fiche producteur de Socleo |
| F01-R09 | Le nom d'une ferme peut être **masqué aux clients** sur les documents (bons de livraison, messages d'aléa) ; il ne faut jamais dire au client quelle ferme a manqué | [C] procédure Répartition du matin, étape 8 |
| F01-R10 | Les **débouchés** de départ sont ceux de Zandoly : magasin, restauration collective, transformation, maraîchers. Chaque client relève d'un débouché | [C] carte Zandoly ; Q-037 |
| F01-R11 | Les **sites** : plateforme principale (Puy-de-Dôme) avec trois zones (chambre chaude, chambre froide, entrepôt) ; plateforme secondaire dans l'Allier (rôle : transit ou stock ?) ; points de rendez-vous de collecte | [C] pense-bête ; Q-035, Q-016 |
| F01-R12 | Zone par défaut d'un produit, d'après le pense-bête : courges et patates douces en chambre chaude ; ail, oignons, échalotes et produits transformés à l'entrepôt ; le reste en chambre froide | [C] pense-bête |
| F01-R13 | Les **emballages consignés** sont des fiches à part (type, contenance, valeur de consigne), pas des produits vendus | [C] caisses GH, GB, PH, PB vues dans Socleo ; Q-014 |
| F01-R14 | Une **nouvelle fiche produit** demandée par une ferme est créée par la coordination après contrôle des doublons (même produit planifiable, même conditionnement) | [S] |
| F01-R15 | Modifier le nom d'une famille met à jour tous ses produits (dans Socleo, les produits restent dans l'ancienne famille) | [D] constat de relevé |
| F01-R16 | Les fiches techniques et d'agréage (PDF) sont rattachées au produit planifiable et visibles par les fermes | [C] pense-bête (documents de l'association) |
| F01-R17 | **Certificats bio à jour** (ambition AMB-16) : le certificat de chaque ferme est enregistré (document, organisme, produits couverts, date de fin) dans le module, jamais dans le dépôt ; alertes à J−30 et J−7 (F24) ; à l'expiration sans nouveau certificat, la ferme ne peut plus offrir de produits en bio jusqu'à décision du bureau ; les certificats entrent dans le dossier de contrôle (F12-R17) | D-019 ; F01-R08 ; Q-044 |
| F01-R18 | **Place et poids des caisses**, pour la jauge des camions (F15-R14) : chaque type de caisse porte son **coefficient en équivalent GH** (la GH vaut 1) et son **poids à vide** ; un produit **sans caisse** (sac, filet, carton, palox) porte son **encombrement en équivalent GH**. Les équivalences se saisissent comme on les dit (« 3 GB = 2 GH ») et se calculent sans arrondi ; valeurs de départ GB = 2/3, PH = 1/2, PB = 1/3 (François, 10/12/2026, D-089) ; la **place d'une caisse vide** empilée (par défaut la même qu'une caisse pleine, à mesurer), le poids à vide et les encombrements sont vides au départ, saisis après mesure (Q-060) ; tant qu'elles manquent, la jauge se dit « incomplète » | François (10/12/2026) ; D-086 |
| F01-R19 | **Compte Ouvretaferme de la ferme** : chaque ferme du groupement aura un compte Ouvretaferme, relié à sa fiche. À ouvrir et à relier avant la bascule. Une ferme sortie garde sa fiche et son nom sur ses ventes passées (confirmation demandée à OTF) | décision d'OTF (2/1/2027) ; D-249 |

## 5. Données
Crée et modifie : *Ferme*, *Famille*, *Produit planifiable*, *Produit*, *Conditionnement*, *Débouché*, *Campagne*, *Emballage*, sites et zones. Lit : correspondances OTF (F21).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Produits** : liste groupée par produit planifiable, variantes dépliables ; colonnes nom, conditionnement, poids par colis, débouchés, zone, actif ; recherche tolérante ; bouton « Nouveau produit » (contrôle de doublon à la saisie).
2. **Fiche produit** : un seul écran court, avec les champs utiles seulement (pas neuf blocs) ; onglet « Correspondances » (OTF, Socleo, Zandoly) ; onglet « Historique ».
3. **Fermes** : liste, état, certificat bio, adhésion de l'année ; fiche ferme (sans coordonnées bancaires visibles en clair).
4. **Paramètres** : familles, débouchés, campagnes, sites et zones, emballages (avec coefficient en équivalent GH et poids à vide, F01-R18), véhicules (F15-R17).

## 7. Cas d'erreur et garde-fous
- Doublon de produit (même produit planifiable et même conditionnement) : refusé avec renvoi vers la fiche existante.
- Référence déjà utilisée : refusée.
- Désactivation d'un produit encore en offre, en commande ou en stock : refusée avec la liste de ce qui bloque.
- Poids par colis absent sur un produit vendu au colis : la fiche ne peut pas être activée.
- Import en masse (reprise, F23) : jamais d'écrasement ni de suppression des fiches absentes du fichier ; bilan avant validation.

## 8. Critères de recette (données fictives)
- F01-T01 : créer « produit P, colis 10 kg » puis tenter « produit P, colis 10 kg » (même libellé, aux majuscules et espaces près) : refus et lien vers la première fiche.
- F01-T02 : créer « produit P, colis 5 kg » : accepté, affiché sous le même produit planifiable que le colis de 10 kg.
- F01-T03 : désactiver un produit présent dans une offre ouverte : refus avec le nom de l'offre.
- F01-T04 : afficher 23 kg d'un produit à 10 kg par colis : « 2 colis + 3 kg ».
- F01-T05 : renommer une famille : tous ses produits affichent le nouveau nom.
- F01-T06 : une ferme « suspendue » ne peut pas créer d'offre (voir F05-T07).
- F01-T07 : créer « produit P, colis 10 kg, gros calibre » à côté de « produit P, colis 10 kg » : accepté (variante, D-134) ; lui donner ensuite le libellé exact de la première fiche : refus.
- F01-T07 : certificat bio de la ferme A expirant dans 29 jours : alerte à la coordination et à la ferme.
- F01-T08 : le certificat de la ferme fictive A expire hier sans nouveau certificat : son offre en bio est bloquée, le bureau est alerté ; le dossier de contrôle de la période contient les certificats de toutes les fermes concernées.

## 9. Questions ouvertes
Q-005 (variantes), Q-014 (caisses), Q-016 et Q-035 (sites), Q-037 (débouché « maraîchers »), Q-044 (contrôle bio), Q-060 (place et poids des caisses).

## 10. Ce qui est mieux qu'aujourd'hui
Une seule liste au lieu de deux référentiels non reliés ; variantes lisibles ; plus de disparition automatique de produits ; correspondances gardées pour la reprise.
