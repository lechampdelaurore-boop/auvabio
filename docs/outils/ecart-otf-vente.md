# Étude d'écart : ce qu'OTF fait déjà pour notre vente (étape 3 ter)

Statut : **fait le 17/12/2026 au soir**, Opus 5.5 · Élevé (réglage lu sur la session avant le travail). Livrable de l'étape 3 ter de la roadmap (§ 3.4 bis, D-129), avec la relecture des questions du lot 14 (sous-étape 10.1, en partie). Aucune donnée réelle. Aucune ligne du code d'OTF n'est recopiée ici : seuls des chemins de fichiers et des faits, avec leur source. Rien n'est envoyé à OTF.

**Sources.** Copie publique du code d'OTF du 16/12/2026 (dépôt `ouvretaferme-public`, commit `152b3aa`, lu le 17/12/2026). Installation locale d'OTF sur sa **seule base de démonstration** (Q-073, [../cooperation-otf/installation-locale-otf.md](../cooperation-otf/installation-locale-otf.md)), refaite le même soir : quatre écrans essayés, sans rien écrire. Les chemins cités sont relatifs à la racine du dépôt d'OTF.

**Marques.** « Le fait » : OTF couvre le besoin tel qu'il est écrit. « Autrement » : OTF couvre le besoin d'une autre façon, ou en partie. « Ne le fait pas » : rien de tel dans le code lu. **[E]** : vu aussi à l'écran sur l'installation locale. Sans [E] : lu dans le code seulement.

**Suite proposée**, dans l'ordre de préférence d'AGENTS.md (« Travailler avec OTF », point 4) : **rien** (OTF suffit, éventuellement par un réglage) ; **Cageot-API** (une fonction du Cageot qui passe par l'API d'OTF) ; **demande** (à OTF) ; **contribution** (contribution candidate au code d'OTF, étape 12, pas ouverte). « Cageot » seul : la fonction reste dans Le Cageot, sans OTF. **28/12/2026 (D-218) : la suite « Cageot-API » est dépassée** ; elle se lit « à faire dans la copie du code d'OTF, puis à intégrer avec son équipe » (D-142).

## 1. L'essentiel

> **Réponse de François du 17/12/2026 (D-137)** : c'est **l'association qui vend dans OTF**, en une seule structure, « au nom des producteurs » ; la boutique collective n'est pas retenue. La répartition est faite par la coordination selon les règles de la planification culturale collective, donc à partir de la planification du Cageot (F09). Un produit fait par plusieurs fermes est un seul produit, réparti selon la planification (D-138). Le client reçoit **une seule facture** par quinzaine ou par mois, avec la **ferme d'origine sur chaque ligne** ; chaque ferme reçoit une **facture d'apport** mensuelle, moins une commission (la TVA de cette commission est à 20 %, celle des légumes à un autre taux ; le taux de la commission elle-même n'est pas consigné) (D-139). OTF fait la facture qui regroupe les ventes d'un client ; il lui manque la ferme sur chaque ligne et les factures d'apport : le code lu ne les a pas.

