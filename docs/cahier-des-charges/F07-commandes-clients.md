# F07 — Commandes des clients

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2. Dépend du choix de la voie technique (fiche principale § 2) et des réponses d'OTF (Q-029).

> **Périmètre (D-077, 7/12/2026)** : les commandes des clients sont prises dans l'outil de vente (Socleo aujourd'hui, OTF demain), pas dans Le Cageot. Elles nourrissent la répartition, qui est aussi côté outil de vente. Cette fiche reste au cahier des charges comme exigences de l'association pour la partie OTF.

## 1. Objectif
Recevoir toutes les commandes des clients pour une date de vente, quelle que soit leur origine (boutique en ligne, e-mail, téléphone, appel d'offres, commande récurrente), les contrôler, et les tenir prêtes pour la répartition (F09), la préparation (F16) et la facturation (F20).

## 2. Utilisateurs
Clients (commandent en ligne) ; coordination et commercial (saisissent les commandes reçues par e-mail ou téléphone, corrigent) ; bureau (lit).

## 3. Ce qui se fait aujourd'hui
- Socleo : boutique « Commander » qui s'ouvre sur un calendrier de dates ; saisie par la coordination (client, date, filtres, quantités avec pastilles de disponibilité, Détail, commande type, Valider) ; brouillons des clients rétractés à 22 h 15 ; import de commandes par fichier qui **crée seulement** et fait des doublons si on réimporte ; une commande facturée n'est plus modifiable [C] carte Socleo ; [D].
- Quantité commandée et quantité livrée sont deux champs distincts ; poids réel pour les produits au kilo [D].
- Ligne « Transport » ajoutée à chaque livraison [C] ; Q-025.
- Groupes de clients très nombreux (département, tournée, restauration collective, enseignes, conventionnés par année, appels d'offres…) [C] fichier de transmission.
- OTF : ventes, boutiques personnelles ou collectives, import de ventes à partir d'un document avec détection de doublon (offre Gestion, annoncé) ; pas d'import de commandes en CSV documenté [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F07-R01 | Une commande = client × date de livraison ; elle porte son **origine** (boutique OTF, boutique du module, saisie, récurrence F08, import) et, s'il y a lieu, le numéro de bon de commande du client | [D] ; [S] |
| F07-R02 | **Où commande le client** : dans la boutique OTF de l'association, et le module lit les ventes (voie 1, D-032) ; ou dans un écran de commande du module, qui transmet ensuite les ventes à OTF pour la facture ; choix ouvert ; **18/12/2026** : le choix n'est plus ouvert sur le principe : l'association vend dans OTF, en une seule structure (D-137), et l'outil y est intégré (D-142) ; l'écran de commande à part est abandonné | fiche principale § 2 ; Q-018, Q-029 |
| F07-R03 | Le client ne peut commander que ce qui figure dans la mercuriale publiée de son débouché, jusqu'à l'heure de fermeture (F03-R05) | [C] ; [S] |
| F07-R04 | Chaque ligne garde : quantité commandée, quantité attribuée (F09), quantité livrée (F17), poids réel, prix client et son origine (mercuriale, remise, prix d'appel d'offres) | [D] Socleo ; [S] |
| F07-R05 | Une commande reçue par e-mail ou téléphone est saisie par la coordination dans le même écran que la boutique, en choisissant le client puis en tapant les quantités ; le numéro de bon du client est demandé pour les clients qui en ont un | [C] ; [S] |
| F07-R06 | **Rupture** : quand la demande dépasse le disponible, règle choisie par le bureau, par produit si besoin : bloquer ; accepter et prévenir ; accepter en « liste d'attente » si une offre peut encore arriver | [D] règles de rupture de Socleo ; Q-007 |
| F07-R07 | Commande d'un client **avant** la mise à jour de la mercuriale : acceptée sur la version en vigueur ; si le produit n'est plus disponible, la ligne passe en motif « commandé en avance » à la répartition | [C] vidéo (Répartition du matin, étape 9) |
| F07-R08 | **Doublon** : deux commandes du même client pour la même date sont signalées ; un import (fichier ou document) ne crée jamais deux fois la même commande (clé : client + date + numéro de bon ou empreinte du fichier) | [C] constat de relevé ; [D] protection anti-doublon d'OTF |
| F07-R09 | Une commande se modifie jusqu'à la fermeture par le client, puis par la coordination seulement (motif tracé) ; après facturation, plus de modification : avoir dans OTF | [C] ; [D] |
| F07-R10 | Clients à **priorité** (conventionnés, appels d'offres) marqués sur la fiche client et visibles sur chaque ligne ; prix d'appel d'offres prioritaire sur la mercuriale | [C] vidéos ; [D] marchés publics de Socleo ; Q-007 |
| F07-R11 | **Seuil de commande** (montant ou poids minimum) et **franco** par client ou par groupe ; un client sous le franco à cause d'un manque de notre fait garde la livraison gratuite | [C] vidéo (Répartition du matin, étape 13) ; Q-025 |
| F07-R12 | Ligne « transport » : ajoutée automatiquement selon la règle du client (montant, franco) | [C] ; Q-025 |
| F07-R13 | Un client sans adresse de livraison, sans tournée ou sans créneau ne peut pas être validé pour une livraison : la commande est signalée avant la répartition (dans Socleo, il serait exclu de la tournée sans avertissement) | [D] clients « non livrés » de Socleo ; [S] |
| F07-R14 | Liste des **clients habituels qui n'ont pas commandé** à H−2 avant la fermeture, pour le commercial | [C] vidéo (Répartition du soir, étape 1) ; [S] pour l'heure |
| F07-R15 | **Portail client** (ambition AMB-06, par étapes) : le client commande sur la mercuriale à jour, renouvelle sa commande habituelle d'un geste (F08) et suit sa livraison (F17-R11) ; ce portail est la boutique d'OTF si elle le permet, sinon l'écran de commande du module (F07-R02) | D-018 ; Q-018 |
| F07-R16 | **Confirmation automatique** de chaque commande au client (récapitulatif, date, tournée), conservée (P12) ; la liste des messages qui partent seuls est fixée par le bureau (Q-043) | D-018 ; Q-043 |

## 5. Données
Crée et modifie : *Commande*, *Ligne de commande*. Lit : *Client*, *Mercuriale*, *Date de vente*, *Remise*. Lit dans OTF : ventes et clients (F21).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Commandes du jour** : date de livraison déjà choisie ; une ligne par client : état, nombre de lignes, poids, montant, origine, alertes (doublon, sous le seuil, client sans tournée) ; liste « clients habituels sans commande ».
2. **Saisie de commande** : choix du client (recherche), puis la mercuriale de son débouché avec cases de quantité ; disponible en direct ; total poids et montant ; numéro de bon client ; « Valider ».
3. **Détail d'une commande** : lignes, quantités commandée / attribuée / livrée, historique.

## 7. Cas d'erreur et garde-fous
- Doublon de commande ou d'import : blocage avec affichage de la commande existante.
- Quantité inhabituelle pour ce client (plus du triple de sa moyenne) : confirmation.
- Commande après la fermeture : refus en ligne ; pour la coordination, acceptation avec motif.
- Client sans tournée ou sans adresse : alerte avant la répartition.
- OTF indisponible : les commandes saisies dans le module restent valables ; les ventes OTF sont relues à la reprise sans doublon (E2.3).

## 8. Critères de recette (données fictives)
- F07-T01 : le client C commande 4 colis de P pour la date D : la commande apparaît dans « Commandes du jour » et le disponible baisse de 4.
- F07-T02 : le même fichier de commandes est importé deux fois : la seconde fois, aucune commande créée, message « déjà importé le … ».
- F07-T03 : le client C commande 30 colis alors que sa moyenne est 4 : demande de confirmation.
- F07-T04 : à 17 h 01 la veille, la boutique refuse la commande ; la coordination peut la saisir avec motif.
- F07-T05 : le client E, habituel, n'a pas commandé à 15 h : il figure dans la liste du commercial.
- F07-T06 : le client F n'a pas de tournée : alerte « client sans tournée » avant la répartition.
- F07-T07 : le client fictif C renouvelle sa commande habituelle d'un geste : la commande est créée pour la prochaine date, la confirmation est envoyée et conservée.

## 9. Questions ouvertes
Q-007 (priorités et rupture), Q-018 (où commandent les clients), Q-019 (heures), Q-025 (transport et franco), Q-029 (OTF), Q-043 (messages automatiques).

## 10. Ce qui est mieux qu'aujourd'hui
Une seule liste de commandes, quelle que soit l'origine ; plus de doublons d'import ; alertes sur les clients sans tournée au lieu d'une exclusion silencieuse ; liste des habituels sans commande.
