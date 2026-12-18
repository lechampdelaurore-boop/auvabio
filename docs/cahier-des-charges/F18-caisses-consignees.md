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
| F18-R10 | **Caisses à chaque livraison, sur l'écran du livreur** (F17-R14) : pour chaque client, les **emballages déposés par type** (caisses GH, GB, PH, PB, **palox producteur**, **palox de l'association**, comme dans l'écran actuel) sont **déjà remplis** d'après le bon de livraison (exemple : au client Gamma, 3 GH, 2 PB et 10 PH), moins les colis refusés, et se corrigent d'un geste ; chaque nombre se **tape aussi directement au clavier** en touchant le chiffre (inutile d'appuyer 15 fois sur « plus ») ; le livreur saisit à chaque livraison les **caisses reprises par type** ; l'écran montre le stock de caisses du client avant et après. La validation de la livraison enregistre les mouvements (F18-R02). Un colis sans caisse (sac, filet) ne compte pas | François (10/12/2026) ; D-098 ; D-099 ; F18-R04 |
| F18-R11 | **Tous les soldes d'emballages au même endroit** : le solde de **chaque client**, pour **tous les types** (caisses GH, GB, PH, PB ; palox du producteur et de l'association ; planches ; palettes EUR consignées et palettes non consignées, F18-R15), est enregistré et suivi pour vérifier que les clients rendent bien ce qu'ils ont (F18-R05, F18-R09). La coordination les voit **tous sur un seul tableau, bien rangé** : une ligne par client, colonnes regroupées (caisses avec leur total, palox, planches et palettes), une ligne de total par colonne, solde sous zéro signalé, mis à jour à chaque livraison validée | François (10/12/2026 ; précisé le 14/12/2026) ; D-098 ; D-118 |
| F18-R12 | **Nombre de colis par type de caisse sur le bon de livraison et la facture** : ce sont des colis **consignés** ; le bon de livraison et la facture, faits par l'outil de vente, portent pour chaque client le nombre de colis et leur type (GH, GB, PH, PB). Demande au développeur d'OTF (fonctions-cote-otf.md L-11) | François (10/12/2026) ; D-098 ; Q-014 |
| F18-R13 | **Code couleur des types de caisses**, pour ne pas se tromper de ligne d'un coup d'œil, sur l'écran du livreur et partout où les types se suivent : une **couleur** pour les **grandes** (GH, GB), une autre pour les **petites** (PH, PB), forme **pleine** pour les **hautes**, **cerclée** pour les **basses** (lisible aussi en noir et blanc) ; les deux palox bien distincts l'un de l'autre (palox du producteur et palox de l'association : couleur et forme différentes) ; couleurs différentes de celles du stock et du transit (F16-R14) | François (10/12/2026) ; D-099 |
| F18-R14 | **Stock de caisses négatif : avertir, laisser faire** : si les caisses reprises chez un client dépassent ce que son compte indique, l'écran du livreur le dit et demande une confirmation, **sans bloquer** : le compte peut être faux, le livreur voit les vraies caisses. L'écart est signalé à la coordination | audit de la maquette (11/12/2026) ; D-102 |
| F18-R15 | **Planches et palettes, à chaque livraison** : en plus des caisses et des palox (F18-R10), l'écran du livreur compte, déposées et reprises par client, les **planches** (dessous de pile de 60 × 40 cm, faits pour être déplacés au diable), les **palettes EUR consignées** et les **palettes non consignées**. Elles ne sont **jamais pré-remplies** (le bon de livraison ne les porte pas) ; elles s'affichent d'office chez un client qui en a en compte, sinon d'un geste (« + Planches, palettes ou palox ») ; même saisie (plus, moins, clavier), même avertissement si le compte passe sous zéro (F18-R14). Elles comptent dans la fin de tournée (« caisses, planches et palettes ramenées », F17-R08) et dans le stock par client de la coordination, **à part du total des caisses**. Repères visuels propres, distincts des caisses, des palox, du stock et du transit (F18-R13). Chacun des trois a un **solde par client**, comme les caisses (F18-R05, F18-R11), palettes non consignées comprises. Valeur de la consigne de la palette EUR : bureau (Q-014) | chauffeur-livreur (14/12/2026, après essai de la maquette) ; D-116 ; solde par client : François (14/12/2026), D-117 |
| F18-R16 | **Correction d'emballages après validation** : une caisse rendue (ou un nombre corrigé) après la validation d'une livraison s'ajoute par « Corriger après coup » (F17-R23), en **mouvements de rectification** rattachés à la livraison, jamais par effacement ni réouverture ; le solde du client (F18-R11) et les caisses ramenées attendues à la fin de tournée en tiennent compte ; après l'envoi de la fin de tournée, la correction attend la validation de la coordination | François (18/12/2026) ; D-140 |

