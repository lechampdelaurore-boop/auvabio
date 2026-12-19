# Recopie de la mercuriale de Zandoly vers Socleo : étude de faisabilité (étape 8)

Statut : étude du 19/12/2026, complétée le même jour après lecture de l'aide intégrée et de la liste des produits de Socleo (D-158), **sans code**, faite en lecture seule (Opus 5.5 · Élevé, réglage de la roadmap). Rien n'a été saisi, importé ni demandé dans Zandoly ou dans Socleo. Les chiffres réels (nombre de produits, références, correspondances) sont dans l'espace privé du projet, jamais ici.

## 0. L'essentiel
- **On peut supprimer la partie la plus lente de la recopie sans aucun développement et sans rien relier** : la mercuriale de Zandoly s'exporte en tableur, et un classeur préparé une fois pour toutes fait la somme « offres + stock » produit par produit. Il reste à taper dans Socleo les seules lignes qui ont changé (niveau 1).
- **On peut probablement supprimer aussi la saisie** par l'import de produits de Socleo, avec un fichier réduit à trois colonnes, que Socleo vérifie d'abord sans rien changer (« Tester le fichier »). Ce niveau 2 demande un essai à blanc avec l'employé de la coordination avant tout vrai import.
- **L'API de Socleo sait le faire, mais elle reste écartée** : elle demande un contact avec Socleo, une clé, un petit programme hébergé et entretenu, pour un outil que l'association quittera (D-092, D-093, D-151).
- **Pas de table de correspondance à construire** : vérifié le 19/12/2026, chaque produit actif de Zandoly existe dans Socleo sous **la même référence** que son code dans Zandoly (y compris les variantes RHD, TRANSFO, PALOX, conversion). Le classeur relie donc les deux par le code, sans table à tenir. Seule condition : que l'export de la mercuriale donne le code du produit, ou un nom sans doublon (à voir à l'écran).
- **L'import de produits de Socleo convient à la recopie** (aide intégrée, lue le 19/12/2026) : pour des produits déjà existants, seule la colonne « Référence » est obligatoire ; on peut n'envoyer que « Quantité disponible » et « Tarif fournisseur ». Un import en échec n'importe rien. Le compte qui importe doit avoir le bouton « Importer » (celui de la coordination).

## 1. Ce qu'il faut recopier
D'après la procédure [mise-a-jour-de-la-mercuriale.md](../procedures/mise-a-jour-de-la-mercuriale.md) (à vérifier) et le tableau des tâches (T-10) :
- **Quand** : trois fois par semaine (lundi, mardi, mercredi d'après les mesures), pour la date de livraison suivante ; environ une heure par jour.
- **Source** : la mercuriale de Zandoly, par date de livraison, famille et débouché : produit, prix, quantité offerte par les fermes.
- **Calcul fait à la main aujourd'hui** : quantité à publier = offres des fermes + stock du bâtiment lu dans Socleo (Stock › Approvisionnement, colonne « Aujourd'hui »).
- **Destination** : Socleo › Produits › action « Modifier la disponibilité des produits » : pour chaque produit, la **nouvelle quantité disponible** et, si besoin, le **tarif fournisseur** ; puis « Appliquer » ou « Valider » (différence non établie).
- **Erreurs connues** : faute de frappe (« 28 » saisi « 8 ») ; mauvaise variante de produit (RHD, TRANSFO, PALOX, calibres, bottes) : un même nom a parfois plusieurs fiches ; le classeur les sépare par leur référence.

