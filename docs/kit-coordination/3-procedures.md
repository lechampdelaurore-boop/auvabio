# 3. Procédures (versions courtes)

Version du 2/1/2027. La version complète (docs/procedures/ du dépôt) fait foi.

**Aucune procédure n'est validée** : aucune n'a été faite en entier sur nos vrais outils, donc tout est [à vérifier] à l'écran, noms de boutons compris. Sources : vidéos des anciens cadres (A à D), réponses de l'employé et captures de nos écrans (F à J), aide de Socleo.

Pas encore écrites : site internet, commandes de stock aux fermes.

## A. Recopie de la mercuriale de Zandoly dans Socleo, à la main
Trois fois par semaine. Source la plus faible : les images d'une vidéo sans son. La quantité publiée est un plafond de commandes, pas un stock. Par fichier : joindre `6-recopie-mercuriale`.
1. Zandoly › Mercuriale : date de livraison, famille, débouché (« Magasin »). Lire ligne par ligne, jamais les totaux. Ajouter les offres du formulaire de secours, s'il a servi.
2. Socleo › Stock › Approvisionnement : stock présent (colonne « Aujourd'hui »).
3. Quantité à publier = offres des fermes + stock présent, produit par produit.
4. Socleo › Produits › fenêtre « Disponibilité des produits » : choisir « Voir les disponibilités pour », lire la quantité actuelle, saisir la nouvelle quantité disponible et, si besoin, le tarif fournisseur.
5. Appliquer ou Valider (différence non établie ; Annuler pour sortir), puis contrôler la liste des produits.
Pièges : faute de frappe (un « 28 » saisi « 8 ») ; variante confondue (RHD, TRANSFO, PALOX…). Piste non essayée : « Modifier la quantité disponible » avec « ajuster au stock du jour ».

## B. Répartition du matin (vers 9 h, chaque jour de vente)
Ouvrir : Socleo Commandes (deux onglets : modifier, statistiques) et Produits ; Zandoly Consultation des offres et Rapport répartition.
1. Socleo › Commandes : date de livraison client, Vue produit.
2. Retirer du filtre les clients déjà envoyés (attention s'ils ont aussi du frais non envoyé, comme des salades).
3. **Sorties de stock d'abord**, lot le plus ancien d'abord. Ce qui n'arrive que le jour de la livraison passe en transit. Plusieurs lignes à la fois : « Modifier le suivi logistique ».
4. Produit sans lot : Stock › activer le stock par lot, puis actualiser.
5. Zandoly › Consultation des offres (date, débouché). Une seule ferme a proposé : lui attribuer.
6. Plusieurs fermes : Rapport répartition pour la planification, et les ventes dans Socleo (filtre sur le type de produit, tous débouchés). Ventes proches de la planification : prorata = ventes ÷ planification totale × planification de chaque ferme. Sinon, attendre le soir.
7. Produit pas encore réparti : le laisser au compte de régulation.
8. Manque (aléa) : quantité livrée à 0, motif « aléa » (champ à trouver), compte de régulation. Ne jamais dire au client quelle ferme a manqué. Une fois les clients prévenus, **supprimer ces lignes avant la facturation** (filtre « commande invalide » pour les revoir).
9. Client sous appel d'offres touché : prévenir le responsable commercial.
10. Arbitrer un manque : priorité aux clients conventionnés ; ne pas pénaliser toujours le même ; mieux vaut refuser une ligne entière que livrer une fraction infime.
11. Changer de ferme : changement de fournisseur sur la ligne, puis « producteur principal » sur la fiche produit, pour que les commandes suivantes aillent à cette ferme [doc].
12. Prévenir les clients touchés en une fois (modèle « aléa »).
13. Vers midi : précommande aux fermes dont les commandes ne bougeront plus.

## C. Répartition du soir (environ une demi-heure)
**Pas avant la fermeture des commandes** : 17 h dans la vidéo ; heures actuelles de chaque tournée dans `0-reperes-auvabio`.
1. Livraison du lendemain : qui a commandé ? Un client important manque : prévenir le responsable commercial **avant** de répartir.
2. Vue produit : sorties de stock d'abord.
3. Stock épuisé et nouveau lot attendu : lignes en transit avec la **date réelle de livraison de la ferme**, puis décompter ces colis dans l'entrée de stock de ce jour.
4. Noter les stocks bas, pour les commandes de stock aux fermes.
5. Zandoly › Consultation des offres à la date de livraison de la ferme : tout ce qui est offert est vendu ? Rien à calculer.
6. Sinon, Rapport répartition, en semaine, par type de produit : prorata comme le matin, sans dépasser l'offre de chaque ferme, en commençant par les plus petites.
7. Attribuer comme le matin (fournisseur, quantités, « producteur principal »). Éviter deux fermes pour un même client (remises « bons plans »).
8. Envoyer les bons de commande (bouton enveloppe) : « transmettre uniquement les nouveautés » **décoché** en général (le bon complet remplace le précédent), coché seulement après un envoi séparé ; rien à une ferme dont les lignes sont passées en stock.
9. Prévenir les clients d'un manque. Pour tout courriel, se mettre en copie : Socleo n'en garde pas.
10. Dernier contrôle : remettre les clients écartés dans la vue, tout doit être au point vert (penser aux salades).
11. Livraison du lendemain : nombre de clients et poids total. Repères des anciens cadres : jusqu'à 12 clients, un chauffeur ; camion d'environ 900 kg ; plusieurs chargements au-delà de 2 tonnes. Tournée trop lourde : prévenir le chauffeur dès 16 h. Qui décide d'une aide : non établi.

## D. Inventaire hebdomadaire (mardi et/ou vendredi, après le retour de tournée)
**Ne pas facturer avant l'inventaire** : une commande facturée verrouille ses lots.
1. Contrôler les entrées en stock depuis le dernier inventaire avec le cahier des entrées ; corriger dans Socleo ce qui n'a pas été livré comme prévu.
2. Comparer le cahier d'inventaire, ligne par ligne (ferme, produit, lot, caisses), à Socleo › État de stock. Attention : unités ou colis.
3. Bon nombre, bon lot : surligner. Bon nombre, lots inversés : si déjà facturé, prévenir seulement le préparateur ; sinon entrée sur le bon lot et sortie sur l'autre.
4. Nombre différent : recompter ; demander au préparateur (colis abîmés, palette « à récupérer »), puis à la ferme ; chercher une commande annulée dont la sortie de stock est restée.
5. Écart inexpliqué : la pratique était une commande au compte de régulation, motif « disparu » ; l'aide de Socleo prévoit « Saisir une perte » [lequel utiliser : à vérifier]. On a jusqu'à la facturation (vers le 15) pour élucider ; après, l'association paie la perte.
6. Produit en trop : entrée de stock du jour, avec le bon lot.
7. Saisie : État de stock › cocher › « Saisir un inventaire », **datée de la veille** si on le fait le matin.
8. Signaler au préparateur les lots inversés ou mal rangés ; noter les produits à recommander.

## E. Facturation mensuelle des prestations aux fermes (fin de mois)
Fichier à joindre : `7-facturation-prestations`.

## F. Préparation des commandes et chargement (chaque jour de livraison)
Prépare : le chauffeur-livreur (l'employé aussi). Imprime : la coordination. Après la répartition du soir et la tournée construite.
1. Socleo › Commandes, date du jour, Éditer : bon de préparation en colis, par produit, avec la zone ; bons de livraison client et synthèse transporteur, avec « Ordonner et filtrer avec la tournée » sur la tournée du jour.
2. Synthèse : nom, adresse, nombre de colis et poids de chaque client obligatoires (loi), plus téléphone et observations.
3. Bon de préparation : « O » = sort du stock ; sans marque = apport d'une ferme. Code court des lignes du stock : sens inconnu.
4. Stock d'abord, avant l'arrivée des fermes, bon lot (le plus ancien devant). Prendre le total du produit, le répartir sur les piles des clients (ordre alphabétique), cocher le papier.
5. Colis non conforme : de côté, la coordination le retire par une commande au compte de régulation. Manque : le noter, la coordination prévient le client.
6. Compter chaque pile contre le bon de livraison du client [total par client sur le bon : à vérifier].
7. Charger, avec ce qui voyage en plus (transit, caisses vides, matériel). Ordre de chargement et écran « Chargement » : inconnus. Repères de poids : C, étape 11.
Pièges : lots inversés ; colis abîmé non noté ; produit à l'unité pesant 0 g.

## G. Construire la tournée et livrer
Le chauffeur-livreur ; construction la veille l'après-midi.
1. Socleo › Commandes, date du lendemain, Vue client, icône « Écran dédié » : partir du plan du secteur.
2. Clients à gauche = livrés, à droite = exclus (« non livré ») : **un client laissé à droite disparaît des documents sans alerte**. Vérifier que chaque client qui a commandé est à gauche.
3. Ordonner par glisser-déposer ; « Enregistrer la tournée existante » (ou « comme une nouvelle tournée » pour un remplacement) ; ne pas garder de plans d'un seul jour. « Supprimer la tournée » est définitif.
4. Vérifier la charge (C, étape 11).
5. Le jour : téléphone, « Suivi des livraisons », date, tournée, « Démarrer ». Pour chaque client : produits (colis), emballages déposés et récupérés par type (GH, GB, PH, PB, palox), réserve si refus, réceptionnaire, signature, « Valider » (la commande passe à « Livré »).
6. Ne pas quitter l'écran ni mettre en pause avant « Valider » : saisie perdue.
7. Fin : tournée « Terminée » dans Socleo › Tournées ; dire à la coordination ce qui revient au bâtiment.
Inconnu : client qui commande après la construction de la tournée ; où arrivent les réserves ; suite d'un client non livré ; nombre de véhicules.

## H. Réception et agréage des livraisons des fermes
Le chauffeur-livreur ou l'employé, à chaque livraison (souvent hors créneau). Deux cas : apport pour la livraison du lendemain (va à la préparation) ; entrée en stock (commande de réapprovisionnement au compte « z#stock », visible dans Commandes à sa date).
1. Avant : Commandes, date « livraison fournisseur », Vue fournisseur : qui doit livrer quoi.
2. À l'arrivée : une pile = un produit ; produit, colis, type de caisse et étiquetage **exactement** comme le bon de commande ; son colisage prévaut sur la fiche d'agréage.
3. Agréer avec la fiche d'agréage ; en cas de doute, voir les photos ou l'appel de la ferme avant de refuser.
4. Non conforme : de côté, prévenir la ferme ; pour une entrée en stock, supprimer la ligne d'entrée du compte z#stock. Pour un apport du lendemain : inconnu.
5. Noter dans le cahier des entrées ; lot = lettre du mois + jour ; ranger dans la bonne zone, anciens devant, étiquette de lot. La date d'entrée doit être juste : la règle des 15 jours en dépend.
6. Livré autre chose que prévu : corriger la commande de réapprovisionnement (quantité, poids, lot, DLC) [après validation : à vérifier]. Jamais d'entrée déclarée par un inventaire.
Pièges : lots mal rangés ; portes des chambres laissées ouvertes.

## I. Facturation des clients à la quinzaine (le 15 et le 31)
L'employé, avec les droits de comptabilité. **Jamais avant l'inventaire** : « Clôturer » ne se défait pas. Écrans jamais vus : tout est [doc].
1. Commandes : livraison client, période Libre sur la quinzaine, non facturées.
2. Saisir quantités et poids livrés ; supprimer les lignes à 0 (« aléa »).
3. Vérifier les lignes à la main : « Transport » (sauf enlèvement sur place et gros client concerné), emballages du grossiste, « bons plans ». Deux fermes, même produit : garder deux lignes.
4. Cocher, « Sélectionnez une action » › « Générer les factures clients » ; fenêtre « Clôturer les commandes » : mode (globale : une par client et par quinzaine), date (jamais avant la facture précédente), échéance ; **ne pas cocher « Générer le versement »** si le client n'a pas payé ; « Clôturer ».
5. Comptabilité › Factures : cocher, « Envoyer les factures par mail ». Clients publics : Chorus Pro [à vérifier].
6. Règlements : « Saisir un versement » ou l'icône en bout de ligne (sauf paiement en ligne, saisi tout seul).
7. Impayés : 15 jours après l'échéance, à la quinzaine suivante, même envoi, case « Relance ». Somme perdue : en général pour l'association ; ni avoir, ni retenue à la ferme.
8. Erreur après coup : avoir au client tout de suite [façon : à vérifier]. À la charge de la ferme : ligne en moins sur sa facture d'apport du mois suivant, commission recalculée.

## J. Saisir une commande reçue par courriel ou par téléphone
L'employé, au fil de l'eau. Heures de fermeture des commandes : `0-reperes-auvabio`.
1. Bonne **date de livraison** d'abord (piège : commande du vendredi passée le mercredi sur les disponibilités de l'Allier). Socleo peut obliger à choisir la date avant la commande [doc].
2. Après la fermeture : seulement sur les produits qui ont encore des disponibilités.
3. Commandes › « Nouvelle commande » : client, date, filtres, pastilles, plus et moins, « Détail » ; « Commande type » si le client en a une ; ligne « Transport » si le client n'en est pas dispensé ; « Valider ».
4. Saisie après la répartition du soir : attribuer les lignes et envoyer le complément du bon de commande à la ferme (« transmettre uniquement les nouveautés » coché) [à vérifier].
5. Modifier : crayon au bout de la ligne (jamais une commande facturée). Commande qui revient : « Dupliquer la commande » en récurrence.

## K. La vente du jeudi, dans l'ordre
Les fermes livrent le **jeudi**, les clients le **vendredi** (Puy-de-Dôme 2). Heures : `0-reperes-auvabio`.
**Deux dates** : jeudi dans Zandoly et en « livraison fournisseur » ; vendredi en « livraison client » dans Socleo.
1. Lundi, puis mardi : offres des fermes. Zandoly les ferme toutes le mardi à 14 h 30, une heure après l'heure dite aux fermes [voulu ou non : inconnu].
2. Mardi après la fermeture, ou mercredi matin [moment à vérifier] : contrôler les offres, puis A. Avant cela, le site montre les disponibilités de l'Allier.
3. Mercredi matin : B, en regardant d'abord les commandes passées avant la mise à jour. Jusqu'à la fermeture : J pour les commandes reçues par courriel ou téléphone. Ensuite : C et les bons de commande.
4. Jeudi : H à chaque arrivée, y compris les colis du nord de l'Allier, qui viennent par l'autre plateforme ; G (construction), puis F. Les premiers clients du vendredi sont livrés vers 6 h : préparer dès le jeudi.
5. Vendredi : G (livraison), retours, inventaire (D) s'il est prévu.
