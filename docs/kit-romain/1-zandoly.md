# 1. Zandoly : aide-mémoire

Version du 5/12/2026, tirée de la carte docs/outils/zandoly.md (relevé du 14/11/2026 avec un compte de ferme, en lecture seule), de la vérification du 30/11/2026 et de l'extraction du 3/12/2026. Le relevé n'a pas été fait avec un compte administrateur : un écran absent ici veut dire « pas vu », pas « n'existe pas ». L'adresse du site est dans `0-reperes-auvabio`.

## À quoi sert Zandoly
- Chaque ferme annonce sa production prévue de la campagne : la **Planification** (campagne de mai à avril, un produit planifiable, un débouché, des quantités par mois).
- Avant chaque livraison, chaque ferme propose ce qu'elle peut livrer : l'**Offre** (date de livraison, débouché, lignes produit, prix, quantité, unité).
- Les rapports regroupent les offres par date de livraison : c'est la **mercuriale**, recopiée dans Socleo.
- Commandes des clients, facturation, tournées : tout se fait dans Socleo. Zandoly contient quelques ventes, mais elles s'arrêtent fin octobre 2026. [vu]
- Aucune aide intégrée : le menu « Aide » ne contient que « À propos » et « Raccourcis clavier ». [vu]

## Page d'accueil (espace « Auvabio ») [vu]
Raccourcis : **Saisir une offre**, **Consultation des offres**, **Mercuriale**, **Rapport planification**, **Rapport répartition**.
Cartes de liens : Données fermes (Liste des offres, Planification, Stocks longue conservation), Rapports, Référentiels (Produits), Paramètres (Produits planifiables, Utilisateurs).
Recherche en haut : « Rechercher (Ctrl + G) ». Sur une fiche, le bouton **Enregistrer** est en haut à droite ; « Non sauvegardé » à côté du titre veut dire que rien n'est encore enregistré.

## Les écrans utiles
- **Consultation des offres** : qui propose quoi pour une date de livraison. Filtres : date de livraison, famille, produit, ferme, débouché. Attention : le filtre « Débouché » ne propose pas « Maraîchers », alors qu'une offre peut porter ce débouché [vu le 30/11] : ces offres peuvent passer inaperçues. Bouton « Mercuriale » pour basculer. [vu]
- **Mercuriale** : la même chose avec le prix. C'est la sortie la plus proche de ce qu'on recopie dans Socleo. [vu] **Piège** : la colonne « Total » est en kilos ou en unités (colis × contenance), pas en euros, et la ligne de total du bas additionne des prix unitaires : elle n'a aucun sens. Recopier ligne par ligne, jamais à partir des totaux. [vu le 30/11] Avec un compte de coordination, le menu du rapport doit proposer **Exporter** (fichier CSV ou Excel) [doc : configuration de Zandoly, à vérifier à l'écran].
- **Rapport répartition** : par période et débouché, compare planifié, offert et vendu par ferme et par produit, avec le rapport ventes / planification. [vu]
- **Rapport planification** : quantités prévues, par mois ou par semaine. Lent (jusqu'à environ 10 secondes). [vu]
- **Liste des offres** : une ligne par offre, identifiant `AAAAMMJJ-FERME`, statut **Brouillon** ou **Soumis**. Filtres : date de livraison, débouché, producteur. [vu]
- **Fiche d'une offre** : date de livraison et débouché obligatoires (Magasin, Restauration collective, Transformation, Maraîchers) ; tableau des lignes ; journal des modifications (qui, quand). [vu]
- **Stocks longue conservation** : fiche par campagne, ferme, entrepôt, produit planifiable, quantité initiale, nombre de palox ; onglets « Détail du stock » et « Ventes ». [vu, liste vide pour le compte de ferme]
- **Produits** (environ 960 fiches, dont environ 200 désactivées) et **Produits planifiables** (environ 210). [vu]

## Pièges connus
1. **Une offre soumise n'est plus modifiable** (« Cette fiche n'est plus modifiable »). Pour la reconduire : « Dupliquer cette offre ». Qui peut corriger une offre soumise (un administrateur ?) : [à vérifier].
2. **Variantes d'un même produit** : suffixes RHD (restauration collective), TRANSFO (transformateurs), HL (fiches désactivées), PALOX (200 à 250 kg), « avec étiquette EAN », « (Conversion) », « (botte) », gros ou petit calibre. Bien regarder le suffixe et le conditionnement avant de lire ou de recopier une quantité. Le sens exact de chaque suffixe est [à vérifier].
3. **Colonne « Ventes » du rapport répartition** : ne pas s'y fier. Les ventes enregistrées dans Zandoly s'arrêtent fin octobre 2026 ; les ventes se lisent dans Socleo. [vu le 3/12]
4. **Filtrer sur le produit planifiable (le type de produit), pas sur une variété**, quand on compare planification et ventes : la planification porte sur l'ensemble du type. [à vérifier]
5. **Filtre « Campagne »** : d'après l'éditeur (3/12), la campagne par défaut est désormais « globale » : choisir la campagne voulue, sinon les campagnes se mélangent. [doc de l'éditeur]
6. **Unités** : K = kilo, U = unité. Un colis n'a pas le même poids d'un produit à l'autre (le facteur de conversion est sur la fiche produit).

## Pannes récentes (à connaître)
- 30/11/2026 : Zandoly a changé d'adresse ; l'ancienne adresse redirige pour un temps. Ce jour-là, des offres ont semblé perdues et les rapports répartition et planification restaient sur « Chargement… ». Les rapports remarchaient le 3/12 au soir [vu]. D'après l'éditeur, les offres « perdues » venaient du cache des navigateurs [doc de l'éditeur, non vérifié].
- 4/12/2026 : nouvelle panne intermittente.
- Si une offre semble manquer : recharger complètement la page, puis la chercher dans la **Liste des offres** (statut Brouillon ou Soumis). Si elle n'y est pas, demander à la ferme. [à vérifier]
- Si Zandoly ne répond plus : voir `0-reperes-auvabio`, rubrique « En cas de panne ».
- **Offres reçues par le formulaire de secours** : elles ne sont pas dans Zandoly. Avant de recopier ou de répartir, les rapprocher de celles de Zandoly : le 30/11, il y avait des lignes présentes d'un seul côté, des quantités différentes et des doublons possibles. En cas d'écart, demander à la ferme laquelle fait foi.

## Ce qu'on ne sait pas encore
Qui valide les offres et quand ; comment les prix sont fixés ; le rôle précis du stock longue conservation ; les droits de chaque type de compte ; le sens de « (Conversion) ».
