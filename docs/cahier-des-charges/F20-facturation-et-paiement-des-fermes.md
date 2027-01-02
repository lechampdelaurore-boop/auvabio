# F20 — Facturation : clients, relevés et paiement des fermes, prestations, adhésions

Statut : **brouillon à valider**. Le mode de facturation entre l'association et les fermes est un sujet **juridique et comptable** : rien ici ne vaut décision, **sauf la forme de la vente, tranchée par François le 1/1/2027 : l'association vend pour le compte des fermes (F20-R09, D-224), et la facture du client est au nom de l'association (D-225)** ; le reste est à faire valider (Q-009, Q-010). Marques de source : [README](README.md) § 1.2. Procédure actuelle : docs/procedures/facturation-mensuelle-prestations.md (à vérifier).

## 1. Objectif
Facturer les clients au bon moment et au bon montant (dans OTF), calculer pour chaque ferme **ce que l'association lui doit** sur la période, déduire ce qu'elle doit à l'association (prestation ou commission, adhésion, pertes à sa charge), produire le relevé et le fichier de virement, et transmettre les éléments à la comptabilité.

## 2. Utilisateurs
Coordination ou personne chargée de la facturation (prépare) ; bureau (valide) ; comptabilité et expert-comptable (contrôlent) ; fermes (reçoivent leur relevé) ; clients (reçoivent leur facture, depuis OTF).

