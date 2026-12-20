# 3. Procédures (versions courtes)

Version du 5/12/2026, mise à jour le 9/12/2026 (réponses de Romain au questionnaire), puis le 20/12/2026 (F et G : préparation et chargement, tournée et livraison, D-172 ; H : réception et agréage, D-173 ; I : facturation des clients, D-174 ; J : saisie des commandes, D-175). Versions courtes des procédures de docs/procedures/ ; en cas de doute, la version complète fait foi.

**Aucune de ces procédures n'est validée.** Elles ont été reconstituées d'après les vidéos des anciens cadres (septembre et octobre 2026 ; pour la mercuriale, les seules images d'une vidéo sans son) et, pour la facturation, d'après une démonstration de l'éditeur de Socleo sur un site de démonstration (2025), puis recoupées avec la documentation de Socleo et de Zandoly. F à J viennent des réponses de Romain, du pense-bête des fermes, de ce que François a décrit sur des captures de nos écrans et de l'aide de Socleo, sans vidéo. Aucune n'a encore été faite en entier sur nos vrais outils. Noms de boutons et étapes : **à vérifier** à l'écran. Les règles de répartition sont la pratique des anciens cadres, pas des règles validées par le bureau.

Pas encore écrites : vente du jeudi, site internet (boutique en ligne), commandes de stock aux fermes, recopie par fichier.

---

## A. Recopie de la mercuriale de Zandoly dans Socleo (disponibilités et tarifs)
Trois fois par semaine (jours et moment exacts : [à vérifier]). Source la plus faible : reconstituée d'après les seules images d'une vidéo sans son.
1. Zandoly › **Mercuriale** : choisir la date de livraison, la famille, le débouché (« Magasin »). Lire ligne par ligne : la colonne « Total » n'est pas en euros et la ligne de total du bas n'a pas de sens. Penser aux offres reçues par le formulaire de secours, s'il a servi.
2. Socleo › Stock › **Approvisionnement** : lire le stock présent (colonne « Aujourd'hui »).
3. Pour chaque produit, calculer la quantité à publier = offres des fermes + stock présent.
4. Socleo › Produits › fenêtre **« Disponibilité des produits »** : choisir le périmètre (« Voir les disponibilités pour »), saisir la **nouvelle quantité disponible** et, si besoin, le **tarif fournisseur**.
5. **Appliquer** ou **Valider** (différence non établie), puis contrôler la liste des produits.
Pièges : faute de frappe (un « 28 » saisi « 8 ») ; variante de produit confondue (RHD, TRANSFO, PALOX…). Piste non essayée : action « Modifier la quantité disponible » avec « ajuster au stock du jour ».

## B. Répartition du matin (vers 9 h, chaque jour de vente)
But : vérifier que ce qui est commandé existe, attribuer les lignes aux fermes, repérer les erreurs, prévenir tôt les clients d'un manque. Ouvrir : Socleo Commandes (deux onglets : un pour modifier, un pour les statistiques), Socleo Produits, Zandoly Consultation des offres et Rapport répartition.
1. Socleo › Commandes : **date de livraison client** voulue, **Vue produit**.
2. Retirer du filtre les clients déjà envoyés (attention s'ils ont aussi des produits frais non envoyés, comme des salades).
3. **Sorties de stock d'abord** : lot le plus ancien d'abord. Ce qui n'arrive que le jour de la livraison passe en **transit**, pas en sortie de stock. Plusieurs lignes à la fois : action « Modifier le suivi logistique ».
4. Produit sans lot : Stock › activer le stock par lot, puis actualiser.
5. Zandoly › Consultation des offres (date, débouché). Une seule ferme a proposé : lui attribuer. Plusieurs : voir le rapport répartition.
6. Plusieurs fermes : lire les **ventes dans Socleo** (filtre sur le type de produit, tous débouchés), pas dans Zandoly. Si les ventes sont proches de la planification, répartir au prorata : ventes ÷ planification totale × planification de chaque ferme. Sinon, attendre 17 h.
7. Produit pas encore réparti : le laisser au **compte de régulation**.
8. Manque (aléa) : quantité livrée à 0, motif « aléa » (champ motif [à vérifier]), produit au compte de régulation. Ne jamais dire au client quelle ferme a manqué. Ces lignes à 0 sont à **supprimer avant la facturation**, une fois les clients prévenus (le filtre « commande invalide » permet de les revoir).
9. Client sous appel d'offres touché : prévenir le responsable commercial.
10. Manque à arbitrer : priorité aux clients conventionnés ; ne pas pénaliser toujours le même ; mieux vaut refuser une ligne entière que livrer une fraction infime.
11. Changer de ferme : action de changement de fournisseur ; puis « producteur principal » sur la fiche produit.
12. Prévenir les clients touchés en une fois (modèle de courriel « aléa »), en se mettant en copie.
13. Vers midi : précommande aux fermes dont les commandes ne bougeront plus.

## C. Répartition du soir (pas avant 17 h)
Avant 17 h le site de commande est ouvert : ne rien répartir. Durée : environ une demi-heure.
1. Date de livraison du lendemain : qui a commandé ? Un client important manque : prévenir le responsable commercial **avant** de répartir.
2. Vue produit : sorties de stock d'abord.
3. Stock épuisé et nouveau lot attendu : lignes en **transit** avec la **date réelle de livraison de la ferme**, puis décompter ces colis dans l'entrée de stock de ce jour.
4. Noter les stocks bas (commandes de stock aux fermes : lundi et jeudi matin en saison de stock).
5. Zandoly › Consultation des offres à la date de livraison de la ferme : tout ce qui est offert est vendu ? Rien à calculer.
6. Sinon, Zandoly › Rapport répartition, en semaine, par **type de produit** : prorata comme le matin, sans dépasser ce que chaque ferme a vraiment offert ; commencer par les plus petites fermes.
7. Attribuer : changement de fournisseur, quantités. Éviter deux fermes pour un même client (remises « bons plans »).
8. Après chaque choix : « producteur principal » sur la fiche produit.
9. **Envoyer les bons de commande** (bouton enveloppe) : « transmettre uniquement les nouveautés » **décoché** en général (le bon complet remplace le précédent), coché seulement après un envoi séparé ; rien à une ferme dont les lignes sont passées en stock ; se mettre en copie.
10. Prévenir les clients d'un manque (modèle « aléa »).
11. Dernier contrôle : remettre les clients écartés dans la vue et vérifier que tout est au **point vert** (penser aux salades).
12. Livraison du lendemain : nombre de clients et poids total. Repères des anciens cadres : jusqu'à 12 clients, un chauffeur ; camion d'environ 900 kg ; au-delà de 2 tonnes, plusieurs chargements. Prévenir le chauffeur dès 16 h si la tournée est trop lourde. Qui décide d'une aide : non établi.

## D. Inventaire hebdomadaire du stock (le mardi et/ou le vendredi, après le retour de tournée)
Règle : **ne pas facturer avant l'inventaire** (une commande facturée verrouille ses lots).
1. Contrôler les entrées en stock depuis le dernier inventaire avec le cahier des entrées ; corriger dans Socleo ce qui n'a pas été livré comme prévu.
2. Passer le cahier d'inventaire ligne par ligne (ferme, produit, lot, caisses) contre Socleo › État de stock. Attention : affichage en unités ou en colis.
3. Bon nombre, bon lot : surligner. Bon nombre, lots inversés : si déjà facturé, prévenir seulement le préparateur ; sinon entrée sur le bon lot et sortie sur l'autre.
4. Nombre différent : recompter ; demander au préparateur (colis abîmés, palette « à récupérer ») ; chercher une commande annulée dont la sortie de stock est restée ; demander à la ferme.
5. Écart inexpliqué : la pratique était une commande au compte de régulation, motif « disparu », pour ne pas vendre ce qui n'existe plus ; l'aide de Socleo prévoit « Saisir une perte » [à vérifier lequel utiliser]. On a ensuite jusqu'à la facturation (vers le 15 du mois) pour élucider ; après, la perte est payée par l'association.
6. Produit en trop : entrée de stock du jour, avec le bon lot.
7. Saisie : État de stock › cocher › « Saisir un inventaire », **datée de la veille** si on le fait le matin.
8. Prévenir le préparateur des lots inversés ou mal rangés ; noter les produits à recommander.

## E. Facturation mensuelle des prestations aux fermes (fin de mois)
Mode de facturation validé par l'expert-comptable d'après François (trace écrite à joindre si elle existe) ; TVA de la prestation : 20 % (François, 2/12/2026). **Écrans de comptabilité jamais vus chez nous** : plusieurs boutons restent à relever. Par la personne chargée de la facturation, qui a les droits de comptabilité, après les ventes du mois et l'inventaire.
1. Commandes du mois : cocher les lignes, action d'ajout de produit ou de prestation (intitulé à relever) : ferme, date du **dernier jour du mois**, produit « prestation ».
2. Générer les factures de prestation : d'après la démonstration de l'éditeur, la facturation habituelle les produit (Générer les factures clients › Clôturer) ; à relever sur le vrai site. Ajuster d'abord les quantités livrées.
3. Générer les factures fournisseurs du mois **sans commission** (chemin à relever).
4. Contrôler dans Comptabilité, onglets Factures et Versements.
5. Pour chaque ferme : saisir en versement le montant de la prestation, mode « Autre mode de versement ».
6. Générer le règlement par virement : seul le reste dû doit sortir ; contrôler avant d'envoyer le fichier à la banque.
Pièges : factures fournisseurs avec commission ; versement oublié (ferme payée en trop) ; mauvaise date.

## F. Préparation des commandes et chargement (chaque jour de livraison)
Prépare : le chauffeur-livreur (Romain aussi en décembre 2026). Imprime : la coordination. Après la répartition du soir et la tournée construite.
1. Socleo › Commandes, date du jour, **Éditer** [à vérifier] : bon de préparation en **colis**, présentation **par produit**, avec la zone ; bons de livraison client et **synthèse transporteur**, avec « Ordonner et filtrer avec la tournée » sur la tournée du jour.
2. Synthèse : nom, adresse, nombre de colis et poids de chaque client toujours présents (obligation légale), plus téléphone et observations.
3. Bon de préparation : « O » = sort du **stock** ; sans marque = apport d'une ferme. Code court des lignes du stock : sens [à vérifier].
4. Stock d'abord, avant l'arrivée des fermes, **bon lot** (le plus ancien devant). Prendre le total du produit, puis répartir sur les piles des clients (ordre alphabétique) en cochant le papier.
5. Colis non conforme : de côté, la coordination le retire par une commande au **compte de régulation**. Manque : le noter, la coordination prévient le client (modèle « aléa »).
6. Compter chaque pile contre le bon de livraison du client [total par client sur le bon : à vérifier].
7. Charger, avec ce qui voyage en plus (transit, caisses vides, matériel). Ordre de chargement et écran « Chargement » : [à vérifier]. Repères : environ 900 kg ; plusieurs chargements au-delà de 2 tonnes.
Pièges : lots inversés ; colis abîmé non noté ; poids à 0 g d'un produit à l'unité.

## G. Construire la tournée et livrer
Le chauffeur-livreur ; construction la veille l'après-midi, moins d'1 h par semaine.
1. Socleo › Commandes, date du lendemain, **Vue client**, icône **« Écran dédié »** : partir du plan du secteur.
2. Clients à gauche = livrés, à droite = exclus : **un client laissé à droite disparaît des documents sans alerte**. Vérifier que chaque client qui a commandé est à gauche.
3. Ordonner par glisser-déposer ; « Enregistrer la tournée existante » (ou « comme une nouvelle tournée » pour un remplacement) ; ne pas garder de plans d'un seul jour. « Supprimer la tournée » est définitif.
4. Charge : jusqu'à 12 clients pour un chauffeur ; prévenir le chauffeur dès 16 h si c'est trop lourd.
5. Le jour : téléphone, « Suivi des livraisons », date, tournée, **« Démarrer »**. Pour chaque client : produits (colis), emballages déposés et récupérés par type (GH, GB, PH, PB, palox), réserve si refus, réceptionnaire, signature, **« Valider »** (la commande passe à « Livré »).
6. Ne pas quitter l'écran ni mettre en pause avant « Valider » : saisie perdue.
7. Fin : tournée « Terminée » dans Socleo › Tournées ; dire à la coordination ce qui revient au bâtiment.
[à vérifier] : client commandé après la construction de la tournée ; où arrivent les réserves ; suite d'un client non livré ; nombre de véhicules.

## H. Réception et agréage des livraisons des fermes
Le chauffeur-livreur ou Romain, à chaque livraison de ferme (souvent hors créneau). Deux cas : apport pour la livraison du lendemain (va à la préparation) ; entrée en stock (commande de réapprovisionnement au compte des entrées « z#stock », visible dans Commandes à sa date).
1. Avant : Socleo › Commandes, date « livraison fournisseur », Vue fournisseur [à vérifier] : qui doit livrer quoi.
2. À l'arrivée : une pile = un produit ; comparer au bon de commande (produit, colis, type de caisse) ; étiquetage **exactement** comme le bon ; le colisage du bon prévaut sur la fiche.
3. Agréer avec la fiche d'agréage du produit ; en cas de doute, regarder les photos ou l'appel de la ferme avant de refuser.
4. Non conforme : de côté, prévenir la ferme ; pour une entrée en stock, supprimer la ligne d'entrée du compte z#stock. Pour un apport du lendemain : [à vérifier].
5. Noter dans le cahier des entrées ; lot = lettre du mois + jour ; ranger dans la bonne zone, **anciens devant**, étiquette de lot.
6. Livré autre chose que prévu : corriger la commande de réapprovisionnement (quantité, poids, lot, DLC) [après validation : à vérifier]. Jamais d'entrée déclarée par un inventaire.
7. Règle des 15 jours : avant 15 jours à la charge de la ferme (7 jours pour récupérer), ensuite de l'association : la date d'entrée doit être juste.
Pièges : entrée non corrigée (« 8 au lieu de 7 ») ; lots mal rangés ; portes des chambres laissées ouvertes.

## I. Facturation des clients à la quinzaine (le 15 et le 31)
Romain, avec les droits de comptabilité. **Jamais avant l'inventaire** : « Clôturer » ne se défait pas. Écrans de comptabilité jamais vus chez nous : tout vient du manuel de Socleo [à vérifier].
1. Commandes : livraison client, période Libre sur la quinzaine, commandes non facturées [filtre à vérifier].
2. Saisir les quantités et poids livrés ; supprimer les lignes à 0 des manques (« aléa »).
3. Vérifier les lignes à la main : « Transport » (pas pour les enlèvements sur place ni le gros client concerné), frais d'emballage du grossiste, remises « bons plans ».
4. Cocher, « Sélectionnez une action » › **« Générer les factures clients »** ; fenêtre « Clôturer les commandes » : mode (facture globale : une par client et par quinzaine, D-139 [réglage à vérifier]), date (jamais avant la facture précédente), échéance ; **ne pas cocher « Générer le versement »** si le client n'a pas payé ; **« Clôturer »**.
5. Comptabilité › Factures : cocher, **« Envoyer les factures par mail »**. Clients publics : Chorus Pro [à vérifier].
6. Règlements : « Saisir un versement » (jamais pour un paiement en ligne, déjà saisi tout seul).
7. Impayés : 15 jours après l'échéance, à la quinzaine suivante, même envoi avec la case « Relance ».
8. Erreur après coup : un avoir [façon utilisée chez nous : à vérifier].

## J. Saisir une commande reçue par courriel ou par téléphone
Romain, au fil de l'eau. Fermeture des commandes : Allier mardi 13 h, Puy-de-Dôme 2 mercredi 17 h, Puy-de-Dôme 1 samedi 20 h.
1. Bonne **date de livraison** d'abord (piège : commande du vendredi passée le mercredi sur les disponibilités de l'Allier).
2. Après la fermeture : seulement sur les produits qui ont encore des disponibilités.
3. Commandes › **« Nouvelle commande »** : client, date, filtres, pastilles (vert, orange, rouge), plus et moins, « Détail » ; « Commande type » si le client en a une ; ligne « Transport » si le client n'en est pas dispensé ; **« Valider »**.
4. Saisie après la répartition du soir : attribuer les lignes et envoyer le complément du bon de commande à la ferme (« transmettre uniquement les nouveautés » coché) [à vérifier].
5. Modifier : crayon au bout de la ligne (jamais une commande facturée). Commande qui revient : « Dupliquer la commande » en récurrence.
