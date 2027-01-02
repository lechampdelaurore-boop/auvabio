# Ouvre ta ferme (OTF), partie vente : carte de l'outil

Statut : **à vérifier**. Relevé du 14/11/2026, lecture seule, sur une ferme de test vide. Aucune vente, aucun client, aucun produit n'a été créé (une vente ne peut pas être supprimée dans OTF). Voir [README.md](README.md) pour la lecture des positions `(x, y, l × h)`, fenêtre 1224 × 862.

## 1. À quoi sert OTF pour nous
Outil cible : il doit remplacer Zandoly et Socleo. La partie vente couvre les produits, les clients, les ventes, les catalogues, les boutiques en ligne, la caisse, la facturation et une API. L'association ne l'utilise pas encore.

## 2. Menus
- Onglets du haut : Bureau (20, 62), Production (71, 62), Vente (132, 62), Gestion (183, 62).
- Colonne de gauche, onglet Vente (x = 36, largeur 205) : Ventes (y 184), Clients (216), Produits (249), Catalogues (281), Boutiques en ligne (314), Caisse enregistreuse (346), Site internet (416), E-mailing (449). Paramètres en bas (10, 812).

## 3. Écrans

### 3.1 Ventes
Liste vide sur la ferme de test. Bouton « Ajouter une première vente » (267, 499, 207 × 36) vers le formulaire de vente. Prix distincts : professionnel (HT) et particulier (TTC).

### 3.2 Produits
Choix du type de produit sur trois cartes (x 267, 580, 894 ; y 378, 489, 595). Formulaire (profil plante) :
- nom (418, 195, 771 × 31), référence (441, 239) ;
- unité (liste, 418, 309), origine (418, 353), qualité bio (418, 397), TVA (418, 475) ;
- complément (zone de texte, 423, 588) ;
- espèce (451, 1024), variété (423, 1068), conditionnement (423, 1112) ;
- prix particulier (423, 1375), prix professionnel (423, 1533), colis de base en kg (423, 1606) ;
- bouton **Créer le produit** (418, 813, 117 × 29).
Les unités de vente incluent colis, botte, pièce, sachet, kg. Import CSV des produits, clients et prix possible.

### 3.3 Clients
Choix de la catégorie par boutons radio (x 597 ; y 455, 487, 519), bouton **Créer le client** (583, 654, 105 × 29).

### 3.4 Catalogues
Un catalogue regroupe des produits avec leurs prix, pour une clientèle donnée.

### 3.5 Boutiques en ligne
Trois choix (382, y 211, 287, 381) : boutique personnelle, boutique collective, autre ; bouton Continuer (1005, 459, 82 × 29). **Boutique collective** : partagée entre producteurs par un groupe de producteurs et un code d'invitation ; pas de choix du mode de paiement ni de frais de livraison.

### 3.6 Caisse enregistreuse
« Nouveau point de vente » (1006, 20, 182 × 29) ; nom (587, 574, 587 × 31) ; « Créer le point de vente » (583, 658, 159 × 29).

### 3.7 Site internet et e-mailing
Menus présents (Site internet, E-mailing) ; non explorés plus avant.

### 3.8 Paramètres liés à la vente
Documents de vente (configuration des documents), unités, modes de paiement : écrans accessibles depuis les paramètres de la ferme.

## 4. Facturation
Les ventes ne peuvent pas être supprimées ; un avoir se fait par une vente en quantités négatives. Import de ventes depuis des documents (offre Gestion).

