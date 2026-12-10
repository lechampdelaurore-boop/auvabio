# Fonctions à ajouter côté OTF : logistique, préparation des commandes, facturation des fermes

Statut : **liste de travail, à préciser avec François** (D-088). Dictée par François le 10/12/2026, « en vrac », comme une note pour plus tard ; il veut en reprendre le détail ensemble avant toute suite. Rien n'est lancé : ni code, ni demande au développeur d'OTF. Aucune donnée réelle : les exemples sont fictifs.

## 1. Pourquoi cette liste
François voit ces fonctions **côté Ouvre ta ferme (OTF)**, c'est-à-dire avec la vente. C'est la suite logique de D-077 : la répartition, les commandes, les bons de commande et la facturation restent dans l'outil de vente (Socleo aujourd'hui, OTF demain). Or OTF ne fait aujourd'hui ni tournées, ni préparation de commandes, ni factures des fermes pour le compte de l'association (docs/outils/otf-vente.md ; F21 § 3). Ce sont donc des fonctions **à ajouter**.

**Où elles vivront** (Q-062, réponse de François du 10/12/2026, D-091) : **d'abord dans Le Cageot**, codées comme un outil à part, en attendant de décider ce que l'on fait du code d'OTF ; ensuite, soit intégrées au code d'OTF (voie 3, D-032), soit gardées dans Le Cageot et reliées à OTF par son API. Pour que ce déplacement reste possible, elles sont codées comme un ensemble séparé, qui ne parle au reste du Cageot et à l'outil de vente que par des actions de l'API (F25-R01, F21 § 2.4). Le cahier des charges les décrit dans les fiches F15, F16 et F20 pour que le besoin soit écrit une seule fois, quel que soit l'endroit.

**Ce dont elles ont besoin et que Le Cageot n'a pas encore** : les commandes des clients et leur répartition entre les fermes, qui restent dans l'outil de vente (Socleo aujourd'hui, OTF demain, D-077). Le Cageot doit donc les **lire** (Q-065) ; il ne les recrée ni ne les modifie jamais. Et pour la facturation : les factures légales restent émises par l'outil de vente tant que rien d'autre n'est décidé (D-077, F20-R10) ; Le Cageot les prépare (Q-064).

## 2. La liste, remise au propre

| N° | Fonction (mots de François) | Ce qu'elle doit faire | Où c'est écrit | Déjà au cahier ? |
|---|---|---|---|---|
| L-1 | **Module logistique** : fiches de tournée, en numérique et sur papier | Pour chaque tournée, la liste des clients **dans l'ordre de livraison**, sur le téléphone du chauffeur et imprimable (plan papier) | F15-R10 ; F17 (écran « Ma tournée ») | oui, précisé le 10/12 (F15-R10) |
| L-2 | **Jauge des camions** | Remplissage de chaque tournée en équivalent caisse GH et en kg, transit et chargements en plus compris | F15-R14 à R22 ; F16-R11 | oui (D-086, D-087, PR 71 et 72) |
| L-3 | **Préparation des commandes à cocher** : sur téléphone, ou imprimée | Une liste longue et complexe où l'on **coche chaque ligne** ; la même liste sur papier, avec une case par ligne | F16-R12 | nouveau (10/12) |
| L-4 | **Noter une anomalie sur chaque ligne** : manque, caisse refusée à l'agréage, quantité modifiée | Un menu sur chaque ligne : « Manquant », « Refusé à l'agréage » (exemple : caisse de pommes de terre non conforme, retirée), « Quantité modifiée », « Autre lot », commentaire | F16-R15 (F16-R03 mise en accord) | nouveau (10/12) |
| L-5 | **Envoi groupé des anomalies à la coordination** | À la fin de la préparation, toutes les anomalies partent ensemble, en une seule requête ; la coordination les valide ligne par ligne et les prend en compte | F16-R16 ; cadre commun § 12 ; F14-R11 à R14 | nouveau (10/12) |
| L-6 | **Trier la liste** par produit, par client ou par fournisseur | Même liste, trois ordres de lecture ; les coches suivent la ligne, pas l'ordre | F16-R13 | nouveau (10/12) |
| L-7 | **Voir le transit** et **distinguer le stock des apports du jour** | Chaque ligne dit d'où vient la marchandise : stock (lot, zone) ou livraison du jour d'une ferme (palette de la ferme) ; les colis en transit pour une autre tournée sont montrés à part | F16-R14 ; F16-R04 ; F15-R21 | nouveau (10/12) |
| L-8 | **Facturation mensuelle des fermes en un clic** : la facture des apports et la facture de la commission, pour tous les producteurs | Une fois par mois, toutes les factures de toutes les fermes préparées ensemble, contrôlées sur une seule liste, puis émises d'un seul geste, au lieu d'une par une | F20-R19, F20-R20 | nouveau (10/12) |

## 3. Ce que cela change par rapport à aujourd'hui
- **Préparation** : aujourd'hui, bons de préparation de Socleo et écran « Chargement » qui perd les données si on le quitte (F16 § 3). Demain : une liste à cocher qui ne perd rien, qui se trie comme on travaille, et où chaque problème est noté sur le moment au lieu d'être raconté après.
- **Anomalies** : aujourd'hui, appels et messages au fil de l'eau. Demain : un seul envoi à la fin, complet, que la coordination valide d'un coup d'œil.
- **Facturation des fermes** : aujourd'hui, environ une heure par mois, plus une vingtaine de minutes de versements saisis ferme par ferme (procédure de facturation mensuelle des prestations, étapes 1 à 6). Demain : un geste pour toutes les fermes, après contrôle.

## 4. Points à voir ensemble (séance de travail avec François)
Ces points ne bloquent rien aujourd'hui. Ils sont repris dans la liste des questions (Q-062 à Q-064).
1. **Où vivent ces fonctions** : d'abord dans Le Cageot (D-091) ; reste à décider plus tard l'intégration au code d'OTF ou le lien par API, et quand en parler au développeur d'OTF (Q-062). D'où Le Cageot lira les commandes : Q-065.
2. **Préparation** : qui prépare, à combien en même temps sur une même tournée, à quel moment ; le tri le plus utilisé ; faut-il pouvoir envoyer un manque urgent tout de suite, sans attendre la fin ; ce que la coordination fait de chaque anomalie (nouvelle attribution, message au client, avoir, perte) ; le sens exact de « transit » dans la liste de préparation (colis d'une autre tournée qui passent par la plateforme, ou livraison du jour d'une ferme qui ne passe pas par le stock, ou les deux). (Q-063)
3. **Facturation** : ce que contient exactement la « facture des apports » ; « commission » ou « prestation » (la procédure actuelle parle d'une prestation à 20 % de TVA, déjà validée par l'expert-comptable, D-031) ; qui contrôle et qui appuie sur le bouton ; ce qui se passe pour une ferme qui conteste. (Q-064)

## 5. Ce qui n'est pas fait
- Pas encore de code : ces fonctions entrent au découpage du premier chantier comme lots 14 et 15 (premier-chantier-lots.md), codés un à la fois, après la réponse à Q-065.
- Pas de demande au développeur d'OTF : François veut d'abord en parler.
- Les règles ajoutées aux fiches F15, F16 et F20 sont des propositions de rédaction ([S] quand elles vont au-delà des mots de François), modifiables.