## 5. Données
*Emballage*, *Mouvement d'emballage* ; lit *Arrêt de tournée*, *Réception*, *Client*, *Ferme*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Emballages : tous les soldes** : soldes par client (un seul tableau pour tous les types, F18-R11), par ferme, à la plateforme ; filtres par type ; alertes.
2. **Fiche d'un client ou d'une ferme** : historique des mouvements.
3. Saisie intégrée aux écrans de réception (F11), de chargement (F16) et de livraison (F17) : à chaque livraison, caisses déposées déjà remplies et caisses reprises par type (F18-R10).

## 7. Cas d'erreur et garde-fous
- Reprise de plus de caisses qu'il n'y en a chez le client : confirmation (possible si caisses d'un autre fournisseur).
- Solde négatif à la plateforme : alerte d'inventaire.

## 8. Critères de recette (données fictives)
- F18-T01 : livraison de 4 colis en caisse de type G chez le client C, 2 caisses reprises : solde de C en type G = +2.
- F18-T02 : la ferme A emprunte 10 caisses et en rend 6 à sa livraison suivante : solde de A = +4.
- F18-T03 : le calcul des caisses d'une livraison lancé deux fois ne double pas les caisses.
- F18-T04 : client C au-dessus du seuil : alerte à la coordination.
- F18-T05 : le client C garde 12 caisses depuis trois livraisons : rappel préparé, reprise de 12 caisses inscrite sur la feuille de route de sa prochaine tournée.
- F18-T06 : le bon de livraison du client C porte 3 colis en GH, 2 en PB et 10 en PH ; le client refuse 1 colis en PH : l'écran du livreur propose 3 GH, 2 PB et 9 PH déposées ; le livreur saisit 4 GH reprises ; à la validation, le stock de caisses de C passe en GH de 6 à 5, en PB de +2, en PH de +9.
- F18-T08 : chez le client C (aucune palette en compte), le livreur ouvre « + Planches, palettes ou palox », note 2 planches déposées et 1 palette EUR reprise : l'écran avertit que le compte de palettes EUR de C passerait sous zéro, le livreur confirme ; à la fin de tournée, « 1 palette EUR » ramenée est proposée ; la coordination voit, pour C, 2 planches et −1 palette EUR, hors du total des caisses.
- F18-T09 : la livraison de C est validée avec 2 PH reprises ; le client rend 1 PH de plus avant le départ : « Corriger après coup » ajoute un mouvement de rectification de −1 PH à la même livraison ; le tableau des soldes montre le compte de C diminué d'une PH, sans que la livraison soit rouverte (F17-T15).
- F18-T07 : le compte du client C indique 3 caisses PH ; le livreur en reprend 5 : l'écran annonce que le compte passerait à −2 et demande de confirmer ; après confirmation, la livraison se valide et la coordination voit l'écart.

## 9. Questions ouvertes
Q-014 (types, valeurs, facturation), Q-043 (messages automatiques).

## 10. Ce qui est mieux qu'aujourd'hui
Les caisses ont leur propre compte, plus de quantités négatives dans les commandes, plus de calcul recréé à chaque clic, et les fermes ont aussi leur solde.
