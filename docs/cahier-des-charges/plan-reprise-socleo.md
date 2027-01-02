# Plan de reprise des données de Socleo dans Ouvretaferme et Le Cageot

Statut : **plan rédigé le 2/1/2027** (Opus 5.6 · Élevé), décision D-250. Il précise la fiche [F23](F23-reprise-des-donnees.md) et va avec le [plan de reprise de Zandoly](plan-reprise-zandoly.md) : la bascule est unique (D-151). Il vient de la lecture du code d'OTF du 30/12/2026 et du Cageot au 2/1/2027, et des premiers exports de Socleo (D-205). **Rien n'a été importé ni essayé à l'écran.**

Aucune donnée réelle ici : ni nom, ni chiffre, ni prix, ni volume. La correspondance colonne par colonne, les nombres et la liste des fiches à corriger sont tenus **hors dépôt**, dans l'espace privé du projet (dossier « reprise-socleo »).

## 1. Principes
Les principes du plan de Zandoly (§ 1) valent ici : rien ne se perd, on reprend ce qui sert à travailler, chaque objet a son contrôle, le stock de départ est l'inventaire du jour, le programme commence par une simulation. S'y ajoutent :
1. **Zandoly d'abord, Socleo complète.** Les références de produits sont les mêmes dans les deux outils (D-158). Les produits viennent de Zandoly ; Socleo apporte ce que Zandoly n'a pas (photo, TVA, zone).
2. **On corrige dans un tableau, pas dans Socleo.** Chaque correction est rangée sous la référence de la fiche, et remise sur le dernier export le jour de la bascule. Rien ne s'écrit dans Socleo pour cela.
3. **Le fichier d'import d'OTF ne suffit pas.** Il porte une partie des champs seulement ; le reste demande un programme de reprise ou une saisie (§ 4).
4. **Aucune invitation ne part pendant l'import des clients** : la case « invite » reste vide.
5. **Un code d'accès de client ne passe par aucun fichier de reprise.** Les observations de livraison sont relues par une personne ; un code d'accès se ressaisit à la main.

## 2. Ce que les imports d'OTF demandent
Lu dans le code d'OTF du 30/12/2026, à revérifier à chaque nouvelle version.

| Import | Ce qu'il faut savoir |
|---|---|
| Produits | une seule erreur arrête tout le fichier ; l'unité doit exister avant ; une référence se compose de lettres sans accent, de chiffres, du tiret et du tiret bas ; une colonne de prix est obligatoire, mais une case vide passe : le produit entre alors sans être vendable, et son prix se saisit ensuite [lu dans le code] ; un second import de la même référence **remplace toutes les valeurs**, sauf l'unité |
| Clients | comme pour les produits, une seule erreur arrête tout le fichier ; le pays est obligatoire et s'écrit en toutes lettres ; une adresse commencée doit avoir une rue, un code postal et une ville ; le SIRET a 14 chiffres ; le groupe doit exister avant ; **une adresse électronique déjà connue fait sauter la ligne**, avec un simple avertissement ; OTF donne son propre numéro au client ; un client professionnel sans SIRET s'importe, mais ne peut pas recevoir de facture |
| Prix | par produit, par client ou par groupe ; sans date de début ni de fin |
| Comptes des tiers | 8 à 10 caractères, un seul tiers par compte |

## 3. Correspondance objet par objet
Ordre de reprise : de haut en bas.

