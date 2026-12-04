# Exigences de François issues de l'essai de la maquette (4/12/2026)

Statut : **exigences données par François en essayant la maquette du nouveau Zandoly** ; à intégrer aux fiches concernées au fil des lots de code. Aucune donnée réelle. Le journal d'origine est tenu hors dépôt (la maquette aussi) ; ce fichier en est la trace au dépôt. Les écarts avec les fiches F01 à F25 sont signalés ci-dessous : **en cas de contradiction, ces exigences l'emportent**, jusqu'à mise à jour des fiches.

Écarts principaux avec les fiches :
- **Prix (E-04)** : jamais modifiable par la ferme ; décidé en commun par un groupe prix, affiché à la ferme pour information. Répond à Q-004 (F05, F06, F19).
- **Planification (E-08 à E-17)** : la ferme ne modifie jamais sa planification ; planification collective par lots, une fois par an, fixés par le conseil d'administration, répartis en réunion plénière sans règle automatique ; requête d'aléa en pourcentage. Remplace la saisie libre de F04-R03 et F04-R10 ; F04-R11 : aucun calcul d'attribution.
- **Caisses (E-05, E-06)** : type de caisse PB, PH, GB, GH fixé par conditionnement selon la norme de l'association (docs/referentiels/agreage-caisses.md). Répond au sens des codes de Q-014.
- **Règle des 15 jours / 7 jours (E-20)** : rien ne l'applique ni ne l'affiche tant que François ne l'a pas confirmée (Q-011 reste ouverte ; F12-R06, F12-T03).
- **Commandes de stock (E-18, E-19)** : bloc distinct dans « Mes commandes » de la ferme, avec réponse « Je livrerai » ou « Je ne peux pas » et rappel des horaires (14 h à 17 h, lundi ou jeudi, plateforme principale, à confirmer ; seule source : le pense-bête V3).

## Série 1 et série 2
 (close le 4/12, 23 h)

