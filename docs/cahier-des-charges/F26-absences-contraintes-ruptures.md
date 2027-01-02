# F26 — Absences, contraintes logistiques et ruptures déclarées par les fermes

Statut : **brouillon à valider**. Demandé par le conseil d'administration de l'association le 18/12/2026, rapporté par François le même jour (D-146). Marques de source : [README](README.md) § 1.2. Pas encore dans le modèle des données ni dans le code : la planification et les offres vont dans la preuve de concept intégrée au code d'OTF (D-142), et aucun nouveau lot n'est lancé dans `logiciel/` avant la réponse à Q-076.

## 1. Objectif
Laisser chaque ferme dire **une seule fois**, depuis son espace, ce qui l'empêche de livrer ou de fournir : ses **absences** (« du 3 au 17 août, je suis en vacances »), ses **contraintes logistiques** (« je ne livre jamais le lundi ») et ses **ruptures totales** d'un produit (« j'ai pris la grêle, je n'ai plus de courges »). Le Cageot en tire tout seul les conséquences partout (offres, rappels, planification, commandes de stock, répartition), pour que la coordination n'ait plus à recevoir, noter et relayer ces informations une par une, par téléphone ou par message.

## 2. Utilisateurs
Fermes (déclarent, modifient, suppriment à tout moment, sur téléphone) ; coordination (voit tout d'un coup d'œil, peut déclarer pour une ferme qui appelle, traite les engagements déjà pris) ; bureau (lecture).

## 3. Ce qui se fait aujourd'hui
- Absences : la ferme prévient la coordination par téléphone ou par message ; Socleo sait tenir des « fermes disponibles par date », sans qu'on sache si c'est utilisé [D] ; Q-021.
- Contraintes régulières (jour où une ferme ne livre jamais) : aucune trace écrite connue ; elles sont dans la tête de la coordination [S], à confirmer avec l'employé de la coordination.
- Ruptures : la ferme prévient la coordination, qui corrige à la main les offres, la planification et les attributions ; depuis la maquette, l'aléa de planification (F04-R13) permet de dire « moins 100 % », **mois par mois et produit par produit** [C] maquette v26 ; [S] pour la pratique actuelle.
- Le Cageot (lot 4, codé) : une ferme se déclare **indisponible sur une période** et peut la **retirer** (F03-R07 ; actions `calendrier.indisponibilites.declarer`, `retirer` et `lister`) ; elle ne peut pas la **modifier**, ni déclarer un jour récurrent, ni une rupture de produit [C] code du lot 4, lu le 18/12/2026.

## 4. Règles métier