| Ordre | Objet | Où il va | Par quel moyen | Contrôle |
|---|---|---|---|---|
| 1 | Unités, groupes de clients, zones, types de caisse, débouchés | OTF et référentiel du Cageot | saisie, une fois | chaque valeur utilisée a son équivalent |
| 2 | Produits | produit d'OTF : nom, référence, unité, TVA, bio, origine, description | import d'OTF | même nombre ; aucune référence perdue |
| 3 | Produits, suite : catégorie, colis de base, photo | produit d'OTF | programme ou saisie | chaque produit utile est complet |
| 4 | Produits, conditionnement : produit planifiable, type de caisse, poids et pièces par colis, zone, débouché réservé | référentiel du Cageot | programme ou saisie ; le type de caisse vient d'abord du [recueil des fiches d'agréage](../referentiels/agreage-caisses.md) | chaque produit utile a son produit planifiable |
| 5 | Fermes | ferme du groupement : nom, nom court, secteur, référence Socleo, fin du certificat bio ; compte Ouvretaferme de la ferme (D-249) | saisie | autant de fermes que d'adhésions de l'année |
| 6 | Clients | client d'OTF : noms, adresses, SIRET, numéro de TVA, téléphone, groupes | import d'OTF | nombre de lignes lues = clients créés ; toute ligne sautée est expliquée |
| 7 | Clients, suite : adresses pour les factures, les bons de livraison, les bons de commande | client d'OTF | programme ou saisie | chaque adresse a son usage |
| 8 | Ferme qui achète, ou qui reçoit la facture de commission | une ferme **et** une fiche client | les deux reprises | liste des fermes concernées, hors dépôt |
| 9 | Observations de livraison | tournées du Cageot | programme, après relecture par une personne | aucune observation non relue |
| 10 | Clients de chaque tournée et leur ordre | tournées types du Cageot | saisie | chaque client livré a sa tournée |
| 11 | Prix de vente | mercuriale du Cageot | saisis par le groupe prix, jamais importés ; le prix exigé par l'import n'est qu'une valeur de départ | première mercuriale validée |
| 12 | Prix négociés en cours | prix d'OTF par client ou par groupe | import des prix d'OTF | chaque prix confirmé par la coordination |
| 13 | Stock | lots du Cageot | inventaire complet du jour (F23-R08) | F23-T03 |
| 14 | Caisses chez les clients | solde d'ouverture de la consigne (F18-R21) | vérifié par le livreur, validé par la coordination | un solde par client |
| 15 | Commandes à venir au jour de la bascule | ventes d'OTF | ressaisies | même nombre, mêmes quantités |
| 16 | Ventes passées | totaux par ferme, produit, client et mois (F23-R06) ; le détail en archive | programme | totaux identiques à la source |
| 17 | Factures, règlements, avoirs passés | archive comptable de Socleo | OTF commence sa propre série de numéros | archive vérifiée par l'expert-comptable (F23-R10) |

Ne sont pas repris : les articles techniques (caisses, transport, frais, prestation), les comptes techniques, les fiches fermées, les réglages propres à Socleo, les colonnes vides. Ils restent dans l'archive.

## 4. Ce qui n'a pas de place aujourd'hui
| Donnée | Proposition |
|---|---|
| Ancienne référence du client | un tableau de correspondance, hors dépôt (F01-R06) |
| Observations internes sur un client | les relire une fois ; garder dans les observations de livraison ce qui sert au livreur, le reste en archive |
| Code service et numéro d'engagement des clients publics | annoncés par OTF à sa prochaine mise à jour (D-240) |
| Code-barres d'un produit | le garder dans le tableau de correspondance ; à demander à OTF si un client l'exige sur un document |
| Catégorie commerciale (catégorie II, anti-gaspi) | l'écrire dans le nom du produit |
| Durée de conservation d'un produit | la date limite se saisit sur le lot, à l'entrée en stock |
| Échéance de paiement propre à un client | OTF n'a qu'une échéance pour tous ; à voir avec le trésorier |
| Minimum de commande d'un client, ou minimum en euros ou en kilos | Le Cageot compte un minimum en colis, sur la ferme seulement |
| Totaux des ventes passées | un tableau à part, tant qu'aucun écran ne les affiche |
| Lien entre une ferme et sa fiche client | à prévoir avec OTF, avec la facture de commission |

