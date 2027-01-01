# Première version courte et utile (proposition)

Statut : proposition rédigée le 29/11/2026 à la demande de François. **Le chemin A est retenu depuis le 4/12/2026 (D-033), avec un périmètre plus large que celui proposé ici : lire d'abord le § 0.** Les § 1 à 13 gardent le texte du 29/11 ; là où ils diffèrent de D-033, c'est D-033 qui fait foi. Aucun code (D-012). Aucune donnée réelle : les exemples sont fictifs. Marques de source : [README](README.md) § 1.2.

## 0. Mise à jour du 4/12/2026 : ce que D-033 change
François a tranché Q-052 : **chemin A**. Le premier chantier de code est un « nouveau Zandoly » indépendant, avec le stock (D-033). Différences avec la proposition ci-dessous :

| Sujet | Proposition du 29/11 | Décision D-033 (fait foi) |
|---|---|---|
| Périmètre | trois briques : offres, mercuriale, relevé de stock | **toutes les fonctions de Zandoly** (offres, planification, produits, commandes, rapports, stock de longue conservation), plus le stock du bâtiment (F12, avec F11 et F13 selon besoin) |
| Planification commune | étape 2 | dans le premier chantier |
| Stock officiel | reste dans Socleo, notre outil y reporte le relevé (§ 6.4) | **tenu par notre outil** après un transfert à dater (F23) ; Socleo n'est plus la source du stock du bâtiment |
| Sortie vers Socleo | trois niveaux : tableau, fichier, API (§ 5) | **niveau 1 seulement** : tableau prêt à saisir, la recopie reste manuelle ; l'API de Socleo n'est pas acquise |
| Fiabilité | allégée pour commencer (§ 8.1, Q-055) | D-010 et E7 s'appliquent dès le premier chantier |
| Arrêt de Zandoly | après l'étape 2 | à la fin du premier chantier, après l'extraction de ses données (D-005) |

Conséquences pour les questions : Q-052 est réglée ; Q-053 et Q-054 ne bloquent plus rien (pas de lien avec Socleo) ; Q-055 est sans objet. Q-004 et Q-056 ont reçu une réponse de François le 4/12/2026, pendant l'essai de la maquette (prix fixé en commun et jamais modifiable par la ferme ; planification collective une fois par an, en général en septembre) : leur report au cahier des charges se fait dans la PR des exigences de la maquette. Q-021 : François décide le 5/12/2026 de ne pas faire cette vérification et de ne rien changer dans Socleo ; le § 4 n'est donc plus à suivre. Q-057 (pilote) : reportée par François le 5/12/2026, à poser au bureau quand l'outil approchera de la mise en service.

Ce qui reste valable : le § 2 (causes), les règles reprises aux § 6.1 à 6.3, la mise en service prudente du § 10, les critères de recette du § 11, et les étapes suivantes du § 9 pour la vente dans OTF.

**Réserve à traiter au cadrage du stock** : aujourd'hui, les sorties de stock se font dans Socleo à chaque répartition (procédures de répartition). Si notre outil devient la source du stock du bâtiment pendant que la répartition reste dans Socleo, il faut dire comment il apprend ces sorties : saisie par une personne, relevé régulier du chauffeur-livreur qui recale le stock, ou autre. Sans réponse, le stock de notre outil dérive entre deux relevés. **Tranché le 5/12/2026 (D-035)** : le relevé validé du chauffeur-livreur recale le stock de notre outil ; Socleo continue de décompter les sorties ; le stock ne devient officiel chez nous que le jour où la répartition y arrive.

