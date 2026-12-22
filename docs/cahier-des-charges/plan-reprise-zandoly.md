# Plan de reprise des données de Zandoly dans Le Cageot

Statut : **plan rédigé le 5/12/2026** (Opus 5.5 · Élevé), décision D-044 ; **mis à jour le 7/12/2026 avec la copie complète de la base** reçue de l'éditeur (D-075). Il précise la fiche [F23](F23-reprise-des-donnees.md) pour le premier chantier (D-033) et s'appuie sur le [modèle des données](modele-des-donnees.md). Aucune donnée réelle ici : ni nom, ni chiffre, ni prix, ni volume. Les totaux de contrôle réels et le compte rendu de vérification de la copie sont tenus **hors dépôt**, dans l'espace privé du projet (dossiers « reprise-zandoly » et « zandoly-copie-base »).

**Mise à jour du 18/12/2026 (D-142, D-150)** : Le Cageot sera intégré au code source d'OTF. Ce plan visait la base du Cageot actuel. Restent valables tels quels : l'archive figée, la lecture de la copie, la simulation, la liste des cas à trancher et les contrôles par totaux. La **cible de l'écriture** devient la base d'OTF : elle se revoit à la sous-étape 14.2 de la roadmap et la reprise se fait à l'étape 16, après une nouvelle répétition générale. Depuis le 18/12/2026 au soir (D-151), cette reprise se fait en une seule bascule, avec celle de Socleo ; le code actuel n'est pas mis en service en attendant.

## 1. Principes
1. **Rien ne se perd** : tout ce qui a été extrait reste dans une **archive figée** consultable (CSV et données brutes), même ce qui n'est pas repris (F23-R03). La copie complète de la base en fait partie.
2. **On reprend ce qui sert à travailler** ; l'historique détaillé reste dans l'archive, et seuls des **totaux** (par ferme, produit et mois) entrent dans Le Cageot pour comparer (F23-R06).
3. **Chaque objet repris a son contrôle** : nombre de lignes et totaux identiques à la source, ou écart expliqué par écrit (F23-R07).
4. **Le stock de départ vient de l'inventaire complet du jour de bascule**, pas d'un calcul (F23-T03) : dans l'extraction, la « quantité restante » de quelques stocks de longue conservation ne correspond pas à « quantité initiale moins sorties ».
5. **Personne n'est importé comme utilisateur** : chaque personne reçoit une invitation et crée son accès avec la double authentification ; les comptes de Zandoly servent seulement de liste des personnes à inviter.
6. **Le programme de reprise ne contient aucune donnée** ; il s'essaie sur des fichiers fictifs de même structure, au dépôt, puis tourne sur les vraies données hors dépôt (F23-R11). Il commence toujours par une **simulation** qui produit un rapport d'écarts, sans rien écrire (F25-R25).
7. **Aucun secret ne sort de la copie de la base** (ajouté le 7/12/2026, D-075) : on ne lit que les tables et les colonnes nommées au § 3 (liste fermée). Ne sont jamais lus, convertis ni recopiés : le fichier de configuration du serveur joint à la sauvegarde (il contient le mot de passe de la base et sa clé de chiffrement), la table des mots de passe et secrets chiffrés (`__Auth`), les sessions, les jetons et clés d'accès (OAuth, clés de partage, connexions par un service extérieur), les comptes de messagerie, ni les colonnes d'adresse électronique. L'adresse électronique d'une personne à inviter est saisie par la coordination elle-même, au moment de l'invitation.