**À prévoir en code, non lancé** (étapes 14 à 16, un seul chantier de code à la fois) :
1. un programme de reprise pour les lignes 3, 4, 7, 9 et 16 du tableau, essayé d'abord sur des données inventées (F23-R11) ;
2. les produits vendus en botte, barquette, bouteille, sachet ou BIB : la boutique du Cageot ne calcule le prix à l'unité que pour le kilo et la pièce. Pour les autres, elle prend le colis pour unité, et montrerait donc le prix du colis sous le nom de l'unité [lu dans le code, non rejoué à l'écran]. En attendant, reprendre ces produits avec l'unité « unité », **et non « pièce »** (corrigé le 2/1/2027) : OTF a ces deux unités, sous deux codes différents, et Le Cageot ne reconnaît que le code d'« unité », dans la boutique, le rapport de planification, la répartition et les tournées. Un produit repris en « pièce » y serait mal compté. La vraie unité est gardée à côté. Le mieux reste de corriger Le Cageot avant la reprise, car un second import ne change pas l'unité d'un produit.

## 5. À nettoyer avant la reprise
| Sujet | Qui peut le faire |
|---|---|
| Pays vide ou abrégé, signe placé devant le SIRET, comptes à la bonne longueur | le programme, par règle |
| SIRET et numéros de TVA manquants | recherche dans les registres publics, puis relecture ; un client public peut ne pas avoir de numéro de TVA |
| Nom et rue dans la même case d'une adresse de facturation | une personne, avec une proposition préparée |
| Deux fiches avec la même adresse électronique | la coordination |
| Observations de livraison et observations internes | la coordination |
| Produits sans produit planifiable, ou avec plusieurs ; produits de même nom | la coordination (cas déjà listés pour Zandoly, D-135) |
| Comptes comptables courts ou partagés | le trésorier |

Ordre conseillé : d'abord les clients qui ont acheté récemment, puis les autres.

**Fichier des clients préparé le 2/1/2027**, hors dépôt (dossier « reprise-socleo »). Un petit programme réunit l'export de Socleo, les SIRET trouvés et les corrections notées par une personne, puis range chaque fiche dans les colonnes de l'import d'OTF.
- Le pays n'est ajouté que si le code postal et la ville vont ensemble dans la liste officielle des communes. Un SIRET n'est repris que s'il est classé « sûr ». Rien n'est deviné : une valeur ajoutée porte son origine.
- Chaque fiche a un état : bloquante, à relire, à compléter ou prête. Ce qui dépend du § 6 est signalé, pas tranché.
- Les adresses électroniques et les observations ne sont pas recopiées dans le tableau, qui dit seulement où il y en a.
- Il se refait sur un nouvel export. Une correction n'est plus appliquée si la valeur de Socleo a changé depuis ; la fiche est alors à relire. Le fichier d'import lui-même ne s'écrit que le jour de la bascule, et seulement si aucune fiche n'est bloquante ou à relire.
- Essayé sur des fiches inventées, puis comparé à l'export relu par un autre logiciel. **Non essayé dans OTF.**

**Fichiers des fermes et des produits préparés le 2/1/2027**, hors dépôt (même dossier), avec la même méthode : un état et une question écrite par fiche, l'origine de chaque valeur, un fichier de corrections à part, un programme à relancer sur les derniers exports.
- **Rapprochement des deux outils** : une ferme ou un produit présent dans les deux y porte la même référence et le même nom. Rien n'a donc été rapproché à l'œil. Une ferme existe en deux fiches : signalée, non fusionnée.
- **Fermes** : les adhérentes de la campagne, celles dont l'adhésion est à vérifier, celles à garder pour l'historique. Aucun des deux outils ne contient le régime de TVA, la fin du certificat bio, le compte Ouvretaferme, la date du mandat ni le secteur : à demander ou à choisir pour toutes. Des SIRET manquent ; aucune recherche n'a été faite à l'extérieur pour les fermes. Le nom court est proposé, la coordination le valide. Le régime de TVA attend le trésorier.
- **Produits** : les colonnes de l'import d'OTF, puis le référentiel du Cageot. La caisse vient des fiches d'agréage, sinon de Socleo. Les prix ne sont pas repris. Restent surtout le produit planifiable quand il y en a plusieurs ou aucun, et la caisse de quelques produits, dont ceux de la restauration collective.
- **Constat** : l'export de Socleo est une photo de l'hiver. Ne reprendre que les produits en ligne, en stock ou vendus le dernier mois oublierait ceux du printemps et de l'été. Le fichier compte donc aussi tout produit vendu ou offert depuis un an.
- Contrôlés par une seconde lecture des sources, sans écart ; corrections inventées essayées sur une copie. **Non essayés dans OTF.**

## 6. À décider avant la répétition générale
| Question | Proposition | Qui |
|---|---|---|
| Quels clients reprendre ? | tous les clients ouverts ; compléter d'abord ceux qui ont acheté récemment | François |
| Quels produits reprendre ? | tout produit vendu ou offert depuis un an ; les plus anciens restent en archive | la coordination |
| Que faire des fermes sans adhésion de l'année ? | sortie, avec une fiche gardée pour l'historique ; les cas particuliers se règlent un par un | la coordination |
| Quel débouché pour la restauration commerciale, les supermarchés, les grossistes et les entreprises ? | la restauration commerciale avec la restauration, les supermarchés avec les magasins, le reste au cas par cas | François, avec le groupe prix |
| Que garder des observations internes ? | ce qui sert au livreur | la coordination |
| Quel jour basculer ? (Q-039) | juste après une facturation, un jour sans tournée, hors pleine saison | le bureau |

## 7. Ce qu'il reste à extraire
Les commandes des autres périodes, les soldes de caisses par client, les prix négociés en cours, les modes et lieux de livraison, l'ordre des tournées, les photos des produits, les libellés des groupes. Les factures et les règlements viennent en dernier, par l'archive comptable (D-205).

## 8. Le jour de la bascule
1. Dernière facturation dans Socleo.
2. Dernier export des clients et des produits ; les corrections y sont remises.
3. Inventaire complet ; soldes de caisses.
4. Reprise, comparaison des totaux, contrôle par une seconde personne.
5. Commandes à venir ressaisies.
6. Ensuite, dans Socleo : règlements et avoirs des anciennes factures, puis archive comptable, puis arrêt de l'abonnement (F23-R10).

À savoir : au départ, les habitudes des clients, les relances et les ventes prévues sont vides dans Le Cageot. Le travail en parallèle (F23-R09) les remplit.