Taille : le périmètre de D-033 dépasse nettement les 60 règles annoncées au § 1 ; le chiffrage est à refaire avec le stock (D-033).
- Le cahier des charges complet compte 25 fiches, plus de 430 règles numérotées, 20 ambitions et 51 questions. C'est le programme d'une petite équipe. Il reste notre **cible**, mais il ne peut pas être la première livraison.
- La première version proposée tient en **trois briques** : les offres des fermes sur téléphone, la mercuriale calculée toute seule, le relevé de stock du chauffeur-livreur envoyé en contrôle. Elle reprend environ **60 règles sur 430** et une dizaine d'écrans.
- Constat important : cette première version **n'a pas besoin d'OTF**. Elle marche **à côté de Socleo**, qui garde pour l'instant la vente, la facturation et les tournées. OTF n'entre en jeu que le jour où la vente quitte Socleo, et ce jour-là il faut remplacer d'un coup beaucoup de fonctions.
- Rien n'est jeté : le cœur de cette version (offres, mercuriale, stock) est celui de la cible. Seule la « sortie » change plus tard : aujourd'hui vers Socleo, demain vers OTF (principe du branchement unique, fiche principale § 2.4).
- Avant tout code, **une vérification gratuite** : Socleo sait peut-être déjà faire saisir les disponibilités par les fermes (Q-021). Si c'est activable chez nous, une partie de la douleur peut disparaître sans rien développer.

## 2. Les trois douleurs, et ce qui les cause vraiment
| Douleur | Ce qui se passe aujourd'hui | Cause réelle | Source |
|---|---|---|---|
| Recopie trois fois par semaine | la coordination lit les offres dans Zandoly, additionne à la main avec le stock, puis saisit produit par produit la quantité et le tarif dans Socleo | les offres des fermes naissent dans un outil (Zandoly) qui n'a ni export ni API connus, et la vente se fait dans un autre (Socleo) | [C] procédure de la mercuriale ; carte Zandoly |
| Double saisie du stock | le chauffeur-livreur note le stock sur papier ; une autre personne le ressaisit | pas d'écran de saisie simple sur téléphone, pas de circuit de contrôle | [C] François, 29/11/2026 (D-020) |
| Stock et planification collectifs | la planification et le rapport de répartition sont dans Zandoly, le stock dans Socleo, le calcul au prorata sur une feuille de brouillon | deux outils, aucun lien | [C] procédures de répartition |

Conséquence : le plus court chemin pour supprimer la recopie n'est pas de « brancher » Zandoly (on ne sait pas le lire), mais de **faire naître les offres chez nous**. Dès que les fermes saisissent leur offre dans notre outil, la somme et la mercuriale se calculent seules.

## 3. Deux chemins possibles pour la première version
La vente (commandes des clients, factures, tournées) est aujourd'hui dans Socleo. Tout dépend de ce qu'on en fait dans la première version.

| | Chemin A : à côté de Socleo | Chemin B : sur OTF tout de suite |
|---|---|---|
| Principe | notre outil remplace la partie « offres » de Zandoly ; Socleo ne change pas | la vente passe dans OTF ; notre outil publie les disponibilités dans la boutique d'OTF |
| Ce qu'il faut construire | offres, mercuriale, relevé de stock, une sortie vers Socleo | la même chose, **plus** tout ce que Socleo faisait et qu'OTF ne fait pas : répartition entre fermes, bons de commande aux fermes, réception et lots, tournées et bons de livraison, relevés et paiement des fermes |
| Dépend d'OTF | non | oui : accord écrit pour l'écriture (D-024), quotas d'appels suffisants (§ 8.2), offre adaptée à une association |
| Dépend de décisions lourdes | non | oui : mode de facturation des fermes (Q-009), facturation électronique (Q-010), reprise des données et date de bascule (Q-039) |
| Risque pour les tournées | faible : en cas de souci, on revient à Zandoly le jour même | fort : toute la chaîne de vente change en même temps |
| Recopie | réduite tout de suite, supprimée si Socleo accepte un fichier ou son API (§ 5) | supprimée |
| Économie d'abonnements | aucune tout de suite ; Zandoly peut s'arrêter après l'étape 2 (§ 9) | Socleo et Zandoly s'arrêtent, mais seulement à la fin d'un chantier long |
| Taille | environ 60 règles | plusieurs centaines de règles |

