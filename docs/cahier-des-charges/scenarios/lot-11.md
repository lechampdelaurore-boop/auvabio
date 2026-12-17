# Scénarios du lot 11 : étiquette de lot (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-130. Tout est **inventé** : fermes, produits, lots. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (§ 1.3 produits et caisses, § 1.5 stock de départ), lu le lundi 7/12/2026 à 9 h. Chaque scénario porte un identifiant S11-xx ; les tests du lot 11 les rejouent.

## 1. Une étiquette
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S11-01 | Claire ouvre la fiche du lot L-26-00001 dans « Stock » et choisit « Imprimer l'étiquette » | une étiquette : « Carotte, colis 10 kg » en gros, « L-26-00001 » en haut à droite ; « colis 10 kg · caisse PH » ; « Ferme des Alouettes · entré le 01/12/2026 » ; « Chambre froide · courte durée » ; le code-barres ; « L-26-00001 » en clair dessous | ETQ-01 |
| S11-02 | Même chose pour L-26-00006 (laitue de Genêt, DLC le 10/12) | « colis de 12 pièces · caisse à préciser » ; « **DLC 10/12/2026** » en gras | ETQ-01 |
| S11-03 | Même chose pour L-26-00005 (pomme de terre d'Écureuils) | « sac 25 kg », sans mention de caisse ; « Entrepôt · longue conservation » ; pas de DLC | ETQ-01 |
| S11-04 | Le code-barres de L-26-00001 | Code 128, jeu B : départ (104), les dix caractères, contrôle **1** (somme pondérée 1 031, reste de la division par 103), arrêt ; 145 modules, plus 10 modules blancs de chaque côté ; lu à l'écran « Relever le stock », il amène la case du lot L-26-00001 | ETQ-03, INV-07 |
| S11-05 | Claire imprime l'étiquette du lot L-26-00007, vide depuis le 5/12 | l'étiquette sort quand même (réimpression d'un lot vide) | ETQ-02 |

## 2. Plusieurs étiquettes
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S11-06 | Liste du stock, tous types, lots vides montrés : « Imprimer les étiquettes des 6 lots affichés » | six étiquettes, de L-26-00001 à L-26-00006, par numéro ; L-26-00007 (vide) n'y est pas | ETQ-04 |
| S11-07 | Type « longue conservation » choisi | « Imprimer les étiquettes des 2 lots affichés » : L-26-00004 et L-26-00005 | ETQ-04 |
| S11-08 | Une demande de 201 numéros, puis une demande qui contient « L-26-09999 » | refus : « au plus 200 étiquettes à la fois » ; refus : « lot introuvable : L-26-09999 » | ETQ-04 |
| S11-09 | Claire fait entrer 12 colis de P2 de la Ferme du Bouleau | la fiche du nouveau lot L-26-00008 s'ouvre, avec « Imprimer l'étiquette » | ETQ-05 |

## 3. Format et droits
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S11-10 | Format au départ | feuille A4 : 8 étiquettes de 10 × 6 cm par page (2 colonnes, 4 rangées) ; les six étiquettes de S11-06 tiennent sur une page | ETQ-06 |
| S11-11 | Claire choisit « Rouleau 10 × 6 cm », puis « Garder ce format » | une étiquette par page de 100 × 60 mm ; le réglage `stock.etiquettes.format` vaut `rouleau`, l'ancienne valeur reste dans l'historique ; la page suivante s'ouvre en rouleau | ETQ-06 |
| S11-12 | Béatrice Bureau ouvre les étiquettes ; Anne Alouettes (ferme) ou Bastien Bâtiment les demande | Béatrice les voit et peut imprimer ; Anne et Bastien sont refusés | ETQ-07 |
