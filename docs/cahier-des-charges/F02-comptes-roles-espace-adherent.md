# F02 — Comptes, rôles, droits et espace adhérent

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2. Exigences de sécurité : fiche principale, section 1 (E3, E5), qui s'applique en entier.

## 1. Objectif
Donner à chacun l'accès dont il a besoin, et pas plus, et offrir à chaque ferme un **espace adhérent** unique où elle trouve tout ce qu'elle cherche aujourd'hui sur plusieurs sites : offres, planification, bons de commande, statistiques de vente, relevés, documents de l'association.

## 2. Utilisateurs
Tous. Administration technique et bureau pour la gestion des comptes.

## 3. Ce qui se fait aujourd'hui
- Zandoly : un compte par ferme ; la ferme saisit ses offres et sa planification ; un administrateur valide [C] carte Zandoly.
- Socleo : coordinateurs (droits complets ou rôles par périmètre de groupe), droits « chargement » et « livraison » pour des externes, droit fournisseur « gestion des disponibilités » ; un coordinateur ajouté reçoit les mêmes droits que celui qui l'ajoute [D] ; compte de consultation sans droits de modification et compte « accès comptabilité » [C].
- Pense-bête : la ferme a besoin de quatre « sites » : remplir ses offres et consulter sa planification et le comparatif planification / ventes ; consulter ses bons de commande, ses statistiques de vente, télécharger ses factures ; accéder aux documents de l'association (contrats, étiquettes, fiches d'agréage, fiches techniques) ; payer son adhésion et les commandes groupées [C].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F02-R01 | Droits par rôle, vérifiés côté serveur (E3.2). Matrice de départ au § 4.1 | fiche principale E3.2 ; [S] pour la matrice |
| F02-R02 | Un utilisateur de ferme ne voit **que les données de sa ferme** : ses offres, sa planification, ses attributions, ses bons de commande, ses relevés, ses lots, ses caisses | E3.2 |
| F02-R03 | Ce qu'une ferme voit des autres fermes (mercuriale complète ? prix des autres ? planification totale du produit ?) est **décidé par le bureau** | Q-034 |
| F02-R04 | **Abandonnée (D-231)** : la connexion est celle d'OTF. Ancienne règle : double authentification pour tous ; clé physique pour le bureau et l'administration technique (E3.1, E6.3) | fiche principale |
| F02-R05 | Une ferme peut avoir plusieurs utilisateurs ; chacun a son propre compte (pas de compte partagé) | [S] |
| F02-R06 | Ajouter un droit ne donne jamais plus que les droits de celui qui l'ajoute **et** passe par le rôle (pas de droits « à la carte » invisibles) | [D] constat de relevé ; [S] |
| F02-R07 | Le livreur extérieur reçoit un accès limité à **une date et une tournée**, qui expire seul le lendemain | [S] ; [D] droits chargement et livraison |
| F02-R08 | Départ d'une personne : retrait immédiat de ses accès, liste de contrôle (E3.7) | fiche principale |
| F02-R09 | L'espace adhérent rassemble au même endroit les quatre besoins du pense-bête | [C] pense-bête |
| F02-R10 | Les documents de l'association (contrats, étiquettes, fiches d'agréage, fiches techniques) sont rangés par thème, datés, avec la version en vigueur en premier | [S] |
| F02-R11 | Le paiement de l'adhésion se fait dans OTF (facture d'adhésion) ou par retenue sur le relevé de la ferme (F20) | [D] adhésion de Socleo déduite du virement ; Q-026 |
| F02-R12 | **Espace de la ferme sur téléphone** (ambition prioritaire AMB-05) : tout l'espace adhérent marche sur téléphone, sans application à installer : son offre, ses commandes à préparer (bons de commande), ses réceptions et leurs écarts, ses relevés et paiements, ses caisses, les documents ; gros boutons et hors ligne comme les écrans de plateforme (P08). Objectif : offre reprise de la semaine passée avec quelques changements en **moins de 2 minutes** (cadre commun § 10.2) | D-018 ; VITE-04 ; [S] pour « sans application » |
| F02-R13 | **Droit S, « saisir pour contrôle »** : le bureau peut donner à une personne, quel que soit son rôle, le droit de saisir du stock (ou une autre saisie prévue au cadre commun CTRL-11) **seulement en requête**, sans pouvoir la valider ; la personne qui contrôle est désignée avec ce droit. Matrice de départ : S pour le **chauffeur-livreur** sur le stock du bâtiment et sur les non-conformités, S pour le livreur extérieur sur les non-conformités de sa tournée [C] (François, 29/11/2026) ; à étendre par décision du bureau | D-020 ; Q-048 |

