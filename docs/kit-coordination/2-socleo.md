# 2. Socleo : aide-mémoire

Version du 23/12/2026. Comptabilité, Paramétrage, Site et Livraisons n'apparaissaient pas dans les menus consultés.

## Vocabulaire
- Fermes = fournisseurs (ou producteurs) ; équipe = coordinateurs.
- BL : bon de livraison ; BCF : bon de commande fournisseur (envoyé à la ferme) ; DLC / DDM : dates limites.
- Circuit d'une ligne : livraison directe (de la ferme au client), transit (par le bâtiment, sans stock), réception en stock, expédition de stock (sortie de stock).
- Comptes techniques : « Auvabio - Compte régulation » pour **toutes les sorties autres que les commandes** (manques, colis non conformes, déclassements : commentaire « - ou + 15 jours » et prix changé à la main) ; « z#stock » pour les entrées en stock ; « z#sortie stocks » n'est pas utilisé.
- Pastilles : verte = disponible ou bon ; orange = en attente ou sensible ; rouge = indisponible (le sens varie selon l'écran).

## Menu [vu]
Commandes · Etat · Stock (État de stock, Approvisionnement) · Tournées (Tournées, Chargement, Livraisons) · Produits · Activités · Demandes · Membres · Assistance.

## Commandes (l'écran central)
- En haut [vu] : type de date (livraison client, livraison fournisseur, facturation client ou fournisseur, DLC/DDM), période (Jour, Semaine, Mois, Libre), montants affichés.
- Cinq vues [vu] : client, fournisseur, produit (sert à la répartition), Synthèse, Statistiques.
- Filtres (Afficher / Cacher) [vu] : état (dont les invalides : brouillon, rétractée, annulée), notification (notifiée, non notifiée, modifiée depuis), groupe de clients, fournisseur, mode logistique. Des favoris (filtres enregistrés) existent déjà.
- Actions en lot : cocher des lignes, puis « Sélectionnez une action » : Dupliquer la commande, Détailler le lot, Modifier le suivi logistique (seule action d'un compte à droits limités) [vu] ; Générer les factures clients… [doc]
- Modifier une ligne : crayon au bout de la ligne. Quantité **livrée** et quantité **commandée** sont deux champs : mettre la livrée à 0 garde la commande [doc].
- Changer de ferme sur une ligne : action de changement de fournisseur ; pour que les commandes suivantes aillent à cette ferme, la mettre « producteur principal » sur la fiche produit [doc].
- **Une commande facturée est clôturée** : plus aucune modification ; le numéro de facture remplace le crayon [doc].
- Importer des commandes (Autres › Importer) en crée toujours : le même fichier importé deux fois les crée deux fois, sans annulation [doc].

## Stock
- État de stock [vu] : niveau par produit, lot, zone (CC chambre chaude, CF chambre froide, EP entrepôt), date du dernier inventaire. Produits en rupture masqués : cocher « Afficher les produits en rupture ». Affichage Stock / Stock + Transit / Transit. Double flèche = mouvements.
- Approvisionnement [vu] : Aujourd'hui, Rec. (réceptions prévues), Exp. (expéditions prévues), Dans le futur, Risque de rupture. Bouton Nouvelle entrée en stock [doc].
- Saisir un inventaire : État de stock › cocher › « Saisir un inventaire ». **Le matin, le dater de la veille.** Impossible d'en saisir un antérieur à un inventaire existant. Il corrige des écarts, il ne déclare jamais une entrée (pour cela : Nouvelle entrée en stock) [doc].
- Lots : rapprochés du plus ancien au plus récent ; numéros au format jour-mois [doc]. Lettre du mois en tête (A = janvier…) : habitude maison [à vérifier].
- Produits à stock nul et sans mouvement **retirés automatiquement le 1er du mois** (alerte cinq jours avant) ; pour l'éviter, « Mettre à jour l'inventaire » ; sinon, réactiver le stock du produit [doc]. Un conditionnement différent = une fiche produit différente.

## Tournées
États : Nouvelle, En cours, En pause, Terminée. Les écrans Chargement et Livraisons sont faits pour le téléphone (vides sur ordinateur) ; quitter l'écran ou mettre en pause **perd la saisie**.

## Membres, messages [doc]
Fiches clients et fermes ; « Envoyer un message » en lot ; modèles de courriels. **Socleo ne garde pas les courriels envoyés : se mettre en copie.** Une option de la fiche d'une ferme masque son nom sur les documents des clients.

## Boutons qui écrivent ou ne se défont pas
Clôturer · Saisir un versement · Nouveau versement · Nouvelle facture · Pointage automatique · **Archiver (irréversible)** · Importer · Valider (commande, entrée en stock, disponibilités) · Envoyer (bons de commande, courriels) · Saisir un inventaire · Saisir une perte · « Calcul des emballages réemployables » (recréé à chaque clic : un seul clic) · Supprimer la tournée.
Options dangereuses : « Supprimer définitivement les produits absents du fichier » (import de produits) ; « Forcer la mise à jour du tarif client » (import de commandes) ; inventaire par fichier : tout lot absent du fichier est remis à zéro.

## Caisses consignées
Produits GH, GB, PH, PB : des quantités **négatives** au retour des caisses sont normales, ne pas les « corriger ». [vu]

## Ce qu'on ne sait pas encore
Les droits exacts du compte de l'employé ; si le service « disponibilités par fournisseur » est activé chez nous ; le sens exact du « point vert » du contrôle du soir.