**Recommandation : chemin A.** Il soulage vite, il ne met pas les livraisons en danger, il ne dépend de personne d'autre que nous, et tout ce qu'il construit sert au chemin B, qui devient l'étape 3. Le chemin B d'emblée reviendrait à refaire le « grand projet » sous un autre nom. Question pour François : Q-052.

Remarque sur la voie technique : le chemin A est forcément un logiciel à part, puisqu'il fonctionne sans OTF ; c'est la voie 1 de D-032 (numérotation alignée le 5/12/2026, D-040 ; ce paragraphe disait « voie 2 » selon l'ancienne numérotation de la fiche principale). La suite (voie 3, intégration dans OTF avec son développeur) reste conditionnée à l'accord écrit d'OTF. **18/12/2026 (D-142)** : l'intégration au code source d'OTF est décidée ; elle commence par une preuve de concept dans une copie de son code (ROADMAP § 2 et § 3.14).

## 4. Vérification préalable, avant tout code (Q-021)
D'après son aide, Socleo a un service « disponibilités par fournisseur » : chaque ferme saisit sa quantité, le coordinateur voit la somme et la reporte, avec un prix par fournisseur et par période [D]. C'est très proche de l'offre hebdomadaire de Zandoly. Nous ne savons pas s'il est activé chez nous, ni pourquoi l'association utilise deux outils.
- Si ce service convient et s'active sans surcoût : la recopie peut disparaître **sans développement**, et la première version se réduit au relevé de stock et à la préparation de la suite.
- S'il ne convient pas (trop compliqué pour les fermes, pas de débouchés, pas d'heure limite, coût) : nous saurons pourquoi, et la première version ci-dessous est justifiée.
Dans les deux cas, la réponse coûte un message au support de Socleo et une question à l'employé de la coordination. Elle passe avant les maquettes.

## 5. La sortie vers Socleo : trois niveaux
Règle absolue du projet : Socleo est en lecture seule pour Claude. Toute écriture est faite par une personne, ou après un « vas-y » exprès pour l'opération précise.

| Niveau | Comment | Ce que la coordination fait encore | Ce qu'il faut vérifier |
|---|---|---|---|
| 1. Tableau prêt à saisir | notre outil affiche la mercuriale dans l'ordre de l'écran de Socleo, avec les références de Socleo, et seulement les lignes qui ont changé | saisir les lignes changées dans Socleo | la table de correspondance des références (Q-005) |
| 2. Fichier prêt à importer | notre outil produit le fichier au format de Socleo ; la personne le teste (« Tester le fichier »), puis l'importe | un contrôle et un import | que l'import de produits met à jour quantité et tarif **sans rien écraser d'autre** ; ne jamais cocher l'option qui supprime les produits absents [D] ; Q-053 |
| 3. API de Socleo (« Circuit ouvert ») | notre outil prépare l'envoi ; une personne le confirme | un contrôle et un clic | accès gratuit sur demande au support [D] ; API en maintenance seule ; clé gardée par l'association, jamais vue par Claude ; Q-053, Q-054 |

- Le niveau 1 est sûr dès le premier jour : plus de lecture de Zandoly, plus de somme à la main, plus d'erreur de variante. La saisie dans Socleo reste, mais réduite aux écarts.
- Les niveaux 2 et 3 suppriment la saisie. Ils se vérifient d'abord sur un essai sans effet (fichier testé, sans enregistrement), avec l'employé de la coordination.
- Point à éclaircir : comment Socleo traite une quantité republiée quand des commandes sont déjà prises (quantité totale ou quantité restante) ? Tant que ce n'est pas clair, on ne republie pas en cours de vente (Q-053).
- Cette étude est celle de l'étape 8 de la ROADMAP (« recopie Zandoly → Socleo »), vue depuis notre outil au lieu de Zandoly.

