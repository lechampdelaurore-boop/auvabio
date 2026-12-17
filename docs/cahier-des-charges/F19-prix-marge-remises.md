# F19 — Prix, marge et remises (vente pour le compte des fermes)

Statut : **brouillon à valider** ; le prix étant commun et décidé par le groupe prix (E-04), Le Cageot ne tient que ce prix commun (modèle des données § 12, PRX-01 à PRX-05, D-121) ; prix payé à la ferme, marge et remises sont du côté de l'outil de vente (D-077), pour lequel cette fiche reste l'exigence de l'association. Toutes les règles de prix et de marge sont des **décisions du bureau** ; ce document décrit le mécanisme, pas les montants. Aucun prix réel dans le dépôt. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Calculer pour chaque ligne vendue le **prix payé à la ferme**, le **prix facturé au client** et la **marge de l'association**, selon des règles écrites par débouché, par produit ou par client, avec les remises (« bons plans », appels d'offres, promotions), et savoir qui supporte chaque remise.

## 2. Utilisateurs
Bureau (fixe les règles) ; commercial (remises, appels d'offres) ; coordination (applique, contrôle) ; fermes (voient leurs prix) ; comptabilité (lit).

## 3. Ce qui se fait aujourd'hui
- Socleo : par produit, tarif fournisseur, prix de vente HT, marge en pourcentage ; règle tarifaire (prix de vente calculé à partir du tarif fournisseur par un coefficient, plus un coût fixe et un coût au kilo) ; taux de marque ; gammes tarifaires par groupe de clients ; promotion datée ; montants affichables : client, fournisseur, marge, marge sur facturation [C] [D].
- Offres et remises (module non vu chez nous) : par catalogue, secteur, fournisseur ou produit, priorités, marchés publics ; remise **figée à la création de la commande** (« Propager le tarif catalogue » pour la mettre à jour) [D].
- Le tarif fournisseur est saisi lors de la mise à jour de la mercuriale [C] vidéo du 8/09 ; Zandoly : la ferme propose un prix, l'administrateur peut le corriger [C].
- « Bons plans » (remise à partir d'un nombre de caisses) en période de surplus [C] vidéo ; produits « BON PLAN » vus [C].
- OTF : prix professionnel HT ; hiérarchie prix de base < catalogue ou boutique < groupe de clients < client ; pas de marge ni de prix fournisseur [D].

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F19-R01 | Chaque ligne vendue porte trois montants : **prix ferme** (ce que l'association doit à la ferme), **prix client** (HT), **marge** = prix client − prix ferme ; tous trois figés au moment de la livraison | [D] Socleo ; [S] pour le moment du figement |
| F19-R02 | Le prix ferme vient de l'offre (prix retenu, F05-R04) ou d'un prix fixé par l'association pour le produit et le débouché | [C] ; Q-004 |
| F19-R03 | Le prix client vient, dans cet ordre de priorité : prix d'appel d'offres du client ; prix particulier du client ; prix du groupe ou de la gamme du client ; prix de la mercuriale du débouché | [D] hiérarchie d'OTF et de Socleo ; [S] pour l'ordre exact ; Q-004 |
| F19-R04 | **Règle de prix** par débouché, éventuellement par famille ou produit : coefficient sur le prix ferme, ou marge en euros par kg ou par colis, plus frais fixes ; datée (début, fin) ; arrondi au centime | [D] règle tarifaire de Socleo ; Q-004 |
| F19-R05 | Quand plusieurs fermes offrent le même produit à des prix différents, le prix client publié est unique (F06-R03) ; la marge varie donc selon la ferme servie, et le module le montre | [S] ; Q-004 |
| F19-R06 | **Remise** : type (bon plan à partir de N colis, remise en pourcentage, prix d'appel d'offres, promotion datée), clients visés, produits, dates, et **qui la supporte** : la ferme (son prix baisse), l'association (sa marge baisse), ou partagée | [C] bons plans ; [D] ; Q-024 |
| F19-R07 | Une remise est appliquée **au moment de la commande** ; si une règle change après, le module liste les commandes concernées et propose de les mettre à jour (jamais en silence, jamais oublié) | [D] remise figée de Socleo ; [S] |
| F19-R08 | **Appel d'offres** : prix fixés pour une période et une liste de produits ; alerte si le prix ferme d'un produit dépasse le prix d'appel d'offres (marge négative) | [D] marchés publics de Socleo ; [S] |
| F19-R09 | Marge négative ou sous un seuil fixé par le bureau : alerte avant publication de la mercuriale et avant validation d'une remise | [S] |
| F19-R10 | Frais de transport et franco : règle par client ou groupe (F07-R11, F07-R12) | [C] ligne « Transport » ; Q-025 |
| F19-R11 | TVA : taux du produit (pour la vente des produits) et taux de la prestation de l'association (F20) ; les taux sont des paramètres, jamais écrits en dur | [D] ; Q-010 |
| F19-R12 | Prix client transmis à OTF (catalogue, prix par groupe ou par client) selon F21 ; si OTF n'accepte pas l'écriture, fichier d'import de prix préparé (OTF sait importer des prix par produit, client, groupe ou catalogue) | [D] import de prix d'OTF |
| F19-R13 | Une ferme voit ses prix ferme et ses remises supportées ; elle ne voit ni la marge ni les prix des autres fermes, sauf décision du bureau | E3.2 ; Q-034 |
| F19-R14 | **Veille des prix intégrée** (ambition AMB-03, par étapes) : sur la fiche produit et à côté de la mercuriale, nos prix à côté des prix du marché relevés (relevés du volet A, autres sources à confirmer, Q-042) ; affichage seulement, **jamais** de changement de prix automatique ; les relevés réels ne vont jamais dans le dépôt | D-018 ; Q-042 |

## 5. Données
*Règle de prix*, *Remise* ; montants sur *Ligne d'offre*, *Ligne de commande*, *Attribution*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Règles de prix** (bureau, coordination) : par débouché ; simulation « si la ferme demande X, le client paie Y, la marge est Z ».
2. **Remises** : liste, dates, qui supporte, clients visés.
3. **Contrôle des marges** : avant publication, produits à marge faible ou négative.
4. Côté ferme : « Mes prix » par date.

## 7. Cas d'erreur et garde-fous
- Produit sans prix client possible : la mercuriale ne peut pas être publiée pour ce produit (F06).
- Remise sans « qui la supporte » : refusée.
- Changement de règle avec des commandes ouvertes : liste des commandes touchées, mise à jour seulement après validation.

## 8. Critères de recette (données fictives, prix inventés)
- F19-T01 : prix ferme 10,00 € le colis, règle « coefficient 1,25 » pour le débouché « magasin » : prix client 12,50 €, marge 2,50 €.
- F19-T02 : le client C a un prix d'appel d'offres de 11,00 € : son prix client est 11,00 €, marge 1,00 €.
- F19-T03 : prix ferme 11,50 € pour le même client : marge −0,50 €, alerte.
- F19-T04 : bon plan « à partir de 5 colis, −10 % », supporté par la ferme : pour 6 colis, le prix client et le prix ferme baissent de 10 %, la marge reste en pourcentage.
- F19-T05 : la règle du débouché change alors que deux commandes sont ouvertes : les deux commandes sont listées, rien n'est changé sans validation.
- F19-T06 : le produit P a un prix fictif de 2,00 et un relevé de marché fictif de 2,40 : les deux s'affichent côte à côte avec la date et la source du relevé ; aucun prix n'est modifié.

## 9. Questions ouvertes
Q-004 (prix et marges), Q-010 (TVA), Q-024 (bons plans), Q-025 (transport), Q-034, Q-042 (sources de la veille des prix).

## 10. Ce qui est mieux qu'aujourd'hui
Les règles de prix sont écrites et simulables ; la marge de chaque ligne est connue ; chaque remise dit qui la paie ; plus de remise figée oubliée.
