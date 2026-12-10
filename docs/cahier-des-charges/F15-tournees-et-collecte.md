# F15 — Tournées et collecte

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Construire chaque tournée du jour (livraison des clients et, s'il y a lieu, collecte chez des fermes ou à un point de rendez-vous) à partir des tournées types et des commandes, vérifier qu'elle tient dans le camion et dans la journée, et ne laisser **aucun client de côté sans le dire**.

## 2. Utilisateurs
Coordination (construit, valide) ; chauffeur-livreur (lit et suit sa tournée sur téléphone) ; bureau (décide d'une aide extérieure) ; livreur extérieur (lit sa tournée).

## 3. Ce qui se fait aujourd'hui
- Socleo : une vingtaine de plans de tournée par secteur et par jour (Allier nord, sud, est ; Haute-Loire ; Puy-de-Dôme ; clients de la plateforme, avec une catégorie « non livré ») ; états nouvelle, en cours, en pause, terminée [C] carte Socleo.
- Plans fixes depuis la vue client d'une date (« Écran dédié », module à la demande) : clients inclus à gauche, exclus (« non livrés ») à droite ; glisser-déposer ; carte à vol d'oiseau ; export GPX ; optimisation par un partenaire ; une tournée sauvegardée ne se réordonne plus (supprimer et refaire) ; un client « non livré » est **exclu sans avertissement visible** ; éditions : synthèse transporteur, bons de livraison dans l'ordre [D].
- Le soir : nombre de commandes et poids ; repères : jusqu'à 12 clients, un seul chauffeur ; camion d'environ 900 kg ; au-delà de 2 tonnes, plusieurs chargements ; message au chauffeur dès 16 h si la tournée est trop grande ou éparpillée ; décision d'aide extérieure (prestataire ou heures supplémentaires) mal attribuée [C] vidéo (Répartition du soir, étape 16).
- 10/12/2026 (François) : il faut, pour chaque livraison, une **jauge de remplissage du camion** réglable, en volume compté en caisses (équivalent caisse « grande haute », GH, la caisse de la norme d'agréage) et en poids ; les capacités des véhicules ne sont pas connues à ce jour, François posera la question (Q-060) [C]. Un seul véhicule aujourd'hui, charge inconnue de l'employé de la coordination (Q-015, 8/12/2026) [C].
- 10/12/2026 (François) : en plus des commandes de ses clients, une tournée transporte souvent d'autres choses, surtout du **transit** : des fermes d'un secteur ont vendu à des clients d'une autre tournée ; leurs colis sont récupérés pendant la tournée de leur secteur (par exemple le jeudi, tournée de l'Allier) et déposés à la plateforme principale, d'où ils repartent avec la tournée des clients. La jauge doit les compter [C].
- 10/12/2026 (François, estimations rapides à affiner avec l'employé de la coordination et le chauffeur-livreur) : il y a **au moins deux camions**, de volumes différents, à régler chacun ; le propriétaire d'un camion peut se **réserver** une part du volume et du poids pour son propre chargement, qu'il livre par la même occasion ; capacités notées hors dépôt (Q-060). Équivalences entre caisses : **3 GB = 2 GH**, **2 PH = 1 GH**, **3 PB = 2 PH** (soit GB = 2/3, PH = 1/2, PB = 1/3 de GH) [C].
- Collecte : le livreur de l'Allier retrouve des fermes à un point de rendez-vous (10 h-13 h) ; des fermes livrent à une plateforme secondaire dans l'Allier avant 8 h [C] pense-bête.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F15-R01 | Une **tournée type** : nom, jours, véhicule habituel, liste ordonnée d'arrêts habituels (clients et points de collecte), horaires de départ et de retour | [C] plans de Socleo ; [S] |
| F15-R02 | La **tournée du jour** est créée automatiquement à partir de la tournée type et des commandes de la date ; un client ajouté hors tournée type est placé à la position la plus logique et signalé | [S] |
| F15-R03 | Un client avec commande mais **sans tournée** apparaît dans une liste « à placer » ; la tournée ne peut pas être validée tant que la liste n'est pas vide (ou chaque client marqué « retrait à la plateforme », « transporteur », « reporté » avec motif) | [D] défaut des « non livrés » ; [S] |
| F15-R04 | **Contrôles de charge** : la **jauge de remplissage** (F15-R14 à F15-R22) compare le volume (en équivalent caisse GH) et le poids de la tournée à la capacité du véhicule ; le nombre de clients est comparé au repère d'un seul chauffeur ; alerte en orange à partir de 90 %, en rouge au-delà de 100 % (seuils réglables) | [C] repères 12 clients, 900 kg, 2 tonnes (règle maison, à confirmer, Q-060) ; D-086 ; [S] pour les seuils |
| F15-R05 | Alerte **à 16 h** la veille si une tournée dépasse les repères : message préparé pour le chauffeur et pour la personne qui décide de l'aide extérieure | [C] ; Q-028 |
| F15-R06 | Créneaux de livraison de chaque client (fiche client) ; un arrêt hors créneau est signalé | [D] créneaux de Socleo ; [S] |
| F15-R07 | L'ordre des arrêts se change **à tout moment**, même après enregistrement (glisser-déposer), jusqu'au départ ; après le départ, seul le chauffeur peut le changer, et c'est tracé | [D] défaut (ordre figé) ; [S] |
| F15-R08 | Proposition d'ordre optimisé (distance) en option ; jamais imposée | [D] optimisation de Socleo ; [S] |
| F15-R09 | **Collecte** : un arrêt peut être un point de rendez-vous ou une ferme, avec la liste des bons de commande à collecter ; le chauffeur réceptionne (F11-R14) | [C] pense-bête ; Q-016 |
| F15-R10 | Documents : **fiche de tournée** ou feuille de route, **en numérique** (sur le téléphone du chauffeur, F17) **et sur papier**, avec la liste des clients **dans l'ordre de livraison** (ordre, adresses, créneaux, consignes, colis, caisses à reprendre) et bons de livraison dans l'ordre ; dans le plan papier (E2.2) | [D] synthèse transporteur ; fiche principale E2.2 ; Q-033 ; François (10/12/2026), D-088 |
| F15-R11 | Export de l'itinéraire (format GPX ou lien de carte) | [D] |
| F15-R12 | Un livreur extérieur reçoit l'accès à **sa** tournée du jour seulement (F02-R07) | [S] |
| F15-R13 | Coût de la tournée (kilomètres, heures) noté à la fin pour le tableau de bord (F22) | [S] |
| F15-R14 | **Jauge de remplissage** de chaque tournée du jour, donc de chaque livraison : deux mesures montrées ensemble, le **volume**, compté en **équivalent caisse GH** (grande haute), et le **poids**, en kg ; chacune en nombre et en pourcentage de la capacité du véhicule. La plus chargée des deux donne la couleur de la tournée (vert, orange, rouge) | François (10/12/2026) ; D-086 |
| F15-R15 | **Volume en équivalent GH** : chaque colis compte pour le **coefficient** du type de caisse de son produit (F01-R18) : une GH compte 1 ; une GB, une PH ou une PB compte pour sa part d'une GH : valeurs de départ GB = 2/3, PH = 1/2, PB = 1/3 (François, 10/12/2026, D-089), réglables. Un produit **sans caisse** (sac, filet, carton, palox) compte pour l'**encombrement** inscrit sur sa fiche, en équivalent GH. Rien n'est deviné : un produit dont l'encombrement est inconnu (« caisse à préciser », encombrement vide) rend la jauge « **incomplète** », avec le nombre de colis non comptés et la liste des produits en cause | François (10/12/2026) ; D-086 ; E-06 |
| F15-R16 | **Poids** : poids des colis (poids par colis du produit, F01-R05) **plus le poids des caisses vides** (poids à vide de chaque type de caisse, F01-R18). Un produit sans poids par colis connu rend la jauge « incomplète », comme en F15-R15 | D-086 ; [S] |
| F15-R17 | **Tout est réglable** (DURE-05) : **plusieurs véhicules**, chacun avec sa fiche (nom, capacité en équivalent GH, charge utile en kg, actif), car les camions sont différents ; une **réserve** par véhicule (volume en équivalent GH et poids) que l'association ne doit pas remplir, par exemple quand le propriétaire du camion livre aussi ses propres clients ; la jauge compare la tournée à la **capacité disponible** (capacité moins réserve) et montre la réserve à part ; plusieurs tournées d'un même jour peuvent partir avec des camions différents ; la tournée type porte un véhicule habituel (F15-R01) et la tournée du jour peut en prendre un autre (remplaçant, prestataire) ; seuils orange et rouge réglables (au départ : 90 % et 100 %) ; coefficients et poids à vide des caisses réglables. Réglages faits par la coordination et tracés ; une capacité ou un coefficient changé vaut à partir de sa date, sans réécrire les jauges des tournées passées | François (« jauge paramétrable ») ; D-086 |
| F15-R18 | **Capacités pas encore connues** : tant qu'un véhicule n'a pas de capacité saisie, la jauge montre les totaux (équivalent GH, kg) sans pourcentage ni couleur. Les vraies capacités se saisissent dans les réglages, hors dépôt (Q-060) | François (10/12/2026 : repères pas encore connus) ; D-086 |
| F15-R19 | **Charge la plus haute pendant la tournée** : s'il y a des collectes (F15-R09) ou des caisses vides reprises (F18), le camion se vide et se remplit en route ; la jauge prend la charge la plus haute le long du trajet (au départ : tout ce qui est à livrer ; chaque livraison retire, chaque collecte ou reprise ajoute) et dit à quel arrêt elle est atteinte | [S] ; D-086 |
| F15-R20 | **Jauge recalculée à chaque changement** : commande ajoutée ou modifiée (lue dans l'outil de vente, D-077), client déplacé d'une tournée à l'autre, véhicule changé, collecte ajoutée. Elle est visible dès l'arrivée des commandes, sert à l'alerte de 16 h (F15-R05) et se compare au chargement réel (F16-R11). La jauge au départ est gardée pour le tableau de bord (F22-R08), pour affiner les capacités avec l'expérience | D-086 ; [S] |
| F15-R21 | **Transit entre tournées** : la jauge compte aussi les colis qu'une tournée transporte pour une autre. Exemple : des fermes d'un secteur ont vendu à des clients d'une autre tournée ; la tournée de leur secteur charge leurs colis (point de rendez-vous, plateforme secondaire ou ferme) et les dépose à la plateforme principale. Ces colis comptent dans la jauge de la tournée qui les porte, de l'arrêt où ils sont chargés jusqu'à celui où ils sont déposés (F15-R19), et sont montrés à part (« dont transit »). Ils sont repris tout seuls des commandes et bons de commande connus (lus dans l'outil de vente, D-077), dès qu'une ferme rattachée à une tournée doit servir un client d'une autre tournée ; puis ils comptent dans la jauge de la tournée des clients à partir de son départ. À ne pas confondre avec le transit de F09-R05 (servir une commande sans passer par le stock) : ici, il s'agit du transport | François (10/12/2026) ; D-087 |
| F15-R22 | **Chargement en plus**, ajouté à la main sur la tournée du jour : tout ce que le camion emporte sans être une commande de la tournée (transit pas encore connu du module, retour de marchandise à une ferme, caisses ou palettes vides, matériel) : libellé, quantité (caisses par type, ou équivalent GH), poids, arrêt de chargement et arrêt de dépose. Il compte dans la jauge comme le reste ; tracé. Un chargement en plus qui revient chaque semaine peut être inscrit sur la tournée type : il est alors proposé chaque jour, à confirmer | François (10/12/2026 : « il y a souvent des choses à trimballer ») ; D-087 ; [S] |

## 5. Données
*Tournée type*, *Tournée du jour*, *Arrêt de tournée*, *Véhicule* ; lit *Commande*, *Client*, *Bon de commande ferme*, *Produit* (type de caisse, encombrement, poids par colis) et *Emballage* (coefficient en équivalent GH, poids à vide) pour la jauge.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Tournées du jour** : une carte par tournée : nombre de clients, colis, **jauge de remplissage à deux barres** (volume en équivalent GH, poids en kg, « dont transit » à part) en vert, orange ou rouge, mention « incomplète » s'il manque une donnée, alertes ; liste « à placer ».
2. **Détail d'une tournée** : liste ordonnée (glisser-déposer), carte, créneaux ; transit chargé et déposé à chaque arrêt ; bouton « Ajouter un chargement en plus » ; bouton « Valider la tournée ».
3. **Tournées types** : paramètres.
4. Côté chauffeur : feuille de route (voir F17).
5. **Véhicules et jauge** (réglages) : véhicules et leurs capacités, seuils orange et rouge, coefficients et poids à vide des caisses.

## 7. Cas d'erreur et garde-fous
- Client avec commande absent de toute tournée : validation bloquée tant qu'il n'est pas placé ou motivé.
- Dépassement de capacité : alerte, pas de blocage (le bureau peut décider de partir en deux fois).
- Donnée manquante pour la jauge (coefficient, encombrement, poids par colis, capacité) : jamais devinée ; la jauge le dit et donne la liste de ce qui manque.
- Suppression d'une tournée qui a des arrêts : impossible ; on la vide d'abord.

## 8. Critères de recette (données fictives)
- F15-T01 : tournée type « T-Allier » avec 8 clients habituels ; 9 clients ont commandé (dont 1 hors tournée type) : la tournée du jour a 9 arrêts, le neuvième est signalé.
- F15-T02 : le client K a commandé et n'a ni tournée ni retrait : la tournée ne peut pas être validée, K est dans la liste « à placer ».
- F15-T03 : poids total 950 kg pour une capacité de 900 kg : alerte rouge ; à 16 h la veille, message préparé.
- F15-T04 : après enregistrement, la coordination change l'ordre de deux arrêts : accepté sans supprimer la tournée.
- F15-T05 : un point de rendez-vous de collecte avec deux bons de commande de fermes apparaît dans la feuille de route.
- F15-T06 (capacités et poids fictifs) : véhicule V1 de 60 équivalents GH et 900 kg ; coefficients de départ (GB = 2/3) ; caisses vides de 2 kg (GH) et 1 kg (GB) ; tournée de 30 colis en GH et 30 en GB pesant 700 kg : la jauge affiche 50 équivalents GH (83 %) et 790 kg (88 %), en vert.
- F15-T07 : on ajoute à la tournée de F15-T06 4 colis de 10 kg en GH : 54 équivalents GH (90 %) et 838 kg (93 %) : la tournée passe à l'orange.
- F15-T08 : la tournée contient 3 colis d'un produit « caisse à préciser » : la jauge affiche « incomplète : 3 colis non comptés » et le nom du produit ; elle ne devine rien.
- F15-T09 : véhicule sans capacité saisie : la jauge affiche les totaux en équivalent GH et en kg, sans pourcentage ni couleur.
- F15-T10 : tournée avec collecte : 40 équivalents GH au départ, 10 livrés au premier arrêt, 25 collectés au deuxième : la jauge retient 55 équivalents GH, atteints au deuxième arrêt.
- F15-T11 : le coefficient de la GB passe de 2/3 à 3/4 le 10 du mois : les jauges des tournées parties avant ne changent pas.
- F15-T12 (transit, valeurs fictives) : la ferme A, rattachée à la tournée T-Nord, a vendu 6 colis en GH (60 kg) à un client de la tournée T-Sud ; T-Nord les charge au point de rendez-vous (arrêt 3) et les dépose à la plateforme principale au retour : sa jauge compte 6 équivalents GH et 72 kg (caisses vides de 2 kg comprises) de l'arrêt 3 au retour, affichés « dont transit » ; T-Sud ne les compte qu'à partir de son départ de la plateforme.
- F15-T13 (chargement en plus) : la coordination ajoute « palettes vides » à la tournée T-Nord, 4 équivalents GH et 40 kg, chargées au départ et déposées à l'arrêt 2 : la jauge augmente d'autant jusqu'à l'arrêt 2 ; l'ajout est tracé à son nom.
- F15-T14 (équivalences exactes) : 9 colis en PB, 2 en PH et 3 en GB : la jauge compte exactement 3 + 1 + 2 = 6 équivalents GH, sans erreur d'arrondi.
- F15-T15 (deux camions, valeurs fictives) : V1 de 60 équivalents GH et V2 de 40 ; la même tournée de 50 équivalents GH est à 83 % avec V1 et à 125 % (rouge) avec V2 quand on change de camion pour le jour.
- F15-T16 (réserve, valeurs fictives) : V3 de 80 équivalents GH et 1 200 kg, avec une réserve de 20 équivalents GH et 200 kg : la jauge prend 60 équivalents GH et 1 000 kg comme capacité disponible ; une tournée de 57 équivalents GH et 700 kg est à 95 % (orange), et la réserve est affichée à part.

## 9. Questions ouvertes
Q-015 (organisation des tournées, véhicules), Q-016 (collecte), Q-028 (qui décide de l'aide), Q-033 (documents), Q-060 (capacités des véhicules et coefficients des caisses pour la jauge), Q-061 (transit et autres chargements), Q-062 (où vivent les fonctions de logistique : OTF ou Le Cageot, liste [fonctions-cote-otf.md](fonctions-cote-otf.md)).

## 10. Ce qui est mieux qu'aujourd'hui
Plus aucun client exclu en silence ; jauge de remplissage automatique, en caisses et en kilos, réglable par véhicule, qui compte aussi le transit et ce qu'on emporte en plus ; ordre modifiable sans tout refaire ; collecte et livraison dans la même tournée.