1. **OTF a deux façons de vendre pour plusieurs fermes, et aucune ne fait notre répartition.**
   - **Boutique collective** (`commercialisation/shop/lib/Sale.l.php`, création d'une commande) : le client choisit le produit **d'une ferme donnée** ; sa commande est coupée en **une vente par ferme**, chaque ferme vendant **en son nom**, à son propre client ; la structure qui tient la boutique ne garde qu'une commande « chapeau » sans article. Chaque ferme facture donc elle-même : le client reçoit autant de factures que de fermes. Les frais de livraison n'y sont pas calculés (seulement en boutique personnelle).
   - **Une seule structure qui vend tout** (forme retenue par François, D-137) : une vente par client et une facture qui regroupe ses ventes, comme il nous faut (D-139). Une ligne de vente a un **champ « Origine » en texte libre** (`Item.origin`, repris de l'origine du produit, modifiable ligne par ligne à l'écran et par l'API, imprimé « Origine … » sur le document d'une seule vente, mais **pas sur une facture qui regroupe plusieurs ventes**, corrigé le 1/1/2027, vu à l'écran le 2/1/2027, voir § 5) ; l'écran le propose pour un nom de producteur. Mais ce n'est **pas un lien vers une ferme** : rien ne compte ni ne facture par origine (vérifié dans le code le 19/12/2026, D-165). Les « achats » d'OTF ne servent qu'à suivre la marge (texte de l'écran de saisie des achats, `commercialisation/selling/ui/Sale.u.php`).
   - Dans les deux cas : **ni répartition au prorata entre fermes (F09), ni bons de commande aux fermes (F10), ni relevé ou facture des fermes (F20)**. C'est le cœur du jalon 2 (ROADMAP § 2). D-077 place ces fonctions côté OTF : le code montre qu'elles sont **à construire**, pas à régler.
2. **OTF a un type de structure « groupement de producteurs »** (`base/structure/ui/StructureShop.u.php`) : « une boutique commune » et « la logistique des commandes qu'il reçoit ». Il peut tenir plusieurs boutiques collectives et **hérite du forfait d'une ferme participante** de ses boutiques (décision d'OTF du 17/11/2026, `commercialisation/shop/lib/Shop.l.php`). La base de démonstration en contient un, sans boutique : pas essayé à l'écran. À confirmer par OTF (question 10 du rendez-vous : prix pour une association).
3. **La préparation existe, mais commande par commande** [E] : un mode « Préparation de la commande 1 / 3 » avec une case « Préparé » par ligne, « Commande préparée », « Commande suivante » (`commercialisation/selling/lib/Preparation.l.php`, `ui/Preparation.u.php`) ; une **synthèse par produit d'un jour** de livraison [E] (`selling/item:summary`) ; des **étiquettes par colis** (`ui/Pdf.u.php`, étiquettes) ; les états « préparée » puis « livrée ». Il n'y a ni anomalie par ligne, ni tri par ferme, ni distinction stock ou apport du jour, ni lot. La case « Préparé » d'une ligne **ne s'écrit pas par l'API** (seulement par l'écran).
4. **Une « tournée » d'OTF est une zone de livraison à domicile** (`commercialisation/shop/shop.yml`, point de livraison en mode tournée : un nom et une liste de villes ou de zones). Pas d'ordre de passage, pas de véhicule, pas de jauge, pas de fiche de tournée. Le lot 14 du Cageot garde donc tout son sens pour les tournées et la préparation par lot.
5. **La facturation des clients est déjà là** [E] : « Générer les factures d'un mois de ventes » fait d'un geste **une facture par client** pour toutes les ventes livrées et non réglées du mois (`commercialisation/selling/page/invoice.p.php`, facturation mensuelle) ; avoirs ; relances ; facture électronique ; l'API sait créer une facture qui regroupe des ventes. Ce qui manque est **la facturation des fermes** : apports, prestation ou commission, relevé, virements.
6. **Prix** : prix professionnel et particulier, catalogues, prix par client ou par groupe de clients, **paliers de prix par volume** affichés en boutique « dès N colis » (nos « bons plans »), remise en pourcentage par client, promotions. Pas de prix ferme, pas de marge par ligne, pas de règle de prix (coefficient).
7. **API** (`framework/core/Api.php` et dossiers `api/`) : les ventes se lisent par date de livraison, par état, par pages de 500 au plus, avec « identifiant supérieur à » ; les lignes se lisent vente par vente, ou toutes celles d'une date de boutique d'un coup ; une synthèse « à livrer » par produit existe. Les notifications ne partent que pour les **commandes de boutique** (reçue, modifiée, annulée, commandes fermées), pas pour une vente saisie à l'écran. Plafonds écrits dans le code publié : 8 par seconde, 200 par minute, 500 par jour par défaut (le plafond du jour suit l'offre) : c'est la « seconde version » de la question 15, qui reste à poser.

## 2. Besoin par besoin

### 2.1 Commandes des clients (F07)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F07-R01 | Commande = client × date de livraison, origine, numéro de bon du client | Autrement : vente = client + date de livraison, boutique d'origine notée ; pas de champ pour le numéro de bon du client (commentaire seulement) | `selling/selling.yml` (Sale) | rien pour l'essentiel ; numéro de bon : demande |
| F07-R02 | Le client commande dans la boutique d'OTF ou dans le module | Le fait : boutique en ligne avec dates de livraison | `shop/` | rien ; le choix de la forme (§ 1, point 1) est à nous |
| F07-R03 | Commande seulement sur la mercuriale publiée, jusqu'à l'heure de fermeture | Le fait : date de livraison avec ouverture et fermeture des commandes, catalogues par date | `shop/shop.yml` (Date) | rien |
| F07-R04 | Ligne : commandé, attribué, livré, poids réel, prix et son origine | Autrement : une seule quantité par ligne ; prix initial et prix remisé gardés | `selling/selling.yml` (Item) | Cageot (commandé et attribué) |
| F07-R05 | Saisie d'une commande par téléphone dans le même écran | Autrement : écran « Nouvelle vente » [E], distinct de la boutique | `selling/page/sale.p.php` | rien |
| F07-R06 | Rupture : bloquer, prévenir, liste d'attente | Autrement : quantité disponible par offre, la boutique refuse au-delà ; ni « prévenir » ni liste d'attente | `catalog/catalog.yml` (Offer), `shop/lib/Basket.l.php` | Cageot-API (disponibilité, D-023) |
| F07-R07 | Commande passée avant la mise à jour de la mercuriale | Ne le fait pas (pas de répartition) | — | voir F09 |
| F07-R08 | Pas de doublon client × date ; import sans doublon | Le fait : en boutique, une commande par client et date, que le client modifie ; import de documents protégé contre le doublon | `shop/lib/Sale.l.php`, `external/` | rien |
| F07-R09 | Modifiable jusqu'à la fermeture, puis par la coordination ; avoir après facture | Le fait | `shop/lib/Sale.l.php` (modification), `selling/lib/Invoice.l.php` (avoir) | rien |
| F07-R10 | Clients prioritaires marqués | Ne le fait pas | — | Cageot (avec F09) |
| F07-R11 | Seuil de commande et franco par client | Autrement : minimum de commande et franco **par boutique ou par point de livraison**, pas par client ; en boutique collective, le minimum s'applique mais pas les frais ni le franco | `shop/shop.yml` (Shop, Point) | demande |
| F07-R12 | Ligne « transport » ajoutée seule | Autrement : frais de livraison de la boutique personnelle | `shop/lib/Sale.l.php` (frais) | demande (avec L-14) |
| F07-R13 | Client sans adresse signalé avant la répartition | Autrement : la livraison à domicile exige une adresse en boutique ; rien pour une vente saisie | `shop/lib/Point.l.php` | Cageot |
| F07-R14 | Clients habituels qui n'ont pas commandé | Ne le fait pas (rien trouvé dans le code lu) | — | Cageot-API |
| F07-R15 | Portail client | Autrement : boutique avec compte client et commandes passées | `shop/` | rien |
| F07-R16 | Confirmation automatique au client | Le fait pour les commandes de boutique (e-mail récapitulatif) | `shop/ui/Mail.u.php` | rien |

