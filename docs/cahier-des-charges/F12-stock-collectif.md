# F12 — Stock collectif

Statut : **brouillon à valider**. Commandes de stock aux fermes (F12-R08 sans la proposition automatique, F12-R24, F12-R25) **codées au lot 8** le 17/12/2026 (D-122), avec des réglages à valeur prudente en attendant Q-059. Aide aux entrées en stock (F12-R19 à R23) **codée au lot 10 bis** le 17/12/2026 (D-124, modèle des données § 15 ; écran « Entrées en stock »). Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Savoir à tout moment **ce qu'il y a**, où, depuis quand, à qui, jusqu'à quand c'est bon, et ce qui va entrer ou sortir ; éviter les ruptures et les pertes ; couvrir le stock du bâtiment (courte durée, achat-revente, transit) et le **stock de longue conservation** (palox, entrepôt, chez les fermes).

## 2. Utilisateurs
Coordination (tient le stock, commande le réapprovisionnement, contrôle les relevés de stock) ; chauffeur-livreur (relève le stock du bâtiment sur téléphone et l'envoie en contrôle) ; préparation et livraison (range, sort, déplace) ; production (stock de courte durée, longue conservation) ; fermes (voient leurs lots) ; bureau et comptabilité (valorisation).

## 3. Ce qui se fait aujourd'hui
- Socleo : deux pages : « État de stock » (par lot et par ferme, à la date du jour ; zones chambre chaude, chambre froide, entrepôt ; affichage stock, stock + transit, transit ; en unités, poids ou colis) et « Approvisionnement » (aujourd'hui, à recevoir, à expédier, niveau futur, risque de rupture) [C] carte Socleo.
- Socleo décrit : stock par produit ou par lot, au poids ou à l'unité ; seuil d'alerte, stock de sécurité, niveau de réapprovisionnement ; DLC/DDM avec délai d'alerte ; rapprochement commande/lot en trois modes ; DLC dépassée = rapprochement impossible ; achat-revente ou dépôt-vente ; trois comptes clients techniques (réception, inventaire, pertes) ; état mensuel de valorisation au prix d'achat [D].
- Pièges : produits à stock nul sans mouvement **supprimés le 1er du mois** ; date du jour refusée dans Approvisionnement (vidéo) [C] [D].
- Commandes de stock aux fermes le lundi et le jeudi matin en période de stock [C].
- Zandoly : « Stocks longue conservation » (campagne, ferme, entrepôt, produit planifiable, quantité initiale, nombre de palox, ventes, modification du stock) ; vide pour le compte de ferme consulté [C] ; Q-023.
- Stock de courte durée : règle des 15 jours et des 7 jours [C] pense-bête.
- Le chauffeur-livreur relève les stocks du bâtiment **sur papier** ; ils sont ensuite **ressaisis** dans l'outil de stock [C] (François, 29/11/2026).
- OTF : disponibilités des catalogues et mouvements de stock d'un produit ; lots prévus, DLC non mentionnée [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F12-R01 | Le stock se tient **par lot** pour tous les produits stockés (un produit sans lot n'existe pas dans le module) ; le lot porte la ferme d'origine | [C] « produit sans numéro de lot » à activer à la main ; [S] |
| F12-R02 | Types de stock : **courte durée** (dépôt de la ferme, règle des 15 jours), **achat-revente** (l'association a acheté ; **sans usage**, retrait proposé : elle n'achète ni hors de ses fermes ni à ses fermes, D-224, D-249), **dépôt-vente** (produits transformés de fermes adhérentes, vendus pour leur compte : Q-036, D-080), **transit** (arrive et repart le même jour), **longue conservation** (palox ou entrepôt, éventuellement chez une ferme) | [C] ; [D] ; Q-023, Q-036 |
| F12-R03 | Tout changement passe par un **mouvement** daté et motivé : entrée (réception), sortie (attribution, F09), transfert de zone, retour à la ferme, perte (F14), correction d'inventaire (F13) ; le niveau est toujours la somme des mouvements | [D] ; [S] |
| F12-R04 | **Aucune disparition automatique** : un produit à stock nul reste dans la liste (filtre « masquer les vides ») | [C] constat de relevé |
| F12-R05 | **DLC/DDM** : alerte à J−3 (réglable par produit) ; un lot à DLC dépassée est bloqué à la vente, ne peut sortir qu'en perte ou retour ; DDM dépassée : vendable avec alerte | [D] ; [S] pour J−3 |
| F12-R06 | **Courte durée** : chaque lot affiche son âge ; à **J+15**, le lot passe à la charge de l'association ; avant J+15, un lot abîmé est à la charge de la ferme, qui a **7 jours** pour le récupérer ; alerte à J+12 et à la mise en « abîmé ». À chaque sortie hors commande d'un lot de courte durée, le logiciel **propose** qui porte le coût d'après l'âge du lot, et la coordination **confirme** ou change, avec un motif (D-081) | [C] pense-bête ; Q-011 ; D-081 |
| F12-R07 | **Seuil d'alerte** et **stock de sécurité** par produit ; **risque de rupture** à la date de vente suivante = stock + entrées prévues − sorties prévues − commandes moyennes | [D] ; [S] |
| F12-R08 | **Commande de stock** aux fermes : proposition automatique (produits sous le seuil, en période de stock), le lundi et le jeudi matin ; la coordination valide ; partage entre fermes : proposition au prorata, que la coordination modifie à la main avant l'envoi (E-43 ; ce partage reste dans Le Cageot, contrairement à la répartition des commandes clients, D-077) ; chaque ferme répond (F12-R24, F12-R25) | [C] ; [S] |
| F12-R09 | **Transit** : une attribution en transit diminue l'entrée prévue du même lot (F09-R05) ; le reste entre en stock ; une ferme qui propose en transit ce qu'elle n'a pas vendu peut voir le reste pris en stock, avec son accord | [C] |
| F12-R10 | **Zones** : chambre chaude, chambre froide, entrepôt à la plateforme principale ; zone proposée par produit (F01-R12) ; transfert de zone tracé | [C] |
| F12-R11 | **Plateforme secondaire** : stock propre ou transit seulement ? À confirmer | Q-035 |
| F12-R12 | **Longue conservation** : quantité initiale déclarée par la ferme pour la campagne (en kg et en palox), lieu (chez la ferme ou entrepôt), sorties au fil des ventes ; la ferme déclare les pertes ; la mercuriale peut puiser dans ce stock (F06) | [C] Zandoly ; [S] ; Q-023 |
| F12-R13 | Valorisation : état de fin de mois au prix d'achat (pour l'achat-revente, sans usage : D-249) et au prix ferme (pour la courte durée, pour information) | [D] état mensuel de Socleo ; Q-009 |
| F12-R14 | Les comptes techniques de Socleo (réception, sortie, régulation) n'ont pas d'équivalent : leur rôle est couvert par les types de mouvement | [C] ; [S] ; Q-008 |
| F12-R15 | Niveau à une date choisie, **y compris aujourd'hui** | [C] défaut (date du jour refusée) |
| F12-R16 | **Traçabilité complète** (ambition prioritaire AMB-10), de la ferme au client, lot par lot : depuis un lot, on retrouve la ferme, la réception, l'agréage, les mouvements et les clients livrés (quantités, dates, tournées) ; depuis un client ou une livraison, les lots reçus. Réponse **en moins d'une minute**, par recherche sur le lot, le produit, la ferme, le client ou la période | D-018 ; [S] |
| F12-R17 | **Rappel de produit et contrôle bio** : à partir d'un lot, ou d'une ferme et d'une période, le module bloque les lots encore en stock, liste les clients livrés et **prépare** les messages de rappel, envoyés seulement après confirmation humaine (F10) ; il produit un dossier exportable pour un contrôle (lots, réceptions, agréages, ventes) | D-018 ; [S] ; Q-044 |
| F12-R18 | **Saisie de stock en requête** : le **chauffeur-livreur** (ou une autre personne autorisée, F02-R13) renseigne sur son téléphone les niveaux de stock (par zone, par lot), au lieu du papier ressaisi ensuite, et **envoie sa saisie en contrôle** ; le stock officiel ne change qu'après validation par la coordination (cadre commun § 12, CTRL-01 à CTRL-12) | [C] François (29/11/2026) ; D-020 ; Q-048 |
| F12-R19 | **Aide à la décision des entrées en stock** (demande de l'employé de la coordination, 8/12/2026, D-082) : un seul écran, par produit planifiable et par semaine, rassemble ce qu'il faut aujourd'hui chercher dans quatre endroits ou par téléphone : les **ventes** de la semaine et des semaines précédentes, les **offres** en cours (qui propose quoi, combien, pour quelle date), la **planification** de chaque ferme, le **stock** et le risque de rupture (F12-R07), et la **quantité minimum** de chaque ferme (F12-R20) | [C] employé de la coordination (questionnaire du 8/12/2026) ; [S] |
| F12-R20 | **Quantité minimum de livraison** par ferme (et par produit si besoin), réglée par la coordination : une ferme éloignée de la plateforme ne se déplace pas pour un petit volume. La proposition ne descend jamais sous ce minimum sans le signaler | [C] employé de la coordination ; Q-058 |
| F12-R21 | **Écart entre planification et disponible réel** : pour chaque ferme, planifié, offert et entré, côte à côte ; signalement des fermes planifiées qui n'ont fait aucune offre (par exemple celles qui ne travaillent qu'en stock). La ferme met à jour sa disponibilité réelle par son offre (F05, E-44) ou par une demande de changement (cadre commun § 12) ; l'écran le montre tout de suite | [C] employé de la coordination ; E-44 |
| F12-R22 | L'écran **propose, il ne décide pas** : la coordination choisit les quantités à faire entrer, puis les envoie d'un geste dans la commande de stock (F12-R08, E-43), qui reste à valider avant tout envoi. La répartition des commandes des clients n'est pas concernée : elle reste côté outil de vente (D-077) | D-077 ; E-43 |
| F12-R23 | **Ventes** : lues en lecture seule dans l'outil de vente (Socleo aujourd'hui, OTF demain, F21) ; tant qu'aucun lien n'existe, import d'un export de ventes ou saisie des totaux par semaine. L'écran affiche toujours **la date de mise à jour des ventes**, parce qu'aujourd'hui leur import en retard fausse le taux de répartition (Q-022) | [C] Q-022 ; F21 |
| F12-R24 | **Réponse de la ferme à une commande de stock** (dans « Mes commandes », à part des commandes des clients, E-18) : « **Je livrerai** », « **Je livrerai une partie** » ou « **Je ne peux pas** » (motif obligatoire). « Je livrerai une partie » (retour d'un producteur, T-02, D-084) est encadrée pour ne pas « ouvrir la boîte de Pandore » : **à la baisse seulement**, ligne par ligne, jamais de hausse, ni d'autre produit, ni d'autre date de livraison ; au moins une ligne baissée ; **motif obligatoire** choisi dans une liste courte (récolte plus faible, qualité insuffisante, erreur de ma part, autre : liste à valider, Q-059) et un mot facultatif ; possible seulement **jusqu'à l'heure limite de réponse** affichée sur la commande (Q-059). Après cette heure, la ferme appelle la coordination, comme aujourd'hui | [C] producteur (essai de la maquette, 9/12/2026) ; D-084 ; Q-059 |
| F12-R25 | **Coordination prévenue tout de suite, sans rien à accepter** (choix de François, D-084) : la baisse est acquise dès l'envoi ; elle s'affiche aussitôt en tête de « ma journée » (VITE-M1) et dans le suivi des commandes de stock (quantité demandée, quantité promise, manque par produit, motif, mot). C'est la différence avec le changement de disponibilité d'une offre (F05-R18), qui passe en contrôle. La coordination reporte le manque sur une autre ferme depuis l'aide aux entrées en stock (F12-R19) par une nouvelle commande de stock, elle-même à valider (F12-R08). Tout est tracé (qui, quand, avant et après, motif) | D-084 ; F12-R19 ; F24 (journal) |
| F12-R26 | **Disponible réel chez les fermes** (T-09, proposition de l'employé de la coordination, **validée** par François le 13/12/2026, D-112 ; prolonge F12-R21 et sa remarque du questionnaire du 8/12/2026) : pour chaque ferme et chaque produit planifiable, la **dernière quantité réellement disponible connue**, avec sa date et sa source (offre ou demande de changement de la ferme, ou note de la coordination après un appel), à côté du planifié. Deux indicateurs : **vendu ÷ planifié** (taux de réalisation, F04-R06) et **vendu ÷ disponible réel** (ce qui reste à vendre chez les fermes ; la formule exacte se précise avec l'employé à la construction). Pour la longue conservation, le disponible réel est le restant de F12-R12 | [C] employé de la coordination (8/12 et 13/12/2026) ; [S] |
| F12-R27 | **Palox à l'entrepôt** (T-11 ; déjà demandé dans le questionnaire du 8/12/2026) : une vue des palox présents à l'entrepôt de la plateforme, par ferme et par produit (nombre de palox, kg restants), pour savoir **qui a quoi** et **ce que l'on peut demander à préparer rapidement** en colis. Ce qui rend un palox « rapide à préparer » reste à préciser avec l'employé (Q-023) | [C] employé de la coordination ; F12-R12 ; Q-023 |
| F12-R28 | **Commande d'un client à confirmer par les fermes** : pour les clients d'une liste tenue par la coordination, ce que le stock ne sert pas est demandé aux fermes comme une commande de stock, avec les trois réponses de F12-R24. Part proposée à chaque ferme selon F09, corrigée et envoyée par la coordination. Heure limite : celle du stock, reportée au lundi si elle tombe un samedi ou un dimanche. Sans réponse, rien ne compte ; ce qui est promis n'entre pas dans le stock à venir | D-211 |
| F12-R29 | **Relance d'une commande sans réponse** (stock ou client de F12-R28) : un courriel à l'envoi, une relance le jour même à 18 h, une dernière le jour de l'heure limite à 8 h, qui dit que sans réponse la commande ne compte pas. Après l'heure limite, la ferme passe dans « À appeler » avec les colis qui manquent ; rien n'est accepté à sa place. Un seul message par ferme pour tout ce qu'elle doit. Heures réglables | D-213 |
| F12-R30 | **Heure limite et jours fériés** : une heure limite qui tombe un dimanche ou un jour férié passe au jour ouvré suivant, sans dépasser la veille de la livraison ; la coordination est avertie quand il ne reste que la veille, et peut changer l'heure limite d'une commande envoyée | D-213 |

## 5. Données
*Lot*, *Mouvement de stock*, zones ; lit *Réception*, *Attribution*, *Inventaire*, *Non-conformité*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Stock** : par zone puis produit planifiable ; pour chaque lot : ferme, âge, DLC, quantité (colis et kg), type ; couleurs : à vendre en premier, DLC proche, bloqué, plus de 12 jours en courte durée.
2. **Fiche lot** : historique des mouvements.
3. **Prévisions** : par produit, niveau aujourd'hui et aux trois prochaines dates de vente, risque de rupture.
4. **Commande de stock** : proposition du lundi et du jeudi, à valider ; heure limite de réponse des fermes ; suivi des réponses par ferme (livrera, livrera une partie avec le détail des baisses et le manque à reporter, ne peut pas, pas de réponse).
5. **Longue conservation** : par ferme et par produit, quantité initiale, restant, lieu.
6. Côté ferme : « Mes lots en stock » avec âge et alertes ; dans « Mes commandes », les commandes de stock, l'heure limite de réponse et les trois réponses (F12-R24).
7. **Relever le stock** (téléphone du chauffeur-livreur, écran très simple, CTRL-13) : par zone puis lot, lecture du code-barres, nombre de colis, photo, « Envoyer en contrôle » ; **À contrôler** (coordination) : saisie, stock théorique et écart ligne par ligne, « Valider tout ce qui est sans écart », « Renvoyer avec un commentaire ».
8. **Aide aux entrées en stock** (coordination, ordinateur) : par semaine, une ligne par produit planifiable : ventes (avec leur date de mise à jour), offres, planification, stock, risque de rupture ; en dépliant, une ligne par ferme : planifié, offert, entré, minimum, écart ; bouton « Préparer la commande de stock » (F12-R19 à R23).

## 7. Cas d'erreur et garde-fous
- Sortie supérieure au lot : refusée.
- Sortie d'un lot bloqué ou à DLC dépassée : refusée (sauf perte ou retour).
- Mouvement antidaté de plus de 7 jours : réservé à la coordination, motif obligatoire.
- Niveau négatif : impossible ; l'écran propose l'inventaire du lot.

## 8. Critères de recette (données fictives)
- F12-T01 : lot L1 de P, 10 colis, entré le 1er ; 4 colis attribués : niveau 6 ; l'historique montre l'entrée et la sortie.
- F12-T02 : lot L2 à DLC J+2 : alerte « DLC proche » ; à J+1 de la DLC : bloqué à la vente.
- F12-T03 : lot de courte durée entré il y a 12 jours : alerte ; à 15 jours, l'écran indique « à la charge de l'association » (D-081). Une sortie en perte d'un lot de 10 jours propose « à la charge de la ferme » ; la coordination confirme d'un geste ; la ferme voit la sortie et le délai de 7 jours pour récupérer.
- F12-T04 : produit Q à stock nul depuis un mois : toujours présent dans la liste (filtre « vides »).
- F12-T05 : seuil de P à 5 colis, niveau 4 le lundi matin : P figure dans la proposition de commande de stock.
- F12-T06 : niveau du jour demandé à la date du jour : affiché.
- F12-T07 : le lot fictif L1 de la ferme A a été livré à 3 clients : la recherche « L1 » montre la réception, l'agréage et les 3 livraisons en moins d'une minute.
- F12-T08 : rappel lancé sur L1 : le reste du lot est bloqué, les 3 clients sont listés, les messages sont préparés et rien ne part sans confirmation.
- F12-T09 : voir CTRL-T01 à CTRL-T07 (cadre commun § 12.3) : saisie envoyée en contrôle, stock officiel inchangé jusqu'à la validation.
- F12-T10 : semaine fictive : ventes de carotte 120 colis, offres de A 60 et B 40, planification de C 50 sans offre, stock 10 : l'écran montre les quatre sources sur une ligne, signale C « planifiée sans offre » et la date de mise à jour des ventes.
- F12-T11 : ferme D au minimum de 20 colis : une proposition de 12 colis pour D est signalée « sous le minimum » ; la coordination peut la garder avec un motif ou la retirer.
- F12-T12 : « Préparer la commande de stock » remplit la proposition de F12-R08 ; rien ne part sans validation.
- F12-T13 : commande de stock fictive à la ferme A : 4 colis de P et 2 colis de Q, heure limite H. Avant H, A choisit « Je livrerai une partie », met P à 2 et choisit le motif « récolte plus faible » : la réponse part sans validation ; la coordination voit aussitôt, en tête de « ma journée », « A livrera une partie : P 4 → 2 » et un manque de 2 colis de P, avec le lien vers l'aide aux entrées en stock (F12-R24, F12-R25).
- F12-T14 : A ne peut ni monter P à 5, ni ajouter un produit R, ni changer la date de livraison ; sans motif, ou sans aucune ligne baissée, l'envoi est refusé.
- F12-T15 : après H, « Je livrerai une partie » n'est plus proposé ; l'écran dit d'appeler la coordination.
- F12-T16 : client X dans la liste, 30 colis de P commandés, 10 en stock pour lui : 20 colis à demander. La coordination demande 12 à A et 8 à B un vendredi : heure limite lundi à 12 h. A livrera tout, B livrera 5 : X a 17 colis promis, 3 restent à demander (F12-R28).
- F12-T17 : B ne répond pas avant l'heure limite : ses 8 colis sont à demander ailleurs, et ne comptent nulle part (F12-R28).
- F12-T18 : commande envoyée à A, B et C le lundi à 14 h, à confirmer avant le mardi à 12 h. A répond à 15 h : à 18 h, seules B et C sont relancées. B répond à 19 h : le mardi à 8 h, seule C l'est. À 12 h, C est dans « À appeler » (F12-R29).
- F12-T19 : mardi férié, livraison le jeudi : l'heure limite passe au mercredi à 12 h, et la coordination est avertie (F12-R30).

## 9. Questions ouvertes
Q-008 (comptes techniques), Q-009 (achat-revente ou dépôt), Q-011 (règle des 15 jours), Q-023 (longue conservation), Q-044 (rappel de produit, contrôle bio), Q-035 (plateforme secondaire), Q-036 (produits transformés), Q-048 (requêtes de saisie à contrôler), Q-058 (quantités minimum par ferme), Q-059 (heure limite de réponse aux commandes de stock, motifs d'une baisse).

## 10. Ce qui est mieux qu'aujourd'hui
Un seul écran de stock au lieu de deux pages et d'un outil à part pour la longue conservation ; plus de suppression automatique ; âge des lots et règle des 15 jours suivis tout seuls ; propositions de commande de stock.