## 6. Périmètre de la première version
### 6.1 Brique 0 : le socle minimal
| Contenu | Règles reprises | Allégé par rapport à la cible |
|---|---|---|
| Produits, conditionnements, fermes, débouchés, zones, avec les anciennes références | F01-R01 à R03, R05 à R08, R10, R12 | pas de certificats bio, pas de fiches techniques, pas d'emballages |
| Comptes et rôles : ferme, coordination, chauffeur-livreur, bureau en lecture, administration | F02-R01, R02, R05, R08, R12 (offre seulement), R13 | pas d'espace adhérent complet, pas de livreur extérieur |
| Calendrier des trois tournées, heures limites, rappel aux fermes en retard | F03-R01 à R03, R07, R10 | pas de dates de commande des clients (elles restent dans Socleo) |
| Historique de chaque modification, export complet en tableaux | F24-R03, R07 | pas de plan papier (les tournées restent dans Socleo), pas de boîte à idées |

### 6.2 Brique 1 : les offres des fermes
Chaque ferme saisit son offre sur son téléphone, sans application à installer.
- Règles reprises : F05-R01 à R07, R09 à R11, R14, R16, R17.
- Ce que voit la ferme : « Mes offres » (dates à venir, heure limite avec compte à rebours), « Saisie d'offre » (ses produits habituels déjà affichés, reprise de la dernière offre en un geste, alerte « 8 colis, d'habitude 28 »).
- Ce que voit la coordination : « Offres reçues » (validation de toutes les offres sans alerte en un geste, fermes sans offre).
- Changement de disponibilité après l'heure limite (D-022) : version simple, la ferme envoie une demande (produit, nouvelle quantité, motif), la coordination valide ou refuse (F05-R18, R20, R22). L'affichage de l'impact sur les commandes et la compensation entre fermes (F05-R19, R21) attendent que les commandes soient chez nous.