### 2.2 Commandes récurrentes (F08)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F08-R01, R02 | Commande type et récurrence | Ne le fait pas pour la vente aux professionnels (les abonnements d'OTF servent aux paniers des particuliers) | `pass/` | demande (avec L-17) |
| F08-R03 à R05 | Brouillon à confirmer, prix du jour, produit absent | Ne le fait pas (sans récurrence) | — | voir F08-R01 |
| F08-R06 | Découpage entre fermes sans duplication | Sans objet dans OTF (pas de répartition) | — | voir F09 |
| F08-R07 | Duplication vers un autre client | Autrement : « dupliquer une vente » vers une autre date, par l'équipe | `selling/lib/Sale.l.php` (duplication) | rien |
| F08-R08 | Jamais de mise à jour forcée | Le fait : une duplication crée une nouvelle vente | idem | rien |

### 2.3 Répartition entre les fermes (F09)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F09-R01 à R21, R23 à R29 | Proposition validée par un humain, ordre stock puis transit puis fermes, prorata de la planification, plafond de l'offre, ferme principale, écarts motivés, manques et priorités, répartition transparente | **Ne le fait pas.** En boutique collective, c'est le client qui choisit la ferme ; dans une structure unique, aucune ligne ne porte de ferme | `shop/lib/Sale.l.php`, `selling/selling.yml` (Item) | **à décider** (§ 4) : contribution ou Cageot-API |
| F09-R22 | Le client n'apprend jamais quelle ferme a manqué | Autrement : en boutique collective, le client voit la ferme de chaque produit et reçoit une vente par ferme ; dans une structure unique, il ne la voit pas | `shop/lib/Sale.l.php`, `catalog/lib/Offer.l.php` (groupage) | dépend du choix du § 4 |

