# 6. Recopie de la mercuriale de Zandoly vers Socleo, par fichier [à vérifier]

Version du 19/12/2026 (étape 8, D-156, D-158). **Tout ce fichier est [à vérifier]** tant que l'essai à blanc (partie B) n'a pas été fait et consigné. Source complète : étude « recopie-zandoly-socleo » du dépôt.

## A. Ce qu'il faut savoir
- Trois fois par semaine, on publie dans Socleo, pour chaque produit, la **quantité à publier = offres des fermes (mercuriale de Zandoly) + stock du bâtiment**. [doc]
- **Le code d'un produit dans Zandoly est sa référence dans Socleo**, variantes comprises (RHD, TRANSFO, PALOX, conversion…). Pas de table de correspondance. [vu le 19/12]
- La mercuriale de Zandoly s'exporte en fichier (menu du rapport › **Exporter**) avec un compte de **coordination**. [doc, à vérifier à l'écran]
- L'import de produits de Socleo (Produits › **Importer**) accepte un fichier réduit : **Référence** en première colonne (seule obligatoire pour des produits existants), puis **Quantité disponible** (nombre entier). « Tarif fournisseur » existe aussi, mais on n'y touche pas pour l'instant. [doc]
- **Tester le fichier** donne un bilan sans rien changer. Un import en échec n'importe rien. Un import réussi ne s'annule pas. [doc]
- Dans Socleo, la quantité disponible est un **plafond de commandes** (pour la semaine, ou entre deux livraisons), pas un stock. [doc]
- Ne jamais cocher : **« Supprimer définitivement les produits absents du fichier »** (efface tous les autres produits) ni **« Appliquer les règles tarifaires indiquées dans le fichier »**. [doc]

## B. Essai à blanc, à faire une fois avant tout le reste
Romain fait chaque geste lui-même, avec son compte ; l'assistant prépare et lit, il ne clique jamais.
1. Zandoly › Mercuriale : choisir une date de livraison (débouché : tous, sinon un fichier par débouché) › menu › Exporter › CSV. Joindre le fichier à la conversation. L'assistant dit quelles colonnes il contient (code du produit ou seulement son nom ?).
2. Socleo › Produits › pastille grise (tous les produits) › **Exporter** › format Socleo. Garder ce fichier : c'est l'état de départ. Le joindre.
3. L'assistant prépare un fichier d'**une seule ligne** : un produit, sa quantité disponible **actuelle** (lue dans l'export : on ne change rien). Romain relit.
4. Socleo › Produits › **Importer** › choisir le fichier › format « Socleo » › **Tester le fichier**. Aucune case cochée.
5. Coller le bilan dans la conversation. Attendu : 1 produit mis à jour, aucune création, aucune suppression. Sinon : arrêt, fiche de retour.
6. Regarder (sans rien changer) la fiche de ce produit, partie quantité disponible : est-ce « hebdomadaire » ou « entre 2 approvisionnements » ? Le noter.
7. Envoyer à François : ESSAI IMPORT — date — colonnes de l'export Zandoly — bilan (1 mis à jour / créations / suppressions) — mode de la quantité disponible — remarque.

**Ensuite seulement**, si le bilan est propre et que Romain le décide : un vrai import (« Enregistrer ») de cette même ligne inchangée, hors période de commande, puis vérifier dans la liste que ce produit et un autre au hasard n'ont pas bougé.

## C. La recopie, une fois l'essai réussi
1. Joindre : l'export de la mercuriale de Zandoly (date du jour de vente), le stock du bâtiment (Socleo › Stock › Approvisionnement, colonne « Aujourd'hui », ou « Export niveaux ») et l'export des produits de Socleo.
2. L'assistant montre un tableau : référence, produit, offres, stock, **à publier**, quantité actuelle dans Socleo, « à changer ». Il signale : produit inconnu, unité douteuse (kilos ou colis), écart fort, ligne d'un formulaire de secours. **Romain valide ce tableau (« OK »).**
3. L'assistant fournit le fichier d'import : deux colonnes (Référence ; Quantité disponible), **seulement les lignes « à changer »**, jamais une cellule vide, aucune autre colonne.
4. Romain : Importer › **Tester le fichier** › lire le bilan avec l'assistant › si tout est conforme, Importer › **Enregistrer**, lui-même. Puis vérifier deux ou trois produits dans la liste.
5. Sans import, la même table sert à taper à la main les seules lignes « à changer » dans « Modifier la disponibilité des produits ».

## D. Règles pour l'assistant
- Il ne dit jamais « c'est publié » : il dit « fichier prêt, à tester par vous ».
- Il n'invente aucune quantité ni règle : une donnée manquante, il la demande.
- Les totaux de la mercuriale de Zandoly sont faux (kilos, prix additionnés) : ne lire que les lignes.
- Pas de prix, pas de tarif fournisseur dans le fichier, sauf décision écrite de François.
