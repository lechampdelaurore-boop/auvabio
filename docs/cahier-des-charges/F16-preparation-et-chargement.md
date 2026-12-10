# F16 — Préparation et chargement

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Dire au préparateur, pour chaque tournée, **quoi prendre, dans quel lot, pour quel client, dans quel ordre**, puis vérifier au chargement que tout est dans le camion, avec les caisses consignées.

## 2. Utilisateurs
Préparation et livraison (prépare et charge, sur téléphone ou tablette) ; coordination (suit l'avancement).

## 3. Ce qui se fait aujourd'hui
- Socleo : vue produit pour la préparation ; favoris de filtres (« préparation du mercredi », « stocks par zone ») ; écran « Chargement » mobile (date + tournée, prévisualiser, nombre de colis par client, emballages chargés), facultatif, **vide sur ordinateur** ; données perdues si on quitte l'écran [C] [D].
- Erreurs : lots inversés par les préparateurs (anciens pas devant), colis abîmés sortis sans le noter [C] procédure d'inventaire.
- Import / export des données de préparation (états « manquant ») [D].
- 10/12/2026, capture du **bon de préparation** de Socleo montrée par François (gardée hors dépôt, elle contient des données réelles) [C] : c'est le principal document de la préparation des commandes.
  - **Réglages** : « Quantité affichée » en **colis** (le plus utilisé) ou en **unités** ; « Présentation » **par livraison, par client, par fournisseur ou par produit** ; options : inclure les commandes livrées en direct, afficher le conditionnement, l'origine, la **zone de stockage**, réduire le nombre de pages, numéros de page.
  - **Contenu** (ici regroupé par ferme) : pour chaque ferme, chaque produit avec sa zone (chambre froide, chambre chaude, entrepôt…) et le total à préparer ; dessous, une ligne par client : référence du client, nom, une marque « O » quand la ligne **sort du stock** (sans marque : marchandise livrée par la ferme pour la livraison, le « transit » au premier sens, D-092) (François), nombre de colis, **type de caisse** (PB, PH, GB, GH, filet, caisse bois, unités), **poids**, un **code court**, présent surtout sur les lignes qui sortent du stock (sens à confirmer : lot ou emplacement) ; sous-total de la ferme en colis et en kg. Une commande au compte du stock apparaît comme un client (entrée en stock).
  - Constats : certains produits vendus à l'unité affichent un poids de 0 g, ce qui fausserait une jauge (F15-R15 : rien n'est deviné) ; la liste est longue et ne se coche pas ; toutes les lignes sont écrites petit de la même façon, sans hiérarchie : le chauffeur-livreur surligne lui-même le nom des produits avant de commencer (François).
  - Le chauffeur-livreur travaille **par produit**, parce que cela lui fait faire moins de manipulations (François).
  - Au bâtiment, les piles des clients sont rangées dans l'ordre alphabétique, signalées par de grandes affiches (François, 10/12/2026).
  - **Déroulé habituel** (François, 10/12/2026) : le chauffeur-livreur commence souvent par **le stock**, parce que les fermes ne sont pas encore arrivées : il sort tout le stock à préparer et le répartit sur les piles des clients ; les apports des fermes suivent à leur arrivée. Il travaille sur papier et coche au fur et à mesure. Une fois la préparation finie, on **vérifie par client** en comptant les colis de la palette et en les comparant au bon de livraison ; aujourd'hui il faut d'abord additionner, ligne par ligne, les colis du bon de livraison, faute de total par client.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F16-R01 | **Bon de préparation** par tournée, trié par zone puis par emplacement (chambre froide, chambre chaude, entrepôt), avec pour chaque ligne : produit, lot à prendre, colis, client, ordre de chargement (inverse de l'ordre de livraison) | [C] ; [S] |
| F16-R02 | Le lot à prendre est celui de l'attribution (F09-R04) ; si le préparateur prend un autre lot, il le dit (scan ou choix) et les attributions sont corrigées tout de suite | [C] lots inversés ; [S] |
| F16-R03 | **Manque à la préparation** (colis abîmé ; signalement en requête si c'est un livreur qui le fait, F14-R11 ; introuvable) : noté sur la ligne par le menu de F16-R15 ; il part à la coordination avec les autres anomalies de la préparation (F16-R16), qui décide d'une nouvelle attribution ou d'un message au client (côté outil de vente, D-077) et, s'il y a lieu, d'une non-conformité (F14) | [C] ; [S] ; D-088 |
| F16-R04 | Les marchandises de transit (arrivées le jour même) sont préparées par **palette de la ferme**, sans entrer en stock | [C] « confondre sur la palette ce qui est vendu et ce qui part en stock » ; [S] |
| F16-R05 | **Chargement** : pointage par client du nombre de colis et des caisses consignées chargées ; la tournée ne part en « en cours » que lorsque tout est pointé ou que l'écart est motivé | [D] Chargement de Socleo ; [S] |
| F16-R06 | Les écrans fonctionnent hors ligne, ne perdent rien si on quitte l'écran, et marchent aussi sur ordinateur | [D] défauts de Socleo ; E2.1 |
| F16-R07 | Étiquette de colis ou de palette par client (nom du client, tournée, ordre) imprimable | [S] ; Q-033 |
| F16-R09 | Le préparateur confirme le lot pris en **lisant son code-barres** avec l'appareil photo ; un mauvais lot est signalé tout de suite (VITE-M8) | D-016 |
| F16-R08 | Le bon de préparation fait partie du **plan papier** quotidien (E2.2) | fiche principale |
| F16-R10 | **Étiquettes et documents en un geste** (ambition AMB-15), imprimés depuis le téléphone ou la tablette sur l'imprimante du bâtiment : étiquettes de colis (client, tournée, ordre, lot, mention et logo bio selon les règles d'étiquetage, Q-046), étiquettes de lot (F11-R06), bons de préparation, feuilles de route, bons de livraison (F17) | D-019 ; Q-033, Q-038, Q-046 |
| F16-R11 | **Jauge au chargement** : l'écran « Charger » montre la jauge de remplissage de la tournée (F15-R14) ; à la fin, le préparateur dit d'un geste comment est le camion (place libre, presque plein, plein, trop plein) ; l'écart avec la jauge est gardé pour affiner les capacités et les coefficients des caisses (F22-R08) | D-086 ; [S] |
| F16-R12 | **Liste de préparation à cocher**, sur téléphone ou imprimée : chaque ligne (produit, quantité, client, lot ou provenance) se **coche** quand elle est prête ; une ligne cochée **reste dans la liste**, à sa place, marquée comme faite (comme sur papier), et se décoche d'un geste ; l'avancement de la tournée se voit en direct ; la liste imprimée a les mêmes lignes, avec une case à cocher et la place d'écrire une anomalie, pour être ressaisie après coup si le téléphone n'a pas servi (« saisie différée ») | François (10/12/2026 : la version papier est très importante, par redondance et par sécurité) ; D-088 ; D-096 ; E2.2 |
| F16-R13 | **Quatre tris de la même liste** : par **produit** (prendre tout un produit d'un coup : moins de manipulations, c'est le tri du chauffeur-livreur), par **client** (monter la commande d'un client ; clients dans l'**ordre alphabétique**, le même que celui des piles du bâtiment, signalées par de grandes affiches), par **livraison** (tournée et ordre de livraison), par **fournisseur**, c'est-à-dire par ferme d'origine (vider la palette d'une ferme). Quantités en **colis** par défaut, ou en **unités** d'un geste. Changer de tri ou d'unité ne change rien d'autre : les coches et les anomalies suivent la ligne. Chaque personne garde son dernier tri ; au départ, tri par produit | François (10/12/2026) ; D-088 ; D-095 ; bon de préparation de Socleo [C] |
| F16-R14 | **Provenance de chaque ligne** toujours visible, et filtre : **stock** (lot et zone à prendre, F16-R01, F16-R02) ou **transit**, au sens de l'usage de l'association : ce que les fermes livrent pour la livraison du lendemain, préparé sur leur palette sans entrer en stock (F16-R04, F09-R05), par opposition au **stock**, commandé à l'avance et qui peut rester plusieurs semaines. Les colis en **transit entre départements** (« transit 03 vers 63 » : commandes de fermes de l'Allier pour des clients du Puy-de-Dôme ; « transit 63 vers 03 » : l'inverse) sont montrés à part, avec leur sens, pour ne pas les préparer avec la tournée ni les oublier (F15-R21). L'écran dit toujours lequel des deux sens est en jeu (« transit » seul, ou « transit 03 vers 63 »). **Code couleur**, sur papier comme à l'écran : **S** (stock) dans un **rond plein** d'une couleur, **T** (transit) dans un **rond cerclé** d'une autre couleur ; la forme (plein ou cerclé) les distingue aussi sur une impression en noir et blanc | François (10/12/2026, à confirmer avec le chauffeur-livreur et l'employé de la coordination) ; D-088 ; D-092 ; D-097 ; Q-063 |
| F16-R15 | **Menu sur chaque ligne** pour noter une anomalie sur le moment : « Manquant » (quantité manquante), « Refusé à l'agréage » (colis ou caisse retirés, motif, photo possible, F11, F14-R11), « Quantité modifiée » (quantité réellement préparée), « Autre lot » (F16-R02), commentaire libre. La ligne porte alors une marque d'anomalie ; un colis refusé à l'agréage est mis à part et bloqué à titre provisoire (F14-R12) | François (10/12/2026, exemple d'une caisse de pommes de terre non conforme retirée) ; D-088 |
| F16-R16 | **Envoi groupé des anomalies** : à « Préparation terminée », toutes les anomalies de la tournée partent **ensemble**, en une seule requête à la coordination (cadre commun § 12) ; la coordination les voit d'un coup, les **valide** ligne par ligne (ou renvoie avec un commentaire) et les prend en compte : nouvelle attribution ou message au client (côté outil de vente, D-077), non-conformité et suites (F14-R13, F14-R14), mouvement de stock. Personne ne valide sa propre saisie (CTRL-06). Un manque urgent peut être envoyé tout de suite, sans attendre la fin (bouton « Envoyer maintenant ») | François (10/12/2026) ; D-088 ; [S] pour l'envoi immédiat, Q-063 |
| F16-R17 | **Filtres** de la liste de préparation, combinables avec les tris (F16-R13) : **stock seulement** (pour commencer par le stock avant l'arrivée des fermes), **transit seulement** (apports du jour), certains **clients**, certaines **fermes**. Les lignes cachées par un filtre gardent leurs coches ; l'avancement affiché dit ce qui reste en tout, filtre ou non. La version papier s'imprime avec le même tri et le même filtre | François (10/12/2026) ; D-096 |
| F16-R18 | **Pas d'écran de contrôle par client dans Le Cageot.** À la fin de la préparation, le chauffeur-livreur compte les colis de chaque palette et les compare au **nombre de colis prévu par client**, imprimé sur le **bon de livraison** fait par l'outil de vente (OTF : demande à son développeur, fonctions-cote-otf.md L-9). Un écart se note comme une anomalie sur la ligne concernée (F16-R15) et part avec les autres (F16-R16). Le bouton « Préparation terminée » envoie directement les anomalies à la coordination | François (10/12/2026) ; D-096 ; D-097 |
| F16-R19 | **Lisible d'un coup d'œil**, sur l'écran comme sur papier : informations **hiérarchisées** (ce qui regroupe, le produit dans le tri par produit, le client dans le tri par client, la ferme dans le tri par fournisseur, en gros caractères et **surligné**, comme le chauffeur-livreur le fait aujourd'hui au surligneur sur le nom des produits) ; un **changement de client ou de ferme** se voit tout de suite (bandeau, séparation nette) ; quantité de colis et type de caisse en gros, à côté ; provenance (stock ou transit) par un signe clair ; **où on en est** toujours visible (lignes faites sur le total, par groupe et en tout) ; pas de lignes toutes écrites petit de la même façon | François (10/12/2026 : sur Socleo « on ne voit rien ») ; D-096 ; E-02 (texte plus grand sur téléphone) |

