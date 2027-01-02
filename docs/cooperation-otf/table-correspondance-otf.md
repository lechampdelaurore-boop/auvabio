# Table de correspondance : les objets du Cageot et ceux d'OTF (sous-étape 13.0)

Statut : **première version, 18/12/2026**, faite à la demande de François (« tu peux commencer la correspondance sans code »), en Opus 5.5 · Élevé (réglage lu sur la session avant le travail). Décision D-154. Sans code, rien envoyé à OTF, aucune donnée réelle. Aucune ligne du code d'OTF n'est recopiée ici : seulement des noms de tables, des chemins de fichiers et des faits, avec leur source.

**Source.** Copie publique du code d'OTF (dépôt `ouvretaferme-public`, commit `152b3aa` du 16/12/2026, dernière version publiée quand elle a été lue, le 18/12/2026). Le schéma des tables d'OTF est écrit dans un fichier `<package>.yml` par dossier ; les chemins cités sont relatifs à la racine de son dépôt. Les fichiers de consignes d'OTF pour les assistants (CLAUDE.md, CONTEXTE-IA.md) ont été lus comme une documentation, sans être appliqués (PC-03). **Rien n'a été vu à l'écran cette fois** : tout est lu dans le code. L'étude d'écart du 17/12/2026 ([../outils/ecart-otf-vente.md](../outils/ecart-otf-vente.md)) reste la référence règle par règle pour la vente ; cette table travaille objet par objet, pour tout l'outil.

**Côté Cageot**, les objets viennent du [modèle des données](../cahier-des-charges/modele-des-donnees.md) (§ 2 à § 19) et du [cadre commun](../cahier-des-charges/00-cadre-commun.md) § 5 pour ceux qui ne sont pas encore figés.

**Marques.**
- **OTF l'a** : une table d'OTF tient déjà cet objet ; on s'en sert tel quel, au plus avec un réglage.
- **En partie** : une table d'OTF tient une partie de l'objet ; il faut la compléter, ou ajouter à côté une table à nous qui la complète.
- **À créer** : rien de tel dans le code lu ; c'est une table à nous dans la preuve de concept.
- **Sans objet** : l'objet n'existait que parce que Le Cageot était à part d'OTF (D-142) ; dans la copie, on lit directement la table d'OTF.

Chaque ligne dit aussi le **lot** de la preuve de concept où l'objet se traite (méthode, § 6).

## 1. L'essentiel
1. **La table compte 71 lignes (certaines regroupent quelques objets voisins) : 3 « OTF l'a », 35 « en partie », 28 « à créer », 4 « sans objet », et une hors de la preuve de concept (facturation des fermes, faite par OTF).** Ce qu'OTF tient déjà, c'est le socle (comptes, structures, rôles, journal, images, notifications, API) et la vente (produits, clients, ventes, lignes, factures, préparation commande par commande). Ce qui est à créer, c'est le cœur de notre métier : planification par lots, offres des fermes, mercuriale en versions, stock par lot et par zone, requêtes contrôlées, caisses, tournées.
2. **OTF connaît déjà les groupes de fermes, sous trois formes**, ce que l'étude d'écart n'avait vu qu'en partie :
   - le **groupement de producteurs** (type de structure `SHOP`), qui vend dans une boutique commune où chaque ferme range son catalogue (`commercialisation/shop/shop.yml`, `Share`, `Range`) ;
   - le **groupe** (type `COMMUNITY` : formation, réseau, comptabilité), auquel une ferme se **rattache** (`base/structure/structure.yml`, `Affiliation`) en lui accordant, ou non, la lecture de sa production ; un groupe qui a la fonction « Maraîchage » compare les plans de culture de ses fermes (`base/structure/page/community.p.php`) ;
   - la **fiche ferme tenue par un réseau** (`base/network/network.yml`, `Producer`), reliée ou non à la structure OTF de la ferme.
   Aucune des trois ne fait notre répartition ni nos offres (D-137 a écarté la boutique collective) ; mais elles sont le point de départ naturel de nos objets *Ferme* et *Utilisateur avec le rôle « ferme »*. Le choix entre elles relève de l'architecture (étape 14, point A-01 ci-dessous).
