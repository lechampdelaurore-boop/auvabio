# F17 — Livraison

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Accompagner le chauffeur arrêt par arrêt : ce qu'il dépose, ce qu'il reprend (caisses), ce que le client accepte ou refuse, la signature, et mettre à jour tout de suite les quantités livrées, sans perdre une saisie même sans réseau.

## 2. Utilisateurs
Chauffeur-livreur ou livreur extérieur (sur téléphone) ; coordination (suit en direct) ; client (signe, reçoit un justificatif).

## 3. Ce qui se fait aujourd'hui
- Socleo, écran « Livraisons » mobile : date + tournée, Démarrer, pour chaque client : adresse, observations, produits (nombre de colis), consignes déposées et récupérées, emballages, réserves, réceptionnaire, joindre le bon de livraison, **signature électronique** ; justificatif envoyé au client ; la livraison validée met « Livré » sur la commande ; **données perdues si on quitte l'écran ou met la tournée en pause** ; vide sur ordinateur [D] [C].
- Est-ce utilisé chez nous ? **Oui** : le 10/12/2026, François a montré des captures de l'écran mobile « Suivi des livraisons » utilisé par les livreurs (gardées hors dépôt, elles contiennent des noms et adresses réels) [C] ; Q-017. On y voit :
  - accueil : date de livraison, tournée choisie dans une liste avec recherche, bouton « Démarrer » ;
  - liste des clients de la tournée : nom, adresse, nombre de colis, une croix (non livré) et un bouton d'itinéraire ;
  - fiche d'un client, en volets : informations sur le client, produits (nombre de colis, modifiable), consignes, **emballages** (pour chaque type : caisse GH, GB, PH, PB, **palox producteur**, **palox de l'association** : « déposé » et « récupéré » avec boutons moins et plus, stock du client « avant livraison » et « après livraison »), **réserves** (« Saisir une nouvelle réserve » : motif, par exemple « produit non conforme », produit, lignes de commande concernées, catégorie, titre, message, pièces jointes), **réception** (réceptionnaire choisi dans une liste ou ajouté, « joindre le BL au justificatif de livraison », signature du client à l'écran) ; bouton « Valider ».
- Bons de livraison papier dans l'ordre de tournée [D].
- 10/12/2026, capture d'un bon de livraison client de Socleo montrée par François (gardée hors dépôt, elle contient des données réelles) [C] :
  - **Réglages de l'édition** : type (« Bon de livraison client »), titre, note, tarification (valorisé ou non), « Ordonner et filtrer avec la tournée », options : fusionner les bons de livraison, un bon par bon de commande client, afficher le conditionnement, afficher l'origine, masquer les références, réduire le nombre de pages, numéros de page ; boutons Télécharger, Imprimer, Extraire.
  - **En-tête** : l'association, le client, la date, le numéro du bon ; cases « Nombre de colis » et « Visa » à remplir à la livraison.
  - **Observations du client** : texte libre souvent long, qui sert de consigne au chauffeur (tournées concernées, jours, accès au lieu, livraison sur palette et échange de palettes). Ces consignes peuvent contenir un code d'accès : jamais au dépôt, et dans Le Cageot visibles seulement par la coordination et le chauffeur du jour.
  - **Une ligne par produit et par ferme** : référence, désignation et origine, mention bio, **producteur**, prix HT à l'unité ou au kilo, quantité (colis, puis poids ou volume), montant, TVA, **conditionnement en nombre et type de caisses** (par exemple « 12 caisse bois »), observation (date de durabilité, numéro de lot).
  - **Pied** : sous-total du nombre de colis par type de caisse livrés, total en colis et en kg, total HT, TVA, TTC.
  - Ce que cela apprend : le bon de livraison porte déjà le nombre de colis et le type de caisse de chaque ligne, ce qu'il faut à la jauge des camions (F15-R15) ; le bon de livraison et sa valorisation restent faits par l'outil de vente (OTF demain, D-093), la fiche de tournée et la liste de préparation (F15-R10, F16-R12) les lisent.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F17-R01 | Pour chaque arrêt : colis prévus, colis déposés, refus éventuels (motif), réserves (texte, photo), caisses déposées et reprises (F18), nom du réceptionnaire, signature ou « client absent » (photo du dépôt) | [D] ; [S] |
| F17-R02 | La validation d'un arrêt met à jour la **quantité livrée** de chaque ligne ; un refus remet le produit en stock (retour) ou en perte selon la décision (F14) | [D] « Livré » ; [S] |
| F17-R03 | Une réserve ou un refus crée une non-conformité « livraison » (F14-R07) | [S] |
| F17-R04 | Le justificatif de livraison (PDF) est envoyé au client et conservé | [D] ; P12 |
| F17-R05 | **Hors ligne** : toute la tournée est chargée sur le téléphone au départ ; les saisies sont gardées et renvoyées au retour du réseau ; pause et reprise sans perte | [D] défaut ; E2.1 |
| F17-R06 | Suivi en direct pour la coordination : arrêts faits, en cours, retard ; alerte si un créneau est dépassé de plus de 30 minutes, avec message préparé pour le client | [S] |
| F17-R07 | Arrêt de **collecte** : réception des colis des fermes (F11-R14) | [C] pense-bête |
| F17-R08 | Fin de tournée : kilomètres, heure de retour, caisses ramenées ; la tournée passe « terminée » | [D] états ; [S] |
| F17-R09 | Le bon de livraison papier reste possible (plan papier) ; une livraison faite sur papier se saisit après coup avec la mention « saisie différée » | fiche principale E2.2 ; [S] |
| F17-R10 | Les quantités livrées sont la base de la facturation des clients (F20) : la facture ne part qu'après la livraison et l'ajustement des quantités | [D] conseil officiel de Socleo |
| F17-R11 | **Suivi de livraison par le client** (ambition AMB-06) : le client voit l'état de sa livraison (prévue, en route, livrée, en retard) ; l'alerte de retard (F17-R06) lui est envoyée selon la règle du bureau (Q-043) | D-018 ; Q-043 |
| F17-R12 | Le téléphone de tournée du chauffeur-livreur donne aussi accès à « Relever le stock » (F12-R18, cadre commun CTRL-13) : même application, mêmes gros boutons, avant ou après la tournée ; le livreur extérieur n'y a pas accès | D-020 ; F02-R07 |
| F17-R13 | Pendant la tournée, le bouton « Signaler un colis non conforme » ouvre le signalement en requête (F14-R11) déjà rattaché à l'arrêt, au client et au lot ; une réserve du client (F17-R03) passe par le même écran | D-021 |
| F17-R14 | **Écran de tournée du livreur**, **téléphone seulement** (pas de version pour ordinateur) : les clients de la tournée **dans l'ordre de livraison** ; la fiche d'un client s'ouvre d'un geste. **Le moins de gestes possible** (l'écran actuel en demande beaucoup trop) : volets « Informations client » (adresse, téléphone, consignes, itinéraire et appel d'un geste) et « Produits » **fermés** au départ, « Emballages » **ouvert** (F18-R10) ; boutons « Réserve » et « Vendre un colis en trop » toujours visibles ; réceptionnaire choisi d'**un geste** dans une liste (ou « client absent », ou un autre ajouté) ; bon de livraison joint au justificatif ; signature du client à l'écran ; « Valider la livraison » ou « Non livré » avec son motif, signalé à la coordination. **Gros boutons** partout, au moins 56 pixels pour les boutons plus et moins des emballages | François (10/12/2026 : « utilisée exclusivement sur mobile », « beaucoup trop de clics », « les boutons plus-moins sont trop petits ») ; D-098 ; D-099 ; écran actuel « Suivi des livraisons » [C] |
| F17-R15 | **Toutes les réserves au même endroit** : la coordination voit sur **un seul écran** les réserves et refus de **toutes les livraisons de toutes les tournées**, avec la tournée, le client, le produit, la ferme, le motif et la photo, et les traite ligne par ligne (valider, renvoyer avec un commentaire, CTRL-06) ; une réserve validée part dans ses suites (F14-R14) | François (10/12/2026 : « centralisées au même endroit, de manière à pouvoir les traiter efficacement ») ; D-098 |
| F17-R16 | **Réserve à la livraison** (le client est en droit de refuser un produit non conforme) : pas de champ « motif », c'est toujours un produit non conforme. On choisit d'un geste le **produit** (parmi ceux livrés au client), puis la **catégorie** : **produit manquant**, **produit détérioré**, **défaut de DLC ou DDM**, **défaut d'agréage**, **défaut d'étiquetage**, ou **autre** (à préciser dans le commentaire) ; le nombre de colis ; le colis **repris** dans le camion ou **laissé** chez le client (sans objet pour un produit manquant) ; **une seule case de commentaire** libre (pas de « titre » ni de « message ») ; une photo. La réserve part en **requête** à la coordination quand la livraison est validée (F17-R03, F14-R11) ; un colis repris ou manquant est retiré des emballages déposés | François (10/12/2026) ; D-099 |
| F17-R17 | **Vente à la sauvette** (usage de l'association, pas une procédure standard) : quand le camion transporte des **produits en trop**, le livreur les propose aux clients pendant la tournée au lieu de les gaspiller. Si le client accepte, il le note sur l'écran du client : le **produit**, choisi **librement parmi tous les produits** en tapant les premières lettres (les colis en trop chargés dans le camion sont proposés en raccourci, avec le nombre restant) ; le **producteur**, choisi de la même façon ; le **nombre de colis** (plus et moins, ou tapé directement au clavier) ; un commentaire. La vente part à la coordination, **centralisée** sur une liste à part, qui l'**ajoute à la commande du client** dans l'outil de vente (au tarif habituel du client, F19) ; le livreur ne saisit aucun prix. La caisse du colis vendu compte dans les emballages déposés (F18-R10) | François (10/12/2026) ; D-099 ; fonctions-cote-otf.md L-13 |
| F17-R18 | **Bouton de navigation** sur la ligne de chaque client de la tournée : un geste ouvre l'application de navigation du téléphone (Google Maps, ou une autre installée) avec l'**itinéraire** jusqu'au client. Chaque client peut avoir une **position géoréférencée** (point GPS) en plus de son adresse, car certaines adresses sont trompeuses : la navigation va au point s'il existe, sinon à l'adresse, et l'écran dit lequel des deux sert. On corrige la position en **collant un lien Google Maps** ou un **partage de position**, ou en prenant la **position actuelle du téléphone** devant l'entrée de livraison. Les coordonnées sont tirées du lien ; un lien court (maps.app.goo.gl) est déplié par le serveur. Une position corrigée par un livreur part **en contrôle** à la coordination (circuit commun, CTRL-06) ; la coordination peut aussi la saisir directement dans la fiche du client. Une fois validée, elle sert à tous les livreurs | François (10/12/2026) ; D-100 |
| F17-R19 | **Garde-fous de l'écran du livreur** : après « Valider la livraison », l'écran revient **en haut de la liste**, sur le client suivant, avec un message qui confirme la livraison ; un second appui trop rapide ne valide pas le client suivant. Une **réserve** ne peut pas porter sur plus de colis que la ligne n'en compte, réserves déjà notées déduites. « **Client absent** » exige la **photo du dépôt** : c'est la seule preuve quand personne ne signe. « **Non livré** » demande un motif et une confirmation qui rappelle que les colis reviennent à la plateforme. Une erreur de saisie s'écrit **en toutes lettres** à côté du champ, jamais par la seule couleur. Une correction de position abandonnée n'enregistre rien (F17-R18) | audit de la maquette (11/12/2026) ; D-102 |
| F17-R20 | **Le livreur voit ce qui change, et la coordination explique ses renvois** : un changement d'ordre ou de clients fait par la coordination (F15-R24) s'affiche dans un encadré que le livreur acquitte d'un geste (« J'ai vu ») ; le livreur peut changer lui-même l'ordre des clients qui restent (F15-R07), et c'est tracé à son nom. Une réserve ou une vente **renvoyée** par la coordination (F17-R15) revient sur la fiche du client avec un **commentaire obligatoire** ; la coordination peut annuler sa décision tant que les suites ne sont pas parties | audit de la maquette (11/12/2026) ; D-102 |
| F17-R21 | **Vente à la sauvette, précisions** (F17-R17) : la recherche d'un produit commence dès la première lettre et dit combien de résultats elle montre sur le total ; pour un colis en trop, la quantité est proposée au **reste disponible** et un dépassement est refusé avec un message, jamais corrigé en silence ; si le produit n'a pas de type de caisse connu, l'écran le **demande** (ou « sans caisse »), pour le compte des caisses (F18-R10) ; retirer une vente demande une confirmation | audit de la maquette (11/12/2026) ; D-102 |

## 5. Données
Met à jour : *Arrêt de tournée*, *Ligne de commande* (livrée), *Mouvement d'emballage*, *Mouvement de stock* (retours) ; crée : *Non-conformité*, *Message*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans (téléphone)
1. **Ma tournée** : liste ordonnée, état de chaque arrêt, bouton « Démarrer ».
2. **Arrêt** : adresse et consignes ; colis à déposer avec « tout conforme » ou correction ligne par ligne ; caisses ; réserves ; signature ; « Valider ».
3. **Fin de tournée** : récapitulatif.
4. **Suivi** (coordination) : avancement des tournées.

## 7. Cas d'erreur et garde-fous
- Fermeture de l'application ou perte de réseau : rien n'est perdu.
- Arrêt validé par erreur : annulation possible pendant 10 minutes par le chauffeur, ensuite par la coordination.
- Client absent : dépôt avec photo, ou retour avec motif.

## 8. Critères de recette (données fictives)
- F17-T01 : arrêt chez le client C : 4 colis prévus, 4 déposés, 3 caisses déposées, 2 reprises, signature : la commande passe « livrée », le solde de caisses du client augmente de 1.
- F17-T02 : le client refuse 1 colis abîmé : quantité livrée 3, non-conformité créée, le colis revient en retour.
- F17-T03 : tournée faite sans réseau : au retour, tous les arrêts arrivent une seule fois, dans l'ordre.
- F17-T04 : mise en pause puis reprise : rien n'est perdu.
- F17-T05 : le justificatif est envoyé au client et retrouvé dans l'historique.
- F17-T06 : la tournée fictive T1 prend 40 minutes de retard : le client du prochain arrêt voit « en retard » et reçoit le message prévu.
- F17-T07 : sur la tournée T1, le client C refuse 1 colis de carottes non conforme à l'agréage, photo jointe, et le client D émet une réserve sur 2 colis laissés ; sur la tournée T2, le client E refuse 1 colis : les trois apparaissent sur le même écran de la coordination, avec leur tournée ; la coordination en valide deux et renvoie le troisième avec un commentaire.
- F17-T08 : le camion de la tournée T1 part avec 2 colis d'endives en trop ; le client C en accepte 2 : le livreur le note en trois gestes (vendre, raccourci « endive », le client accepte) ; il vend aussi 15 colis d'un produit qui n'était pas en trop : il tape « poir », choisit le produit, tape « bou » et choisit la ferme, tape 15 au clavier ; plus aucun colis d'endives n'est proposé au client suivant ; la coordination voit la vente sur sa liste et l'ajoute à la commande de C ; les 2 caisses comptent dans les emballages déposés chez C.
- F17-T09 : réserve « produit manquant » sur 1 colis de mâche chez C : aucun choix « repris ou laissé » n'est demandé ; la caisse de ce colis n'est pas comptée comme déposée ; une réserve « autre » sans commentaire est refusée avec le message « préciser dans le commentaire ».
- F17-T10 : le client C n'a qu'une adresse : le bouton de navigation ouvre l'itinéraire vers l'adresse et la fiche dit « adresse seule » ; le livreur colle un lien Google Maps contenant un point : la fiche dit « position GPS », le bouton mène au point, et la coordination voit la correction à valider ; un texte qui n'est ni un lien Google Maps ni des coordonnées est refusé.
- F17-T11 : chez le client C, le livreur choisit « client absent » et valide sans photo : refus, avec le message « photo du dépôt obligatoire » ; il note une réserve de 3 colis sur une ligne de 2 : refus, « 2 colis au plus » ; il valide avec la photo : l'écran revient en haut, sur le client D, et confirme la livraison de C.
- F17-T12 : la coordination renvoie une réserve sans commentaire : refus ; avec le commentaire « photo à refaire » : la fiche du client montre « renvoyée » et le commentaire au livreur ; la coordination annule sa décision : la réserve redevient « à traiter ».

## 9. Questions ouvertes
Q-017 (usage actuel), Q-038 (appareils), Q-043 (messages automatiques).

## 10. Ce qui est mieux qu'aujourd'hui
Pas de perte de saisie, fonctionnement sans réseau, réserves et refus qui alimentent directement le stock et les non-conformités, suivi en direct.
