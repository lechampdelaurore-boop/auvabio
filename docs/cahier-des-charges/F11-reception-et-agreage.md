# F11 — Réception à la plateforme et agréage

Statut : **brouillon à valider**. Étiquette de lot (F11-R06, et la lecture de son code-barres de F11-R15) **figée pour le lot 11** le 17/12/2026 (D-130, modèle des données § 18), **codée au lot 11** (PR 147, 148 et 150) ; le reste de la réception attend. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Enregistrer, au moment où la ferme livre, **ce qui est réellement arrivé** (produit, nombre de colis, poids, lot, état), le comparer au bon de commande, contrôler la qualité selon la fiche d'agréage, et créer tout seul les entrées en stock et les lots.

## 2. Utilisateurs
Préparation et livraison (réceptionne et agrée, souvent sur téléphone ou tablette) ; chauffeur-livreur (agrée à la collecte et signale un colis non conforme, en requête) ; coordination (contrôle les écarts) ; fermes (voient leur réception et ses écarts).

## 3. Ce qui se fait aujourd'hui
- Cahier des entrées en stock posé sur le bureau ; carnets de stock remplis par les fermes « le cas échéant » [C] pense-bête, procédure d'inventaire.
- Socleo : « Nouvelle entrée en stock » (date, fournisseur, prix d'achat, quantité, poids, lot, DLC) qui apparaît ensuite dans les commandes à la date prévue [D].
- Contrôle des entrées seulement à l'inventaire du mardi, page par page du cahier (« le producteur a-t-il livré ce qui était prévu ? 8 au lieu de 7 ») ; sans ce contrôle, de fausses erreurs d'inventaire [C] procédure d'inventaire, étape 1.
- Agréage : fiches d'agréage ; en cas de doute, la ferme envoie des photos ou appelle avant de livrer [C] pense-bête. Produit non conforme sorti du stock ; s'il n'a pas été commandé, c'est à la charge de la ferme [C] procédure d'inventaire, étape 8.
- Une ferme peut apporter un produit sans commande ; on ne le gère pas (stock de courte durée) [C].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F11-R01 | Chaque livraison d'une ferme crée une **réception** rattachée à son bon de commande (ou « sans commande ») | [S] |
| F11-R02 | La réception est **préremplie** avec le bon de commande ; le réceptionnaire confirme ou corrige chaque ligne (nombre de colis, poids si vendu au kilo) | [S] |
| F11-R03 | Écart entre bon et réception (en plus ou en moins) : visible tout de suite par la coordination et par la ferme, avec un motif ; c'est le contrôle que l'on faisait le mardi, fait le jour même | [C] procédure d'inventaire ; [S] |
| F11-R04 | Chaque ligne reçue crée ou complète un **lot** : numéro unique, produit, ferme, date d'entrée, DLC ou DDM, zone de rangement proposée (F01-R12) | [D] lots de Socleo ; [C] zones |
| F11-R05 | Le numéro de lot est lisible par une personne : il porte au moins le jour et le mois d'entrée et la ferme ; l'ancienne convention (lettre du mois + jour) est à confirmer | [C] vidéo ; [D] format jour-mois ; Q-012 |
| F11-R06 | **Étiquette de lot** imprimable ou affichable (numéro, produit, ferme, date d'entrée, DLC), pour que les préparateurs prennent les plus anciens d'abord (anciens devant) | [C] procédure d'inventaire, étape 4 ; [S] |
| F11-R07 | **Agréage** : une liste de contrôle par produit planifiable, tirée de la fiche d'agréage (aspect, calibre, étiquetage conforme au bon, palette « une pile = un produit ») ; résultat conforme, conforme avec réserve, refusé | [C] pense-bête ; [S] pour la liste ; Q-013 |
| F11-R08 | Un produit refusé ou avec réserve crée une **non-conformité** (F14) avec photos ; un lot refusé est bloqué et n'entre pas dans le stock vendable | [C] ; [S] |
| F11-R09 | Les photos envoyées par la ferme avant de livrer (en cas de doute) se joignent à la réception | [C] pense-bête ; [S] |
| F11-R10 | Produit apporté **sans commande** : enregistré quand même (réception « sans commande »), signalé à la coordination, qui décide : stock de courte durée, retour à la ferme, ou refus | [C] « on ne le gère pas » (défaut) ; [S] |
| F11-R11 | Les caisses consignées laissées ou reprises par la ferme sont comptées à la réception (F18) | [C] « j'emprunte le minimum de caisses » |
| F11-R12 | Heure de livraison enregistrée ; une livraison hors créneau est signalée (sans blocage) | [C] « je livre à l'heure » |
| F11-R13 | La réception fonctionne **hors ligne** et se renvoie au retour du réseau (E2.1) | fiche principale |
| F11-R15 | **Lecture des codes-barres** (étiquette de lot, bon de commande, colis) par l'appareil photo du téléphone pour ouvrir la bonne réception et la bonne ligne sans chercher (VITE-M8) | D-016 |
| F11-R14 | Plateforme secondaire et point de rendez-vous : la réception peut être faite par le livreur qui collecte (F15) | [C] pense-bête ; Q-016, Q-035 |
| F11-R16 | Une réception faite par une personne qui n'est pas de la coordination (livreur qui collecte, plateforme secondaire) peut passer par le circuit des requêtes (cadre commun § 12) si le bureau le décide ; les lots ne deviennent vendables qu'après validation | D-020 ; Q-048 |
| F11-R17 | **Agréage signalé par un livreur** : à la collecte ou à la réception, le chauffeur-livreur ou un autre livreur peut signaler un colis non conforme sur son téléphone ; le signalement se range au bon endroit (lot, ferme, réception) et part en contrôle à la coordination, qui vérifie et valide (F14-R11 à R14) | François (29/11/2026) ; D-021 ; Q-013, Q-049 |

## 5. Données
Crée : *Réception*, *Lot*, *Mouvement de stock* (entrée), *Non-conformité*, *Mouvement d'emballage*. Lit : *Bon de commande ferme*, *Produit*, fiches d'agréage.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans (téléphone ou tablette)
1. **Arrivées du jour** : liste des fermes attendues, par heure, avec état (attendue, arrivée, réceptionnée, en écart).
2. **Réceptionner** : lignes du bon préremplies ; pour chaque ligne : bouton « Conforme », ou saisie du nombre réel ; agréage en trois boutons ; photo ; zone proposée ; « Terminer » imprime ou affiche les étiquettes de lot.
3. **Écarts de réception** (coordination) : liste du jour, motif, décision.

## 7. Cas d'erreur et garde-fous
- Quantité reçue très différente du bon (plus ou moins de moitié) : confirmation.
- Produit reçu absent du bon : demande « sans commande ou erreur de produit ? ».
- DLC absente pour un produit qui en exige : demandée.
- Perte de réseau : saisie gardée sur l'appareil, renvoi automatique, aucun doublon.

## 8. Critères de recette (données fictives)
- F11-T01 : bon de la ferme A : P 10 colis ; réception : 8 colis : écart −2 visible par la coordination et la ferme, lot de 8 colis créé.
- F11-T02 : la ferme A livre aussi 3 colis de Q sans commande : réception « sans commande » signalée, aucune mise en vente avant décision.
- F11-T03 : P refusé à l'agréage avec photo : lot bloqué, non-conformité créée, disponible de la mercuriale inchangé.
- F11-T04 : réception faite sans réseau : à la reconnexion, elle apparaît une seule fois.
- F11-T05 : l'étiquette du lot porte le numéro, le produit, la ferme, la date d'entrée et la DLC.

## 9. Questions ouvertes
Q-012 (convention de lot), Q-013 (agréage), Q-016 et Q-035 (collecte, plateforme secondaire), Q-048 (requêtes de saisie à contrôler).

## 10. Ce qui est mieux qu'aujourd'hui
Le contrôle des entrées se fait le jour même au lieu du mardi suivant ; plus de cahier recopié ; agréage tracé avec photos ; étiquettes de lot pour ranger les anciens devant.