## 5. Données
Lit : *Attribution*, *Lot*, *Tournée du jour*. Crée : *Mouvement de stock* (sortie confirmée), *Non-conformité*, *Mouvement d'emballage* (chargé).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans (téléphone ou tablette, aussi ordinateur)
1. **À préparer** : tournées du jour, avancement en pourcentage.
2. **Préparer une tournée** : liste à cocher, triée par zone, par produit, par client ou par fournisseur ; provenance de chaque ligne (stock ou apport du jour) et transit à part ; menu sur chaque ligne (manquant, refusé à l'agréage, quantité modifiée, autre lot, commentaire) ; bouton « Préparation terminée », qui envoie les anomalies en une fois ; version imprimable.
2 bis. **Anomalies de préparation** (coordination) : une requête par préparation terminée, toutes ses anomalies sur une liste, validation ligne par ligne.
3. **Charger** : par client dans l'ordre inverse de livraison ; colis et caisses ; jauge de remplissage ; bouton « Tout est chargé », puis « Comment est le camion ? ».

Tous ces écrans et leur version papier suivent F16-R19 (hiérarchie, surlignage, changements bien marqués, avancement).

## 7. Cas d'erreur et garde-fous
- Lot pris différent du lot prévu : correction automatique des attributions, écart visible.
- Départ sans chargement pointé : avertissement, motif demandé.
- Perte de réseau : rien n'est perdu ; synchronisation au retour.

## 8. Critères de recette (données fictives)
- F16-T01 : tournée T1 avec 3 clients : le bon de préparation est trié par zone et indique le lot à prendre pour chaque ligne.
- F16-T02 : le préparateur prend L2 au lieu de L1 : l'attribution passe à L2, L1 reste en stock, aucun écart d'inventaire ne naît.
- F16-T03 : un colis est abîmé : « manque » crée une non-conformité et une alerte à la coordination.
- F16-T04 : on ferme l'application au milieu du chargement : à la réouverture, le pointage est intact.
- F16-T05 : depuis un téléphone, « Imprimer les étiquettes de la tournée T1 » sort une étiquette par colis avec le client, l'ordre de chargement et le lot, en un geste.
- F16-T07 : liste de la tournée T1 (3 clients, 12 lignes) : triée par produit, puis par client, par livraison et par fournisseur, puis affichée en unités, elle garde les mêmes 12 lignes et les 5 coches déjà faites.
- F16-T08 : la ligne « produit P, client B » vient de l'apport du jour de la ferme A et la ligne « produit Q, client C » du lot L3 en zone froide : chacune affiche sa provenance ; le filtre « apports du jour » ne montre que la première.
- F16-T09 : le préparateur note un manque de 2 colis sur une ligne et un refus à l'agréage d'une caisse sur une autre, puis appuie sur « Préparation terminée » : la coordination reçoit **une** requête avec les **deux** anomalies ; la caisse refusée est bloquée à la vente en attendant.
- F16-T10 : la coordination valide le manque et renvoie le refus avec un commentaire : le manque est pris en compte, le refus revient au préparateur ; le préparateur ne peut pas valider lui-même ses anomalies.
- F16-T11 : le préparateur filtre « stock seulement » sur la tournée T1 et coche 4 lignes : elles restent dans la liste, marquées faites ; en retirant le filtre, les lignes de transit apparaissent, et l'avancement compte les 4 lignes faites sur le total.
- F16-T12 : le client B a 7 colis prévus : le bon de livraison de l'outil de vente affiche « 7 colis » pour B ; Le Cageot n'a pas d'écran de contrôle par client ; le préparateur en compte 6, note un manque d'un colis sur la ligne concernée, puis « Préparation terminée » envoie cette anomalie à la coordination avec les autres.
- F16-T06 : à la fin du chargement d'une tournée fictive dont la jauge annonce 85 %, le préparateur répond « plein » : l'écart est gardé et apparaît au tableau de bord des tournées.

## 9. Questions ouvertes
Q-017 (Chargement et Livraisons utilisés aujourd'hui ?), Q-033 (documents), Q-038 (appareils), Q-046 (mentions et logo bio), Q-060 (jauge), Q-062 (où vivent ces fonctions : OTF ou Le Cageot), Q-063 (préparation à cocher et anomalies). Liste du 10/12/2026 : [fonctions-cote-otf.md](fonctions-cote-otf.md).

## 10. Ce qui est mieux qu'aujourd'hui
Le préparateur sait quel lot prendre ; les inversions de lots sont corrigées sur le moment, pas découvertes à l'inventaire ; le chargement est pointé et rien ne se perd ; chaque ligne se coche, se trie comme on travaille et dit d'où vient la marchandise ; les anomalies sont notées sur le moment et arrivent à la coordination en un seul envoi.