3. **Le stock d'OTF est un nombre par produit**, avec un journal de ses changements (`base/product/product.yml`, `Product.stock` et `Stock`), que les récoltes augmentent et que les ventes diminuent. Il n'a ni lot, ni zone, ni date limite. Notre stock par lot (F12) est donc à créer, et la question de son lien avec ce nombre est à convenir (A-04).
4. **OTF sait déjà travailler sans réseau, sur un cas** : la caisse de marché (`commercialisation/selling/static/js/marketDeviceQueue.js` et voisins ; `selling.yml`, `MarketDevice`) garde les ventes sur l'appareil, avec une clé d'appareil tirée au hasard, une file d'envoi, un numéro de suite qui ne recule jamais et un renvoi sans doublon. C'est exactement le besoin du relevé du bâtiment et de la tournée (E-30) : c'est le modèle à étudier pour le point technique « travail sans réseau » de la sous-étape 13.0.
5. **Nos conventions et celles d'OTF diffèrent** (§ 2) : OTF range toute donnée sous une structure, compte en nombres décimaux (kilos, euros) et non en grammes et centimes entiers, et n'a pas d'historique commun à tous les objets. Dans la copie, on suit les conventions d'OTF et on garde nos règles là où elles protègent (pas d'effacement, historique), pour que la relecture par OTF ne bute pas dessus.
6. **Le point de rencontre avec la facturation faite par OTF reste une seule donnée** : la ferme d'origine sur chaque ligne de vente (`selling.yml`, `Item` : seul un champ « Origine » en texte libre, imprimé sur les documents, sans lien vers une ferme ; vérifié le 19/12/2026, D-165). C'est l'objet *Attribution* (§ 3.8), à convenir tôt avec OTF (PC-07).

## 2. Règles communes : nos conventions face à celles d'OTF
| Notre règle | Chez OTF (code lu) | Dans la copie [C] |
|---|---|---|
| M-01 identifiant universel (UUID) | identifiant entier croissant par table (`serial32`) ; la caisse de marché tire en plus une clé d'appareil universelle | identifiants d'OTF ; une clé d'appareil universelle seulement pour ce qui se saisit hors ligne |
| M-02 numéro de version, conflit refusé | non vu comme règle commune | à reprendre sur nos tables seulement ; à présenter à OTF (A-07) |
| M-03 aucune suppression définitive | la plupart des tables ont un état (`ACTIVE`, `INACTIVE`, `DELETED`, `CLOSED`) ; certaines lignes s'effacent | nos tables : un état, jamais d'effacement |
| M-04 historique non effaçable de tout | des historiques par domaine : ventes et factures (`selling.yml`, `History`), séries de culture (`crop/series/series.yml`, `History`), réglages de la structure (`structure.yml`, `ConfigurationHistory`) | une table d'historique à nous pour nos objets, sur le modèle de `selling\History` ; question A-07 |
| M-05 colis entiers, poids en grammes entiers | quantités décimales (4 décimales) et unités réglables (kg, pièce, botte… : `product.yml`, `Unit`) | colis entiers sur nos tables ; les poids et les quantités qui entrent dans une vente suivent OTF |
| M-06 argent en centimes entiers hors taxes | montants décimaux (2 ou 4 décimales), prix professionnels saisis hors taxes | suivre OTF, puisque les ventes et les factures sont les siennes |
| M-07 instants en temps universel, dates de vente sans heure | dates (`date`) et instants (`datetime`) ; dates de livraison sans heure | même chose |
| M-08 une installation = un groupement | **tout objet appartient à une structure** (`structure` sur presque chaque table) ; une installation sert des milliers de structures | **chaque table à nous porte la structure du groupement** ; une ferme y est désignée par un lien, jamais par une installation à part |
| M-09 rien d'écrit en dur, réglages datés | réglages par structure (`Configuration` dans chaque domaine), réglages datés pour la structure (`ConfigurationHistory` : champ, valeur, date d'effet) ; fonctions allumées par structure (`structure.yml`, `Feature`) | nos réglages en `Configuration` de notre domaine, datés comme `ConfigurationHistory` ; nos fonctions allumées par une case de `Feature` (A-02) |
| M-10 clé unique par demande d'écriture | vue seulement pour la caisse de marché (clé d'appareil et numéro de suite) | à reprendre pour ce qui part du téléphone |
| M-11 données personnelles jamais hors de la base | consigne voisine pour les assistants (CONTEXTE-IA.md, « Protéger la personne et ses données » : ni dans un exemple, ni dans une issue, ni dans une capture) ; pas comparée à nos règles point par point | nos règles s'appliquent (PC-03, PC-08) |

## 3. Objet par objet

