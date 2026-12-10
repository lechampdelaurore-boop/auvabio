# F17 — Livraison

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Accompagner le chauffeur arrêt par arrêt : ce qu'il dépose, ce qu'il reprend (caisses), ce que le client accepte ou refuse, la signature, et mettre à jour tout de suite les quantités livrées, sans perdre une saisie même sans réseau.

## 2. Utilisateurs
Chauffeur-livreur ou livreur extérieur (sur téléphone) ; coordination (suit en direct) ; client (signe, reçoit un justificatif).

## 3. Ce qui se fait aujourd'hui
- Socleo, écran « Livraisons » mobile : date + tournée, Démarrer, pour chaque client : adresse, observations, produits (nombre de colis), consignes déposées et récupérées, emballages, réserves, réceptionnaire, joindre le bon de livraison, **signature électronique** ; justificatif envoyé au client ; la livraison validée met « Livré » sur la commande ; **données perdues si on quitte l'écran ou met la tournée en pause** ; vide sur ordinateur [D] [C].
- Est-ce utilisé chez nous ? Inconnu [C] ; Q-017.
- Bons de livraison papier dans l'ordre de tournée [D].
- 10/12/2026, capture d'un bon de livraison client de Socleo montrée par François (gardée hors dépôt, elle contient des données réelles) [C] :
  - **Réglages de l'édition** : type (« Bon de livraison client »), titre, note, tarification (valorisé ou non), « Ordonner et filtrer avec la tournée », options : fusionner les bons de livraison, un bon par bon de commande client, afficher le conditionnement, afficher l'origine, masquer les références, réduire le nombre de pages, numéros de page ; boutons Télécharger, Imprimer, Extraire.
  - **En-tête** : l'association, le client, la date, le numéro du bon ; cases « Nombre de colis » et « Visa » à remplir à la livraison.
  - **Observations du client** : texte libre souvent long, qui sert de consigne au chauffeur (tournées concernées, jours, accès au lieu, livraison sur palette et échange de palettes). Ces consignes peuvent contenir un code d'accès : jamais au dépôt, et dans Le Cageot visibles seulement par la coordination et le chauffeur du jour.
  - **Une ligne par produit et par ferme** : référence, désignation et origine, mention bio, **producteur**, prix HT à l'unité ou au kilo, quantité (colis, puis poids ou volume), montant, TVA, **conditionnement en nombre et type de caisses** (par exemple « 12 caisse bois »), observation (date de durabilité, numéro de lot).
  - **Pied** : sous-total du nombre de colis par type de caisse livrés, total en colis et en kg, total HT, TVA, TTC.
  - Ce que cela apprend : le bon de livraison porte déjà le nombre de colis et le type de caisse de chaque ligne, ce qu'il faut à la jauge des camions (F15-R15) ; le bon de livraison et sa valorisation restent faits par l'outil de vente (OTF demain, D-093), la fiche de tournée et la liste de préparation (F15-R10, F16-R12) les lisent.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F17-R01 | Pour chaque arrêt : colis prévus, colis déposés, refus éventuels (motif), réserves (texte, photo), caisses déposées et reprises (F18), nom du réceptionnaire, signature ou « client absent » (photo du dépôt) | [D] ; [S] |
| F17-R02 | La validation d'un arrêt met à jour la **quantité livrée** de chaque ligne ; un refus remet le produit en stock (retour) ou en perte selon la décision (F14) | [D] « Livré » ; [S] |
| F17-R03 | Une réserve ou un refus crée une non-conformité « livraison » (F14-R07) | [S] |
| F17-R04 | Le justificatif de livraison (PDF) est envoyé au client et conservé | [D] ; P12 |
| F17-R05 | **Hors ligne** : toute la tournée est chargée sur le téléphone au départ ; les saisies sont gardées et renvoyées au retour du réseau ; pause et reprise sans perte | [D] défaut ; E2.1 |
| F17-R06 | Suivi en direct pour la coordination : arrêts faits, en cours, retard ; alerte si un créneau est dépassé de plus de 30 minutes, avec message préparé pour le client | [S] |
| F17-R07 | Arrêt de **collecte** : réception des colis des fermes (F11-R14) | [C] pense-bête |
| F17-R08 | Fin de tournée : kilomètres, heure de retour, caisses ramenées ; la tournée passe « terminée » | [D] états ; [S] |
| F17-R09 | Le bon de livraison papier reste possible (plan papier) ; une livraison faite sur papier se saisit après coup avec la mention « saisie différée » | fiche principale E2.2 ; [S] |
| F17-R10 | Les quantités livrées sont la base de la facturation des clients (F20) : la facture ne part qu'après la livraison et l'ajustement des quantités | [D] conseil officiel de Socleo |
| F17-R11 | **Suivi de livraison par le client** (ambition AMB-06) : le client voit l'état de sa livraison (prévue, en route, livrée, en retard) ; l'alerte de retard (F17-R06) lui est envoyée selon la règle du bureau (Q-043) | D-018 ; Q-043 |
| F17-R12 | Le téléphone de tournée du chauffeur-livreur donne aussi accès à « Relever le stock » (F12-R18, cadre commun CTRL-13) : même application, mêmes gros boutons, avant ou après la tournée ; le livreur extérieur n'y a pas accès | D-020 ; F02-R07 |
| F17-R13 | Pendant la tournée, le bouton « Signaler un colis non conforme » ouvre le signalement en requête (F14-R11) déjà rattaché à l'arrêt, au client et au lot ; une réserve du client (F17-R03) passe par le même écran | D-021 |

## 5. Données
Met à jour : *Arrêt de tournée*, *Ligne de commande* (livrée), *Mouvement d'emballage*, *Mouvement de stock* (retours) ; crée : *Non-conformité*, *Message*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans (téléphone)
1. **Ma tournée** : liste ordonnée, état de chaque arrêt, bouton « Démarrer ».
2. **Arrêt** : adresse et consignes ; colis à déposer avec « tout conforme » ou correction ligne par ligne ; caisses ; réserves ; signature ; « Valider ».
3. **Fin de tournée** : récapitulatif.
4. **Suivi** (coordination) : avancement des tournées.

## 7. Cas d'erreur et garde-fous
- Fermeture de l'application ou perte de réseau : rien n'est perdu.
- Arrêt validé par erreur : annulation possible pendant 10 minutes par le chauffeur, ensuite par la coordination.
- Client absent : dépôt avec photo, ou retour avec motif.

## 8. Critères de recette (données fictives)
- F17-T01 : arrêt chez le client C : 4 colis prévus, 4 déposés, 3 caisses déposées, 2 reprises, signature : la commande passe « livrée », le solde de caisses du client augmente de 1.
- F17-T02 : le client refuse 1 colis abîmé : quantité livrée 3, non-conformité créée, le colis revient en retour.
- F17-T03 : tournée faite sans réseau : au retour, tous les arrêts arrivent une seule fois, dans l'ordre.
- F17-T04 : mise en pause puis reprise : rien n'est perdu.
- F17-T05 : le justificatif est envoyé au client et retrouvé dans l'historique.
- F17-T06 : la tournée fictive T1 prend 40 minutes de retard : le client du prochain arrêt voit « en retard » et reçoit le message prévu.

## 9. Questions ouvertes
Q-017 (usage actuel), Q-038 (appareils), Q-043 (messages automatiques).

## 10. Ce qui est mieux qu'aujourd'hui
Pas de perte de saisie, fonctionnement sans réseau, réserves et refus qui alimentent directement le stock et les non-conformités, suivi en direct.