## 5. API (documentation lue en entier le 14/11/2026)
Documentation : site dédié (8 pages : introduction, authentification, clés, OAuth2, scopes, erreurs, limites, vue d'ensemble des routes). Elle est en **bêta** et peut changer sans préavis.
- Adresse : une seule racine versionnée (0.1beta), HTTPS, JSON ; quelques routes rendent un fichier (facture PDF).
- **Lecture** ouverte aux structures qui ont l'abonnement requis ; **écriture** réservée aux structures qui participent à la bêta (sinon refus « écriture pas ouverte »). Une structure de type AMAP n'a pas accès à l'API.
- Limites par structure, toutes clés confondues : 4 par seconde dans la documentation lue le 14/11 (8 indiqué oralement par OTF le 29/11/2026, à confirmer par écrit, D-024), 30 par minute, par jour 100 avec Gestion, 1 000 avec Pilotage, 500 sinon. Jusqu'à 500 éléments par appel ; relecture incrémentale par « identifiant supérieur à » ; journal des appels de 14 jours visible des administrateurs.
- Authentification : **clé personnelle** (créée par un administrateur dans Données > Intégrations, affichée une seule fois, valable un an, liée à la personne qui l'a créée) ou **OAuth2** avec PKCE pour une application agissant pour plusieurs structures (accès sur demande à OTF, jeton d'une heure). Une clé ou un jeton = une seule structure. Droits de l'administrateur, limités par des **scopes** à quatre domaines, chacun en lecture et en écriture : paramètres, production, vente, gestion. La clé n'est jamais vue ni écrite par Claude.
- **Ressources utiles à notre module** (vente) : ventes et articles de vente, clients, groupes de clients, produits, catégories, unités, catalogues et offres de catalogue, prix personnalisés par client ou groupe, boutiques, ventes de boutique, **boutiques collectives** (producteurs, rayons, catalogues en boutique, commandes de boutique collective réparties en autant de ventes que de producteurs), points de retrait, marchés et ventes en caisse, encaissements, modes de règlement, **mouvements de stock** d'un produit (le produit est un filtre obligatoire), factures et factures électroniques (lecture), événements de vente.
- Ressources de gestion : cahiers et opérations de caisse, comptes et opérations bancaires, rapprochements, écritures et journaux (lecture), exercices, plan comptable, tiers, immobilisations, déclarations de TVA, trames, justificatifs.
- Ressources de production et générales : séries, mises en culture, interventions, récoltes, prévisionnels de récolte, espèces et variétés, itinéraires, matériel, équipe, temps de travail, aides, référentiels de fertilisation et catalogue des produits phytosanitaires.
- Absent de l'API : tournées, lots et DLC, marges, factures fournisseur, duplication de commandes (comme dans l'application).
  - À revoir (17/12/2026) : le code publié d'OTF contient des points de livraison « en tournée », une marque « préparé » sur chaque article d'une vente et les états « préparée » puis « livrée ». À vérifier par l'étude d'écart (ROADMAP étape 3 ter). Les lots et les DLC restent absents : le stock d'OTF est un solde unique par produit.
  - Vérifié le 17/12/2026 au soir (étude d'écart, [ecart-otf-vente.md](ecart-otf-vente.md)) : une « tournée » d'OTF est une zone de livraison à domicile, sans ordre de passage ; la préparation se fait commande par commande ; la case « préparé » d'une ligne ne s'écrit pas par l'API.
- Une collection Postman est publiée par OTF.
- **Mise à jour du 17/12/2026** (documentation de l'API relue sur ce point, D-129) : limites par structure **8 par seconde, 100 par minute, par jour 100 avec Gestion, 2 000 avec Pilotage, 500 sinon** (second passage du même jour : le fichier pour les IA et le code publiés par OTF disent 200 par minute, par jour 500 avec Gestion et 5 000 avec Pilotage ; on retient le plus bas, question posée à OTF) ; pour une boutique collective, le plafond du jour est celui de la meilleure offre parmi ses structures actives ; en cas de dépassement, refus avec le délai à attendre. La **référence détaillée de chaque route** est publique. Un **bac à sable** permet à l'administrateur d'une structure de créer une structure de test avec des données d'exemple, sur une adresse à part, où l'écriture est ouverte. Des **notifications** peuvent être reçues après une commande en boutique (pas sur une structure de test ; abonnement avec une clé personnelle seulement). Le code d'OTF est publié (D-126) : voir [../cooperation-otf/code-otf-libre.md](../cooperation-otf/code-otf-libre.md).
- Aucun accord écrit pour l'écriture dans notre cas : rester en lecture seule. 29/11/2026 : accord oral d'OTF rapporté par François, et limite annoncée de 8 requêtes par seconde ; confirmation écrite à obtenir (D-024).

## 6. Offres
Gestion : 120 € par an HT. Pilotage : 300 € par an HT. Adhésion association à partir de 50 €. Ouverture des abonnements le 16/11/2026 ; toutes les fonctions sont ouvertes jusqu'au 15/11/2026.

## 7. Compléments du 14/11/2026 : menu complet et documentation lue en entier
Voir [couverture.md](couverture.md).

### 7.1 Menu complet de la ferme de test (vu)
- **Accueil** : tableau de bord (bêta), notes, équipe, nouveautés, prévisions météo sur 13 jours.
- **Production** : planning (quotidien, hebdomadaire, annuel, nouveau planning en bêta), plan de culture, plan d'assolement, prévisionnel financier, semences et plants, itinéraires techniques, plan de la ferme, boîte à outils, analyses (temps de travail, cultures).
- **Vente** : Ventes, Clients, Produits, Catalogues, Boutiques en ligne, Caisse enregistreuse, Site internet, E-mailing.
- **Gestion** : facturation électronique, banque, cahiers de caisse, précomptabilité, comptabilité (livre journal, grand livre, balance, immobilisations, synthèse).
- **Paramètres** : administratif, profil, TVA, fonctionnalités, abonnement, production, commercialisation, comptabilité, facturation électronique, exporter les données, importer des données, intégrations (clés d'API : jamais ouvertes).

### 7.2 Écrans vus
- **Produits** : huit types : origine végétale, origine animale, alimentaire transformé, non alimentaire, composé (panier, bouquet), autre, prestation de service, frais de livraison.
- **Paramètres de commercialisation** : devis, bons de livraison et factures (coordonnées, mentions, textes) ; export des commandes en PDF (nombre par page, tri) ; modes de livraison (points de retrait et livraisons proposés aux clients) ; e-mails (messages aux clients et heure d'envoi) ; unités de vente ; modes de règlement ; paiement par carte (Stripe, SumUp) ; cagnottes ; précomptabilité (numéros de compte des ventes et frais de livraison).
- **Fonctionnalités** : production, temps de travail, RH (réservée aux offres Gestion et Pilotage à partir du 16/11/2026) ; en bêta, réservées aux adhérents de l'association OTF : caisse hors ligne, paiement au terminal SumUp, import de ventes (photo de ticket, facture PDF ou message ; réservé à l'offre Gestion), justificatifs.
- **Exporter les données** : par année : plan de culture, assolement, plan de la ferme, temps de travail, interventions, récoltes, ventes, articles vendus, factures, cahiers de caisse ; données intégrales : produits, clients.

### 7.3 Ce que dit la documentation (49 pages lues en entier)
- **Prix** : prix distincts professionnel (HT) et particulier (TTC) ; hiérarchie : prix de base, puis catalogue ou boutique, puis groupe de clients, puis client.
- **Boutiques** : personnelles ou collectives (groupe de producteurs, code d'invitation) ; pas de choix du paiement ni de frais de livraison dans une boutique collective ; paiement en ligne Stripe ou SumUp, liens de paiement (hors boutique collective).
- **Facturation** : acomptes, facturation mensuelle, avoir par vente négative, facturation électronique par la plateforme SUPER PDP. Chorus Pro : pas encore d'envoi automatique, la facture se dépose à la main (D-240, lu le 1/1/2027), ce qui ne sera plus possible à partir du 1er septembre 2027. L'envoi est prévu, sans date : il dépend de la plateforme agréée d'OTF (réponse du 2/1/2027). Pour un client public, le code donne un PDF simple, sans données de facture électronique. Numéro d'engagement et code service : pas de case dans le code du 30/12/2026 ; prévus à la prochaine mise à jour du code, sans date (réponse d'OTF, 2/1/2027).
- **Imports CSV** : produits (champ « distribution » production ou revente ; une réimportation écrase toutes les valeurs), clients, prix, tiers, plan de culture, adhérents d'AMAP.
- **AMAP** : contrats, souscriptions, règlements, permanences, adhésions, formulaire d'inscription.
- **Comptabilité** : treize pages (banque, cahiers de caisse, cahiers reliés à Stripe ou SumUp, import des ventes en écritures, comptabilité d'engagement, justificatifs, immobilisations, TVA, trames, livre des recettes, autoconsommation) ; la comptabilité est en grande partie automatique à partir des ventes rapprochées en banque.
- **Absents de la documentation** : tournées, chargement et livraison mobile, lots et DLC, marge et facture pour le compte d'autres fermes, facture fournisseur, duplication de commandes, disponibilités saisies par plusieurs fournisseurs, consignes.
  - À revoir (17/12/2026) : la documentation ne décrit pas ces fonctions, mais le code publié en contient un début pour les tournées et la préparation (note du § 5).
- **Page d'accueil du site OTF** : mentionne aussi des relevés de prix (prix constatés chez les producteurs utilisateurs) et un outil de recherche d'aides agricoles.

## 8. Non relevé
Écrans avec données (ferme vide), formulaire complet de vente, catalogues et boutiques remplis, site internet, e-mailing, abonnement, intégrations, ferme de démonstration publique d'OTF (une adresse est publiée sur la page d'accueil). 17/12/2026 : ce qui a été lu des sources publiques d'OTF (code, référence de l'API, parcours « Construire ») est listé dans [couverture.md](couverture.md) § 2 bis.