### 3.1 Socle : personnes, droits, historique (lot 13.1)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Utilisateur | `base/user/user.yml` : `User` ; connexion (`UserAuth`) ; lien de connexion et code par e-mail | en partie | la double authentification n'est demandée qu'aux administrateurs d'OTF (`base/user/lib/Challenge.l.php`) ; F02-R04 la veut pour tous : question A-08 |
| Attribution de rôle | `structure.yml` : `Member` (une personne dans une structure, entrée ou sortie) et `Role` (droits réglables par structure : administration, planification, vente, comptabilité, analyses ; portée « tout le groupe » ou « ses sous-groupes ») ; `Section` (sous-groupes) | en partie | il manque le rôle **« ferme »**, qui ne voit que les données de sa ferme dans la structure du groupement (F02-R02), le rôle « bureau » en lecture, le droit « saisir pour contrôle » (F02-R13) et les dates de début et de fin. La portée par sous-groupe est le modèle le plus proche (A-01) |
| Accès de service (assistant IA ou programme) | `framework/api/api.yml` : clés personnelles (`AccessToken`, avec ses droits, sa date de fin, sa révocation), applications (`Client`), plafonds (`RateLimit`), journal (`Log`), abonnements aux événements (`Webhook`) ; connecteur pour assistant IA | en partie | nos trois niveaux (lire, préparer, valider) n'y sont pas : OTF distingue lecture et écriture. F25 se relit à l'étape 14 (méthode, § 3) |
| Ligne d'historique | historiques par domaine (§ 2, M-04) | en partie | rien de commun à tous les objets |
| Journal des accès et des exports | `api.yml` : `Log` ; `user.yml` : `Log` | en partie | non vérifié : la journalisation des exports faits à l'écran |
| Clé de demande | caisse de marché seulement (§ 1, point 4) | en partie | |
| Réglage | `Configuration` par domaine ; `ConfigurationHistory` | en partie | nos clés de réglage sont à ajouter |
| Notification (« ma journée ») | `base/notification/notification.yml` : `Notification` (par personne, vue, lue) | en partie | le regroupement d'une déclaration en une seule notification (F26-R05) est à nous |
| Message conservé | e-mailings (`selling.yml`, `Campaign`) ; envois d'e-mails (`base/mail/`) | en partie | nos modèles de messages (manque, bon de commande) sont à nous |
| Photo | `base/media/media.yml` : `Media` (images rangées par empreinte) | en partie | le lien d'une photo à un lot ou à une requête est à nous |