### 2.4 Bons de commande aux fermes et messages aux clients (F10)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F10-R01 à R07 | Bon par ferme, date et lieu, versions, précommande, envoi après validation, accusé de lecture | Ne le fait pas. En boutique collective seulement, chaque ferme voit dans son OTF sa part de chaque commande ; sans version, sans accusé | `shop/lib/Sale.l.php` | à décider avec F09 (§ 4) |
| F10-R08 | Messages aux clients (manque, mercuriale, retard) | Autrement : e-mailing vers des groupes de clients ou les clients d'une boutique ; pas de modèles « manque » | `selling/selling.yml` (Campaign) | rien pour l'envoi ; modèles : Cageot |
| F10-R09, R10 | Message sans nom de ferme ; appel d'offres par le commercial | Sans objet dans OTF | — | Cageot |
| F10-R11 | Messages conservés | Le fait pour les campagnes (comptes d'envois, d'ouvertures, d'échecs) | `selling/selling.yml` (Campaign) | rien |
| F10-R12 | Adresses lues dans OTF | Le fait : e-mails et téléphones des clients dans OTF | `selling/selling.yml` (Customer) | rien |

### 2.5 Prix, marge, remises (F19)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F19-R01, R02 | Prix ferme, prix client, marge sur chaque ligne | Ne le fait pas : pas de prix ferme ; les « achats » d'OTF ne donnent qu'une marge globale dans les analyses | `selling/ui/Sale.u.php` (achats), `selling/lib/Analyze.l.php` | Cageot (prix ferme, F05-R04) ; à décider avec F20 |
| F19-R03 | Ordre des prix : appel d'offres, client, groupe, mercuriale | Le fait : prix de base, catalogue, groupe de clients, client | `selling/selling.yml` (Grid), `catalog/` | rien |
| F19-R04 | Règle de prix (coefficient, marge par kg) | Ne le fait pas | — | Cageot (prix calculés, envoyés par l'API ou l'import) |
| F19-R05 | Prix client unique quand plusieurs fermes offrent | Autrement : en boutique collective, chaque ferme a son prix ; dans une structure unique, un seul prix | `catalog/catalog.yml` (Offer) | dépend du § 4 |
| F19-R06 | Remises (bon plan à partir de N colis, pourcentage, promotion) et qui les supporte | Autrement : paliers de prix par volume (trois au plus, affichés « dès N colis » en boutique), remise en pourcentage par client, promotions ; pas de « qui supporte » | `catalog/ui/Offer.u.php`, `selling/selling.yml` (Customer, Grid) | rien pour les remises ; qui supporte : Cageot |
| F19-R07 | Remise figée à la commande | Le fait : le prix est gardé sur la ligne | `selling/selling.yml` (Item) | rien |
| F19-R08 | Prix d'appel d'offres datés | Autrement : prix par client sans dates ; offres de catalogue avec dates de début et de fin | `selling/selling.yml` (Grid), `catalog/catalog.yml` (Offer) | rien, ou demande |
| F19-R09 | Alerte marge négative | Ne le fait pas | — | Cageot |
| F19-R10 | Transport et franco | voir F07-R11 et R12 | — | — |
| F19-R11 | TVA en paramètre | Le fait | `selling/selling.yml` (Configuration) | rien |
| F19-R12 | Prix transmis à OTF | Le fait : API des prix par client ou groupe et des offres de catalogue ; import CSV des prix | `selling/api/Grid_0_1beta.a.php`, `catalog/api/Offer_0_1beta.a.php` | Cageot-API |
| F19-R13 | La ferme voit ses prix, pas la marge | Sans objet dans OTF | — | Cageot |
| F19-R14 | Veille des prix intégrée | Autrement : OTF a des **relevés de prix** (collectes de prix d'un réseau de fermes, menu « Relevés de prix » [E]) | `commercialisation/quotation/` | à étudier avec l'étape 7 (veille des prix) |

### 2.6 Facturation et paiement des fermes (F20)
| Règle | Besoin (court) | Réponse | Source | Suite |
|---|---|---|---|---|
| F20-R01 | Factures des clients dans OTF, d'après le livré | Le fait [E] | `selling/page/invoice.p.php` | rien |
| F20-R02 | Feu vert de facturation (inventaire validé) | Ne le fait pas | — | Cageot |
| F20-R03 | Ventes livrées transmises sans doublon | Autrement : l'API crée ventes et lignes (écriture en bêta) ; la clé anti-doublon reste à tenir de notre côté | `selling/api/Sale_0_1beta.a.php` | Cageot-API |
| F20-R04 | Rythme : quinzaine ou par livraison | Autrement : facture du mois en un geste pour tous les clients (ventes livrées non réglées) [E] ; une facture peut aussi regrouper des ventes choisies | `selling/page/invoice.p.php` | rien (quinzaine : ventes choisies à la main, ou demande) ; des ventes de deux mois différents ne vont pas sur la même facture [E, 2/1/2027] |
| F20-R05 | Avoirs faits dans OTF | Le fait | `selling/lib/Invoice.l.php` | rien |
| F20-R06 | Consignes non rendues facturées | En partie [E, 2/1/2027] : pas de suivi des consignes, mais un produit à 0 % de TVA se facture, rendus en quantité négative ; comprise dans le « Total HT », § 5 | — | Cageot (F18) pour le compte des caisses |
| F20-R07, R08, R11, R13, R14 | Relevé de ferme, retenues (prestation, adhésion), envoi, blocage, relevé négatif | Ne le fait pas | — | à décider (§ 4) |
| F20-R09 | Vente pour le compte des fermes (tranché le 1/1/2027, D-224 ; l'étude avait regardé achat-revente, autofacturation et mandat) | Ne le fait pas : pas de facture fournisseur ni d'autofacturation ; l'écran des achats annonce que les factures reçues des fournisseurs viendront avec la facture électronique | `selling/ui/Sale.u.php` (achats) | demande |
| F20-R10 | Facture électronique | Le fait (seul le lien avec la plateforme agréée n'est pas publié) | `accounting/` (facturation électronique) | rien |
| F20-R12 | Fichier de virement SEPA | Ne le fait pas (rien trouvé) | — | Cageot |
| F20-R15 | Coordonnées bancaires des fermes | Ne le fait pas | — | Cageot |
| F20-R16 | Écritures pour la comptabilité | Autrement : la comptabilité est dans OTF, alimentée par les ventes | `accounting/` | rien |
| F20-R17, R18 | Numérotation sans trou, archivage | Le fait pour les factures des clients | `selling/selling.yml` (Invoice, Archive) | rien |
| F20-R19, R20 | Factures des fermes du mois en un clic | **Ne le fait pas** (le « en un clic » existe pour les clients) | `selling/page/invoice.p.php` | demande ou contribution (§ 4) |

### 2.7 Liste des fonctions « côté OTF » (L-1 à L-17)
| N° | Fonction | Réponse | Source | Suite |
|---|---|---|---|---|
| L-1 | Fiches de tournée dans l'ordre de livraison | Ne le fait pas (une « tournée » est une zone de livraison) | `shop/shop.yml` (Point) | Cageot (lot 14) |
| L-2 | Jauge des camions | Ne le fait pas | — | Cageot (lot 14) |
| L-3 | Préparation à cocher, sur téléphone ou papier | Autrement [E] : commande par commande, case par ligne ; papier : export PDF des commandes et étiquettes | `selling/lib/Preparation.l.php`, `selling/ui/Pdf.u.php` | Cageot (lot 14), qui lit les commandes par l'API |
| L-4 | Anomalie sur chaque ligne | Ne le fait pas (la quantité se modifie, sans motif) | — | Cageot (lot 14) |
| L-5 | Envoi groupé des anomalies | Ne le fait pas | — | Cageot |
| L-6 | Trier par produit, client ou fournisseur | Autrement [E] : synthèse par produit et liste par vente ; pas par fournisseur | `selling/lib/Item.l.php` (synthèse) | Cageot |
| L-7 | Transit, stock ou apport du jour | Ne le fait pas (stock à solde unique par produit) | `base/product/product.yml` (Stock) | Cageot |
| L-8 | Facturation mensuelle des fermes en un clic | Ne le fait pas (voir F20-R19) | — | demande ou contribution |
| L-9 | Total de colis par client sur le bon de livraison | Ne le fait pas : chaque ligne dit « N colis de X », pas de total | `selling/ui/Pdf.u.php` | demande (petite contribution possible) |
| L-10 | Commencer par le stock | Ne le fait pas | — | Cageot |
| L-11 | Colis par type de caisse sur bon et facture | Ne le fait pas (pas de type de caisse ni de consigne) | — | demande ; Le Cageot calcule déjà les caisses |
| L-12 | Réserves à la livraison centralisées | Ne le fait pas | — | Cageot (lot 14) |
| L-13 | Vente à la sauvette ajoutée à la commande | Autrement : une ligne s'ajoute à une vente non facturée, à l'écran ou par l'API | `selling/api/Item_0_1beta.a.php` | Cageot-API (après l'accord écrit d'OTF) |
| L-14 | Transport, frais d'emballage par colis avec exclusions, bons plans automatiques | Autrement : frais de livraison de boutique personnelle (avec franco) ; bons plans = paliers de volume ; pas de frais par colis | `shop/lib/Sale.l.php`, `catalog/catalog.yml` | demande (frais par colis) |
| L-15 | Repères visuels de la répartition | Ne le fait pas (pas de répartition) | — | avec F09 (§ 4) |
| L-16 | Bon de livraison corrigé après une réserve | Le fait : vente modifiable avant facture, avoir après ; le bon de livraison se refait (non essayé) | `selling/api/Sale_0_1beta.a.php` | Cageot-API (après l'accord écrit) |
| L-17 | Panier tiré de l'historique, bon plan incitatif | Autrement : paliers « dès N colis » affichés en boutique ; pas de panier proposé d'après l'historique | `catalog/ui/Offer.u.php` | demande (panier proposé) |

## 3. Questions du lot 14 relues ([../cooperation-otf/questions-lot-14.md](../cooperation-otf/questions-lot-14.md))
| Question | État | Ce que dit la source |
|---|---|---|
| L14-01 Où sera rangée la vente | **répondue par la source** | Deux formes possibles (§ 1, point 1). Choisie par François (D-137, D-139) : une structure unique de l'association, une facture au client avec la ferme d'origine sur chaque ligne |
| L14-02 Lire la répartition | **répondue par la source** | Il n'y a pas de répartition à lire : aucune ferme sur une ligne d'une structure unique ; en boutique collective, une vente par ferme (`sharedSale/{id}/salesList`) |
| L14-03 Ligne servie par le stock | **répondue par la source** | Aucune marque : le stock d'OTF est un solde par produit |
| L14-04 Date de livraison | **répondue par la source** | Chaque vente a une date de livraison, filtrable dans la liste des ventes ; point de livraison et adresse sur la vente |
| L14-05 Voir qu'une commande a changé | **en partie** | Notifications pour les commandes de boutique (reçue, modifiée, annulée, commandes fermées) ; pour une vente saisie, aucun filtre « modifié depuis » : **à poser** |
| L14-06 Nombre de colis | **répondue par la source** | Une ligne au colis porte le contenu d'un colis et le nombre de colis ; sinon une quantité dans l'unité de vente |
| L14-07 Identifiants stables, référence | **en partie** | Identifiants numériques ; référence du produit unique par structure, lisible et modifiable ; l'effet d'un import qui écrase reste **à poser** |
| L14-08 Fiche client | **répondue par la source** | Une adresse de livraison et une de facturation, téléphone, e-mail, nom du contact ; pas de consignes de livraison, pas de plusieurs adresses de livraison ; créneau seulement sur le point de livraison |
| L14-09 Codes d'accès dans les consignes | **à poser** | Question de conditions d'utilisation, que le code ne dit pas |
| L14-10 Total de colis sur le bon | **répondue par la source** | N'existe pas (demande) |
| L14-11 Colis par type de caisse | **répondue par la source** | N'existe pas (demande) |
| L14-12 Poids | **répondue par la source** | Pas de poids par ligne ni de total, sauf vente au kilo |
| L14-13 Accès | **en partie** | Clé personnelle ou OAuth2, droits par domaine (déjà dans la documentation) ; reste **à poser** : le droit de l'association à l'API (question 13 du rendez-vous) |
| L14-14 Structure de test | **répondue par la source** | Installation locale sur la base de démonstration (faite) ; une boutique collective devrait pouvoir s'y monter (non essayé) |
| L14-15 Notifications | **répondue par la source** | Elles existent, pour les commandes de boutique seulement |
| L14-16 Lecture groupée | **répondue par la source** | Toutes les lignes d'une date de boutique s'obtiennent par pages (`shopDate/{id}/itemsList`) ; hors boutique, une vente à la fois (`sale/{id}/itemsList`), plus la synthèse « à livrer » par produit |
| L14-17 Comptage des quotas | **en partie** | Par structure, plafond du jour selon l'offre ; les chiffres restent la question 15 |

## 4. Ce qui reste à décider (pour François, après le rendez-vous du 18/12/2026)
- **Où construire la répartition (F09), les bons de commande aux fermes (F10) et la facturation des fermes (F20)** : OTF ne les a pas ; dans la structure unique retenue, une ligne de vente ne dit même pas quelle ferme fournit. La répartition suit la planification culturale collective, tenue dans Le Cageot (F09 ; D-137). D-077 les met côté OTF. Trois chemins : (a) contribution à OTF, si son équipe la retient (étape 12, méthode annoncée pour début 2027) ; (b) Le Cageot les fait et écrit dans OTF par l'API (voie qu'OTF conseille pour ce qui doit aller vite) ; (c) une demande à OTF. Ce choix est rattaché à **Q-070**, après le rendez-vous ([../cahier-des-charges/questions-ouvertes.md](../cahier-des-charges/questions-ouvertes.md), Q-074).
- **Forme de la vente dans OTF** : **tranchée par François le 17/12/2026 (D-137 à D-139), et le 1/1/2027 pour la forme de la vente : pour le compte des fermes, sans achat-revente (D-224)** : une structure unique de l'association, qui vend au nom des producteurs ; un produit commun réparti entre les fermes selon la planification ; une seule facture au client par quinzaine ou par mois, avec la ferme d'origine sur chaque ligne ; une facture d'apport mensuelle à chaque ferme, moins une commission (la TVA de cette commission est à 20 %, celle des légumes à un autre taux ; le taux de la commission elle-même n'est pas consigné). Pas de boutique collective. **Manques d'OTF qui en découlent** : la ferme d'origine sur chaque ligne (et sur la facture du client) ; les factures d'apport des fermes avec la commission (F20).
- **Écrans du lot 14** (en attente, D-132) : l'étude montre qu'OTF n'a ni tournées ordonnées, ni jauge, ni préparation par lot avec anomalies ; il a une préparation commande par commande et une synthèse par produit. Rien ici ne dit qu'OTF prévoit plus : c'est la question 2 du rendez-vous.

- **2/1/2027 (D-249)** : OTF a dessiné une maquette où une vente dit ce que chaque ferme a fourni ; rien n'est codé, aucune date. Les constats ci-dessus restent donc vrais pour le code publié. Nos règles : répartition par produit sur toutes les commandes du jour, écart affiché, facture en attente tant qu'un produit n'a pas de ferme.

## 5. Pour le rendez-vous du 18/12/2026
Constats utiles, à vérifier de vive voix (questions de [../cooperation-otf/code-otf-libre.md](../cooperation-otf/code-otf-libre.md) § 4) :
- **Question pour le développeur d'OTF (complète la question 14)** : l'association vend dans une seule structure OTF un produit commun à plusieurs fermes (par exemple la carotte), réparti entre elles selon la planification ; le client reçoit une seule facture par quinzaine ou par mois, où chaque ligne dit de quelle ferme vient le produit ; chaque ferme reçoit une fois par mois sa facture d'apport (ce qu'elle a vendu par l'association), moins une commission de l'association, facturée avec une TVA à 20 % alors que les légumes ont un autre taux (exemple chiffré ci-dessous). OTF peut-il noter la ferme d'origine sur chaque ligne, l'imprimer sur la facture du client et produire ces factures d'apport mensuelles avec la commission ? Sinon, est-ce prévu ou acceptable en contribution ?
  **Exemple chiffré pour le développeur d'OTF** (fermes, client, prix et taux de commission **inventés** ; seule la TVA à 20 % de la commission est réelle) :
  - Un magasin commande à l'association. Livraison du 3 : 30 kg de carottes et 15 kg de poireaux. Livraison du 10 : 20 kg de carottes et 50 kg de pommes de terre. Les carottes sont un seul produit pour le client, même si trois fermes en font.
  - La coordination répartit selon la planification : carottes du 3 = ferme A 20 kg et ferme B 10 kg ; poireaux du 3 = ferme C 15 kg ; carottes du 10 = ferme A 5 kg et ferme C 15 kg ; pommes de terre du 10 = ferme B 50 kg.
  - **Facture unique du client pour la quinzaine** (prix HT inventés : carottes 2,00 le kg, poireaux 2,50, pommes de terre 1,20 ; TVA des légumes) :

    | Livraison | Produit | Ferme d'origine | Quantité | Montant HT |
    |---|---|---|---|---|
    | 3 | Carottes | Ferme A | 20 kg | 40,00 |
    | 3 | Carottes | Ferme B | 10 kg | 20,00 |
    | 3 | Poireaux | Ferme C | 15 kg | 37,50 |
    | 10 | Carottes | Ferme A | 5 kg | 10,00 |
    | 10 | Carottes | Ferme C | 15 kg | 30,00 |
    | 10 | Pommes de terre | Ferme B | 50 kg | 60,00 |
    | | | | **Total HT** | **197,50** |

  - **Factures d'apport du mois** (si ce client était le seul) : ferme A 50,00 HT (carottes 25 kg) ; ferme B 80,00 HT (carottes 10 kg, pommes de terre 50 kg) ; ferme C 67,50 HT (poireaux 15 kg, carottes 15 kg). Total 197,50 : tout ce qui est vendu au client revient aux fermes.
  - **Commission de l'association** sur ces apports (taux **inventé** de 10 % pour l'exemple, notre taux n'est pas consigné), facturée avec une **TVA à 20 %** : ferme A 5,00 HT + 1,00 de TVA ; ferme B 8,00 HT + 1,60 ; ferme C 6,75 HT + 1,35. L'association verse à chaque ferme son apport moins la commission.
  - **TVA (D-225)** : la facture du client est au nom de l'association, et chaque ligne porte le taux du produit, même si la ferme A est redevable de la TVA et la ferme B au remboursement forfaitaire agricole. Seule la facture d'apport change : avec la TVA du produit pour la ferme A, sans TVA pour la ferme B. L'association l'établit grâce au mandat de la ferme ; elle remet aussi à la ferme B un bulletin d'achat à chaque paiement et une attestation annuelle (D-227).
  - Ce qu'il faut à OTF : la ferme d'origine sur chaque ligne de vente ; plusieurs lignes du même produit pour des fermes différentes ; la ferme imprimée sur la facture du client ; chaque mois, par ferme, la facture d'apport de tout ce qu'elle a vendu, avec la commission et sa TVA à 20 % ; sur la fiche de chaque ferme, son régime de TVA et sa date de début, son numéro de TVA, la date de son mandat (D-225).
- **Vérifié dans le code d'OTF le 19/12/2026 (D-165)**, à la demande de François, sur la copie du 16/12/2026 (commit `152b3aa`, toujours la dernière publiée) ; lu dans le code, **pas essayé à l'écran** :
  - **Ferme sur chaque ligne : en partie.** Champ « Origine » de la ligne (`commercialisation/selling/selling.yml`, `Item.origin`, texte libre ; exemple affiché à l'écran : un producteur voisin et son département). Il est repris de l'origine du produit (`base/product/product.yml`, `Product.origin` ; `commercialisation/selling/module/Item.e.php`), se modifie ligne par ligne à l'écran et par l'API (`commercialisation/selling/lib/Item.l.php`, propriétés de modification d'une ligne de bien), et sort dans l'API des lignes. Rien dans le schéma n'interdit deux lignes du même produit dans une vente (aucun index unique vente × produit).
  - **Ferme imprimée sur la facture du client : oui pour une seule vente, non quand la facture regroupe plusieurs ventes** (corrigé le 1/1/2027, lu dans le code publié le 30/12/2026, puis vu sur le PDF le 2/1/2027 : la ligne d'une facture groupée, `getDetailTableItem()` de `commercialisation/selling/ui/Pdf.u.php`, n'imprime ni l'origine ni les colis). Pour une seule vente, la ligne imprime « Origine … » (`commercialisation/selling/ui/Pdf.u.php`, ligne d'article ; `commercialisation/selling/ui/Item.u.php`, détails ; le réglage des documents la montre cochée d'office, `commercialisation/selling/ui/Configuration.u.php`).
  - **Facture unique du client par quinzaine ou par mois : oui** (facture du mois en un geste, ou facture qui regroupe des ventes choisies).
  - **Factures d'apport des fermes : non.** L'origine n'est qu'un texte : aucun regroupement, total ni document par origine. Les « achats » d'OTF ne servent qu'à suivre la marge, et OTF dit lui-même que les factures des fournisseurs attendent la facture électronique (`commercialisation/selling/ui/Sale.u.php`, saisie des achats). Aucune autofacturation dans le code.
  - **Facture de la commission à une ferme : possible comme une vente ordinaire** (la ferme en client, une ligne de prestation de service avec TVA à 20 %) ; le montant serait calculé à la main.
  - En résumé : avec le champ « Origine », la facture du client de l'exemple ci-dessus se **calcule** déjà dans OTF, une ligne par ferme, mais **sans imprimer la ferme** puisqu'elle regroupe deux livraisons ; ce qui manque est le **lien entre l'origine et une ferme** et, à partir de lui, les **factures d'apport** avec la commission.
- **Essayé le 2/1/2027 à l'écran et sur les PDF**, à la demande de François, sur une copie jetable du code publié le 30/12/2026, avec un exemple inventé ; le service en ligne d'OTF n'a pas été essayé :
  - **Facture groupée** (trois ventes) : ni ferme, ni colis ; la variété, le bio, la date et le numéro de chaque bon de livraison et les coordonnées bancaires s'impriment (ces dernières viennent d'un texte libre des réglages). Ni total des colis, ni numéro de commande du client. L'écran de réglage des documents montre pourtant l'origine toujours cochée, sans choix possible, et le conditionnement coché, qui est au choix ; la facture groupée ne suit ni l'un ni l'autre.
  - **Dépannage sans code** : le champ « Complément d'information » de chaque ligne s'imprime aussi sur la facture groupée ; on peut y écrire la ferme, le pays et les colis. C'est un texte libre, à saisir ligne par ligne, sans calcul possible.
  - **Facture d'une seule vente et bon de livraison** : deux lignes du même produit pour deux fermes, chacune avec sa ferme, son pays et ses colis.
  - **Avoir** : il porte le numéro et la date de la facture d'origine ; il se fait vente par vente. Sous « Livraison du », il imprime la date donnée à l'avoir ; la livraison d'origine n'est pas citée. Un avoir qui regroupe plusieurs ventes n'imprime ni ferme ni colis.
  - **Fichier de facture électronique joint au PDF** : la ferme n'y est jamais, même pour une seule vente ; la variété, le bio et les colis y sont ; ni numéro de bon de livraison, ni coordonnées bancaires.
  - **Consigne des caisses** : possible avec un produit à 0 %, caisses rendues en quantité négative ; mais elle entre dans le « Total HT », et le fichier électronique la déclare « exonérée ». Corrigé le 2/1/2027 après relecture du code : ce ne sont pas des défauts. OTF écarte exprès « non soumis à la TVA » dès que le vendeur a un numéro de TVA, car la norme européenne de la facture électronique l'interdit (règle BR-O-2 citée par le code : `accounting/invoicing/lib/UblBuilder.l.php`, `resolveVatCode()` ; `commercialisation/selling/module/Item.e.php`, contrôle de `vatCode`). Le « Total HT » est la somme de toutes les lignes, sans exception (`commercialisation/selling/lib/Sale.l.php`, `fillTotals()`) : mettre la consigne à part n'est pas possible aujourd'hui, sauf à la laisser hors de la facture. Écart de mention noté à Q-078.
  - **Un seul mois par facture** : OTF refuse de regrouper des ventes de deux mois différents. Sans effet sur nos quinzaines, sauf pour une livraison oubliée du mois précédent.
  - **Frais de livraison** : le taux de TVA proposé d'office est celui des légumes ; 20 % se choisit à la main sur la vente.
- Question 14 : la boutique collective ne répartit pas un même produit entre plusieurs fermes ; elle coupe la commande par ferme choisie par le client. Demander si une vente « au nom du groupement » avec répartition entre fermes est prévue ou acceptable en contribution.
- Questions 2 et 8 : préparation commande par commande et facture du mois des clients existent ; tournées ordonnées, préparation par produit avec anomalies, facturation des fermes n'existent pas.
- Question 10 : le type « groupement de producteurs » hérite du forfait d'une ferme participante ; est-ce la voie pour l'association, et à quel prix ?
- Question 15 : le code publié porte 200 appels par minute et 500 par jour par défaut ; la documentation dit moins.
- L14-05 : faut-il un filtre « modifié depuis » pour les ventes saisies hors boutique ?

## 6. Méthode, limites, non vérifié
- **Écrans essayés** sur l'installation locale, connecté par un lien de connexion à usage unique ouvert par un script, sans aucun mot de passe lu, saisi ni tiré : liste des ventes, synthèse par produit d'un jour, mode de préparation sur trois commandes, facturation mensuelle des clients. Rien n'a été créé, modifié ni envoyé.
- **Pas essayé à l'écran** : le groupement de producteurs et la boutique collective (la base de démonstration n'a pas de boutique collective tenue par un groupement) ; tout le reste vient du code.
- **API** : lue dans le code (d'où est tirée sa référence publique), **aucun appel fait**. La référence en ligne n'a pas été relue page par page ce soir : la sous-étape 10.1 reste donc ouverte pour la fiche principale § 2.5, Q-029 et Q-051.
- **Écart possible** : le service en ligne d'OTF peut avoir jusqu'à une semaine d'avance sur la copie publique (code-otf-libre.md § 7).
- La base de démonstration vend surtout à des particuliers : les cas propres à la vente aux professionnels (colis, grilles de prix) ont été vérifiés dans le code, pas sur des ventes de démonstration.
