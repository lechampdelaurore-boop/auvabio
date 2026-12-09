# 2. Socleo : aide-mémoire

Version du 5/12/2026, mise à jour le 9/12/2026 (réponses de Romain au questionnaire), tirée de la carte docs/outils/socleo.md (relevé du 14/11/2026 avec un compte de coordination en consultation seule), de l'aide en ligne et des manuels de Socleo lus en entier, et d'une ouverture du 2/12/2026 avec un compte à droits limités. Les modules Comptabilité, Paramétrage, Site et Livraisons n'apparaissaient pas dans les menus consultés : ce qui les concerne vient de la documentation [doc]. L'adresse du site est dans `0-reperes-auvabio`.

## Vocabulaire
- Les fermes sont des **fournisseurs** (ou producteurs). Les membres de l'équipe sont des **coordinateurs**.
- **BL** bon de livraison ; **BCF** bon de commande fournisseur (envoyé à la ferme) ; **DLC / DDM** dates limites.
- **Circuit d'une ligne** : livraison directe (ferme → client), **transit** (par le bâtiment, sans stock), réception en stock, **expédition de stock** (sortie de stock).
- Comptes techniques : « Auvabio - Compte régulation » sert à **toutes les sorties autres que les commandes** (manques, colis non conformes, déclassements : commentaire « - ou + 15 jours » et prix changé à la main) ; « z#stock » sert aux **entrées en stock** ; « z#sortie stocks » n'est pas utilisé (Romain, 8/12/2026).
- Pastilles : verte = disponible ou bon ; orange = en attente ou sensible ; rouge = indisponible (le sens varie selon l'écran).

## Menu [vu]
Commandes · Etat · Stock (État de stock, Approvisionnement) · Tournées (Tournées, Chargement, Livraisons) · Produits · Activités · Demandes · Membres · Assistance.

## Commandes (l'écran central)
- En haut [vu] : **type de date** (livraison client, livraison fournisseur, facturation client ou fournisseur, DLC/DDM), période (Jour, Semaine, Mois, Libre), montants affichés.
- **Cinq vues** [vu] : Vue client, Vue fournisseur, **Vue produit** (sert à la répartition), Synthèse, Statistiques.
- **Filtres** (Afficher / Cacher) [vu] : état de la commande (dont les invalides : brouillon, rétractée, annulée), notification (notifiée, non notifiée, modifiée depuis la notification), groupe de clients, fournisseur, mode logistique. Des **favoris** (filtres enregistrés) existent déjà.
- **Actions en lot** : cocher des lignes, puis la liste « Sélectionnez une action ». Vus le 14/11 : Dupliquer la commande, Détailler le lot, Modifier le suivi logistique [vu]. Le 2/12, avec un compte à droits limités, seule « Modifier le suivi logistique » était proposée [vu]. Selon la documentation, aussi Générer les factures clients… [doc]
- **Modifier une ligne** : crayon au bout de la ligne. La quantité **livrée** et la quantité **commandée** sont deux champs différents : mettre la livrée à 0 garde la trace de la commande [doc].
- **Changer de ferme sur une ligne** : action de changement de fournisseur [doc]. Pour que les commandes suivantes aillent à cette ferme : la mettre « producteur principal » sur la fiche produit [doc].
- **Une commande facturée est clôturée** : plus aucune modification possible ; à la place du crayon, le numéro de facture [doc].
- Importer des commandes (Autres › Importer) **crée** des commandes et n'en modifie jamais ; importer deux fois le même fichier les crée deux fois, sans annulation [doc].

## Stock
- **État de stock** [vu] : niveau par produit, lot, zone (CC chambre chaude, CF chambre froide, EP entrepôt), date du dernier inventaire. Les produits en rupture sont masqués : cocher « Afficher les produits en rupture ». Affichage Stock / Stock + Transit / Transit. Icône double flèche = mouvements ; icône réglage = seuils.
- **Approvisionnement** [vu] : colonnes Aujourd'hui, Rec. (réceptions prévues), Exp. (expéditions prévues), Dans le futur, Risque de rupture. Bouton **Nouvelle entrée en stock** [doc].
- **Saisir un inventaire** : État de stock › cocher › « Saisir un inventaire ». **Le matin, dater l'inventaire de la veille.** Impossible de saisir un inventaire antérieur à un inventaire existant. L'inventaire corrige des écarts, il ne déclare jamais une entrée (pour cela : Nouvelle entrée en stock) [doc].
- **Lots** : rapprochés dans l'ordre chronologique, le plus ancien d'abord ; numéros générés au format jour-mois [doc]. La lettre du mois en tête du numéro (A = janvier…) serait une habitude maison [à vérifier].
- Produits à stock nul et sans mouvement **retirés automatiquement le 1er du mois** (alerte cinq jours avant) ; pour l'éviter, « Mettre à jour l'inventaire » ; sinon, réactiver le stock du produit [doc].

## Tournées [vu + doc]
Tableau de bord des tournées (états Nouvelle, En cours, En pause, Terminée). Plans de tournée : Commandes › Vue client › date › icône « Écran dédié ». Un client classé « non livré » est exclu des documents sans alerte visible. Les écrans **Chargement** et **Livraisons** sont faits pour le téléphone (vides sur ordinateur) ; les données sont **perdues si l'on quitte l'écran** ou met la tournée en pause.

## Produits [vu + doc]
Catalogue avec délai de commande, tarif fournisseur, prix de vente HT, marge. Un conditionnement différent = une fiche produit différente. Fenêtre **« Disponibilité des produits »** (quantité disponible actuelle, quantité des fournisseurs, nouvelle quantité, tarif fournisseur ; boutons Appliquer, Valider, Annuler, rôle exact de chacun [à vérifier], fenêtre connue par les images d'une vidéo) : sert à la recopie de la mercuriale (voir `3-procedures`).

## Membres, messages [doc]
Fiches clients et fermes ; action « Envoyer un message » en lot ; modèles de courriels. **Socleo ne garde pas les courriels envoyés : se mettre en copie.** Sur la fiche d'une ferme, une option masque son nom sur les documents des clients.

## Facturation, versements [doc, écrans pas vus chez nous]
Commandes › cocher › « Générer les factures clients » › fenêtre « Clôturer les commandes » › **Clôturer**. Avant : ajuster les quantités réellement livrées et faire l'inventaire (une commande facturée verrouille ses lots). Ne pas cocher « Générer le versement » si le client n'a pas payé. Une facture ne peut pas être datée avant la précédente. Versements : icône en bout de ligne ou « Saisir un versement ». Paiement en ligne : versement automatique, ne pas le ressaisir.

## Boutons qui écrivent ou ne se défont pas
Clôturer · Saisir un versement · Nouveau versement · Nouvelle facture · Pointage automatique · **Archiver (irréversible)** · Importer · Valider (commande, entrée en stock, disponibilités) · Envoyer (bons de commande, courriels) · Saisir un inventaire · Saisir une perte · « Calcul des emballages réemployables » (recréé à chaque clic : un seul clic) · Supprimer la tournée.
Options dangereuses : « Supprimer définitivement les produits absents du fichier » (import de produits) ; « Forcer la mise à jour du tarif client » (import de commandes) ; inventaire par fichier : tout lot absent du fichier est remis à zéro.

## Caisses consignées
Produits GH, GB, PH, PB : des quantités **négatives** au retour des caisses sont normales, ne pas les « corriger ». [vu]

## Ce qu'on ne sait pas encore
Les droits exacts du compte de Romain ; les noms exacts de plusieurs boutons de facturation ; si le service « disponibilités par fournisseur » est activé chez nous ; le sens exact du « point vert » du contrôle du soir.