### 4.1 Commun aux absences, contraintes et ruptures
| N° | Règle | Source |
|---|---|---|
| F26-R01 | **Une rubrique, sur téléphone** : dans l'espace de la ferme (F02-R12), « **Mes absences et contraintes** » rassemble ses absences, ses contraintes et ses ruptures en cours et à venir. Elle peut en **ajouter, modifier ou supprimer à tout moment**, sans demander à personne | CA (18/12/2026) ; D-146 |
| F26-R02 | **Une seule saisie, tout suit** : une déclaration s'applique d'elle-même à tous les écrans concernés (offres, rappels, planification, commandes de stock, aide aux entrées en stock, répartition) ; personne n'a à la recopier | CA (18/12/2026) ; cadre commun § 10 (une seule saisie par donnée) |
| F26-R03 | **Rien ne s'efface** : chaque ajout, modification ou suppression est gardé à l'historique (qui, quand, avant, après, F24) ; supprimer une absence ou une rupture en cours y met fin le jour même | E1.6 ; [S] |
| F26-R04 | **Engagements déjà pris** : si une déclaration touche une date où la ferme s'est déjà engagée (offre **validée** ou passée l'heure limite, bon de commande envoyé, commande de stock acceptée), cet engagement **n'est pas annulé en silence**. La ferme voit, avant d'enregistrer, la liste de ce qui reste dû ; d'un même geste, chaque engagement touché part à la coordination comme une **demande de changement de disponibilité** à zéro (F05-R18 à R22), avec son impact (manque à couvrir, fermes qui peuvent compenser). Une offre encore modifiable (avant l'heure limite, F05-R03) est retirée par la ferme elle-même, après une confirmation | D-022 ; F05-R18 ; [S] |
| F26-R05 | **Moins de messages pour la coordination** : une déclaration donne **une seule notification** dans « ma journée » (VITE-M1), groupée et résumée (« ferme A : absente du 3 au 17/8, 2 dates de vente concernées, rien d'engagé »), avec le bouton « Vu » ; seuls les engagements touchés (F26-R04) demandent une action. Une déclaration qui ne touche ni engagement ni planification des quatre semaines à venir ne s'affiche que dans le tableau des absences (écran 3), pas dans « ma journée » | CA (18/12/2026 : « diminuer le flot d'informations que la coordination doit gérer ») ; [S] pour le seuil de quatre semaines |
| F26-R06 | **La coordination peut déclarer pour une ferme** (au téléphone, par exemple) ; la déclaration porte son nom et la ferme en est prévenue | D-064 (lot 4 : la coordination déclare pour toute ferme) ; [S] |
| F26-R07 | **Confidentialité** : une ferme ne voit que ses propres déclarations ; les autres fermes et les clients ne voient jamais qui est absent ou en rupture (F02-R02, PLA-13) ; la coordination et le bureau voient tout | E3.2 ; F02-R02 |
| F26-R08 | Toutes les actions existent dans l'API et le connecteur pour assistant IA, avec leur niveau d'autorisation (F25) ; une suppression compte parmi les « retraits » limités en nombre par heure (F25-R19) | D-017 ; F25 |

### 4.2 Absences et contraintes logistiques
| N° | Règle | Source |
|---|---|---|
| F26-R10 | **Absence sur une période** (vacances, arrêt, salon…) : du, au, motif facultatif. Comme aujourd'hui au lot 4 (F03-R07), plus la **modification** des dates (prolonger, raccourcir, décaler) | CA (18/12/2026) ; F03-R07 |
| F26-R11 | **Jour sans livraison, qui revient chaque semaine** : un ou plusieurs jours de la semaine où la ferme **ne livre jamais la plateforme** (« je ne livre jamais le lundi »), sans fin ou entre deux dates (« pas le lundi de juin à août »). Le jour est celui où **la ferme livre la plateforme**, le même que celui que la ferme voit dans ses offres (OFF-02, E-38) | CA (18/12/2026) ; OFF-02 |
| F26-R12 | **Autres contraintes logistiques**, proposées pour compléter les deux exemples du CA, à confirmer : (a) **tournée ou lieu de livraison exclu** (« je ne livre pas la plateforme secondaire » ; pour une tournée, l'écran dit « Je ne fournis jamais les clients du… » et fait choisir le jour, D-252) ; (b) **note libre** (« pas avant 9 h le jeudi »), qui n'a pas d'effet automatique mais s'affiche à la coordination à côté de la ferme, dans les offres reçues et la répartition | [S] |
| F26-R13 | **Effets** d'une absence ou d'un jour sans livraison, pour chaque date concernée : la ferme apparaît « absente » dans « Mes offres » et ne peut pas offrir (F05-R10, OFF-08) ; elle ne reçoit aucun rappel (F03-R10) ; elle n'est ni proposée à la répartition (F09) ni à une commande de stock (CST, ENT-10) ; elle figure parmi les fermes indisponibles de la date de vente | F03-R07 ; F05-R10 ; [S] |
| F26-R14 | **Contrôle à la saisie** : une contrainte qui rendrait la ferme absente de **toutes** les dates de vente des quatre semaines à venir demande une confirmation (« Vous ne pourrez livrer aucune date d'ici le … : est-ce voulu ? ») ; une période dont la fin précède le début est refusée | cadre commun § 10 (erreurs empêchées à la saisie) ; [S] |

### 4.3 Ruptures totales d'un produit
| N° | Règle | Source |
|---|---|---|
| F26-R20 | **« Je n'en ai plus »** : la ferme déclare en quelques gestes une **rupture totale** d'un ou plusieurs produits planifiables : produits, à partir de quand (aujourd'hui d'office), jusqu'à quand (une date, « fin de la campagne » ou « jusqu'à nouvel ordre »), motif (mêmes motifs que l'aléa : mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre), commentaire et photo facultatifs | CA (18/12/2026 : « j'ai pris la grêle, j'ai plus de courge ») ; F04-R13 |
| F26-R21 | **Saisie intelligente** : l'écran ne propose que les produits que la ferme a **planifiés dans la campagne** ou **offerts ces dernières semaines**, et permet de les prendre **par famille** en un geste (« toutes mes courges » coche ses produits planifiables de la famille, qu'elle peut décocher un à un) ; une recherche reste possible pour un autre produit. Le bouton est aussi au bout de chaque ligne de sa planification et de son offre | CA (18/12/2026 : « d'une manière intelligente ») ; [S] pour la forme |
| F26-R22 | **Impact montré avant l'envoi**, sur ses seuls chiffres (F02-R02) : quantités qu'elle avait planifiées sur la période, mois par mois ; offres, bons de commande et commandes de stock touchés (F26-R04) | F05-R19 ; [S] |
| F26-R23 | **Effets** : une rupture vaut un **aléa « moins 100 % »** pour chaque mois de la période et chaque produit déclaré (F04-R13), **en une seule déclaration** au lieu d'une par mois et par produit ; la ferme est grisée et rangée en bas pour ces produits (F04-R14, PLA-11) ; ces produits ne lui sont plus proposés dans ses offres (« Reprendre ma dernière offre » ne les reprend pas, F05-R06), ni dans les rappels, ni dans les commandes de stock (ENT-10) ; elle n'y est pas proposée à la répartition (F09). Comme pour l'aléa, **la planification ne change pas d'elle-même** : la coordination décide s'il faut replanifier | F04-R13 ; F04-R14 ; D-112 |
| F26-R24 | **Le stock déjà livré reste vendable** : la rupture parle de la production à venir de la ferme, pas des lots qu'elle a déjà livrés à la plateforme ; ces lots restent au stock et à la mercuriale (F12, MER-03) | [S] |
| F26-R25 | **Ce que voit la coordination** : une notification groupée par déclaration (F26-R05), avec ce qui l'aide à réagir : quantités planifiées perdues, mois par mois ; **autres fermes** qui ont encore de la planification ou du reste sur le même produit planifiable (pour replanifier ou compenser) ; engagements à traiter (F26-R04) ; bouton « Pris en compte », comme pour l'aléa (`planification.alea_pris_en_compte`). Une rupture **n'a pas à être validée** : c'est une information, comme l'aléa ; seuls les engagements touchés passent par une demande à contrôler | F04-R13 ; F05-R19 ; [S] |
| F26-R26 | **Fin de la rupture** : à tout moment, la ferme la raccourcit, la prolonge ou y met fin (« J'en ai de nouveau ») ; la coordination en est prévenue une fois ; les aléas créés par la rupture s'ajustent ; la ferme peut de nouveau offrir le produit dès la prochaine date ouverte | CA (18/12/2026 : ajouter, supprimer, modifier à tout moment) ; [S] |
| F26-R27 | **Rupture partielle** : « il m'en reste un peu » renvoie vers l'aléa en pourcentage (F04-R13) ou, en cours de vente, vers le changement de disponibilité (F05-R18) | F04-R13 ; F05-R18 |

## 5. Données
À ajouter au modèle des données quand le lot sera ouvert : *Indisponibilité de ferme* complétée (modification, historique) ; *Contrainte logistique* (ferme, type : jour récurrent, tournée ou lieu exclu, note ; jours de la semaine ; du, au facultatifs ; motif ; auteur ; historique) ; *Rupture déclarée* (ferme, produits planifiables, du, au ou « fin de campagne » ou « jusqu'à nouvel ordre », motif, commentaire, photo, aléas engendrés, pris en compte le et par). Lit : *Date de vente*, *Offre*, *Bon de commande*, *Commande de stock*, *Planification*, *Lot*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Mes absences et contraintes** (ferme, téléphone) : en haut, ce qui est en cours ; puis à venir ; trois boutons : « Je serai absent », « Je ne livre jamais le… », « Je n'en ai plus » ; chaque ligne se modifie ou se supprime d'un geste ; avant d'enregistrer, le résumé de ce qui est touché (F26-R04, F26-R22).
2. **Je n'en ai plus** (ferme, téléphone) : produits proposés (F26-R21), période, motif, photo, impact ; aussi ouvert depuis une ligne de la planification ou de l'offre.
3. **Absences et ruptures des fermes** (coordination, ordinateur) : les quatre semaines à venir, une ligne par ferme, une colonne par date de vente ; absences et jours sans livraison en gris, ruptures listées à côté avec leurs produits ; filtre « seulement ce qui a changé depuis ma dernière visite ».
4. **Ma journée** (coordination) : une notification groupée par déclaration (F26-R05), les engagements touchés en tête.

## 7. Cas d'erreur et garde-fous
- Déclaration qui touche un engagement déjà pris : jamais d'annulation silencieuse (F26-R04).
- Contrainte qui ferme toutes les dates à venir : confirmation (F26-R14).
- Rupture déclarée par erreur : la ferme la supprime ; les aléas engendrés s'annulent ; la coordination est prévenue (F26-R26).
- Deux personnes de la même ferme modifient la même déclaration : la seconde voit la version la plus récente (E2.1).

## 8. Critères de recette (données fictives)
- F26-T01 : la ferme A se déclare absente du 3 au 17/8 : les dates de vente de cette période apparaissent « absente » dans ses offres ; aucun rappel ne part ; la coordination reçoit une seule notification.
- F26-T02 : la ferme A prolonge son absence jusqu'au 24/8 : les dates de la semaine ajoutée passent « absente » ; l'historique garde les deux versions.
- F26-T03 : la ferme B déclare « je ne livre jamais le lundi » : sur les quatre semaines générées, elle n'apparaît à aucune date où elle livrerait la plateforme un lundi, et reste présente aux autres.
- F26-T04 : la ferme B a une offre **validée** pour un lundi quand elle déclare son jour sans livraison : l'offre n'est pas annulée ; une demande de changement de disponibilité à zéro part à la coordination avec son impact ; tant qu'elle n'est pas validée, rien ne change à la mercuriale.
- F26-T05 : la ferme B déclare un jour sans livraison qui couvre tous ses jours de livraison : l'écran demande une confirmation.
- F26-T06 : la ferme C déclare « je n'en ai plus » pour la famille F (produits P1 et P2), motif « mauvaises conditions climatiques », jusqu'à la fin de la campagne : un aléa « moins 100 % » est créé pour chaque mois restant et chacun des deux produits ; la ferme C est grisée pour P1 et P2 ; « Reprendre ma dernière offre » ne reprend ni P1 ni P2 ; la coordination reçoit **une** notification qui donne les quantités planifiées perdues et les fermes qui ont encore P1 ou P2 de planifié.
- F26-T07 : la ferme C avait 4 colis de P1 au stock de la plateforme : ils restent vendables à la mercuriale.
- F26-T08 : la ferme C met fin à sa rupture de P2 : les aléas de P2 s'ajustent, P2 lui est de nouveau proposé à la prochaine date ouverte, la coordination est prévenue une fois.
- F26-T09 : la ferme A ne voit jamais l'absence ni la rupture de la ferme C.

## 9. Questions ouvertes
Q-021 (disponibilités dans Socleo), Q-050 (changement de disponibilité en cours de vente). Les règles marquées [S] (dont F26-R12, autres contraintes, et le seuil de quatre semaines de F26-R05) sont des propositions à valider.

## 10. Ce qui est mieux qu'aujourd'hui
La ferme dit une fois, de son téléphone, qu'elle part en vacances, qu'elle ne livre jamais le lundi ou qu'elle n'a plus de courges ; tout l'outil en tient compte ; la coordination reçoit un seul message résumé au lieu de plusieurs appels, et ne perd plus ces informations.