## 3. Ce qui se fait aujourd'hui
- Socleo : facturation des clients en clôturant les commandes (une facture globale par client, par bon de livraison ou par bon de commande) ; une facture ne peut pas être antérieure à la précédente ; une commande facturée n'est plus modifiable ; conseil officiel : facturer après la livraison et l'ajustement des quantités [D].
- Facture fournisseur : « en propre » (facture avec commission) ou « pour le compte des producteurs » (justificatif avec prestation à 20 %) ; ce second mode ne se choisit qu'au départ et est incompatible avec Chorus Pro et les exports comptables [D].
- **Précisé par François le 17/12/2026 (D-139)** : une seule facture au client par quinzaine (ou par mois), avec la ferme d'origine sur chaque ligne ; une **facture d'apport** mensuelle à chaque ferme (ce qu'elle a vendu par l'association) ; une commission prélevée par l'association, facturée avec une TVA à 20 % (D-031) ; le taux de la commission n'est pas consigné. La forme de la vente est tranchée depuis le 1/1/2027 : vente pour le compte des fermes (F20-R09, D-224).
- Pratique reconstituée (elle décrit un réglage de Socleo, pas la forme de vente de l'association, D-224) : mode « achat-revente » au même prix qu'à la vente, puis facture de **prestation** à 20 % de TVA à chaque ferme, déduite de ce qui lui est dû ; versements saisis à la main ferme par ferme ; fichier de virement SEPA ; en fin de mois, après les ventes et l'inventaire ; environ une heure, plus vingt minutes de versements [C] vidéo de démonstration (septembre 2025, site de démonstration, à valider).
- **Constaté le 1/1/2027 sur de vrais documents, hors dépôt (D-225)** : facture du client au nom de l'association, ferme sur chaque ligne, taux de TVA du produit ; facture d'apport (« facture fournisseur ») au prix de vente au client ; prestation sur une facture à part, TVA à 20 %. La fiche d'un membre de Socleo a une case « Exempter le fournisseur de TVA ».
- Adhésion d'une ferme : facture d'adhésion, puis versement « autre mode » déduit du virement à la ferme [D].
- Facturation des clients deux fois par mois, le 15 et le 31 (par quinzaine) : réponse de l'employé de la coordination du 8/12/2026, Q-031 ; « jamais avant l'inventaire » [C] procédure d'inventaire, à confirmer avec ce rythme. Relance des impayés : 15 jours après l'échéance, à la facturation de la quinzaine suivante (Q-032).
- Avoirs : en général, avoir au client tout de suite, puis ligne en moins sur la facture d'apport de la ferme le mois suivant ; la commission se calcule sur le montant corrigé (François, 1/1/2027, D-239). Procédure actuelle : docs/procedures/facturation-des-clients.md, partie D (à vérifier).
- OTF : factures depuis les ventes livrées, facturation d'un mois entier, avoirs par vente négative, acomptes, relances, paiement en ligne, facturation électronique par la plateforme agréée, comptabilité ; pas de facture fournisseur pour le compte de fermes, pas de virements aux fournisseurs [D].

## 4. Règles métier
### 4.1 Clients
| N° | Règle | Source |
|---|---|---|
| F20-R01 | Les factures des clients sont faites **dans OTF** (structure de l'association), à partir des quantités **livrées** (F17-R10) | fiche principale § 2 ; [S] ; Q-029 |
| F20-R02 | Avant de facturer une période : livraisons de la période toutes terminées, inventaire validé (F13-R13), non-conformités de la période décidées, **chaque produit livré attribué à une ferme** (F09-R35) ; le module affiche un **feu vert** de facturation par période | [C] « ne pas facturer avant l'inventaire » ; [S] ; D-249 |
| F20-R03 | Le module transmet à OTF les ventes livrées (écriture autorisée) ou prépare un état contrôlable pour la saisie ou l'import dans OTF ; il ne crée jamais deux fois la même vente (clé unique par commande et livraison) | E2.3 ; [S] |
| F20-R04 | Rythme : par quinzaine (le 15 et le 31), comme aujourd'hui, ou par livraison pour certains clients ; paiement des fermes : à confirmer | Q-031 (réponse du 8/12/2026) |
| F20-R05 | Avoirs (réclamations, F14) préparés par le module, faits dans OTF | [S] |
| F20-R06 | **Consigne des caisses plastiques** facturée à la livraison et remboursée au retour, sur la facture du client, d'après l'état de consigne préparé par Le Cageot (F18-R17 à F18-R22, décision du conseil d'administration du 18/12/2026) ; autres emballages selon F18-R06 | CA (18/12/2026) ; D-145 |

### 4.2 Fermes
| N° | Règle | Source |
|---|---|---|
| F20-R07 | **Relevé de ferme** par période (mois par défaut) : lignes livrées et facturées aux clients servies par la ferme (quantité livrée × prix ferme), retours et refus à sa charge, pertes à sa charge (F14-R03), remises supportées (F19-R06) | [S] ; [D] montants fournisseur de Socleo |
| F20-R08 | Déductions : **prestation** ou **commission** de l'association (taux et assiette décidés par le bureau, TVA selon l'expert-comptable), **adhésion** de l'année si la ferme a choisi la retenue, autres retenues décidées par le bureau | [C] procédure de facturation ; [D] ; Q-009, Q-026 |
| F20-R09 | Forme de la vente : l'association **vend pour le compte des fermes** ; elle n'achète pas leurs produits pour les revendre. L'achat-revente n'est donc pas à prévoir pour la facturation entre les fermes et l'association. Elle n'achète rien non plus hors de ses fermes : le type de lot « achat-revente » du stock (F12-R02) est donc sans usage (D-249). **La facture du client est au nom de l'association**, avec une ligne par date, produit et ferme ; deux fermes sur un même produit font deux lignes, par choix de l'association, à garder (D-239) ; le taux de TVA vient du produit, jamais de la ferme. Le régime de TVA de la ferme ne joue que sur sa facture d'apport : TVA du produit si elle est redevable, pas de TVA si elle est au remboursement forfaitaire agricole. La facture d'apport porte la mention « Autofacturation » et une suite de numéros propre à la ferme ; l'association l'établit grâce au mandat écrit de la ferme, signé avant la première facture. Une ferme au remboursement forfaitaire agricole reçoit aussi un bulletin d'achat à chaque paiement et une attestation annuelle, calculée commission déduite | François (1/1/2027) ; D-224 ; D-225 ; D-227 ; D-239 ; Q-081 (répondue) ; Q-009 (en partie répondue) |
| F20-R10 | Facturation électronique : obligation de réception depuis le 01/09/2026, d'émission à partir du 01/09/2027 pour les petites entreprises (à confirmer pour l'association et pour les fermes) ; le module doit pouvoir faire passer les factures par la plateforme agréée (via OTF ou directement) | [D] ; Q-010 |
| F20-R11 | Le relevé est **envoyé à la ferme** avant le paiement ; la ferme a 5 jours pour signaler une erreur (règle à valider) | [S] |
| F20-R12 | **Paiement** : fichier de virement SEPA (format bancaire standard) préparé par le module ; il est **déposé à la banque par un humain** ; le module n'a jamais accès à la banque ; la ferme est marquée « payée » quand le virement est confirmé (par le rapprochement d'OTF ou à la main) | [C] fichier SEPA ; [S] ; règle 5 du projet |
| F20-R13 | Le paiement d'une période est **bloqué** tant que la facturation des clients de la période n'est pas faite (sauf décision du bureau) | [S] |
| F20-R14 | Une ferme dont le relevé est négatif (retenues supérieures aux ventes) reçoit une facture de l'association, ou le solde est reporté, selon la règle du bureau | [S] ; Q-009 |
| F20-R19 | **Facturation mensuelle des fermes en un clic** : une fois par mois, pour **toutes les fermes ensemble**, sont préparées la **facture des apports** (ce que la ferme a fourni sur le mois) et la **facture de la commission** (ou prestation, D-031) de chaque ferme ; une seule liste de contrôle (une ligne par ferme : apports, commission, net à verser) ; puis un seul geste, « Émettre les factures du mois », après validation par une personne habilitée. La commission est déduite toute seule de ce qui est dû à la ferme : plus de versements saisis ferme par ferme (procédure actuelle, étape 5). Le fichier de virement suit (F20-R12) | François (10/12/2026) ; D-088 ; Q-064. **Émises par OTF** (D-093 : OTF tient déjà les obligations légales de la facturation ; l'option est à voir avec son développeur) : une option à ajouter dans OTF, qui a déjà toutes les informations ; Le Cageot n'y prend qu'une petite part |
| F20-R20 | Garde-fous de F20-R19 : le feu vert de la période est exigé (F20-R02) ; une ferme peut être **retirée de la série** (contestation, F20-R11) sans bloquer les autres ; une ferme déjà facturée pour le mois ne l'est pas une seconde fois (correction par avoir, F20-R17) ; les deux factures d'une ferme sont liées l'une à l'autre et au relevé (F20-R07) | [S] ; D-088 |
| F20-R21 | **Client qui ne paie pas tout ou partie d'une facture** : la perte est en général à la charge de l'**association**. Elle ne réduit pas ce qui est dû à la ferme : ni avoir à la ferme, ni correction de la facture d'apport ou de la facture de commission. Un avoir ne sert qu'à corriger une vente (F20-R17), jamais à constater un impayé. Le moment du versement à la ferme dans ce cas n'est pas établi | François (1/1/2027) ; D-238 |
| F20-R22 | Une erreur trouvée après l'envoi de la facture d'apport se corrige tout de suite : avoir à la ferme, lié à sa facture d'apport, et avoir sur la commission ; la facture d'origine ne change pas. À faire par OTF | François (1/1/2027) ; D-243 |
| F20-R23 | Le taux de la commission est proposé d'après la règle écrite de l'association ; la coordination peut le changer pour une vente, avec un motif. À faire par OTF | François (1/1/2027) ; D-243 |
| F20-R15 | Coordonnées bancaires des fermes : chiffrées, visibles en clair par personne, modifiables seulement avec double validation (bureau) pour éviter la fraude au changement de RIB | [S] ; E3 |

### 4.3 Comptabilité
| N° | Règle | Source |
|---|---|---|
| F20-R16 | Le module exporte, par période, les écritures ou les pièces utiles à la comptabilité tenue dans OTF (apports des fermes, prestations, retenues, paiements), dans le format choisi avec l'expert-comptable | [D] comptabilité d'OTF ; Q-010 |
| F20-R17 | Les factures et relevés sont numérotés sans trou, jamais supprimés ; une erreur se corrige par un avoir ou un relevé rectificatif | [D] ; [S] |
| F20-R18 | Archivage : relevés et pièces gardés 10 ans au moins | [D] durée de conservation de Socleo ; Q-010 |

## 5. Données
Crée : *Relevé de ferme*, *Paiement*, pièces comptables ; lit : *Attribution*, *Ligne de commande*, *Non-conformité*, *Remise*, *Ferme* ; échange avec OTF (F21).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Feu vert de facturation** : par période, la liste des conditions (livraisons, inventaire, non-conformités) et leur état.
2. **Relevés des fermes** : par période, une ligne par ferme : ventes, retenues, net ; aperçu du relevé ; « Envoyer les relevés ».
2 bis. **Factures du mois des fermes** : une ligne par ferme (apports, commission, net), cases pour retirer une ferme de la série, aperçu de chaque facture, bouton « Émettre les factures du mois » (F20-R19).
3. **Paiements** : sélection des relevés validés, génération du fichier de virement, suivi « payé ».
4. Côté ferme : « Mes relevés » avec le détail ligne par ligne, bouton « Signaler une erreur ».

## 7. Cas d'erreur et garde-fous
- Facturer une période sans feu vert : refusé (sauf levée motivée par le bureau).
- Relevé modifié après envoi : relevé rectificatif numéroté, ancienne version gardée.
- Coordonnées bancaires changées récemment : alerte sur le fichier de virement.
- Double paiement d'un même relevé : impossible (un relevé payé ne peut pas entrer dans un nouveau fichier).

## 8. Critères de recette (données fictives, montants inventés)
- F20-T01 : la ferme A a servi en mars 3 lignes livrées pour 100,00 € au prix ferme ; prestation fictive de 10 % ; adhésion retenue 50,00 € ; perte à sa charge 5,00 € : relevé = 100,00 − 10,00 (et TVA selon la règle) − 50,00 − 5,00.
- F20-T02 : inventaire de mars non validé : le feu vert reste rouge, la facturation de mars est refusée.
- F20-T03 : un relevé déjà payé n'apparaît plus dans la sélection d'un nouveau fichier de virement.
- F20-T04 : la ferme A signale une erreur : le relevé passe « en contestation », il sort du prochain fichier de virement.
- F20-T05 : une vente livrée envoyée deux fois à OTF ne crée qu'une seule vente.
- F20-T06 (montants inventés) : trois fermes fictives A, B, C ont eu des apports en mars ; « Émettre les factures du mois » produit, en un geste, 3 factures d'apports et 3 factures de commission, numérotées sans trou, et la commission de chacune est déduite de son net à verser.
- F20-T07 : la ferme B conteste son relevé ; elle est retirée de la série ; A et C sont facturées ; un second clic pour mars ne refacture ni A ni C.

## 9. Questions ouvertes
Q-009 (forme de la vente tranchée, D-224 ; restent prestation ou commission, assiette et taux, relevé négatif), Q-081 (fermes aux régimes de TVA différents sur une même ligne : répondue, D-225), Q-010 (facture électronique, TVA, archivage), Q-030 (statut et TVA de l'association), Q-026 (adhésion), Q-029 (OTF), Q-031 (rythme de facturation et de paiement), Q-032 (relances et impayés), Q-062 (où vit la facturation en un clic : OTF ou Le Cageot), Q-064 (facture des apports et facture de la commission). Liste du 10/12/2026 : [fonctions-cote-otf.md](fonctions-cote-otf.md).

## 10. Ce qui est mieux qu'aujourd'hui
Les relevés des fermes sont calculés tout seuls, ligne par ligne ; plus de versements saisis un par un ; toutes les factures du mois des fermes émises en un geste après contrôle ; la facturation est protégée par un feu vert ; le paiement reste dans les mains d'un humain.
