# F09 — Répartition des commandes entre les fermes

Statut : **brouillon à valider**. C'est la fonction centrale du module. Marques de source : [README](README.md) § 1.2. Procédures actuelles : docs/procedures/repartition-du-matin.md et repartition-du-soir.md (reconstituées d'après une vidéo, à vérifier).

> **Périmètre (D-077, 7/12/2026) : la répartition ne sera jamais dans Le Cageot.** Aujourd'hui elle se fait dans Socleo (D-035) ; demain elle se fera dans la partie d'OTF, parce qu'elle mène à la facturation. Cette fiche reste au cahier des charges comme **exigences de l'association pour la partie OTF** (règles écrites et équitables, AMB-02), à discuter avec OTF (docs/cooperation-otf/). Le Cageot fournit à la répartition, par son API en lecture, les offres, la planification par lots et le stock (F21 § 4.3). **28/12/2026 (D-218) : dépassé** : depuis le 18/12/2026 (D-142), la répartition est dans la preuve de concept (D-169), dans le code d'OTF ; aucun échange par API.

## 1. Objectif
Pour chaque ligne de commande, décider **qui la sert** : un lot du stock, une ferme en livraison pour le jour même (transit), ou une ferme en livraison directe ; le faire selon des règles écrites et justes entre les fermes ; repérer tôt les manques et prévenir les clients ; préparer les bons de commande des fermes (F10).

## 2. Utilisateurs
Coordination (répartit et valide) ; commercial (prévenu pour les clients sensibles) ; bureau (fixe les règles, lit les écarts) ; fermes (voient leurs attributions).

## 3. Ce qui se fait aujourd'hui [C] (vidéos), recoupé avec l'aide de Socleo [D]
- **Matin, vers 9 h** (pré-répartition) : écran des commandes de Socleo en vue produit, date de livraison client ; sorties de stock d'abord, lot le plus ancien d'abord ; consultation des offres de Zandoly ; si une seule ferme a offert, attribution directe ; sinon rapport de répartition de Zandoly et calcul au prorata ; produit pas encore réparti laissé au « compte de régulation » ; aléas et commandes passées en avance mis à zéro avec motif ; clients prévenus ; précommandes vers midi.
- **Soir, à partir de 17 h** : vérifier qui a commandé ; sorties de stock ; transit avec la date réelle de livraison de la ferme ; calcul au prorata sur le **type de produit** (produit planifiable), en semaine : ventes de la semaine ÷ planification totale, multiplié par la planification de chaque ferme, plafonné par ce qu'elle a réellement offert, en commençant par les plus petites fermes ; « modifier le fournisseur » ligne par ligne ; mise en « producteur principal » ; écarts à la règle possibles mais non formalisés ; bons plans répartis ; contrôle final « point vert » ; organisation de la livraison du lendemain.
- Cinq onglets ouverts, deux outils, une feuille de brouillon ; environ une demi-heure le soir (plus en été) [C].
- Erreurs connues : répartir avant 17 h ; répartir sur une variété au lieu du type ; oublier de décompter l'entrée de stock quand on passe en transit ; oublier d'envoyer un bon de commande (salades) [C].

## 4. Règles métier
### 4.1 Ordre de traitement
| N° | Règle | Source |
|---|---|---|
| F09-R01 | Le module calcule une **proposition** de répartition ; un humain la contrôle et la valide. Aucune attribution définitive ni aucun envoi sans validation humaine | [S] ; règle de prudence du projet |
| F09-R02 | **Avant la fermeture des commandes** (17 h la veille, F03-R05) : attributions **provisoires** seulement (pré-répartition) ; elles ne partent pas aux fermes, sauf précommande validée (F10-R04) | [C] |
| F09-R03 | Ordre : 1) sorties de stock, 2) transit (lot qui arrive le jour même), 3) produits offerts par une seule ferme, 4) produits offerts par plusieurs fermes (prorata), 5) manques | [C] |
| F09-R04 | **Sortie de stock** : lot dont la DLC ou DDM est la plus proche d'abord, puis le plus ancien ; jamais un lot à DLC dépassée ni un lot bloqué ; DDM dépassée : alerte | [C] « lot le plus ancien d'abord » ; [D] rapprochement des lots de Socleo |
| F09-R05 | **Transit** : quand le stock est épuisé et qu'une ferme livre le jour même, la ligne est attribuée à cette livraison avec la **date réelle de livraison de la ferme** ; l'entrée en stock correspondante est **diminuée automatiquement** d'autant (fini l'oubli de décompte) | [C] procédure du soir, étape 3 ; [S] pour l'automatisme |
| F09-R06 | **Une seule ferme a offert** : attribution directe, plafonnée par son offre | [C] |

