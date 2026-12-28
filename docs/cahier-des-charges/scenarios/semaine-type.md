# Une semaine type, de l'offre au relevé (données fictives)

Statut : rédigé le 5/12/2026, décision D-045. Données : le [jeu de base](README.md#1-jeu-de-données-de-base), stock de départ compris, **sans** les scénarios du lot 3. Les étapes marquées **(après les retours)** concernent des écrans qui attendent les retours de l'employé de la coordination et des fermes sur la maquette : leurs résultats attendus pourront changer, pas les chiffres du stock. Les ventes aux clients et la répartition restent dans Socleo pendant le premier chantier (D-033, D-035) : elles sont simulées ici par des « bons de commande reçus ».

| Quand | Qui | Action | Résultat attendu |
|---|---|---|---|
| Vendredi 11/12, 8 h | Anne (Alouettes) | **(après les retours)** choisit la date du lundi 14/12, débouché magasin ; reprend son offre précédente ; offre 12 colis de P1 et 6 de P3 ; envoie | offre « envoyée » ; le rappel du calendrier affiche limite vendredi 10 h, livraison lundi 7 h à 9 h (secteur Nord) (E-21, E-22) |
| Vendredi 11/12, 9 h 50 | Chloé (Combe) | **(après les retours)** offre 8 colis de P3 pour le lundi 14/12 | offre « envoyée » ; le secteur Sud livre la veille, ici un dimanche : le report (samedi ou lundi) est un réglage, à confirmer avec l'employé de la coordination |
| Vendredi 11/12, 10 h 05 | Denis (Dolmen) | tente d'offrir pour le lundi 14/12 | refus : limite passée ; renvoi vers « Changer ma disponibilité » (F03-T02) |
| Vendredi 11/12, 10 h 10 | Claire | **(après les retours)** publie la mercuriale du lundi 14/12, magasin | P1 : 12 colis d'offre + 16 en stock courte durée = 28 colis disponibles ; P3 : 14 + 8 = 22 ; prix communs affichés aux fermes « pour information » (E-04) ; tableau prêt à recopier dans Socleo (D-033) |
| Vendredi 11/12, 16 h | Claire | bons de commande reçus de Socleo, recopiés : Alouettes 10 colis de P1, Combe 8 colis de P3 ; sortie de stock 6 colis de L-26-00001 | L-26-00001 = 0 (visible avec « vides ») |
| Lundi 14/12, 7 h 30 | Bastien | relève la chambre froide hors ligne et envoie au retour du réseau | requête datée de 7 h 30 ; voir S3-04 à S3-08 pour le contrôle |
| Lundi 14/12, 9 h | Claire | valide le relevé ; une ligne d'écart −2 sur L-26-00002 (10 attendus, 8 comptés) | recalage −2 daté de 7 h 30 (D-035) ; L-26-00002 = 8 |
| Lundi 14/12, 10 h | module | **(après les retours)** P3 (8 colis) est sous son seuil fictif de 10 colis, niveau visé 20 | proposition de commande de stock : 12 colis de P3 (F12-R08, E-18) |
| Lundi 14/12, 11 h | Claire | **(après les retours)** envoie la commande de stock : Combe 6, Dolmen 6 | les deux fermes la voient en haut de « Mes commandes », bloc « Commande de stock », avec le rappel des horaires (E-18, E-19) |
| Lundi 14/12, 15 h | Chloé, Denis | **(après les retours)** Chloé répond « Je livrerai » ; Denis « Je ne peux pas », motif « récolte insuffisante » | côté coordination : 1 réponse positive, 1 refus avec motif, 0 sans réponse |
| Jeudi 17/12, 15 h | Claire | entrée du lot de Combe : L-26-00009, P3, 6 colis | P3 en stock : L-26-00003 (8) + L-26-00009 (6) = 14 colis |
| Vendredi 18/12 | Béatrice | ouvre le tableau de bord en lecture | elle voit le stock et les requêtes de la semaine, ne peut rien modifier |

Chiffres de stock à vérifier en fin de semaine (pour la partie déjà codée, lots 0 à 4) : chaque niveau de lot = somme de ses mouvements ; aucun mouvement sans auteur ni motif ; chaque recalage relié à sa ligne de relevé ; aucun doublon de requête.