| N° | Exigence (paroles de François, reformulées) | Fiches touchées | État dans la maquette |
|---|---|---|---|
| E-01 | Charte graphique d'OTF et du module d'irrigation appliquée à l'outil | cadre commun (ergonomie) | fait (v2) |
| E-02 | Pas d'onglet « Remarques » dans la maquette : les testeurs font leurs retours directement à François | — (maquette seulement) | fait (v4) |
| E-03 | Appareils par rôle : coordination = ordinateur ; bâtiment = téléphone ; ferme = téléphone **ou** ordinateur, les deux affichages sont obligatoires | F02, cadre commun | fait (v5) |
| E-04 | Le prix n'est **jamais** modifiable par la ferme. Il est décidé en commun par un groupe prix dédié, saisi dans l'outil, et affiché à la ferme **pour information**, avec le libellé « Prix de vente client HT, commission incluse ». Répond à Q-004. | F05, F06, F01 (prix), F19 | fait (v6) : écran coordination « Prix » ; plus d'alerte ni de correction de prix côté ferme |
| E-05 | Chaque colis indique son **type de caisse** : PB (petite basse), PH (petite haute), GB (grande basse), GH (grande haute). Répond au sens des codes de Q-014. | F01, F05, F18, F16 | fait (v7) : type affiché partout, totaux par type dans l'offre, les offres reçues et les commandes |
| E-06 | Le type de caisse est **fixé par conditionnement**, selon une norme de l'association (ex. : carottes toujours en PH). La norme est relevée des fiches d'agréage magasins par le fil « Relever le type de caisse de chaque produit » (fichier privé). | F01-R13, F18 | fait (v9) : norme appliquée ; « caisse à préciser » quand la fiche manque ou que le colisage diffère |
| E-07 | La maquette utilise la vraie liste des produits actifs (nom, famille, conditionnement ; prix fictifs) | — (maquette) ; F23 pour la reprise | fait (v8) |
| E-08 | Planification en cours : **jamais modifiée par le producteur**. La ferme la consulte à tout moment, ainsi que la planification à venir si elle est établie, en lecture seule. | F04 (remplace l'écran « Ma planification » en saisie libre, F04-R03, F04-R10) | fait (v10) : onglets « En cours » et « À venir » |
| E-09 | **Planification collective par lots**, une fois par an (en général en septembre). La coordination publie, par produit et par mois, l'estimation des colis vendables. Le **conseil d'administration fixe des lots** : quantité par mois et période imposées (ex. : un lot de mâche = 50 colis par mois d'octobre à janvier). | F04 (refonte), cadre commun (rôles) | fait (v10) : écran « Planification collective », côté coordination |
| E-10 | Pendant la période de planification collective seulement, chaque producteur **se positionne** sur des lots par une **requête**, prise en compte par la coordination, **sans aucune double saisie** : la part attribuée devient directement la planification de la ferme. | F04, F25 (API), D-020/D-022 (requêtes) | fait (v10) : « Lot entier » ou « Demi-lot » côté ferme ; réponse automatique aux demandes |
| E-11 | Trop ou pas assez de production : tranché en **réunion plénière**. **Aucune règle automatique** côté logiciel. | F04-R11, Q-006 (pour la planification) | fait : aucun calcul d'attribution |
| E-12 | Compromis fréquents en réunion : il faut pouvoir **partager un lot** (ex. demi-lot par ferme), et le modifier **facilement et vite, en direct** pendant la réunion. | F04 | fait (v10) : tableau lots × fermes, parts ¼, ½, ¾, 1, enregistrées tout de suite, « Annuler » possible, grand affichage pour projeter |
| E-13 | Les **lots eux-mêmes** se modifient librement et facilement pendant la réunion (quantité, période, débouché, dupliquer, supprimer). | F04 | fait (v10) |
| E-14 | Dans la maquette : une ligne « Planification » sous Accueil / Ferme / Coordination / Bâtiment, avec deux onglets, côté ferme et côté coordination. | — (maquette) | fait (v10) |
| E-15 | **Requête d'aléa de planification**, comme pour les changements d'offre : la ferme signale qu'elle aura plus ou moins que planifié (quantité facultative, mois), avec un **motif au choix** (aléa de production, problème climatique, erreur de commande de plants, maladie ou ravageurs, autre) et un commentaire, **pour informer** la coordination sans téléphoner. La planification ne change pas d'elle-même. | F04, F05 (requêtes), F25 | fait (v10) : bouton « Signaler un aléa » ; carte « Pris en compte » dans « À contrôler » |

## Série 2 (en cours le 4/12)

| N° | Exigence | Fiches touchées | État dans la maquette |
|---|---|---|---|
| E-16 | Aléa de planification (précise E-15) : l'ampleur se donne **en pourcentage** (c'est une estimation ; en colis, c'est trop difficile à estimer). Motifs plus clairs, et seulement : **mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre** (« aléa de production » supprimé, trop général). | F04 | fait (v11) : boutons ±10, 25, 50, 75, 100 % ou saisie libre |
| E-17 | Dans la planification, la liste des produits est **repliée par défaut**, avec une petite flèche pour déplier, pour s'y retrouver quand beaucoup de choses sont planifiées. | F04 (écrans), cadre commun (ergonomie) | fait (v12) : côté ferme, planification et planification collective ; « Tout déplier / Tout replier » |
| E-18 | Les **commandes de stock** (lundi et jeudi matin, en période de stock, F12-R08) apparaissent dans « Mes commandes » de la ferme, **bien distinctes** des commandes clients, car certains producteurs ne les prennent pas en compte. | F12, F10 (bons de commande), F05 | fait (v13) : bloc à part en haut, autre couleur, étiquette « Commande de stock » ; la ferme répond « Je livrerai » ou « Je ne peux pas » (motif) ; rappel sur l'accueil de la ferme ; côté coordination, suivi des réponses par ferme |
| E-19 | Un **rappel des horaires de livraison du stock** figure sur la commande de stock. | F12, F10 | fait (v13). Horaires retenus par François pour l’instant (lundi ou jeudi, 14 h-17 h, plateforme principale), modifiables plus tard. Source : seul le pense-bête V3 en parle (stock courte durée : livraison le lundi ou le jeudi ; plateforme principale ouverte de 14 h à 17 h ces jours-là) ; aucun horaire propre aux commandes de stock de l'association trouvé |
| E-20 | **Règle des 15 jours / 7 jours** (stock de courte durée, pense-bête V3) : François ne sait pas si elle est toujours en vigueur ; dans le doute, **rien ne l'applique ni ne l'affiche**. Q-011 reste ouverte. | F12 (F12-R06, F12-T03), F11 | fait (v14) : encart côté ferme et étiquette « à la charge de l'association » côté coordination supprimés ; l'âge des lots et « vendre en premier » restent |


Questions encore ouvertes dans la maquette (non tranchées) : parts autres que lot entier ou demi-lot côté ferme ; lots par débouché ou communs ; planifier en colis, en kg ou les deux ; un prix par débouché ou un seul ; qui saisit les prix.

Le « changement de disponibilité » vient de D-022 (29/11).
