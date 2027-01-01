# 6. Recopie de la mercuriale de Zandoly vers Socleo, par fichier

Version du 2/1/2027. À joindre à la conversation le jour de l'essai, puis à chaque recopie par fichier ; pas à charger dans le projet. **Tout ce fichier est [à vérifier]** tant que l'essai à blanc (partie B) n'a pas été fait. Il vient de l'aide de Socleo [doc], sauf le code des produits [vu].

## A. Ce qu'il faut savoir
- **Quantité à publier = offres des fermes (mercuriale de Zandoly) + stock du bâtiment**.
- **Le code d'un produit dans Zandoly est sa référence dans Socleo**, variantes comprises.
- L'import de produits de Socleo accepte un fichier réduit : **Référence** en première colonne, puis **Quantité disponible** (nombre entier). « Tarif fournisseur » existe aussi, on n'y touche pas.
- **Tester le fichier** donne un bilan sans rien changer. Un import en échec n'importe rien. Un import réussi ne s'annule pas.
- La quantité disponible est un **plafond de commandes** (pour la semaine, ou entre deux livraisons), pas un stock.
- **Ne jamais cocher** : « Supprimer définitivement les produits absents du fichier » (efface tous les autres produits) ni « Appliquer les règles tarifaires indiquées dans le fichier ».

## B. Essai à blanc, à faire une fois avant tout le reste, par l'employé
1. Zandoly › Mercuriale : une date de livraison (débouché : tous, sinon un fichier par débouché) › menu › Exporter › CSV. Joindre le fichier : l'assistant dit quelles colonnes il contient (code du produit ou seulement son nom ?).
2. Socleo › Produits › pastille grise (tous les produits) › **Exporter** › format Socleo. Garder ce fichier (l'état de départ) et le joindre.
3. L'assistant prépare un fichier d'**une seule ligne** : un produit, sa quantité disponible **actuelle** (on ne change rien). L'employé relit.
4. Socleo › Produits › **Importer** › le fichier › format « Socleo » › **Tester le fichier**. Aucune case cochée.
5. Coller le bilan. Attendu : 1 produit mis à jour, aucune création, aucune suppression. Sinon : arrêt, fiche de retour.
6. Lire sur la fiche de ce produit si la quantité disponible est « hebdomadaire » ou « entre 2 approvisionnements ».
7. Envoyer à François : ESSAI IMPORT — date — colonnes de l'export Zandoly — bilan (1 mis à jour / créations / suppressions) — mode de la quantité disponible — remarque.

**Ensuite seulement**, si le bilan est propre et que l'employé le décide : un vrai import (« Enregistrer ») de cette même ligne inchangée, hors période de commande, puis vérifier que ce produit et un autre au hasard n'ont pas bougé.

## C. La recopie, une fois l'essai réussi
1. Joindre : l'export de la mercuriale de Zandoly, le stock du bâtiment (Socleo › Stock › Approvisionnement, colonne « Aujourd'hui », ou « Export niveaux ») et l'export des produits de Socleo.
2. L'assistant montre un tableau : référence, produit, offres, stock, **à publier**, quantité actuelle dans Socleo, « à changer ». Il signale : produit inconnu, unité douteuse (kilos ou colis), écart fort, ligne du formulaire de secours. **L'employé valide ce tableau (« OK »).**
3. L'assistant fournit le fichier d'import : Référence ; Quantité disponible, **seulement les lignes « à changer »**, jamais une cellule vide, aucune autre colonne.
4. L'employé : Importer › **Tester le fichier** › lire le bilan avec l'assistant › si tout est conforme, Importer › **Enregistrer**. Puis vérifier deux ou trois produits dans la liste.
5. Sans import, taper à la main les seules lignes « à changer » (`3-procedures`, partie A).

L'assistant ne dit jamais « c'est publié », mais « fichier prêt, à tester par vous ». Une donnée manquante, il la demande. Ni prix ni tarif fournisseur dans le fichier, sauf décision écrite de François.
