# F18 — Caisses consignées et emballages

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Savoir combien de caisses de chaque type sont chez chaque client, chez chaque ferme et à la plateforme, les compter sans effort à chaque mouvement, et faire payer ou rendre ce qui doit l'être.

## 2. Utilisateurs
Préparation et livraison (compte) ; coordination (suit, relance) ; fermes et clients (voient leur solde) ; comptabilité (consignes facturées).

## 3. Ce qui se fait aujourd'hui
- Socleo : caisses consignées de quatre types (codes GH, GB, PH, PB, sens à confirmer) en **quantités négatives au retour** sur les commandes ; calcul des emballages réemployables **recréé à chaque clic** ; niveaux chez chaque client (onglet de la fiche) ; inventaire automatique mensuel [C] [D].
- Fermes : « j'emprunte le minimum de caisses plastiques nécessaires, je ramène mes surplus » [C] pense-bête.
- OTF : absent [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F18-R01 | Chaque type d'emballage a une fiche (F01-R13) avec sa valeur de consigne (ou « non consigné, à rendre ») | [C] ; Q-014 |
| F18-R02 | Tout mouvement est un *Mouvement d'emballage* signé : dépôt chez un client (+), reprise (−), prêt à une ferme (+), retour d'une ferme (−), casse ou perte | [S] |
| F18-R03 | Les caisses ne sont **plus** des lignes négatives de commande : elles ont leur propre compte, ce qui supprime le piège « ne pas corriger les quantités négatives » | [C] piège de Socleo ; [S] |
| F18-R04 | Calcul **une seule fois** par livraison, à partir des produits livrés et de leur conditionnement ; le chauffeur ajuste | [D] défaut « recréé à chaque clic » ; [S] |
| F18-R05 | Solde par client et par ferme, à jour en direct ; seuil d'alerte par client (par exemple plus de deux livraisons de caisses non rendues) | [S] |
| F18-R06 | Facturation de la consigne non rendue : règle du bureau (jamais, au-delà d'un délai, à la fin de saison), faite dans OTF à partir d'un état préparé | [S] ; Q-014 |
| F18-R07 | Inventaire des caisses à la plateforme avec l'inventaire du stock (F13) ; écart tracé | [D] inventaire mensuel de Socleo ; [S] |
| F18-R08 | Le client et la ferme voient leur solde dans leur espace ou sur le justificatif de livraison | [S] |
| F18-R09 | **Relance automatique des retours** (ambition AMB-14) : au-delà du seuil (F18-R05), un rappel des caisses à rendre est préparé pour le client ou la ferme, et la reprise est ajoutée à la feuille de route du prochain passage (F15-R10, plan papier) ; le rappel part seul ou après relecture selon la règle du bureau (Q-043) | D-019 ; Q-014, Q-043 |

## 5. Données
*Emballage*, *Mouvement d'emballage* ; lit *Arrêt de tournée*, *Réception*, *Client*, *Ferme*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Caisses** : soldes par client, par ferme, à la plateforme ; filtres par type ; alertes.
2. **Fiche d'un client ou d'une ferme** : historique des mouvements.
3. Saisie intégrée aux écrans de réception (F11), de chargement (F16) et de livraison (F17).

## 7. Cas d'erreur et garde-fous
- Reprise de plus de caisses qu'il n'y en a chez le client : confirmation (possible si caisses d'un autre fournisseur).
- Solde négatif à la plateforme : alerte d'inventaire.

## 8. Critères de recette (données fictives)
- F18-T01 : livraison de 4 colis en caisse de type G chez le client C, 2 caisses reprises : solde de C en type G = +2.
- F18-T02 : la ferme A emprunte 10 caisses et en rend 6 à sa livraison suivante : solde de A = +4.
- F18-T03 : le calcul des caisses d'une livraison lancé deux fois ne double pas les caisses.
- F18-T04 : client C au-dessus du seuil : alerte à la coordination.
- F18-T05 : le client C garde 12 caisses depuis trois livraisons : rappel préparé, reprise de 12 caisses inscrite sur la feuille de route de sa prochaine tournée.

## 9. Questions ouvertes
Q-014 (types, valeurs, facturation), Q-043 (messages automatiques).

## 10. Ce qui est mieux qu'aujourd'hui
Les caisses ont leur propre compte, plus de quantités négatives dans les commandes, plus de calcul recréé à chaque clic, et les fermes ont aussi leur solde.