### 6.3 Brique 2 : la mercuriale calculée
- Règles reprises : F06-R01 (sans les commandes, qui restent dans Socleo), R02 (lots bloqués seulement), R03 à R05, R08, R10 à R12 ; F06-R06 avec Socleo comme destination (§ 5).
- Disponible = offres validées + dernier stock connu. Le stock vient de Socleo (export des niveaux déposé par la coordination, ou lecture par l'API si elle est accordée).
- Écrans : « Préparer la mercuriale » (offres, stock, disponible, prix, changement depuis la dernière publication), « Contrôler et publier » (les seuls écarts, puis la sortie vers Socleo au niveau 1, 2 ou 3).
- Le prix publié quand plusieurs fermes proposent des prix différents est une règle du bureau : Q-004. Elle doit être connue avant les maquettes.

### 6.4 Brique 3 : le relevé de stock envoyé en contrôle
- Règles reprises : F12-R18 ; CTRL-01 à CTRL-09, CTRL-12, CTRL-13 (sans la lecture de codes-barres) ; F13-R04, R14.
- Le chauffeur-livreur ouvre « Relever le stock », choisit la zone, touche le lot dans la liste, tape le nombre, envoie en contrôle. La saisie est gardée sur le téléphone si le réseau manque dans la chambre froide, et part au retour du réseau.
- La coordination voit l'écart ligne par ligne, valide en un geste les lignes sans écart, renvoie les autres avec un commentaire.
- **Limite honnête** : dans cette version, le stock officiel reste dans Socleo, parce que les sorties s'y font à chaque répartition. Le relevé validé doit donc y être reporté. La double saisie ne disparaît que si Socleo accepte notre fichier d'inventaire ou son API (Q-053). Piège connu : dans un import d'inventaire de Socleo, tout lot absent du fichier est clôturé à zéro [D] ; notre fichier doit donc toujours contenir tous les lots. Si ni le fichier ni l'API ne sont sûrs, cette brique passe à l'étape 3, quand le stock sera tenu chez nous.

### 6.5 Une semaine avec la première version (exemple fictif)
1. Vendredi avant 10 h : la ferme A reprend son offre de la semaine précédente, change deux quantités, envoie. La ferme B, en retard, reçoit un rappel une heure avant.
2. Vendredi 10 h : la coordination valide d'un geste les offres sans alerte et regarde les deux lignes signalées.
3. Elle ouvre « Préparer la mercuriale » : le disponible de chaque produit est déjà calculé. Elle contrôle les écarts et publie.
4. Sortie vers Socleo : au niveau 1, elle saisit les lignes changées ; au niveau 2 ou 3, elle contrôle et confirme.
5. Mardi : le chauffeur-livreur relève la chambre froide sur son téléphone et envoie. La coordination valide.
La répartition, les bons de commande, les tournées et les factures se font comme aujourd'hui, dans Socleo.

## 7. Ce que la première version ne fait pas, et pourquoi
| Reporté | Fiches | Pourquoi | Quand |
|---|---|---|---|
| Planification commune et proposition de répartition au prorata (D-077 : le calcul de répartition est côté outil de vente ; Le Cageot fournit les données) | F04, F09 (calcul seulement) | la planification se saisit une fois par campagne ; le prorata a besoin des ventes de la semaine, qui sont dans Socleo | étape 2 |
| Commandes des clients, commandes récurrentes | F07, F08 | elles restent dans Socleo, puis iront dans OTF | étape 3 |
| Répartition complète, bons de commande et messages | F09, F10 | n'ont de sens que si les commandes sont chez nous | étape 3 ; **D-077 : jamais dans Le Cageot**, côté OTF |
| Réception, lots, traçabilité complète, inventaire avec enquête, non-conformités | F11 à F14 | le stock officiel reste dans Socleo tant que la vente y est | étape 3 |
| Tournées, préparation, livraison, caisses | F15 à F18 | Socleo le fait ; aucun gain rapide sans tout refaire | étape 3 ou après |
| Prix, marge, relevés et paiement des fermes | F19, F20 | dépend de décisions juridiques et comptables (Q-009, Q-010) | étape 3 |
| Lien avec OTF | F21 | inutile tant que la vente n'est pas dans OTF ; attend l'accord écrit (D-024) | étape 3 |
| Tableaux de bord, bilan de campagne, appels d'offres | F22 | utiles, pas urgents | après |
| Reprise des données et bascule | F23 | la première version ne bascule rien ; l'extraction de sécurité (D-005) reste due avant tout arrêt d'outil | avant chaque arrêt |
| Connecteur pour assistant IA, simulation, niveaux d'autorisation, bac à sable | F25 | voir § 8.1 | étape 2 ou 3 |
| Les vingt ambitions, sauf l'offre sur téléphone | cadre commun § 11 | chacune arrive avec sa fiche | avec leur fiche |

## 8. Principes gardés, principes allégés, dépendances
### 8.1 Les principes de premier rang
| Principe | Dans la première version |
|---|---|
| Conçu pour travailler vite (D-016) | **gardé** pour les trois tâches concernées : offre en moins de 3 minutes, mercuriale en moins de 5 minutes, relevé en un geste par lot ; essai chronométré sur les maquettes |
| Un logiciel qui ne rame pas (D-015) | **gardé** : seuils PERF-01 à PERF-04 ; le jeu de test de cinq campagnes attend l'étape 2 |
| API d'abord (D-017) | **gardé pour la construction** : les écrans passent par l'API, parce que cela ne s'ajoute pas après coup. **Reporté** : connecteur pour assistant IA, simulation, niveaux d'autorisation, bac à sable |
| Requêtes de saisie à contrôler (D-020) | **gardé** : c'est la brique 3, et la version simple du changement de disponibilité |
| Aide dans chaque écran (D-018) | **allégé** : un lien vers la procédure écrite. **Avancé** (D-112) : le mode débutant guidé (AIDE-02) sur chaque écran de la coordination ; ailleurs, il attend |
| Fiabilité de très haut niveau (D-010) | **allégée, à valider par le bureau** : voir ci-dessous |

Fiabilité proposée pour la première version : elle ne porte ni clients, ni factures, ni coordonnées bancaires, ni tournées, et en cas de panne on revient à Zandoly ou au téléphone le jour même. Proposition : sauvegarde chaque nuit en deux endroits, un test de restauration réussi avant la mise en service, export complet, double authentification pour la coordination et l'administration, hébergement dans l'Union européenne, comptes au nom de l'association. Le serveur de bascule, les clés physiques, l'audit extérieur, la 4G de secours et les exercices de panne (E6) attendent l'étape 3, quand l'outil portera les tournées. C'est un allègement d'une décision de François (D-010) : il ne vaut que s'il est accepté (Q-055).

### 8.2 Dépendances
| Dépendance | Pour la première version | Pour l'étape 3 (vente dans OTF) |
|---|---|---|
| Accord écrit d'OTF pour l'écriture (D-024, Q-051) | **aucune** | bloquant : sans lui, la boutique ne suit pas les disponibilités |
| Quotas de l'API d'OTF | **aucune** | à chiffrer. Limites documentées : 30 appels par minute, 100 par jour avec l'offre Gestion, 1 000 avec Pilotage [D]. Exemple fictif : lire les ventes toutes les 30 minutes un jour de vente coûte environ 20 appels ; si la mise à jour d'une disponibilité coûte un appel par produit, une mercuriale fictive de 150 lignes dépasse à elle seule les 100 appels de Gestion et demande 5 minutes à 30 appels par minute. Il faut donc savoir si l'écriture se fait par lots (Q-051) ; sinon l'offre Pilotage s'impose. **Mise à jour du 17/12/2026 (D-129)** : les limites publiées par OTF ont changé : 8 par seconde ; 100 ou 200 par minute ; par jour 100 ou 500 avec Gestion, 2 000 ou 5 000 avec Pilotage, selon la source d'OTF ; le calcul est à refaire avec les chiffres les plus bas |
| Réponse sur le service de disponibilités de Socleo (Q-021) | à obtenir avant les maquettes | — |
| Import par fichier ou API de Socleo (Q-053, Q-054) | décide du niveau de sortie (§ 5) et du sort de la brique 3 | sans objet |
| Table de correspondance des références Zandoly et Socleo (Q-005) | nécessaire ; gardée hors dépôt | sert aussi à la reprise des données |
| Règle de prix des offres et prix publié (Q-004) | nécessaire | idem |
| Calendrier et heures limites de 2026 (Q-001), qui valide les offres (Q-003), offre par débouché (Q-037), ce qu'une ferme voit des autres (Q-034) | nécessaires | idem |
| Inventaire et lots (Q-012), longue conservation (Q-023), qui contrôle le relevé (Q-048), appareils et réseau au bâtiment (Q-038) | nécessaires pour la brique 3 | idem |
| Mode de facturation des fermes (Q-009), facturation électronique (Q-010), date de bascule (Q-039) | **aucune** | bloquant |

Bilan : la première version demande une douzaine de réponses, contre 51 pour le cahier complet. Aucune n'est juridique ni comptable.

## 9. La suite, par étapes
| Étape | Contenu | Ce qu'elle permet | Tranches de la ROADMAP § 3.12 |
|---|---|---|---|
| 1. Première version | offres, mercuriale, relevé de stock, à côté de Socleo | recopie réduite ou supprimée ; plus de papier pour le stock (sous réserve, § 6.4) | une partie de T0, T1 et T3 |
| 2. Planification et aide à la répartition | planification commune (F04), proposition de prorata affichée à la coordination, qui l'applique dans Socleo ; lecture des commandes de Socleo par fichier ou par API | plus de feuille de brouillon ; **Zandoly peut s'arrêter**, après l'extraction de ses données (D-005) | T6 (planification), T2 (calcul) |
| 3. La vente dans OTF | commandes, répartition complète, bons de commande (**dans la partie OTF, D-077**), réception et lots, tournées, relevés des fermes, lien avec OTF, fiabilité renforcée, reprise des données | **Socleo peut s'arrêter** ; l'économie d'abonnements arrive ici | T2 à T5, T7 |
| 4. Ensuite | ambitions par étapes, pilotage par un assistant IA, partage avec d'autres groupements | le « bijou » | T6, T8 |

L'étape 3 est grosse. Elle devra être découpée à son tour, quand OTF aura répondu par écrit et que Q-009 et Q-010 seront réglées (forme de la vente tranchée le 1/1/2027, D-224 ; restent la commission, son taux et la facture électronique). Si la planification de la prochaine campagne se saisit bientôt, l'étape 2 peut passer avant la brique 3 (Q-056).

## 10. Mise en service prudente
- Maquettes cliquables des écrans, essayées par l'employé de la coordination, une ferme volontaire et le chauffeur-livreur, chronomètre en main (D-016), avant tout code.
- Pilote : une seule tournée et quelques fermes volontaires, pendant que les autres continuent dans Zandoly (Q-057).
- Travail en parallèle deux à quatre semaines : la coordination compare la mercuriale de notre outil à celle faite à la main.
- Retour arrière : Zandoly reste ouvert pendant tout le pilote ; revenir en arrière ne demande aucune reprise de données.
- Aucune écriture dans Socleo par Claude ; les niveaux 2 et 3 seulement après un essai sans effet et un accord exprès.

## 11. Critères de recette (données fictives)
- V1-T01 : la ferme A reprend son offre de 20 lignes et l'envoie en moins de 3 minutes sur un téléphone.
- V1-T02 : la ferme A offre 10 colis de P, la ferme B 5 colis, le stock connu est de 3 colis : la mercuriale affiche 18 colis disponibles, sans aucune saisie de la coordination.
- V1-T03 : la ferme A saisit 8 colis au lieu de 28 : l'alerte lui demande de confirmer.
- V1-T04 : une offre arrive après l'heure limite : refus, et proposition de demander une exception.
- V1-T05 : le tableau de sortie ne montre que les lignes changées depuis la dernière publication, avec la référence de Socleo de chaque produit.
- V1-T06 : le fichier d'inventaire produit contient tous les lots connus, y compris ceux qui n'ont pas été comptés.
- V1-T07 : les tests CTRL-T01 à CTRL-T06 du cadre commun § 12.5.
- V1-T08 : une ferme ne voit aucune donnée d'une autre ferme.

## 12. Questions
Déjà dans la [liste](questions-ouvertes.md) et nécessaires à la première version : Q-001, Q-003, Q-004, Q-005, Q-012, Q-021, Q-023, Q-034, Q-037, Q-038, Q-048, et en partie Q-050.
Nouvelles : Q-052 (chemin A ou B), Q-053 (import par fichier et API de Socleo), Q-054 (demander l'accès à l'API de Socleo), Q-055 (fiabilité allégée), Q-056 (date de la planification), Q-057 (pilote).

## 13. Ce que cette proposition changerait, si elle est validée
Rien n'est modifié tant que François n'a pas tranché. Si le chemin A est retenu, il faudra : une décision dans DECISIONS.md ; réordonner les tranches de la ROADMAP § 3.12 selon le § 9 ; limiter les sous-étapes 9.2 à 9.5 aux questions, scénarios, maquettes et données de la première version ; fondre l'étape 8 dans la première version ; noter que la première version relève de la voie 2 (D-012) ; soumettre l'allègement de la fiabilité au bureau (D-010).