### 4.2 Plusieurs fermes : la règle du prorata
| N° | Règle | Source |
|---|---|---|
| F09-R07 | Le calcul se fait sur le **produit planifiable**, jamais sur une variante, pour la **semaine** en cours (tous débouchés, tous circuits) | [C] ; Q-006 |
| F09-R08 | Rapport de la semaine = ventes de la semaine (y compris celles du jour) ÷ planification totale de la semaine pour ce produit planifiable | [C] « 120 vendus ÷ 100 planifiés = 1,2 » |
| F09-R09 | Cible de chaque ferme = rapport × planification de la ferme pour la semaine ; attribution du jour = cible − ce qui lui a déjà été attribué dans la semaine | [C] pour la cible ; [S] pour la déduction du déjà attribué ; Q-006 |
| F09-R10 | Une ferme ne reçoit **jamais plus que son offre** ; ce qui dépasse est redistribué entre les fermes qui ont encore de l'offre, au prorata de leur planification, en commençant par les plus petites | [C] « on ne peut pas attribuer plus que l'offre », « commencer par les plus petits » ; [S] pour la redistribution |
| F09-R11 | Une ferme qui a offert sans avoir planifié ne reçoit que ce qui reste après les fermes qui ont planifié (règle à confirmer) | [S] ; Q-006 |
| F09-R12 | Arrondi au colis entier ; le reste d'arrondi va à la ferme la plus en retard sur sa cible | [S] |
| F09-R13 | On évite de couper une ligne de client entre deux fermes ; si c'est inévitable, la ligne garde plusieurs attributions (pas de duplication de commande) | [C] ; F08-R06 |
| F09-R14 | **Ferme principale** : après une répartition, la ferme retenue peut être marquée « principale » pour ce produit et cette date ; les commandes qui arrivent ensuite lui vont d'office, dans la limite de son offre | [C] « producteur principal » |
| F09-R15 | **Écart à la règle** (par exemple rentabiliser le déplacement d'une ferme qui a dépanné) : permis, avec un **motif obligatoire** choisi dans une liste ; tous les écarts sont listés pour le bureau chaque mois | [C] « choix personnel, non formalisé » ; [S] ; Q-006 |
| F09-R16 | **Bons plans** : répartis entre fermes ; en cas de choix, à celle qui a le plus de stock ; éviter deux fermes sur un même client | [C] ; Q-024 |
| F09-R17 | **Produit voisin** (par exemple autre conditionnement ou produit en conversion) : une ligne peut être servie par un produit voisin du même produit planifiable ; on choisit ce qui est recalculé (poids, nombre, désignation) et ce qui est gardé (prix client) | [C] « changer la référence produit » |

### 4.3 Manques et arbitrage entre clients
| N° | Règle | Source |
|---|---|---|
| F09-R18 | Une ligne non servie garde sa quantité commandée ; la quantité attribuée est 0 et un **motif** est obligatoire : aléa, commandé en avance, rupture de stock, erreur de saisie | [C] ; [D] quantités commandée et livrée distinctes |
| F09-R19 | Les lignes en attente de répartition sont dans un état « à répartir », visible de tous, au lieu d'un faux client « compte de régulation » | [C] défaut ; [S] ; Q-008 |
| F09-R20 | Priorité en cas de manque : 1) clients conventionnés et appels d'offres, 2) répartition des annulations pour ne pas toujours pénaliser le même client (le module montre combien de manques chaque client a eu sur 4 semaines), 3) mieux vaut refuser entièrement une ligne que livrer une fraction infime (seuil proposé : moins d'un quart de la ligne) | [C] ; [S] pour le compteur et le seuil ; Q-007 |
| F09-R21 | Un manque sur une ligne d'un client sous appel d'offres déclenche un avis au commercial, qui prévient le client | [C] |
| F09-R22 | Le client n'apprend jamais quelle ferme a manqué | [C] |