### 4.1 Matrice de départ des droits [S], à valider par le bureau
Légende : L = lire, É = écrire, V = valider, S = saisir et envoyer en contrôle (requête, cadre commun § 12), — = rien.
| Domaine | Ferme | Coordination | Production | Préparation et livraison | Chauffeur-livreur | Commercial | Bureau | Comptabilité | Livreur extérieur |
|---|---|---|---|---|---|---|---|---|---|
| Référentiels (F01) | L | É | É | L | L | L | V | L | — |
| Planification (F04) | É (la sienne) | L | É, V | — | — | L | L | — | — |
| Offres (F05) | É (la sienne, jusqu'à l'heure limite), S (après) | É, V | É, V | — | — | L | L | — | — |
| Mercuriale (F06) | L (Q-034) | É, V | L | L | L | L | L | — | — |
| Commandes clients (F07, F08) | — | É | L | L | L | É | L | L | — |
| Répartition (F09) | L (ses attributions) | É, V | L | L | L | L | L | — | — |
| Bons de commande (F10) | L (les siens) | É | É | L | L | L | L | — | — |
| Réception, stock, inventaire (F11 à F13) | L (ses lots) | É, V | L | É | L, S | L | L | L | — |
| Non-conformités (F14) | L, É (les siennes) | É, V | É | É | S | É | V | L | S (sa tournée) |
| Tournées, chargement, livraison (F15 à F17) | — | É | — | É | É | L | L | — | É (sa tournée) |
| Caisses (F18) | L (les siennes) | É | L | É | É | L | L | L | É (sa tournée) |
| Prix et marge (F19) | L (ses prix) | É | L | — | — | É | V | L | — |
| Relevés et paiements (F20) | L (les siens) | É | — | — | — | — | V | L | — |
| Comptes et droits (F02) | — | — | — | — | — | — | V | — | — |
| Journal et exports (F24) | — | L | — | — | — | — | L, export | L, export | — |

## 5. Données
*Utilisateur*, *Rôle*, *Ferme* ; journal des connexions (E3.5) ; documents de l'espace adhérent.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Connexion** (double authentification ; aucune saisie de secret par Claude).
2. **Accueil de la ferme** : « À faire cette semaine » (offre à envoyer avant telle heure, bon de commande à lire, livraison à faire), puis tuiles : Mes offres, Ma planification, Mes bons de commande, Mes ventes, Mes relevés, Mes caisses, Documents.
3. **Accueil de la coordination** : tableau de bord « ma journée » (VITE-M1) : tâches du jour dans l'ordre (voir cadre commun § 3.2), offres à valider, fermes en retard, tournées du jour, ruptures possibles, chacune avec un bouton qui ouvre la tâche ; même principe pour chaque rôle.
4. **Comptes** (bureau) : liste des utilisateurs, rôles, dernier accès, désactivation.

## 7. Cas d'erreur et garde-fous
- Tentative d'accès à la donnée d'une autre ferme : refus, sans dire si la donnée existe, et trace au journal.
- Dernier administrateur qui tente de retirer ses propres droits : refus (il en faut toujours deux, E5.1).
- Compte inactif depuis 6 mois : désactivé après prévenance [S].

## 8. Critères de recette (données fictives)
- F02-T01 : la ferme A ouvre l'adresse d'une offre de la ferme B : refus.
- F02-T02 : la ferme A voit sur son accueil l'heure limite de sa prochaine offre et son dernier bon de commande.
- F02-T03 : un livreur extérieur ouvre la tournée de la veille : refus (accès expiré).
- F02-T04 : un coordinateur tente de donner le rôle « Bureau » : refus.
- F02-T05 : retrait des accès d'une personne : plus aucune connexion possible, trace au journal.
- F02-T06 : sur un téléphone, la ferme A reprend son offre de la semaine passée, change 3 lignes et l'envoie en moins de 2 minutes (chronométré, données fictives) ; elle ouvre ensuite son dernier bon de commande et son dernier relevé sans passer par un ordinateur.

## 9. Questions ouvertes
Q-034 (ce que les fermes voient des autres), Q-026 (adhésion, commandes groupées), Q-015 (livreurs extérieurs).

## 10. Ce qui est mieux qu'aujourd'hui
Un seul espace pour la ferme au lieu de plusieurs sites ; des droits lisibles dans une matrice ; plus de « mêmes droits que vous » donnés par accident.