## 2. Sources
| Source | Contenu | État |
|---|---|---|
| Extraction du 3/12/2026, compte de ferme puis compte coordinateur (étape 10 bis) | référentiels, offres, planifications, stocks de longue conservation, ventes jusqu'à fin octobre 2026, mercuriale et consultation des offres de chaque date, rapports de répartition et de planification, historiques partiels | fait, contrôlé (liste de couverture privée) ; garde son rôle de **seconde source indépendante** pour recouper la copie |
| Copie complète de la base, fournie par l'éditeur (sauvegarde standard du logiciel, faite le 5/12/2026), reçue le 6/12/2026 | toutes les tables : celles de l'extraction, plus l'**historique complet** des modifications, les commentaires et traces de suppression, les documents supprimés conservés, les **prix** (lignes d'offre, lignes de vente, quelques prix d'article), le **paramétrage** complet (champs ajoutés, réglages de formulaires, rôles et droits, rapports, tableaux de bord), les comptes utilisateurs, les pièces jointes, et les ventes **jusqu'à la veille de la sauvegarde** | **reçue et vérifiée hors dépôt** (D-075) : fichiers intacts, empreintes notées ; recoupe exactement l'extraction du 3/12 sur les tables figées (fermes, produits planifiables, familles, entrepôts, campagnes, planifications, stocks de longue conservation, ventes jusqu'à fin octobre) ; seuls quelques produits, conversions d'unités et offres en plus, saisis depuis le 3/12 ; Zandoly ne tient **aucune fiche client** (les clients sont dans Socleo). Le fichier de configuration du serveur n'a été ni lu ni copié : l'archive d'origine complète reste chez François |
| Dernière extraction, la veille de la bascule | tables de travail (offres, planifications, stocks, référentiels), pour reprendre l'état à jour | à faire au moment de la bascule, même méthode en lecture seule |
| Dernière copie complète de la base, à la fin de l'abonnement | toutes les tables, pour l'archive finale | à demander à l'éditeur quand l'association lui annonce la fin de l'abonnement (moment choisi par François et le bureau) |
| Inventaire complet du jour de bascule | stock de départ, lot par lot | à faire à la bascule (F23-R08) |