### 4.4 Contrôles de fin
| N° | Règle | Source |
|---|---|---|
| F09-R23 | Avant de terminer : liste des clients habituels sans commande ; toutes les lignes sont attribuées ou motivées ; tous les bons de commande des fermes concernées sont prêts (F10) ; les produits jamais envoyés d'avance (par exemple les salades) sont signalés s'ils n'ont pas de bon de commande | [C] « point vert », « drames des salades » |
| F09-R24 | Pendant la répartition, les produits dont le stock passe sous le seuil sont notés pour la commande de stock (F12) | [C] étape 4 du soir |
| F09-R26 | Les propositions de répartition et les cibles de la semaine sont **tenues à jour à chaque commande ou offre nouvelle** ; l'écran « Ce soir » s'ouvre sans calcul d'attente (PERF-M1) | D-015 |
| F09-R25 | Après la répartition : poids total et nombre de clients par tournée, pour décider de l'organisation de la livraison (F15) | [C] étape 16 du soir |
| F09-R27 | **Répartition transparente** (ambition prioritaire AMB-02) : pour chaque produit et chaque jour, la ferme voit dans son espace **pourquoi elle a reçu sa part** : sa planification, le rapport de la semaine, sa cible, ce qu'elle a déjà reçu, la part venue de ce qu'une autre ferme ne pouvait pas fournir, le plafond de son offre, et les écarts à la règle qui la concernent, avec leur motif. Des autres fermes, elle ne voit que des totaux anonymes (Q-034) | D-018 ; Q-006, Q-034 |
| F09-R28 | **Règle écrite** : la règle de répartition en vigueur est rédigée en français simple, validée par le bureau, datée et consultable dans l'espace adhérent ; le module applique exactement cette règle ; tout changement est consigné dans DECISIONS.md et annoncé aux fermes avant d'entrer en vigueur. Tant que le bureau ne l'a pas validée, la règle des vidéos reste provisoire | D-018 ; Q-006 |
| F09-R29 | **Baisse d'une offre en cours de vente** (F05-R21) : si la nouvelle quantité est sous la quantité déjà attribuée, le module propose de compenser le manque, dans l'ordre de F09-R03 (stock, transit, autres fermes au prorata, manques), avec les priorités de F09-R20 ; la coordination confirme ; le client n'apprend jamais quelle ferme a manqué (F09-R22) | D-022 ; Q-050 |
| F09-R30 | Un produit commandé que la répartition ne sait pas compter (conditionnement de référence ou contenu du colis absent) est **nommé en tête** des cartes du jour ; la journée ne se dit pas prête tant qu'il en reste un | D-208 |
| F09-R31 | Ce qu'une ferme a **confirmé pour un client** (F12-R28) sert ce client avant le stock, le transit et les autres fermes, et ne sert que lui ; ces colis comptent dans ce que la ferme a déjà reçu, et sont retirés de son offre du jour. Une réponse reçue après l'acceptation signale la carte comme changée ; la journée ne se dit pas prête tant qu'il reste des colis à demander ou des réponses à attendre | D-211 |
| F09-R32 | **Vente déjà facturée** (brouillon de facture compris) : la carte du produit ne se rouvre plus, et « La ferme annule » est refusée si une de ses cartes est dans ce cas ; l'écran le dit avant le clic, avec la vente concernée. L'erreur se corrige par un avoir (F20-R05) | D-228, confirmé par François le 1/1/2027 |
| F09-R33 | **Une validation par produit** : la répartition se calcule pour un produit, sur **toutes les commandes du jour**, puis une personne valide une seule fois pour toutes ces ventes. Jamais vente par vente ; la saisie à la main ne sert qu'à corriger | François (2/1/2027) ; D-249 |
| F09-R34 | **Une quantité change après la répartition** : les parts déjà données restent et l'écart s'affiche « à attribuer ». Le calcul propose quelle ferme prend les colis en plus ou en moins, et une personne accepte ; les autres parts ne bougent pas. Exception : quand une seule ferme sert le client et que la commande baisse, sa part baisse seule, et le changement reste visible. La preuve de concept signale le changement, mais fait rouvrir toute la carte | François (2/1/2027) ; D-249 ; la proposition sur le seul écart est demandée à OTF |
| F09-R35 | **La facture attend que tout soit attribué.** Les **caisses** et le **transport** n'ont pas de ferme et ne la bloquent pas. Les **frais d'emballage** reviennent à la ferme qui a fourni les colis : ils suivent la même répartition que les produits. Un produit dont la ferme manque se voit, sur toute la période à facturer | François (2/1/2027) ; D-249 ; frais d'emballage dits à OTF le même jour |
| F09-R36 | **Après la livraison**, les parts suivent la quantité vraiment livrée (colis refusés, F17-R02), avant la facture. La preuve de concept ne le fait pas (D-170) | François (2/1/2027) ; D-249 ; demandé à OTF |