## 2. Ce qui est établi, avec sa source
| Fait | Source, date de lecture | Degré |
|---|---|---|
| La mercuriale de Zandoly est un rapport de type « Script Report » du logiciel libre sur lequel Zandoly repose (Dokos, fondé sur Frappe), rattaché aux offres | configuration de Zandoly, copie de la base reçue le 6/12/2026, lue le 19/12/2026 | établi |
| Le rôle « coordinateur » de Zandoly a le droit d'**exporter** les offres ; le rôle « producteur » ne l'a pas. Dans ce logiciel, ce droit fait apparaître « Exporter » (CSV ou Excel) dans le menu des rapports rattachés aux offres, dont la mercuriale | même copie, droits sur le type « Offre » ; fonctionnement connu de Frappe | établi par la configuration ; **à voir une fois à l'écran** avec le compte de la coordination |
| Zandoly répond aussi à des lectures automatiques (interface de programmation de Frappe) depuis une session ouverte : c'est ainsi que l'extraction du 3/12/2026 a été faite | extraction du 3/12/2026 | établi ; inutile ici (l'export du rapport suffit) |
| Chaque ligne d'offre porte le code du produit Zandoly, sa quantité, son débouché et son prix | extraction du 3/12/2026 | établi |
| **Le code d'un produit dans Zandoly est sa référence dans Socleo** : tous les produits actifs de Zandoly se retrouvent dans Socleo sous la même référence ; Socleo a en plus quelques références propres (emballages, consignes, quelques produits) | liste des produits de Socleo (disponibles et non disponibles) lue le 19/12/2026, comparée à l'extraction de Zandoly du 3/12/2026 ; détail hors dépôt | établi (lu) ; le champ « ancien code » de Zandoly, d'abord soupçonné, n'est pas la clé |
| Socleo exporte les quantités saisies par chaque fournisseur (« Exporter » dans la fenêtre des disponibilités : référence, désignation, une colonne par fournisseur) | aide publique de Socleo, « Exporter les quantités disponibles des fournisseurs », lue le 19/12/2026 | établi (documentation) |
| Socleo exporte les niveaux de stock (Stock › « Export niveaux ») | aide de Socleo lue le 14/11/2026 | établi (documentation) |
| L'import de produits de Socleo met à jour les produits existants (référence en première colonne) ; « Tester le fichier » donne un bilan sans rien modifier ; une option, à ne jamais cocher, supprime les produits absents du fichier ; une autre option recalcule les prix de vente par les règles tarifaires | aide de Socleo lue le 14/11/2026, relue dans l'aide intégrée le 19/12/2026 | établi (documentation) |
| Pour un fichier qui ne contient que des références existantes, **seule la colonne « Référence » est obligatoire** (en premier) ; les autres sont facultatives ; « Quantité » et « Unité de prix » vont ensemble. Colonnes utiles : « Quantité disponible » (nombre entier d'unités), « Tarif fournisseur » (format 10,10 ; hors taxe sur un site de vente aux professionnels ; c'est le tarif de la fiche produit), « Produit disponible en ligne » (0 ou 1) | aide intégrée « Remplir le fichier d'import des produits », lue le 19/12/2026 | établi (documentation) |
| Un import en échec n'importe **aucun** produit ; le bilan dit pourquoi | aide intégrée « Exporter et importer les produits », lue le 19/12/2026 | établi (documentation) |
| La quantité disponible est un **plafond de commandes**, pas un stock : elle ne baisse pas à chaque vente ; elle vaut soit pour la semaine (du lundi au dimanche, remise chaque dimanche soir), soit entre deux livraisons du fournisseur ; le comportement quand elle est atteinte se règle (bloquer, ou laisser commander en prévenant) | aide intégrée « Quantité disponible - Produit en rupture », lue le 19/12/2026 | établi (documentation) ; **mode utilisé chez nous à voir** sur une fiche produit |
| Le tarif fournisseur se change aussi en masse (action « Modifier les tarifs fournisseur » dans Produits) | aide intégrée « Gérer les tarifs fournisseur », lue le 19/12/2026 | établi (documentation) |
| Dans l'import de produits, **une colonne absente ne change rien ; une colonne présente mais vide efface** la valeur (règle écrite pour la colonne « Références externes ») | aide publique de Socleo, « Import des références externes », lue le 19/12/2026 | établi pour cette colonne ; **à confirmer** pour la quantité disponible et le tarif fournisseur |
| L'API « Circuit ouvert » 2.4.0 de Socleo met à jour un produit existant avec seulement les champs fournis (`SET_PRODUITS` : `quantite` = quantité disponible, `prixAchat` = tarif fournisseur, `disponible`) ; les champs vides sont ignorés | manuel technique Circuit ouvert 2.4.0, lu le 19/12/2026 | établi (documentation) |
| Le « Calcul automatique » de Socleo recalcule les quantités en retirant les commandes d'une période (semaine passée, en cours) ; le résultat est pré-rempli et doit être validé | aide publique de Socleo, « Calcul de la quantité disponible des produits », lue le 19/12/2026 | établi (documentation) |

L'aide complète n'est plus publique : elle a été lue dans l'interface, avec un compte de l'association que François a ouvert lui-même, en lecture seule. Ce compte n'a pas le bouton « Importer » : l'essai à blanc se fera avec le compte de la coordination.

## 3. Les voies possibles
| Voie | Ce que fait l'employé de la coordination | Gain | Coût, risque | Verdict |
|---|---|---|---|---|
| **0. Aujourd'hui** | lit Zandoly et Socleo, additionne à la main, tape chaque produit | — | environ 1 h trois fois par semaine ; fautes de frappe et de variante | à remplacer |
| **1. Classeur « tableau prêt à saisir »** | exporte la mercuriale de Zandoly et les niveaux de stock de Socleo, les colle dans le classeur, tape dans Socleo les lignes marquées « à changer » | plus de lecture croisée ni de somme ; variantes séparées par leur référence, identique dans les deux outils ; seulement les lignes changées | la saisie reste ; deux exports à faire | **recommandée tout de suite** |
| **2. Classeur + fichier d'import** | même chose, puis « Tester le fichier », lecture du bilan, import | plus de saisie : deux exports, un collage, un import | une erreur du fichier touche tous les produits d'un coup ; options dangereuses à ne pas cocher ; pas d'annulation d'un import | **recommandée après un essai à blanc réussi** |
| 3. Pré-remplissage par l'assistant dans le navigateur (D-114) | valide le tableau de l'assistant, relit, enregistre | même gain que le niveau 1 | consomme beaucoup du forfait à 20 € ; plus fragile qu'un classeur | à garder pour ce que le classeur ne fait pas ; le classeur le rend moins utile |
| 4. API « Circuit ouvert » de Socleo | confirme un envoi préparé | presque tout automatique | contact avec Socleo, clé à garder, programme à héberger et à entretenir, API en maintenance seule ; contraire à D-092 et D-093 | **écartée**, sauf décision contraire de François |
| 5. Faire saisir les fermes directement dans Socleo (« disponibilités par fournisseur ») | rien à recopier | supprime la recopie | change les habitudes d'une trentaine de fermes pour un outil qu'on quittera ; contraire à la réponse de François à Q-021 (5/12/2026) | **écartée** |

Pourquoi les voies 1 et 2 malgré la bascule unique (D-151) : Zandoly et Socleo restent en service pour une durée inconnue ; le classeur ne coûte qu'une préparation, ne touche à rien, ne demande ni abonnement ni contact extérieur, et se jette le jour de la bascule.

## 4. Le classeur (niveau 1, puis niveau 2)
Un fichier tableur, gardé hors du dépôt (il contiendra des données réelles une fois rempli), avec quatre onglets :
1. **Mercuriale** : on colle l'export de la mercuriale de Zandoly (date, débouché, famille au choix ; toutes familles d'un coup si possible).
2. **Stock** : on colle l'export « Export niveaux » de Socleo.
3. **Produits** : la liste des produits de Zandoly (code, nom, conditionnement, kg par colis), qui sert seulement si l'export de la mercuriale donne le nom au lieu du code ; le code de Zandoly **est** la référence de Socleo.
4. **À saisir** : référence Socleo, désignation, offres, stock, **quantité à publier**, quantité affichée aujourd'hui dans Socleo (si on colle aussi l'export des disponibilités), et une marque « à changer » ; rangé dans l'ordre de l'écran de Socleo. Signale en rouge : produit inconnu, nom en double, écart fort avec la dernière fois.
Pour le niveau 2, un cinquième onglet **Import** ne garde que trois colonnes (référence, quantité disponible, et le tarif fournisseur seulement si on décide de l'importer) et seulement les lignes « à changer », jamais une cellule vide.

**Piège déjà relevé** (carte de Zandoly, 30/11/2026) : dans la mercuriale, la colonne « Total » est en kilos ou en unités (colis × contenance), pas en euros, et sa ligne de total additionne des prix unitaires ; le classeur ne lit que les lignes et la quantité, jamais les totaux.

**Règle de calcul** : quantité à publier = offres de la date de livraison (en colis, unité de Socleo à confirmer) + stock du bâtiment. Les deux règles d'aujourd'hui sont reprises telles quelles ; rien n'est inventé. Comme la quantité disponible de Socleo est un plafond de commandes sur une période (semaine ou entre deux livraisons), l'essai à blanc vérifie que cette règle donne bien ce que la coordination publie aujourd'hui avant qu'on s'y fie. Si l'unité diffère (kilo dans Zandoly, colis dans Socleo), le facteur de conversion de la fiche Zandoly (kg par colis) est utilisé et signalé.

## 5. Essai à blanc du niveau 2 (avant tout vrai import)
Fait par l'employé de la coordination, ou par François, connecté lui-même ; Claude peut préparer le fichier et lire le bilan, jamais cliquer sur un bouton d'import (règle 5 du projet).
1. Exporter les produits de Socleo (pour garder une copie de l'état de départ).
2. Préparer un fichier d'une seule ligne : un produit, sa quantité inchangée.
3. Socleo › Produits › Importer › **« Tester le fichier »** seulement ; ne cocher **aucune** option (surtout pas « Supprimer définitivement les produits absents du fichier »).
4. Lire le bilan : la ligne est-elle reconnue comme une mise à jour ? quelles colonnes sont prises ? aucune suppression annoncée ?
5. Si le bilan est propre, un vrai import d'une ligne en dehors d'une période de commande, puis vérifier la fiche du produit et un autre produit au hasard (rien d'autre n'a bougé).
6. Ensuite seulement : une famille, puis tout.
Le résultat se consigne au dépôt (sans donnée réelle) ; la procédure de la mercuriale et le kit de l'employé de la coordination sont alors mis à jour.

## 6. Ce qui reste ouvert
- Voir à l'écran, avec le compte de la coordination, le bouton « Exporter » du rapport « Mercuriale » de Zandoly et les colonnes du fichier obtenu (code ou nom du produit).
- Voir sur une fiche produit de Socleo le mode de la quantité disponible (semaine ou entre deux livraisons) ; il dit si la quantité tapée trois fois par semaine est un plafond pour la semaine entière ou pour la prochaine livraison (Q-053).
- L'essai à blanc du § 5, avec le compte de la coordination.
- Le prix : la recopie du tarif fournisseur n'est pas dans le pré-remplissage à l'essai (D-114, quantités seulement). Le classeur le montre ; l'importer ou non se décidera après l'essai.
