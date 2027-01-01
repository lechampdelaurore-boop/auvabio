# F08 — Commandes récurrentes et duplication

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

> **Périmètre (D-077, 7/12/2026)** : suit les commandes des clients (F07), donc côté outil de vente (Socleo aujourd'hui, OTF demain), pas dans Le Cageot.

## 1. Objectif
Éviter de ressaisir les commandes qui reviennent (restauration collective, magasins réguliers) : commande type par client, duplication d'une commande sur une ou plusieurs dates, et découpage d'une ligne quand c'est nécessaire.

## 2. Utilisateurs
Coordination et commercial ; clients (leur commande type, si la boutique le permet).

## 3. Ce qui se fait aujourd'hui
- Socleo : action « Dupliquer la commande » : date précise ou récurrence (toutes les N semaines, M fois), tarif du jour ou tarif d'origine, quantités commandées ou livrées, cible : même client, autre client ou tout un groupe [D] ; utilisée aussi pour **découper une ligne** entre deux fermes (même date, tarif d'origine) [C] vidéo (Répartition du soir, étape 8).
- Côté client : commande type, copier la commande, dupliquer sur une date ou un intervalle [C] vue « Mon compte ».
- OTF : duplication de commandes non trouvée [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F08-R01 | **Commande type** par client et par jour de livraison : liste de produits et quantités habituelles, proposée à la saisie (F07) | [D] commande type de Socleo |
| F08-R02 | **Récurrence** : une commande type peut générer automatiquement une commande à chaque date de vente choisie (toutes les semaines, toutes les deux semaines…), jusqu'à une date de fin | [D] duplication récurrente de Socleo ; [S] |
| F08-R03 | Une commande générée est un **brouillon à confirmer** par le client ou par la coordination, sauf accord écrit du client pour la confirmation automatique | [S] ; Q-020 |
| F08-R04 | Le prix d'une commande dupliquée est toujours celui **de la mercuriale de la nouvelle date** ; le prix d'origine ne se garde que pour un découpage de ligne le même jour | [D] choix « tarif du jour / tarif d'origine » ; [S] pour la règle |
| F08-R05 | Si un produit de la commande type n'est pas dans la mercuriale de la date : la ligne est marquée « non disponible » et proposée en remplacement (même produit planifiable, autre conditionnement) sans être ajoutée d'office | [S] |
| F08-R06 | Le découpage d'une ligne entre deux fermes ne passe **pas** par une duplication de commande : il se fait dans la répartition (F09) par plusieurs attributions sur la même ligne | [C] défaut (découpage par duplication) ; [S] |
| F08-R07 | Duplication vers un autre client ou un groupe : réservée à la coordination, avec aperçu de toutes les commandes créées avant validation | [D] ; [S] |
| F08-R08 | Jamais de mise à jour forcée de commandes existantes par une duplication (« Forcer la mise à jour des livraisons existantes » écrase dans Socleo) | [D] constat de relevé |

## 5. Données
*Commande*, *Ligne de commande* ; commande type et règle de récurrence (rattachées au *Client*).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Commande type** (fiche client) : produits et quantités par jour de livraison ; récurrence ; date de fin.
2. **Dupliquer** : depuis une commande ; choix des dates ; aperçu de ce qui sera créé ; validation.
3. **Commandes récurrentes à confirmer** : liste des brouillons générés pour les prochaines dates.

## 7. Cas d'erreur et garde-fous
- Commande déjà existante pour ce client et cette date : la duplication ne crée rien et le signale.
- Date de vente fermée ou passée : refus.
- Récurrence sans date de fin : demandée (12 semaines par défaut) [S].

## 8. Critères de recette (données fictives)
- F08-T01 : le client C a une commande type du mardi (4 colis de P, 2 de Q) avec récurrence hebdomadaire : quatre brouillons apparaissent pour les quatre prochains mardis ouverts.
- F08-T02 : Q n'est pas dans la mercuriale du deuxième mardi : la ligne est marquée « non disponible », rien n'est ajouté d'office.
- F08-T03 : duplication d'une commande sur une date où le client a déjà commandé : rien n'est créé, message.
- F08-T04 : le prix d'une commande dupliquée est celui de la mercuriale de la nouvelle date.

## 9. Questions ouvertes
Q-020 (clients à commande type, confirmation automatique).

## 10. Ce qui est mieux qu'aujourd'hui
Les commandes régulières sont préparées d'avance et confirmées en un clic ; plus de duplication de commande pour découper une ligne ; aucun écrasement par une duplication.
