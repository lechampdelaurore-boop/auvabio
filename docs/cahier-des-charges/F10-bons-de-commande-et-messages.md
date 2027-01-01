# F10 — Bons de commande aux fermes et messages aux clients

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

> **Périmètre (D-077, 7/12/2026)** : les bons de commande aux fermes et les messages d'aléa aux clients découlent de la répartition, donc côté outil de vente (Socleo aujourd'hui, OTF demain), pas dans Le Cageot. Le Cageot pourra montrer à chaque ferme ce que l'outil de vente lui a attribué, si OTF le lui transmet (à voir avec OTF, F21). Cette fiche reste au cahier des charges comme exigences de l'association pour la partie OTF.

## 1. Objectif
Envoyer à chaque ferme, à l'heure prévue, un **bon de commande clair** (quoi, combien, quel étiquetage, où et quand livrer), et prévenir les clients d'un manque ou d'un changement, avec des modèles de message et une trace de tout ce qui est parti.

## 2. Utilisateurs
Coordination et production (envoient) ; fermes (reçoivent, accusent lecture) ; commercial (prévenu, prévient certains clients) ; clients (reçoivent).

## 3. Ce qui se fait aujourd'hui
- Socleo : bouton enveloppe, sujet et texte préremplis, case « transmettre uniquement les nouveautés » (décochée en règle générale : le bon complet écrase le précédent ; cochée après un envoi séparé) ; bon de commande fournisseur généré à l'envoi ; pastilles « non notifiée / modifiée depuis la notification » [C] vidéos ; [D].
- Heures d'envoi : lundi 8 h (Puy-de-Dôme 1), mardi 13 h-13 h 30 (Allier), mercredi 17 h-17 h 30 (Puy-de-Dôme 2) [C] pense-bête ; Q-001.
- Précommande vers midi pour les commandes qui ne bougeront plus [C].
- Messages aux clients : modèles « aléa » et « mise à jour suite à la mercuriale » [C] ; Socleo **ne conserve pas** les courriels envoyés, d'où la consigne de se mettre en copie [D].
- Pense-bête : l'étiquetage doit correspondre **exactement** au bon de commande ; une pile = un produit [C].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F10-R01 | Un bon de commande par ferme, par date et par lieu de livraison (plateforme principale, plateforme secondaire, point de rendez-vous) ; il liste produit, conditionnement, nombre de colis, poids, étiquetage attendu, client final si l'étiquette doit le porter, heure et lieu de livraison | [C] pense-bête ; [S] pour le contenu ; Q-033 |
| F10-R02 | Le bon a des **versions** : chaque nouvel envoi remplace le précédent et montre clairement ce qui a changé (ajouté, retiré, quantité changée), en tête du message | [C] « le bon complet écrase le précédent » ; [S] pour l'affichage des changements |
| F10-R03 | Le choix « bon complet » ou « nouveautés seulement » disparaît : on envoie toujours le bon complet **avec** les changements en tête ; la ferme ne prépare jamais deux fois | [C] ; [S] |
| F10-R04 | **Précommande** : la coordination peut valider et envoyer le bon d'une ferme avant la répartition finale, pour les lignes qui ne bougeront plus (par exemple la restauration collective) | [C] |
| F10-R05 | Aucun bon n'est envoyé à une ferme dont les lignes sont toutes servies par le stock | [C] |
| F10-R06 | Envoi programmé à l'heure du calendrier (F03) après validation humaine de la répartition ; si la répartition n'est pas validée à l'heure, alerte à la coordination, **pas d'envoi automatique** | [S] |
| F10-R07 | Canal : courriel, et un message court (SMS ou autre) qui renvoie au bon dans l'espace adhérent ; la ferme **accuse lecture** d'un clic ; sans accusé 2 h avant la livraison, alerte à la coordination | [S] ; Q-027 |
| F10-R08 | **Messages aux clients** : modèles « manque » (aléa), « mise à jour de la mercuriale », « changement de date », « retard de livraison » ; on fait d'abord toute la liste, puis on envoie d'un coup après relecture | [C] « faire d'abord toute la liste » ; [S] pour les modèles nouveaux |
| F10-R09 | Un message de manque ne nomme jamais la ferme | [C] |
| F10-R10 | Clients sous appel d'offres : le message n'est pas envoyé par la coordination ; il est préparé et transmis au commercial | [C] |
| F10-R11 | Tout message envoyé est **conservé** (destinataire, texte, heure, état) et consultable depuis la commande ou le bon | [C] constat de relevé ; principe P12 |
| F10-R12 | Les adresses et numéros des destinataires sont lus dans OTF (clients) ou dans la fiche ferme ; jamais saisis ni vus par Claude | règle 5 du projet |

## 5. Données
Crée : *Bon de commande ferme* (versions), *Message*. Lit : *Attribution*, *Date de vente*, *Ferme*, *Client*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Bons de commande du jour** : une ligne par ferme : état (prêt, envoyé, lu, modifié depuis l'envoi), heure prévue ; bouton « Envoyer » ou « Envoyer les prêts ».
2. **Aperçu d'un bon** : tel que la ferme le verra, avec les changements en tête.
3. **Messages à préparer** : liste des clients touchés (manques, changements), modèle proposé, texte modifiable ; « Tout envoyer ».
4. Côté ferme : « Mes bons de commande », bouton « J'ai lu », impression.

## 7. Cas d'erreur et garde-fous
- Bon modifié après envoi : pastille « modifié depuis l'envoi » et rappel avant l'heure de livraison.
- Ferme sans accusé de lecture : alerte.
- Envoi en échec (adresse invalide, panne) : alerte et nouvel essai ; le bon reste lisible dans l'espace adhérent et dans le plan papier (E2.2).
- Message à un client sans adresse : signalé, à transmettre par le commercial.

## 8. Critères de recette (données fictives)
- F10-T01 : la ferme A reçoit un bon (P : 10 colis, livraison lundi 14 h-17 h, plateforme principale) ; une ligne change (10 → 12) ; le second envoi affiche « P : 10 → 12 » en tête.
- F10-T02 : la ferme B n'a que des lignes servies par le stock : aucun bon n'est préparé pour elle.
- F10-T03 : la ferme A n'a pas accusé lecture 2 h avant la livraison : alerte.
- F10-T04 : trois clients ont un manque : trois messages préparés avec le modèle « manque », aucun nom de ferme ; un client sous appel d'offres est transmis au commercial.
- F10-T05 : chaque message envoyé est retrouvé depuis la commande du client.

## 9. Questions ouvertes
Q-001 (heures d'envoi), Q-027 (canal, lecture dans l'outil), Q-028 (qui prévient les clients), Q-033 (contenu des documents).

## 10. Ce qui est mieux qu'aujourd'hui
Plus de case « nouveautés seulement » piégeuse ; changements visibles en tête ; accusé de lecture ; messages conservés ; aucune ferme oubliée.