### 2.1 Usage de la copie complète (D-075)
1. **Garde** : la copie reste dans l'espace privé, sans le fichier de configuration du serveur ; ses empreintes SHA-256 sont notées dans le compte rendu de vérification privé et contrôlées avant chaque usage ; l'archive d'origine, complète, est gardée hors ligne par François (et, quand il existera, sur le disque hors ligne de l'association, D-074). Elle n'est jamais publiée ni chargée sur un service en ligne.
2. **Lecture** : la copie est remontée dans une **base jetable** (même moteur de base de données que Zandoly), sur une machine sans accès depuis Internet, le temps de produire les fichiers d'entrée ; la base jetable est effacée ensuite. On peut aussi lire le fichier de sauvegarde directement, sans le remonter, pour les seules tables de la liste fermée.
3. **Fichiers d'entrée** : pour chaque table de la liste fermée, un CSV avec **les mêmes noms de colonnes que l'extraction du 3/12** (le logiciel de Zandoly donne aux colonnes de la base le même nom que les champs lus par l'extraction). Le programme de reprise n'a donc **qu'un format d'entrée**, que ses fichiers viennent de la copie ou d'une extraction.
4. **Recoupement** : avant toute reprise, les totaux de la copie sont comparés à ceux de l'extraction ; un écart doit s'expliquer par une saisie postérieure (date de modification après l'extraction), sinon la reprise s'arrête.
5. **Source de la répétition générale** : la copie, parce qu'elle est complète et prise en une seule fois (pas de décalage entre tables lues à des heures différentes). À la bascule, la dernière extraction reprend les données de travail à jour ; la dernière copie complète sert d'archive finale.

## 3. Correspondance objet par objet
Ordre de reprise : de haut en bas (chaque objet dépend des précédents). La colonne « Zandoly (table) » est aussi la **liste fermée** des tables lues dans la copie (principe 7).

| Ordre | Zandoly (table) | Le Cageot | Transformation | Contrôle |
|---|---|---|---|---|
| 1 | groupes de produits | Famille | une famille par groupe | même nombre |
| 2 | unités | (liste d'unités du code) | correspondance kg, pièce, colis à valider une fois pour toutes | chaque unité utilisée a sa correspondance |
| 3 | entrepôts | Site et Zone | un site par plateforme ; zones créées par la coordination (chambre froide, chambre chaude, entrepôt) | chaque entrepôt a sa zone |
| 4 | fournisseurs (groupe « producteur ») | Ferme | nom ; **nom court créé par la coordination** (E-29) ; référence Zandoly gardée ; état « active » sauf indication | nombre de fermes = nombre de fournisseurs producteurs ; les autres groupes (« groupe de producteurs », « autre ») sont listés et tranchés un par un (ferme, compte technique ou rien) |
| 5 | produits planifiables (+ produits rattachés) | Produit planifiable | nom, famille, unité de planification, actif | même nombre ; actifs et inactifs |
| 6 | articles (+ contenances, fournisseurs, étiquettes, codes-barres) | Produit + Conditionnement | le conditionnement est lu dans les contenances et le libellé ; **type de caisse** pris dans le recueil des fiches d'agréage (docs/referentiels/agreage-caisses.md ; correspondance produit par produit hors dépôt) ; « caisse à préciser » quand rien n'est connu ; débouché réservé lu dans les suffixes (RHD, TRANSFO…) **seulement après la réponse à Q-005** ; articles désactivés repris comme produits inactifs | même nombre de produits, actifs et inactifs ; chaque produit actif a un produit planifiable, ou figure dans la liste des cas à trancher (§ 4) |
| 7 | campagnes de production | Campagne | dates et état | même nombre |
| 8 | planifications (+ quantités par période) | Planification reprise, en lecture | une ligne par ferme × campagne × produit planifiable × débouché, avec ses quantités **au mois ou à la semaine**, comme saisies ; la nouvelle planification se fait ensuite par lots (E-09) | même nombre ; pour chaque planification, somme des périodes = quantité totale (vérifié exact sur l'extraction) ; totaux par campagne et par débouché identiques |
| 9 | offres (+ lignes) | Offre reprise, en lecture | état : brouillon, envoyée (« soumise »), annulée ; les offres **à venir** au jour de bascule deviennent des offres actives ; le prix porté par chaque ligne reste dans l'archive (ligne 15) | même nombre par état ; totaux par date de livraison identiques au rapport « consultation des offres » de l'archive |
| 10 | stocks de longue conservation (+ sorties) | Lot de type « longue conservation » + mouvements de sortie, pour l'historique | **le niveau de départ est celui de l'inventaire du jour de bascule** ; l'écart avec la « quantité restante » de Zandoly est noté lot par lot, et expliqué si possible par l'historique complet de la fiche (ligne 14) | nombre de fiches ; somme des sorties ; liste des écarts expliqués |
| 11 | commandes (ventes, de mai 2023 jusqu'à la date de la copie ; ensuite, de la dernière extraction) | archive + totaux par ferme × produit × mois, en quantité et, puisque la copie porte les prix, en montant | pas de reprise ligne à ligne tant que leur rôle n'est pas confirmé avec Romain | nombre de lignes et totaux par mois identiques à l'archive ; pour la période commune, comparaison avec les ventes de Socleo quand elles auront été extraites (l'écart est noté, Socleo fait foi pour la facturation) |
| 12 | mercuriale et consultation des offres de chaque date | archive seulement | — | servent de référence pour vérifier le calcul de la mercuriale du Cageot (lot 7) |
| 13 | comptes utilisateurs (nom, rôles, état), contacts, adresses postales | liste des personnes à inviter, avec leur rôle dans Zandoly comme **indication** du rôle à donner dans Le Cageot (hors dépôt) ; adresses des fermes si utiles à la livraison | aucune importation de compte (principe 5) ; ni mot de passe, ni clé, ni adresse électronique lus (principe 7) | chaque ferme active a au moins une personne invitée |
| 14 | historique complet des fiches (versions), commentaires, traces de suppression, documents supprimés conservés, journal d'activité, pièces jointes | archive seulement | — | sert à expliquer un écart relevé au contrôle (par exemple sur un stock de longue conservation) ; jamais repris |
| 15 | prix : lignes d'offre, lignes de vente, prix d'article | archive + **relevé des prix pratiqués** par produit, débouché et date, comme repère pour le groupe prix (lot 7, E-04) | les prix de départ du Cageot sont **saisis par le groupe prix** (ou par Romain dans sa délégation, D-073), pas importés d'office : Zandoly ne tient qu'une liste de prix d'article très incomplète, les prix réels sont sur les lignes d'offre et de vente | totaux en montant par mois identiques à l'archive |
| 16 | paramétrage : champs ajoutés par l'association, réglages de formulaires, rapports, tableaux de bord, rôles et droits | archive + **relecture une fois** avant la répétition générale | chaque champ ajouté, rapport utilisé ou droit particulier a son équivalent dans Le Cageot, ou il est écarté par écrit (cas à trancher, § 4) : c'est une trace des pratiques réelles, que la passation a pu perdre | liste relue, chaque ligne tranchée |

Les clients ne sont pas dans Zandoly (la copie le confirme : aucune fiche client ; ils sont dans Socleo) ; Le Cageot n'en a pas besoin pour les lots 0 à 4 (D-033 : pas de lien avec Socleo).

## 4. Cas à trancher avant la reprise (listes tenues hors dépôt)
**État au 22/12/2026** : première répétition générale faite le 17/12/2026 vers le code gelé depuis (D-133 à D-135) : aucun écart sur ce qui est repris. La liste des cas, avec une proposition pour chacun ou la mention « à voir », est prête dans l'espace privé. Sur choix de François (D-135), ces cas se tranchent **à la bascule** ; la répétition est à refaire vers la base d'OTF (étape 16 de la roadmap).

| Cas | Qui tranche | Remarque |
|---|---|---|
| Produits rattachés à plusieurs produits planifiables | coordination | le Cageot rattache un produit à un seul produit planifiable (F01-R02) |
| Produits actifs rattachés à aucun produit planifiable | coordination | à rattacher ou à laisser hors planification |
| Fournisseurs qui ne sont pas des fermes (groupe, comptes « autres ») | coordination | ferme, compte technique ou rien |
| Offres sans débouché | coordination | débouché « magasin » proposé par défaut, à confirmer |
| Lignes d'offre dont le débouché diffère de celui de l'offre (environ 1 ligne sur 6, constaté le 9/12/2026) | réglé (D-082) | le débouché de l'**en-tête** de l'offre fait foi ; celui de la ligne vient de la fiche produit |
| Stocks de longue conservation dont la quantité restante ne correspond pas à la quantité initiale moins les sorties | coordination | constaté à la répétition (D-135) ; le stock de départ reste l'inventaire du jour de bascule |
| Sens des suffixes des produits (RHD, TRANSFO, HL, PALOX, EAN, « Conversion ») | réglé (Q-005, D-134) | variantes gardées comme produits distincts ; débouché réservé proposé d'après RHD et TRANSFO, à relire par la coordination |
| Nom court de chaque ferme | coordination, avec chaque ferme | obligatoire (E-29) |
| Rôle actuel des « commandes » de Zandoly | Romain | décide si une partie est reprise ligne à ligne |
| Champs ajoutés, rapports et droits particuliers de Zandoly sans équivalent dans Le Cageot (ligne 16) | coordination, avec Romain | ajouté le 7/12/2026 (D-075) ; garder, remplacer ou abandonner, par écrit |

## 5. Outil de reprise (lot 13 du premier chantier)
- Un programme dans `logiciel/`, lancé par une personne habilitée, qui lit les CSV d'entrée (issus de la copie ou d'une extraction, même format, § 2.1) et écrit dans Le Cageot **par son API** (mêmes contrôles et même historique que les écrans, F25-R01), avec une clé par ligne : relancé, il ne crée aucun doublon.
- Il produit d'abord une **simulation** : ce qu'il créerait, les cas à trancher, les totaux attendus et obtenus. Rien n'est écrit avant l'accord de la personne qui lance la reprise.
- Il refuse un fichier d'entrée qui contient une colonne hors de la liste fermée (principe 7), pour qu'aucune colonne sensible ne passe par erreur.
- Il s'essaie au dépôt sur des **fichiers fictifs** de même structure (mêmes noms de colonnes), avec les tests F23-T01 à F23-T04.
- Les vraies données restent hors dépôt ; le rapport de reprise aussi.
- Règles de code, liste fermée des tables et colonnes, objets et commandes : [modèle des données](modele-des-donnees.md) § 19 (D-133, 17/12/2026) ; scénarios fictifs : [scenarios/lot-13.md](scenarios/lot-13.md).

## 6. Répétition générale et bascule
1. **Répétition générale** dans un Cageot de test, à partir de la copie complète (§ 2.1) : reprise complète, comparaison des totaux avec ceux de l'espace privé ; écart nul ou expliqué (F23-R07). Recommencée jusqu'à un résultat propre. Elle peut commencer dès que le programme de reprise existe, sans attendre la bascule. Première faite le 17/12/2026 (D-135) ; à refaire vers la base d'OTF.
2. **Date de bascule** choisie par le bureau, un jour sans tournée, hors pleine saison si possible (F23-R08).
3. Veille de la bascule : dernière extraction de Zandoly en lecture seule ; ses totaux sont comparés à ceux de la copie (les écarts doivent correspondre à des saisies postérieures) ; reprise finale ; inventaire complet le jour même, qui fixe le stock de départ.
4. **Travail en parallèle** pendant 2 à 4 semaines (durée à décider par le bureau) avec retour en arrière possible (F23-R09).
5. Dernière copie complète de la base demandée à l'éditeur, contrôlée comme la première (empreintes, recoupement), rangée dans l'archive.
6. Arrêt de l'abonnement de Zandoly seulement après la fin du travail en parallèle, la réception de la dernière copie et l'accord écrit du bureau (F23-R10).