### 3.2 Référentiels (lot 13.1)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Groupement (l'installation, M-08) | `structure.yml` : `Structure`, de type ferme (`PRODUCER`), groupement de producteurs (`SHOP`), AMAP ou groupe (`COMMUNITY`) | en partie | quel type, ou quel type nouveau (D-142) : A-01 |
| Ferme | `base/network/network.yml` : `Producer` (nom, code postal, état, lien vers la structure OTF de la ferme) ; `structure.yml` : `Affiliation` (ferme rattachée à un groupe, avec ce qu'elle partage) ; `shop.yml` : `Share` (ferme qui vend dans une boutique commune) | en partie | nom court (E-29), secteur de livraison, nom masqué aux clients (F01-R09), minimum de livraison (§ 15), références anciennes. **Chaque ferme du groupement aura un compte Ouvretaferme** (décision d'OTF, 2/1/2027, D-249) : A-01 |
| Famille | `product.yml` : `Category` (nom, ordre, par structure) | **OTF l'a** | les familles botaniques d'OTF (`base/reference/reference.yml`, `PlantFamily`) sont autre chose |
| Produit planifiable | `crop/plant/plant.yml` : `Plant` (l'espèce, propre à la structure, active ou non) ; un produit d'OTF peut désigner son espèce (`Product.plant`) | en partie | l'unité de planification (kg ou pièce, D-110) et le conditionnement de référence sont à nous ; OTF a déjà les unités kg, pièce et botte pour les prévisions (`Forecast.unit`) |
| Emballage (type de caisse) | rien (seulement un texte de conditionnement sur le produit et un poids de caisse sur l'espèce, `Plant.crateWeight`) | à créer | avec la consigne (§ 3.9) |
| Conditionnement | `Product.packaging` (texte), `Product.proPackaging` (quantité d'un colis vendu aux professionnels), `Unit` | en partie | pas d'objet « conditionnement » partagé entre produits |
| Produit (ce qui se vend) | `product.yml` : `Product`, avec ses variantes (`variantOf`) | en partie | débouché réservé, type de caisse, caisse à préciser, durée de conservation type, zone par défaut, géré par lot ; la règle d'unicité de D-134 se recoupe avec les variantes d'OTF |
| Débouché | `selling.yml` : `CustomerGroup` (groupes de clients) ; `Customer.destination` (particulier, collectivité) | en partie | à convenir : un débouché est-il un groupe de clients d'OTF ? (A-05) |
| Site et zone | rien (les « zones » d'OTF sont les parcelles d'une ferme, `production/map/map.yml`) | à créer | |
| Secteur | rien | à créer | |

### 3.3 Calendrier (lot 13.2)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Tournée type du calendrier | `shop.yml` : `Shop` (une boutique, ses réglages de commande) | en partie | jour de livraison, débouchés servis, limite des offres des fermes, heure du bon de commande |
| Date de vente | `shop.yml` : `Date` (date de livraison, ouverture et fermeture des commandes, état, catalogues) | en partie | débouché, limite des offres des fermes, heure du bon de commande, création quatre semaines à l'avance (non vue) |
| Livraison par secteur | rien | à créer | |
| Indisponibilité de ferme ; contrainte logistique ; rupture déclarée (F26) | `base/hr/hr.yml` : `Absence` concerne les personnes d'une équipe, pas une ferme | à créer | |
| Jour férié | non vu | à créer | |

### 3.4 Offres des fermes (lot 13.2)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Offre, ligne d'offre | rien dans une structure unique. Voisin : en boutique commune, chaque ferme range son catalogue dans la boutique (`shop.yml`, `Range`) avec une quantité disponible par produit (`catalog/catalog.yml`, `Offer.available`) | à créer | la boutique commune est écartée (D-137) ; son modèle « catalogue d'une ferme + quantité disponible » peut inspirer le nôtre |
| Requête « changement de disponibilité » | rien | à créer | |

### 3.5 Prix et mercuriale (lot 13.3)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Prix (par débouché, avec date d'effet) | prix du produit (`Product.proPrice`), prix par client ou par groupe de clients (`selling.yml`, `Grid`), prix par catalogue (`Offer.price`), paliers par volume (`priceSteps`) | en partie | **pas de date d'effet ni d'historique des prix** (PRX-04) |
| Mercuriale (version publiée), ligne de mercuriale | `catalog.yml` : `Catalog` et `Offer` (par date de livraison : produit, prix, quantité disponible) | en partie | les versions publiées et figées ; « offert », « dont à valider », « stock vendable ». Le but de 13.3 reste que nos disponibilités arrivent dans ces catalogues **sans recopie** |
| Règle de prix (coefficient, marge) | rien | à créer | F19-R04 |
| Remise | paliers par volume, remise par client (`Customer.discount`), promotions (`Offer.promotion`) | en partie | « qui supporte la remise » (étude d'écart, F19-R06) |

### 3.6 Planification collective (lot 13.4)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Campagne | la **saison** d'OTF (`season`, une année) sur les séries et les prévisions | en partie | notre campagne va de mai à avril |
| Ventes estimées | `crop/plant/plant.yml` : `Forecast` (prévisionnel d'une structure : saison, espèce, unité, quantité, part et prix professionnels) | en partie | pas de quantité par mois |
| Lot de planification, part de lot, demande de lot | rien. Voisin : un groupe peut lire les plans de culture des fermes qui l'acceptent (`Affiliation.shareProduction`) et les mises en culture d'une ferme portent leurs récoltes attendues par mois ou par semaine (`crop/series/series.yml`, `Cultivation.harvestMonthsExpected`) | à créer | à convenir : nos parts de lot lisent-elles un jour les plans de culture des fermes dans OTF ? (A-03) |
| Aléa de planification | rien | à créer | |
| Ventes de la semaine (lot 10 bis, saisies à la main faute de lire Socleo) | les ventes d'OTF elles-mêmes (`selling.yml`, `Sale`, `Item`) | sans objet | dans la copie, on lit les ventes ; la saisie à la main n'a plus de raison d'être (retenu au lot 13.4, D-167, à confirmer avec OTF) |
| Rapport « planifié, offert, vendu » | analyses de ventes d'OTF (`commercialisation/selling/lib/Analyze.l.php`) | en partie | le rapprochement avec la planification et les offres est à nous |

### 3.7 Stock collectif (lot 13.5)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Lot | rien | à créer | A-04 : lien avec le stock par produit d'OTF ; au lot 13.5, nos lots restent à part (D-168) |
| Mouvement de stock | `product.yml` : `Stock` (journal par produit : nouveau niveau ou variation, commentaire, auteur) ; vente qui a fait bouger le stock (`selling.yml`, `StockSale`) ; récoltes qui l'augmentent (`StockBookmark`) | en partie | pas de lot, de zone, de type de mouvement ni de motif obligatoire |
| Charge d'une perte, justificatif de perte | rien | à créer | |
| Requête, ligne de requête, réglage du contrôle (relevé, lot non prévu, comptage…) | rien. Voisin : les absences d'OTF ont un état « en attente, validée, refusée » | à créer | le circuit « saisir puis envoyer en contrôle » (D-020) est à nous |
| File d'envoi du téléphone (hors ligne) | caisse de marché hors ligne (§ 1, point 4) | en partie | modèle à étudier en 13.0 |
| Inventaire, relevé du bâtiment | rien (le stock d'un produit se règle directement) | à créer | |
| Réception et agréage (F11) | rien | à créer | |
| Non-conformité (F14) | rien | à créer | |
| Commande de stock, ligne, réponse | rien | à créer | faites au lot 13.5, à part des commandes des clients (D-168) |
| Étiquette de lot | étiquettes par commande (`commercialisation/selling/ui/Pdf.u.php`) | en partie | l'étiquette de lot avec son code-barres est à nous |

### 3.8 Ventes, répartition, bons de commande (lot 13.6, et ce qu'OTF fait déjà)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Client | `selling.yml` : `Customer` (professionnel ou particulier, groupes, adresses de facturation et de livraison) | en partie | priorité, solde de caisses, position (latitude, longitude, F17-R18), observations de livraison |
| Commande | `selling.yml` : `Sale` (client, date de livraison, état de préparation, boutique d'origine) | **OTF l'a** | numéro de bon du client : commentaire seulement (étude d'écart, F07-R01) |
| Ligne de commande | `selling.yml` : `Item` | en partie | une seule quantité : ni « commandé » ni « attribué » à part |
| **Attribution** (part d'une ligne servie par une ferme ou par un lot) | rien : aucune ferme sur une ligne de vente | à créer | **point de rencontre avec la facturation d'OTF** (PC-07) : A-06 ; au lot 13.6, une table à nous, et le nom des fermes dans `Item.origin` (D-169) ; OTF l'a dessiné, pas codé (D-249) |
| Message de manque au client | rien | à créer | fait au lot 13.6, préparé puis noté transmis, sans envoi (D-169) |
| Bon de commande ferme | rien | à créer | fait au lot 13.6, avec ses versions et l'accusé de lecture (D-169) |
| Commande récurrente (F08) | rien pour les professionnels | à créer | étude d'écart : demande à OTF |
| Relevé de ferme, paiement (F20) | hors preuve de concept : facturation au nom des fermes faite par OTF (D-142) | — | |
| Facture du client | `selling.yml` : `Invoice` ; facture du mois d'un geste ; avoirs ; facture électronique | **OTF l'a** | |

### 3.9 Tournées, préparation, livraison, caisses (lot 13.7)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Source de commandes, commande lue, ligne lue, client lu, lecture | les ventes d'OTF dans la même base | sans objet | les tables de lecture du lot 14 n'existent que parce que Le Cageot était à part |
| Compteur d'appels à l'outil de vente | | sans objet | plus d'appel à l'API d'OTF pour lire ses propres ventes |
| Complément de client (position) | rien sur le client ; un point de livraison a une adresse (`shop.yml`, `Point`) | à créer | |
| Tournée type de livraison, arrêt type | `shop.yml` : `Point` en mode « tournée » (un nom et une liste de villes ou de zones) | en partie | ordre de passage, véhicule, collectes |
| Tournée du jour, arrêt du jour, sortie, validation | rien | à créer | fait au lot 13.7, dans nos tables (D-170) |
| Véhicule, capacité, réserve, caisse pour la jauge, encombrement, chargement en plus | rien | à créer | fait au lot 13.7 ; encombrement d'un produit sans caisse dans une colonne des articles des référentiels (D-170) |
| Liste de préparation, préparation, état d'une ligne | préparation commande par commande (`commercialisation/selling/lib/Preparation.l.php`), case « préparé » sur la ligne (`Item.prepared`), synthèse par produit d'un jour | en partie | préparation par tournée, tris, prise par lot, bon papier |
| Prise d'un lot, anomalie de préparation, transit | rien | à créer | anomalies et transit faits au lot 13.7 ; prise par lot pas faite (D-170) |
| Livraison d'un arrêt | état « livrée » de la vente (`Sale.preparationStatus`) | en partie | réceptionnaire, client absent avec photo, signature, note libre |
| Réserve à la livraison, fin de tournée, correction après coup | rien | à créer | fait au lot 13.7, dans nos tables (D-170) |
| Vente à la sauvette | l'ajout d'une ligne à une vente existe | en partie | la requête qui la porte jusqu'à la coordination est à nous |
| Caisses d'une livraison, mouvement d'emballage, consigne (F18) | rien ; une ligne de vente porte son propre code de TVA, dont « hors champ » (`Item.vatCode`) | à créer | à vérifier : une ligne de consigne sans TVA (F18-R24) peut-elle porter ce code ? Au lot 13.7 : mouvements de caisses et soldes faits, consigne pas faite (D-170) |

### 3.10 Ce qui reste (hors lots 13.1 à 13.7)
| Objet du Cageot | Chez OTF | Marque | Ce qui manque, remarques |
|---|---|---|---|
| Exports CSV | exports des ventes et des factures (`commercialisation/selling/page/csv.p.php`) ; archive complète d'une structure (`base/portability/portability.yml`, `Request`) | en partie | nos exports (stock, planification) |
| Reprise de Zandoly (lancement, objets repris en lecture) | import de documents de vente d'autres logiciels (`commercialisation/external/`), sans rapport direct | à créer | étape 16 ; la simulation déjà faite reste valable |
| API et connecteur pour assistant IA (F25) | API et connecteur d'OTF | en partie | niveaux d'autorisation (§ 3.1) |
| Synchronisation OTF | | sans objet | |

## 4. Points d'architecture à convenir avec OTF (étape 14)
Questions techniques nées de la table. Elles ne sont **pas envoyées**, sauf A-06, posée à OTF le 31/12/2026 (D-223) ; A-01 a reçu une partie de sa réponse le 2/1/2027 (D-249). Les autres serviront au canal (D-143) puis à l'étape 14. Avant de les poser, vérifier qu'elles n'ont pas leur réponse dans la documentation d'OTF ou dans son code (AGENTS.md, « Travailler avec OTF », point 1). Aucune n'est une question métier : celles-là reviennent à François (PC-11).

| N° | Point | Ce que la table montre | Lecture provisoire pour la preuve de concept [C] |
|---|---|---|---|
| A-01 | Quel type de structure pour le groupement, et comment une ferme y entre | OTF a trois formes de groupe (§ 1, point 2), aucune taillée pour une association qui vend au nom de ses fermes (D-137) ; le type « groupement de producteurs » est jugé peu adapté (D-142) | une structure unique qui vend, et une table « ferme du groupement » à nous, sur le modèle de `network\Producer` (fiche tenue par le groupe, reliée ou non au compte OTF de la ferme) ; le rôle « ferme » sur le modèle de la portée par sous-groupe. **Revu le 2/1/2027 (D-249)** : OTF a décidé que chaque ferme du groupement aura un compte Ouvretaferme ; la fiche « non reliée » n'existe plus que dans la preuve de concept. Restent à convenir : le type de structure du groupement, ce que l'association lit du compte d'une ferme, et le nom d'une ferme sortie sur ses ventes passées (question posée) |
| A-02 | Comment nos fonctions s'allument | OTF allume ses fonctions par structure (`Feature`, et des fonctions en essai, `StructureSetting::BETAS`) | une case `Feature` par grand ensemble (planification collective, stock collectif, logistique) |
| A-03 | Planification : nos lots seuls, ou aussi les plans de culture des fermes | un groupe lit déjà les plans des fermes qui l'acceptent | nos lots seuls d'abord ; la lecture des plans de culture plus tard, si OTF le juge utile |
| A-04 | Stock : nos lots et le stock par produit d'OTF | deux façons de compter le même stock | nos lots font foi pour le stock collectif ; le nombre d'OTF suit la somme des lots vendables, à convenir |
| A-05 | Débouché : un groupe de clients d'OTF ? | `CustomerGroup` existe, avec des prix par groupe | oui, si OTF l'accepte : un débouché = un groupe de clients professionnels |
| A-06 | La ferme d'origine sur chaque ligne de vente | `Item.origin`, texte libre imprimé sur les documents, sans lien vers une ferme (D-165) | une table d'attribution à nous, liée à la ligne de vente ; la facturation d'OTF la lit. Question posée à OTF le 31/12/2026 ; **le 2/1/2027, OTF répond par une maquette**, pas codée et sans date : une vente y dit ce que chaque ferme a fourni. Notre réponse et quatre demandes sont envoyées (D-249). Notre table reste provisoire d'ici là (D-223). La vente se fait pour le compte des fermes (D-224) ; facture du client au nom de l'association, taux de TVA du produit quelle que soit la ferme (D-225 et D-227, réponse à Q-081, envoyée à OTF le 1/1/2027). À convenir tôt (PC-07), à partir de l'exemple fictif d'[../outils/ecart-otf-vente.md](../outils/ecart-otf-vente.md) § 5 |
| A-07 | Historique et numéro de version sur nos tables | pas de règle commune chez OTF | une table d'historique à nous, sur le modèle de `selling\History` |
| A-08 | Double authentification pour tous (F02-R04) | seulement pour les administrateurs d'OTF | à relire à l'étape 14, avec les exigences de sécurité ; **clos le 1/1/2027** : on s'en remet à OTF (D-231) |
| A-09 | Travail sans réseau du relevé et de la tournée | la caisse de marché le fait déjà | reprendre sa façon (file, clé d'appareil, numéro de suite) pour nos saisies au téléphone |
| A-10 | Dans quelle base vont nos tables (ajouté le 19/12/2026) | OTF a une base commune (structures, produits, clients, ventes, catalogues ; chaque ligne porte sa structure) et une base par structure (production, comptabilité), choisie par `StructureSetting::getPackages()` | la base commune, chaque ligne rattachée à la structure du groupement, comme les ventes, puisque nos tables touchent produits, clients et ventes |

**Ce que le lot 13.1 a retenu (19/12/2026, D-163), en attendant OTF** : A-01, une structure ordinaire d'OTF de type ferme, qui devient un groupement par une ligne d'une table à nous, à retirer sans rien toucher d'OTF ; A-02, l'allumage par cette table, pas encore par une case `Feature` ; A-05, une liste de débouchés à nous, chacun relié au besoin à un groupe de clients d'OTF ; A-10, la base commune. Tout se revoit avec OTF à l'étape 14.

**Ce que le lot 13.2 a retenu (19/12/2026, D-164)** : des dates de vente à nous, sans lien encore avec les dates de boutique d'OTF (`shop\Date`), à rapprocher avec les commandes des clients ; un journal du groupement à nous plutôt que les historiques d'OTF (A-07) ; nos tables toujours dans la base commune (A-10).

**Ce que le lot 13.3 a retenu (19/12/2026, D-166)** : un débouché se relie à une boutique pro d'OTF (`shop\Shop`) ; à la publication, une date de vente prend une livraison de cette boutique (`shop\Date`) et y écrit, produit par produit, une offre (`catalog\Offer`) avec son conditionnement, son prix et son disponible ; le stock se lit dans le stock des produits d'OTF (`Product.stock`) en attendant notre stock (lot 13.5) ; nos prix communs restent une table à nous, datée et jamais modifiée.

**Ce que le lot 13.4 a retenu (20/12/2026, D-167)** : campagnes, ventes estimées, lots, parts, demandes et aléas sont des tables à nous, à côté de la saison et du prévisionnel d'OTF, sans lien encore avec ses plans de culture (A-03) ; un produit planifiable désigne un produit vendu de référence pour l'équivalent en colis ; le **vendu** du rapport se lit sur les ventes livrées dans OTF (`selling\Item`, converties par le conditionnement), ce qui remplace la saisie des ventes de la semaine mais ne dit pas quelle ferme a vendu ; l'offert se lit sur nos offres des dates de vente ouvertes.

**Ce que le lot 13.5 a retenu (20/12/2026, D-168)** : lots, mouvements, charges des pertes, relevés et leurs lignes, réglage du contrôle et étiquettes sont des tables à nous ; nos lots ne touchent pas au stock des produits d'OTF (`Product.stock`), dont ils restent à part en attendant de convenir du lien (A-04) ; les commandes de stock aux fermes et leurs réponses sont à nous, à part des commandes des clients d'OTF ; les ventes de l'aide aux entrées se lisent, comme le vendu du lot 13.4, sur les ventes livrées dans OTF ; l'étiquette de lot porte un Code 128 tracé par nous, à côté des étiquettes de colisage d'OTF.

**Ce que le lot 13.6 a retenu (20/12/2026, D-169)** : attributions, écarts à la règle, bons de commande et messages de manque sont des tables à nous ; à l'acceptation d'une carte, la colonne `origin` de la ligne de vente d'OTF (`selling\Item`) reçoit le nom des fermes qui la servent, séparés par des virgules, sans couper la ligne, et retrouve sa valeur d'avant à la réouverture (A-06, à convenir tôt) ; une ferme masquée aux clients n'y est pas nommée ; rien ne part par courriel ni par SMS, l'envoi par OTF reste à voir.

**Ce que le lot 13.7 a retenu (20/12/2026, D-170)** : tournées du jour, clients du jour, véhicules, réserves, chargements en plus, préparations, coches, anomalies, pointages, livraisons, réserves du client, mouvements de caisses et fins de tournée sont des tables à nous ; la vente d'OTF ne porte pas de tournée, et une livraison ne change ni son état « livrée » (`Sale.preparationStatus`) ni ses quantités, à convenir à l'étape 14 ; les colis d'une ligne de vente se déduisent du poids ou des pièces d'un colis de l'article des référentiels ; la case « préparé » d'OTF (`Item.prepared`) n'est pas utilisée ; le compte de caisses d'un client se calcule sur ses mouvements.

**Ce qui a été ajouté après les lots (20 au 23/12/2026, D-179 à D-203)** : A-09, un service worker et une file d'attente à nous gardent la livraison et le relevé sur le téléphone, sur le modèle de la caisse de marché d'OTF mais dans `localStorage` (D-184) ; la signature et les photos d'une livraison passent par les médias d'OTF, sous deux types privés à nous (D-186, D-200) ; la consigne des caisses se prépare et s'arrête chez nous, la facture d'OTF ne la porte pas encore (D-183) ; 23 ressources d'API à nous, sous l'usage `commercialisation.groupement`, et une table de propositions qu'une personne confirme à l'écran (D-179, D-182) ; A-04, le disponible de la mercuriale vient de nos lots, moins les commandes et plus les entrées promises, et non plus du stock des produits d'OTF (D-198) ; la coordination est le rôle « Salarié » de l'équipe OTF, les autres rôles sont dans une table d'accès à nous (D-196). La liste des questions et des écarts au cadre d'OTF est dans le dossier de relecture du dépôt privé (D-207).

## 4 bis. Relecture à l'écran (19/12/2026)
Sur une installation locale d'OTF refaite le 19/12/2026 (même version `152b3aa`, base de démonstration, structure de démonstration, connexion par lien à usage unique, sans mot de passe ; [installation-locale-otf.md](installation-locale-otf.md)). Écrans vus : Fonctionnalités, Équipe et Rôles, Produits, Stocks, Catalogues, Clients, Ventes aux professionnels, Étiquettes de colisage, réglages de la Commercialisation.
- **Confirmé à l'écran** : familles de produits (catégories) ; commandes et factures des clients (bon de livraison et facture sur chaque vente) ; stock = un nombre par produit, avec sa dernière mise à jour, son auteur, la variation et le vendu du jour et de la veille, sans lot ni zone ; fonctions allumées par structure (écran « Fonctionnalités », Oui ou Non) (A-02) ; rôles réglables par domaine (production, commercialisation, gestion), avec des niveaux « Non », « Restreint », « Intégral » ou « Oui », sans portée par ferme (le rôle « ferme » reste à créer) ; clients séparés en particuliers, professionnels et points de vente.
- **Vu en plus du code** :
  - le **catalogue** porte un colisage (« colis de 5 kg ») et son propre stock, « illimité » ou chiffré, à côté du stock du produit, et le même catalogue sert plusieurs boutiques : c'est bien là que nos disponibilités doivent arriver (13.3) ;
  - les **étiquettes de colisage** des ventes aux professionnels portent **un seul producteur** (la structure), le produit, la masse et la mention bio : pour un groupement, la ferme d'origine de chaque colis doit venir de l'attribution (A-06) ; à rapprocher de Q-046 (mentions bio, logo) ;
  - certains produits portent la marque « achat-revente » ; l'association n'en a pas l'usage (D-249).
- **Pas vu** : la préparation commande par commande et la synthèse par produit d'un jour (aucune vente confirmée ou préparée dans la base de démonstration à cette date) ; les écrans d'un groupe (`COMMUNITY`) et d'un groupement de producteurs (`SHOP`).
- **Aucune marque de la table ne change** : les lignes « OTF l'a » et « en partie » relues ici restent justes.

## 5. Ce que la table change pour les lots
- **13.1** part de `Structure`, `Member`, `Role`, `Section`, `Category`, `Plant` et `Product` ; il ajoute la ferme du groupement, le rôle « ferme », l'emballage, le site, la zone et le secteur.
- **13.2** et **13.3** ajoutent offres, dates de vente complétées et mercuriale en versions, et poussent les disponibilités dans les catalogues d'OTF (`Catalog`, `Offer`) au lieu de la recopie.
- **13.4** n'a plus besoin des « ventes de la semaine » saisies à la main.
- **13.5** est presque tout à créer ; il s'appuie sur la caisse de marché pour le hors ligne.
- **13.6** porte l'attribution (A-06), à convenir avant d'être codée.
- **13.7** laisse tomber les tables de lecture du lot 14 et part des ventes, de la préparation et des points de livraison d'OTF.

## 6. Ce qui n'est pas fait, et la suite
- **Vu à l'écran le 19/12/2026** (§ 4 bis) : l'essentiel des lignes « OTF l'a » et « en partie » ; le reste se revoit au début de chaque lot (PC-09, étape 1).
- **Pas vérifié** : la création des dates de vente à l'avance, la ligne de consigne sans TVA, la journalisation des exports à l'écran.
- **Reste de la sous-étape 13.0** (au 19/12/2026, D-157) : canal avec OTF ; serveur d'essai en ligne ; étude du travail sans réseau (amorcée : A-09) ; ordre des lots. Faits le 19/12/2026 : lieu de la copie (dépôt privé de secours, Q-075), copie installée et version notée, consignes d'OTF mises de côté, lecture du socle (A-02, A-10), jeu inventé du groupement ([jeu-invente-groupement.md](jeu-invente-groupement.md)).
- **Mise à jour** : à chaque remise à niveau de la copie (PC-01) et à la fin de chaque lot ; version finale remise à OTF avec la preuve de concept (méthode, § 8, point 4).