## 5. Données
Crée et modifie : *Attribution*, états des *Lignes de commande*. Lit : *Commande*, *Ligne d'offre*, *Planification*, *Lot*, *Client*, *Remise*. Prépare : *Bon de commande ferme* (F10), *Message* (F10).

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Ce matin** (pré-répartition) : par produit planifiable, une carte : demande du jour, stock vendable, offres par ferme, proposition ; alertes (quantité d'offre suspecte, client sans tournée, manque) ; bouton « Accepter la proposition » par carte ou pour tout.
2. **Ce soir** (répartition finale) : même écran, déverrouillé après la fermeture ; colonne « cible de la semaine » par ferme ; écarts à la règle avec motif ; compteur de manques par client.
3. **Manques** : liste des lignes non servies, motif, client, priorité ; bouton « Préparer les messages » (F10).
4. **Contrôle final** : liste de ce qui manque encore (lignes, bons de commande, salades) ; le contrôle est vert seulement quand tout est traité.
5. Côté ferme : « Mes attributions » par date (provisoires et définitives).

## 7. Cas d'erreur et garde-fous
- Validation définitive avant la fermeture : refusée (sauf précommande).
- Attribution au-delà de l'offre : refusée.
- Attribution sur une variante sans lien avec le produit planifiable : refusée.
- Lot à DLC dépassée : refusé ; DDM dépassée : alerte.
- Deux personnes répartissent le même produit en même temps : verrou par produit planifiable, avec le nom de la personne qui le tient.
- Commande arrivée après la validation (cas exceptionnel accepté par la coordination) : les parts données restent, l'écart est signalé et s'attribue à part (F09-R34), sauf si une des ventes est déjà facturée (F09-R32).

## 8. Critères de recette (données fictives)
- F09-T01 (stock d'abord) : stock de P : lot L1 (DLC J+2, 3 colis), lot L2 (DLC J+6, 5 colis) ; demande 4 colis : L1 3 colis, L2 1 colis.
- F09-T02 (transit) : stock épuisé, la ferme A livre 10 colis le jour même ; 6 colis commandés en transit : l'entrée en stock prévue de la ferme A passe de 10 à 4.
- F09-T03 (prorata) : semaine, produit planifiable P : planification A 50, B 30, C 20 (total 100) ; ventes de la semaine 120 ; offres A 50, B 40, C 30 ; rien d'attribué avant. Cibles : A 60, B 36, C 24 ; A plafonnée à 50 ; les 10 restants vont à B (+4) et C (+6), dans la limite de leur offre. Résultat : A 50, B 40, C 30.
- F09-T04 (déjà attribué) : même cas, mais A a déjà reçu 20 en début de semaine : l'attribution du jour pour A est sa cible moins 20, plafonnée par son offre du jour.
- F09-T05 (écart) : la coordination donne 5 colis de plus à C : motif obligatoire ; l'écart figure dans la liste mensuelle du bureau.
- F09-T06 (manque) : demande 20, disponible 14 ; deux clients : un conventionné (10) et un autre (10) ; le conventionné est servi entièrement ; l'autre reçoit 4, soit 40 % (au-dessus du seuil d'un quart), et son compteur de manques passe à 1.
- F09-T07 (fraction infime) : même cas avec un disponible de 12 : l'autre client recevrait 2 (20 %) : le module propose de refuser la ligne entière, motif « aléa ».
- F09-T08 (avant 17 h) : la validation définitive est refusée à 16 h 30.
- F09-T09 (contrôle final) : une ligne de salade attribuée à la ferme B sans bon de commande prêt : le contrôle final reste rouge.
- F09-T10 (ferme principale) : B est marquée principale pour P le jour D ; une nouvelle commande de 2 colis de P lui est attribuée d'office.
- F09-T11 (transparence) : avec les données de F09-T03, la ferme B ouvre « Pourquoi cette part ? » : elle voit sa planification (30), le rapport de la semaine (1,2), sa cible (36), le complément venu de ce que la ferme A ne pouvait pas fournir, et son attribution (40, plafonnée à son offre) ; elle ne voit ni le nom ni les chiffres des fermes A et C.
- F09-T12 (baisse en cours de vente) : voir F05-T09 : le manque de 3 colis de la ferme A est proposé à la ferme B, qui a du reste ; après confirmation, les attributions de A et B sont mises à jour.
- F09-T13 (écart seul) : P réparti, A 12 et B 8 pour 20 colis commandés ; une commande passe de 4 à 6 colis : A garde 12, B garde 8, 2 colis « à attribuer » ; la proposition ne porte que sur ces 2 colis.
- F09-T14 (facture) : une quinzaine avec 1 colis de P sans ferme, une ligne « transport » et 3 caisses : la facture est refusée et nomme le colis de P ; une fois ce colis attribué, elle passe, sans ferme sur le transport ni sur les caisses. S'il y a des frais d'emballage, ils sont partagés entre les fermes comme les colis.

## 9. Questions ouvertes
Q-006 (règle de prorata, écarts, ferme sans planification), Q-007 (priorités et seuil), Q-008 (comptes techniques), Q-024 (bons plans).

## 10. Ce qui est mieux qu'aujourd'hui
Un seul écran au lieu de cinq onglets dans deux outils ; le calcul au prorata est fait par le module et expliqué ligne par ligne ; plus de brouillon papier ; plus d'oubli de décompte en transit ; écarts motivés et visibles du bureau ; contrôle final qui empêche d'oublier un bon de commande.
