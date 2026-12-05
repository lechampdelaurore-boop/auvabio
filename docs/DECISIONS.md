# Décisions AUVABIO

## D-001 — Trois volets (8/11/2026)
Le projet comporte trois volets : A (assistant lecture seule pour Romain sur Zandoly et Socleo, recopie, veille des prix), B (documentation vivante : procédures avec captures, fiches visuelles), C (module sur mesure adossé à Ouvre ta ferme par son API, pour la planification et le stock collectifs).
Raison : le besoin immédiat est de combler les pertes d'information (A, B) ; C vise le manque durable.
Tranché par : François.

## D-002 — Ordre des volets (8/11/2026)
B et A d'abord (procédures perdues, assistant en lecture seule), puis automatisations A, puis cadrage de C (cahier des charges, accès API OTF, démonstration) avant tout code.
Raison : les procédures réelles sont à reconstituer ; on ne code pas sur des hypothèses.
Tranché par : François.

## D-003 — Dépôt privé (8/11/2026) — REMPLACÉE par D-004
Le dépôt GitHub était privé à sa création.

## D-004 — Dépôt public sous licence PolyForm Shield 1.0.0 (8/11/2026)
Le dépôt devient public, sous licence PolyForm Shield 1.0.0 (fichier LICENSE, avec la ligne « Required Notice » au nom d'AUVABIO, à confirmer). Aucune donnée réelle n'y est déposée : captures floutées ou de test, prix, noms et adresses hors dépôt, aucun secret.
Raison : économiser les minutes GitHub Actions (gratuites en dépôt public). François a été prévenu du risque et a choisi cette option.
Tranché par : François. Remplace D-003.

## D-005 — Extraire toutes les données de Socleo et Zandoly avant la bascule (14/11/2026)
Avant de quitter Socleo et Zandoly, une extraction complète de leurs données est faite pour ne rien perdre, puis transférée vers le nouvel outil (OTF et module). Elle se fait en lecture seule (exports, puis API si accordée). Les fichiers extraits restent hors dépôt, dans l'espace privé. Aucun transfert n'est écrit dans un outil sans validation humaine écrite. Voir ROADMAP étape 10 bis.
Tranché par : François.

## D-006 — Abandon de la mesure des clics avec Romain (14/11/2026)
La mesure du nombre de clics avec Romain n'est plus prévue. Les estimations de clics du comparatif restent des estimations tirées de l'aide et des écrans, non mesurées.
Raison : François a demandé d'y renoncer.
Tranché par : François.

## D-007 — Transcrire les vidéos en local uniquement (23/11/2026)
Les vidéos laissées par les anciens cadres sont transcrites sur le PC de François (faster-whisper, modèle large-v3) ; aucune vidéo, audio ni transcription n'est envoyé à un service externe. Audio, transcriptions et images restent hors dépôt (Documents\AUVABIO-prive). Seules les procédures épurées (sans nom, client, producteur ni prix) entrent dans le dépôt.
Raison : les vidéos contiennent des données réelles et des passages sur le personnel.
Tranché par : François (accord sur l'installation locale, 23/11/2026).

## D-008 — Captures d'écran gardées hors dépôt (23/11/2026)
Les captures d'écran des outils ne sont pas déposées dans le dépôt public. Elles restent sur le PC de François (Documents\AUVABIO-prive\captures). Les procédures du dépôt renvoient à la capture par un repère (nom de fichier, sans contenu) ; Romain reçoit les captures avec son kit, hors dépôt.
Raison : les écrans montrent des données réelles ; le flou ne suffit pas à écarter tout risque.
Tranché par : François.

## D-009 — Recoupement des procédures avec la documentation (23/11/2026)
Chaque procédure tirée d'une vidéo est recoupée avec l'aide en ligne et les manuels de Socleo et la carte de Zandoly ; un tableau « Recoupement » (confirmé / à corriger / non établi) figure en bas de chaque procédure. Une procédure recoupée mais non essayée sur le vrai outil reste « à vérifier ». Les exemples chiffrés issus des vidéos sont remplacés par des exemples fictifs (aucun volume réel dans le dépôt).
Raison : la documentation est une source indépendante des vidéos, mais elle décrit l'offre complète de Socleo, pas ce qui est activé chez AUVABIO.
Tranché par : François (demande du 23/11/2026).

## D-010 — Exigences de fiabilité et de reprise après panne inscrites au cahier des charges (28/11/2026)
Le cahier des charges du module collectif (docs/cahier-des-charges-module-collectif.md, section 1) exige un niveau très élevé : sauvegardes 3-2-1 dont une copie non modifiable 30 jours, test de restauration mensuel, historique des modifications, mode hors ligne et plan papier quotidien, autonomie si OTF ou l'hébergeur tombe, double authentification, droits par rôle (multi-adhérents), chiffrement, hébergement dans l'Union européenne, alertes, fiche « que faire en cas de panne », accès au nom de l'association avec deux membres du bureau, export complet des données. Les objectifs chiffrés et le coût (environ 5 à 15 € par mois et un disque d'environ 100 €) sont des propositions et estimations à valider par le bureau puis par devis.
Raison : les données et les tournées de l'association ne doivent dépendre ni d'un seul service ni d'une seule personne (leçon du départ des deux cadres).
Tranché par : François (28/11/2026, accord sur la liste des exigences ; chiffres à confirmer).
Complément du 28/11/2026 : François ajoute sept mesures renforcées (E6) : serveur de bascule dans une autre ville, sauvegarde horaire ou continue, clés de sécurité physiques pour le bureau et l'administrateur, audit externe avant mise en service puis chaque année, exercice de panne deux fois par an, copie hors ligne tournante chez un membre du bureau, 4G de secours au bâtiment. Le serveur de bascule et l'audit restent **à valider par le bureau (budget)**. Objectifs chiffrés relevés : perte maximale 1 h, quelques minutes si sauvegarde continue.

## D-011 — Pistes de sécurité supplémentaires notées mais non retenues (28/11/2026)
Les pistes « pour aller plus loin » (trois serveurs dans trois villes, hébergeur SecNumCloud, surveillance 24 h sur 24, test d'intrusion, chiffrement de bout en bout, chiffrement des sauvegardes avec une clé de l'association, assurance cyber, plan de continuité signé) sont consignées dans la section 1.8 du cahier des charges du module, **sans être des exigences**. Estimations de mémoire, sans devis, à vérifier. Elles ne s'ajoutent que sur décision du bureau.
Raison : au-delà des mesures déjà retenues (D-010), le coût et l'entretien montent vite pour un risque restant déjà faible.
Tranché par : François (28/11/2026).

## D-012 — Pas de code avant la fin du cadrage ; voie technique laissée ouverte (28/11/2026)
Aucun code n'est écrit tant que le cadrage n'est pas terminé. Le choix entre « modifier le code d'OTF » et « logiciel à part relié par l'API » reste un **point ouvert** (section 2 du cahier des charges), à trancher après les réponses du développeur d'OTF. Le cadrage commence par les règles métier, le modèle des données, des scénarios de test fictifs et des maquettes d'écrans, avec un cœur métier séparé et un seul branchement vers OTF.
Raison : ces travaux servent dans les deux cas et respectent l'ordre de la ROADMAP (D-002).
Tranché par : François (28/11/2026).

## D-013 — Organisation du détail des fonctions du cahier des charges (28/11/2026)
Le détail des fonctions du module est rédigé dans le dossier docs/cahier-des-charges/ : un cadre commun (acteurs, semaine type, périmètre OTF / module, modèle des données, principes d'ergonomie), une fiche par fonction (F01 à F24) en dix rubriques (objectif, utilisateurs, existant, règles, données, écrans, erreurs, recette, questions, gain) et une liste unique de questions (Q-001…). Chaque règle porte sa source : [C] constaté, [D] documenté, [S] supposé, ou un renvoi à une question. La fiche principale (docs/cahier-des-charges-module-collectif.md) garde ses sections 1 et 2 et renvoie au dossier pour les sections 3 à 6. Ce travail est livré dans une seule PR, empilée sur la PR 10, parce que le fil n'a qu'une branche autorisée et que plusieurs PR parallèles sur les registres entreraient en conflit ; les sous-étapes suivantes (9.2 à 9.9) feront chacune leur PR.
Raison : un seul fichier aurait dépassé cent pages ; une fiche par fonction se relit, se valide et se met à jour séparément.
Tranché par : Claude, option recommandée (question ni métier, ni budget, ni contact extérieur : règle 4 des instructions du projet).

## D-014 — Répartition provisoire des données entre OTF et le module (28/11/2026)
En attendant les réponses d'OTF, et dans les deux voies de la section 2 : OTF tient les clients, le catalogue de vente, les ventes facturées, les factures aux clients, les encaissements et la comptabilité ; le module tient les fermes, la planification, les offres, la mercuriale, la répartition, les bons de commande aux fermes, le stock et les lots, les tournées, les caisses, la marge et les relevés des fermes. Tant qu'OTF n'a pas autorisé l'écriture par écrit, le module lit OTF et prépare des fichiers d'import contrôlés par un humain. Détail : cadre commun § 4.4 et F21.
Raison : c'est la répartition qui laisse à OTF ce qu'il fait déjà (environ 70 % du besoin) et qui respecte l'autonomie exigée en E2.3 ; elle sera revue à la sous-étape 9.7.
Tranché par : Claude, option recommandée (question d'architecture, règle 4 des instructions du projet) ; à revoir avec François après les réponses d'OTF.

## D-015 — Exigences de performance : un logiciel qui ne rame pas (29/11/2026)
Le cahier des charges du module (cadre commun, § 9) fixe des seuils de vitesse testés à la recette : écran en moins de 1 seconde, saisie enregistrée en moins de 0,5 seconde, mercuriale et rapports en moins de 2 secondes avec plusieurs années de données ; un écran qui dépasse son seuil n'est pas accepté. Moyens exigés : calculs préparés à l'avance plutôt qu'à chaque clic, copie locale des données d'OTF (ni sa vitesse ni son quota ne freinent l'usage), écrans légers utilisables sur un vieux PC ou un téléphone et hors ligne pour l'essentiel, moins de clics (reprise de la semaine précédente, clavier, actions groupées, filtres favoris), surveillance continue des temps de réponse avec alerte. Les seuils chiffrés sont des propositions à confirmer par le bureau.
Raison : François veut « un logiciel performant, qui ne rame pas » ; certains rapports de Zandoly mettent jusqu'à 10 secondes.
Tranché par : François (29/11/2026, « Inscrit », sur la proposition en six points).

## D-016 — Principe de premier rang : conçu dès le départ pour travailler vite (29/11/2026)
Toutes les fonctions du module sont conçues en partant du nombre de gestes de chaque tâche répétée, avec un objectif chiffré par tâche clé (cadre commun, § 10.2 : offre, validation, mercuriale, commande, répartitions, réception, inventaire, préparation, livraison, relevés). Règles : valeurs par défaut intelligentes et reprise de la semaine précédente, saisie rapide au clavier et sur téléphone, erreurs empêchées à la saisie plutôt que corrigées après, une seule saisie par donnée, actions groupées. Vérification : essai chronométré par Romain sur les maquettes (9.4) puis sur chaque tranche de code (11) ; une tâche qui manque son objectif est redessinée. Les objectifs chiffrés sont des propositions à valider avec Romain sur les maquettes.
La comparaison avec le temps passé aujourd'hui se fait sans nouvelle mesure des tâches actuelles : D-006 reste valable ; on ne chronomètre que les maquettes et le nouveau logiciel (Q-040, recommandation retenue le 29/11/2026).
Raison : François veut « un logiciel conçu du départ pour travailler vite et efficacement ».
Tranché par : François (29/11/2026).
Complément du 29/11/2026 : François valide dix mesures d'efficacité (cadre commun § 10.4, VITE-M1 à VITE-M10) : tableau de bord « ma journée », préremplissage, une seule saisie par donnée, saisie en tableau au clavier avec copier-coller depuis un tableur, actions groupées, recherche instantanée, contrôles en direct, écrans de téléphone avec lecture des codes-barres, rappels automatiques aux fermes, objectif chiffré par tâche mesuré avec Romain sur les maquettes (objectifs à confirmer avec lui).

## D-017 — Principe de premier rang : API d'abord, module entièrement pilotable par un assistant IA (29/11/2026)
Le module est conçu dès le départ pour pouvoir être entièrement opéré par un assistant IA (fiche F25, cadre commun P16) : toute action faite à l'écran existe dans l'API, les écrans eux-mêmes s'en servent ; un connecteur au standard MCP décrit chaque action en français simple ; actions métier (un geste complet par demande) ; mode simulation qui montre l'effet sans rien enregistrer ; aide intégrée (procédures validées). Sécurité : un compte propre à chaque assistant, rattaché à une personne, avec un rôle de F02 et le périmètre de sa ferme, révocable en un clic ; quatre niveaux d'autorisation (lire librement ; préparer en brouillon ; valider par une personne d'un clic ; facturer, payer, envoyer, supprimer, changer des droits ou écrire vers OTF toujours confirmé par un humain dans l'écran du module) ; lecture seule par défaut ; journal complet humain et IA avec annulation ; limites d'appels et arrêt automatique en cas d'actions anormales ; bac à sable en données fictives. Toute autonomie au-delà de la confirmation action par action demande une décision du bureau, et seulement pour des actions réversibles à faible enjeu (Q-041). Les règles de sécurité du projet (règle 5, lecture seule de Zandoly, Socleo et OTF) restent entières : « intégralement opéré » veut dire que l'IA peut tout préparer et tout faire exécuter, pas qu'elle décide seule.
Raison : François veut « dès le départ une API pour que ce logiciel puisse être intégralement opéré par un LLM ».
Tranché par : François (29/11/2026, demande, puis « Oui » aux dix propositions du coordinateur).

## D-018 — Douze ambitions pour le module, dont quatre prioritaires (29/11/2026)
Le cahier des charges inscrit douze ambitions (cadre commun § 11), en plus de la vitesse, de la sécurité et de l'API pour l'IA. Prioritaires, parce qu'elles répondent à nos difficultés actuelles : répartition équitable et transparente (règle écrite et validée par le bureau, chaque ferme voit pourquoi elle a reçu sa part, F09-R27 et R28), espace de chaque ferme sur téléphone (F02-R12), aide dans chaque écran avec un mode « débutant » (§ 11.2), traçabilité complète lot par lot avec rappel de produit (F12-R16 et R17). Par étapes : prévisions des manques et surplus (F04-R12), veille des prix intégrée à l'affichage (F19-R14 ; la collecte reste au volet A, ce qui modifie la ligne « Veille des prix » des fonctions écartées), bilan de campagne par ferme (F22-R18), portail pour les clients (F07-R15, F17-R11), messages automatiques utiles (F07-R16 ; règles de F10 inchangées), tournées optimisées (propositions seulement, F15-R08). Dès la conception : sobre et simple à entretenir, partageable avec d'autres groupements utilisant OTF (§ 11.3, P17 à P19). Les priorités sont reportées dans les tranches de la ROADMAP (§ 3.12, T0 à T3, T6 et nouvelle tranche T8). Les règles métier non confirmées restent des questions (Q-006 pour la règle de répartition, Q-042 à Q-045).
Raison : François veut un logiciel qui soit un « bijou » et pas seulement un remplaçant de Zandoly et Socleo.
Tranché par : François (29/11/2026, « Oui » à la proposition du coordinateur : douze ambitions, 2, 5, 9 et 10 prioritaires).

## D-019 — Huit ambitions de plus, inscrites au même rang (29/11/2026)
Le cahier des charges inscrit huit ambitions de plus (cadre commun § 11.4) : qualité et litiges avec réclamation photo et avoir préparé (F14-R09, R10), relance des caisses (F18-R09), étiquettes et documents en un geste depuis le téléphone (F16-R10), certificats bio avec alertes et blocage à l'expiration (F01-R17), dossier d'appel d'offres de la restauration collective avec indicateurs EGalim (F22-R19), tableau de bord du bureau (F22-R20), anti-gaspillage en « bon plan » (F06-R13), boîte à idées intégrée (F24-R09). Chacune est construite avec la tranche de sa fiche (ROADMAP § 3.12), et non reportée à plus tard. Les règles non confirmées restent des questions (Q-011, Q-014, Q-024, Q-043, Q-044, Q-046, Q-047).
Le coordinateur avait recommandé de les classer « pour plus tard », parce qu'une liste plus longue éloigne le premier logiciel utile ; François a choisi de les inscrire. L'ordre des tranches reste inchangé, et la prochaine étape reste 9.2 (faire répondre les questions).
Raison : François veut un cahier des charges complet.
Tranché par : François (29/11/2026, « Non tu inscrit »).

## D-020 — Saisir, puis envoyer en contrôle : le circuit des « requêtes » (29/11/2026)
Le module a un circuit commun de saisie soumise à contrôle (cadre commun § 12, principe P20) : une personne renseigne les stocks (ou une autre saisie prévue) et envoie sa saisie en contrôle ; le stock officiel ne change qu'après validation par une autre personne, aujourd'hui la coordination ; l'écran de contrôle montre l'écart avec le stock théorique ligne par ligne ; validation en un geste des lignes sans écart, renvoi avec commentaire sinon ; mouvements datés du moment de la saisie ; personne ne contrôle sa propre saisie ; téléphone, hors ligne, codes-barres. Droit « S » ajouté à la matrice des droits (F02-R13). Le même circuit sert aux propositions des assistants IA (F25-R12) et, si le bureau le décide, à l'inventaire, aux réceptions de collecte et à d'autres saisies. Aujourd'hui, le chauffeur-livreur relève les stocks du bâtiment sur papier et ils sont ressaisis ensuite (constaté par François) ; demain, il les saisit sur son téléphone dans un écran très simple (CTRL-13) et les envoie en contrôle : la ressaisie disparaît. Rôle « Chauffeur-livreur » ajouté au cadre commun et à la matrice des droits. Le dépôt nomme des rôles, jamais des personnes. Qui contrôle, quelles autres saisies et quel délai : Q-048.
Raison : François veut « un système de requête » pour qu'une personne renseigne les stocks et les envoie pour contrôle à la coordination.
Tranché par : François (29/11/2026).

## D-021 — Colis non conforme signalé par un livreur, en requête (29/11/2026)
Sur le principe de D-020, le chauffeur-livreur ou un autre livreur (sur sa seule tournée) signale lui-même un colis non conforme sur son téléphone : la lecture du code-barres range le signalement au bon endroit (lot, ferme, réception ou livraison, client, commande), avec quantité, motif et photos, puis l'envoie en contrôle à la coordination (F14-R11 à R15, cadre commun § 12.3). En attendant, le colis est mis à part et bloqué à la vente à titre provisoire (à confirmer) ; rien d'autre ne change. À la validation, les suites sont préparées (ferme prévenue, stock mis à jour, déclassement, avoir au client pour OTF, retenue au relevé), chacune confirmée par la personne qui en a le droit ; c'est la suite de l'ambition « qualité et litiges » (D-019). Droit S ajouté sur les non-conformités pour le chauffeur-livreur et le livreur extérieur (F02). Les règles de l'agréage (critères, moments, qui décide des suites, délai) restent des questions (Q-013, Q-049).
Raison : François veut que le livreur signale le colis pour qu'il soit « directement saisi au bon endroit », la coordination n'ayant plus qu'à vérifier et valider.
Tranché par : François (29/11/2026).

## D-022 — Changement de disponibilité d'une ferme en cours de vente, en requête (29/11/2026)
Sur le principe de D-020, quand la disponibilité d'une ferme change après l'heure limite ou la validation de son offre (en baisse ou en hausse), la ferme envoie depuis son espace une requête (produit, nouvelle quantité, motif) au lieu de prévenir la coordination qui corrige à la main ; aujourd'hui, une offre soumise dans Zandoly n'est plus modifiable (constaté). L'impact s'affiche aussitôt (commandes déjà prises, manque à couvrir, fermes qui peuvent compenser) ; rien ne change avant la validation par la coordination ; à la validation, l'offre, le reste et la mercuriale sont mis à jour, une compensation est proposée (F09-R29), le bon de commande passe à une nouvelle version, et les messages aux clients touchés sont préparés puis confirmés par une personne (F05-R18 à R22, cadre commun § 12.4). Droit S ajouté pour la ferme sur ses offres après l'heure limite (F02). Heure limite, arbitrage d'un manque, validation d'une hausse : Q-050.
Raison : François veut le même circuit « côté producteur, en cas de changement de stock en cours de vente ».
Tranché par : François (29/11/2026).

## D-023 — Le site marchand d'abord : la boutique affiche toujours la disponibilité du module (29/11/2026)
Après la validation d'un changement de disponibilité (requête d'une ferme, colis refusé, relevé de stock), le plus important est de mettre à jour le site marchand, c'est-à-dire ce que les clients peuvent commander, avant la mercuriale : la disponibilité affichée en boutique est toujours celle du module, mise à jour en moins d'une minute (proposition), pour ne jamais vendre ce qui n'existe plus (principe P21, F06-R15, F05-R21). Si la boutique est celle d'OTF, il faut écrire les disponibilités par l'API : cela suppose l'accord écrit d'OTF, non confirmé, et un budget d'appels suffisant (F21-R19) ; sans cet accord, l'import par fichier est trop lent pour une vente en cours. C'est un argument fort dans le choix encore ouvert de la voie technique (fiche principale § 2.2) et pour la boutique du module (F07-R02). Question au développeur d'OTF : Q-051 (et § 2.5, question 11). Les règles de sécurité restent entières : aucune écriture dans OTF sans accord écrit.
Raison : François : « La mercuriale ok, mais c'est surtout le site marchand qu'il faut mettre à jour ».
Tranché par : François (29/11/2026).

## D-024 — Accord oral d'OTF pour l'écriture et limite de 8 requêtes par seconde : à confirmer par écrit (29/11/2026)
François rapporte un échange téléphonique avec OTF le 29/11/2026 : l'association aura le droit d'écrire dans OTF par l'API, et la limite est maintenant de 8 requêtes par seconde au lieu de 4. Conséquences : le cadrage prévoit l'écriture dans OTF, en premier lieu la mise à jour en direct des disponibilités de la boutique (F06-R15, F21-R19) ; mais, conformément aux règles du projet (AGENTS.md), **aucune écriture réelle** n'a lieu avant une confirmation écrite d'OTF, avec son périmètre et ses quotas, La limite retenue est **8 requêtes par seconde**, sur demande expresse de François (instructions du projet et AGENTS.md passés à 8), avec la mention « indiqué oralement par OTF, à confirmer par écrit » ; la limite est un réglage. La limite par jour selon l'offre (100 appels avec Gestion) n'a pas été évoquée : elle reste à vérifier. Demande de confirmation écrite : Q-051.
Raison : information de François (« on aura le droit, je l'ai eu au tel » ; « maintenant c'est 8 requêtes par seconde »).
Tranché par : François (29/11/2026 ; « Oui » au passage des instructions du projet à 8 requêtes par seconde). L'écriture réelle attend la confirmation écrite.

## D-025 — Coordination avec OTF : méthode en brouillon, sans nom de personne dans le dépôt (30/11/2026)
La méthode de coordination avec OTF (docs/cooperation-otf/) est rédigée comme brouillon à valider : 11 étapes, règle de fusion et de surveillance, modèles de règles, de contrat d'échange et de décisions (numérotées CO-01…). Le développeur d'OTF y est désigné par sa fonction, sans nom : le dépôt est public et OTF ne s'est pas exprimé sur sa mention. Aucun message n'est envoyé à OTF et aucun dépôt commun n'est créé avant l'accord de François. Lieu des pages communes (A) : François a d'abord choisi un dépôt commun, puis précisé le 30/11/2026 : tout dans le même dépôt, notre dépôt actuel, pour des échanges fluides et automatisés ; aucun second dépôt, accès en écriture d'OTF seulement sur invitation de François. Autorisation de fusion (B) : François a choisi le 30/11/2026 une autorisation pour le dossier docs/cooperation-otf/ du dépôt lechampdelaurore-boop/auvabio (jobs verts, sans conflit, jamais d'écriture réelle dans OTF) ; une PR qui touche d'autres fichiers garde son « vas-y ». Licence et propriété (C) : François a accepté le 30/11/2026 les points du § 7 comme base, sans juriste pour l'instant ; juriste seulement si OTF propose un accord engageant l'association, bureau informé de tout engagement.
Raison : s'inspirer de la méthode du projet d'irrigation sans la copier, car OTF est un logiciel commercial dont nous sommes clients par l'API.
Tranché par : Claude, option recommandée pour le nom (règle 4 des instructions du projet) ; A, B et C réservés à François (contact extérieur).

## D-026 — Coordination avec OTF : preuve de concept d'abord, sans décision du bureau (30/11/2026)
La première phase du travail avec OTF est une preuve de concept menée par François, sans que le bureau décide ; le bureau est consulté une fois que la preuve fonctionne. Pendant la preuve, François décide seul à chaque étape de la méthode (docs/cooperation-otf/, § 1 bis) : lecture, essais sur structure de test, données fictives. Restent pour le bureau, après la preuve : bascule, plan de sortie, offre et budget, tout engagement durable au nom de l'association, toute écriture sur les vraies structures des fermes. Les règles de sécurité de D-024 restent valables.
Raison : « on va d'abord développer une preuve de concept ; une fois que ça marchera, on verra avec le bureau ce qu'on fait ».
Tranché par : François (30/11/2026).

## D-027 — L'outil n'appartiendra pas à AUVABIO ; le code finira libre (30/11/2026)
François décide que l'outil développé avec OTF **n'appartiendra pas à l'association AUVABIO** et que son code **finira libre, en accès libre**, « même principe qu'OTF ». Rien ne change encore dans le dépôt : la licence (aujourd'hui PolyForm Shield 1.0.0, qui n'est pas une licence libre au sens strict puisqu'elle interdit l'usage concurrent) et la mention « Copyright AUVABIO » (D-004) restent en place jusqu'à décision. À trancher : quelle licence libre et à quelle date (question posée à François) ; ce que deviennent les fichiers déjà publiés sous « Copyright AUVABIO » (seul leur titulaire peut les relicencier : cession ou accord écrit de l'association, donc une décision du bureau, à mettre en regard de D-026) ; avis d'un juriste. Le fait qu'OTF soit lui-même libre n'est pas vérifié : question 6 du README de docs/cooperation-otf/.
Raison : « on va développer un outil qui n'appartiendra pas à AUVABIO ; le code finira par être libre, en accès libre ».
Tranché par : François (30/11/2026).

## D-028 — Licence cible : AGPL-3.0, bascule après la licence d'OTF et l'avis d'un juriste (30/11/2026)
Le code du module passera à la licence libre **GNU AGPL-3.0**, mais **pas encore** : la licence PolyForm Shield 1.0.0 et la mention « Copyright AUVABIO » (D-004) restent en place jusqu'à ce que (1) la licence du code d'OTF soit connue, (2) un juriste ait relu le changement, y compris le sort des fichiers déjà publiés « Copyright AUVABIO », qui suppose l'accord écrit de leur titulaire (D-027, D-026), (3) François ait dit « vas-y » pour la PR de bascule. Les copies déjà obtenues sous Shield gardent leurs droits.
Raison : libre tout en empêchant qu'un tiers ferme le code ; recommandation retenue.
Tranché par : François (30/11/2026).

## D-029 — Propriété : chacun son code, et le code fait ensemble à deux (30/11/2026)
Principe voulu par François : le code qu'il développe lui appartient ; le code qu'OTF développe appartient à OTF ; **ce qui est développé ensemble appartient aux deux** (copropriété). C'est faisable en droit français sous réserve d'un juriste : la copropriété d'une œuvre de collaboration se règle par écrit, car sans règle écrite les décisions sur l'œuvre commune exigent l'accord de tous les auteurs. À prévoir dans l'accord (docs/cooperation-otf/projet-accord-collaboration.md § 3) : définition du « code commun » (par fichier ou par dossier, jamais « tout ce qui touche à l'autre ») ; règle de décision (accord écrit des deux pour changer la licence, publier, céder ou concéder à un tiers ; chacun peut utiliser le code commun sous la licence choisie) ; sortie d'un copropriétaire ; preuve d'auteur par l'historique du dépôt et une ligne NOTICE par auteur. La licence cible reste AGPL-3.0 (D-028). Rien ne change dans le NOTICE ni la licence actuels.
Raison : « le plus juste » (François).
Tranché par : François (30/11/2026) ; relecture par un juriste avant signature.

## D-030 — Option B à discuter : tout le code en copropriété contre rémunération (30/11/2026)
François n'est pas opposé à la copropriété de **tout** le code (le sien, celui d'OTF, le commun) si son travail est rémunéré à hauteur de sa contribution. Option B, inscrite dans le projet d'accord à côté de l'option A (D-029), **à discuter avec OTF, non tranchée**. Pour être sûre : mesure de la contribution convenue d'avance, montant ou mode de rémunération, copropriété acquise au fur et à mesure des paiements et retour à François en cas d'impayé, juriste avant signature. Rien ne change dans le NOTICE ni la licence actuels.
Raison : « mon travail est rémunéré à hauteur de ma contribution, ça ne me pose pas de problème ».
Tranché par : François (30/11/2026) pour l'inscription de l'option ; le choix entre A et B reste à faire avec OTF.

## D-031 — Facturation mensuelle des prestations : TVA à 20 % et mode déjà validé par l'expert-comptable (02/12/2026)
François confirme que la TVA de la prestation de service aux producteurs est de **20 %** et que l'expert-comptable a **déjà validé** ce mode de facturation. Les deux points ouverts correspondants de docs/procedures/facturation-mensuelle-prestations.md sont levés. Les « factures d'apport » ne sont pas l'étape 3 de cette procédure ; leur sens reste à préciser par François.
Raison : déclaration de François ; à doubler d'une trace écrite de l'expert-comptable si elle existe.
Tranché par : François (02/12/2026).

## D-032 — Voie technique : module séparé relié par l'API pour la preuve de concept, puis intégration dans OTF avec son développeur (30/11/2026)
Trois voies avaient été examinées : (1) module séparé relié à OTF par l'API ; (2) copie modifiée du code d'OTF ; (3) fonctions ajoutées dans OTF lui-même, avec son développeur. François décide : **la preuve de concept se fait en voie 1** ; **ensuite, en accord avec le développeur d'OTF, voie 3** (planification et stock collectifs intégrés à OTF). **La voie 2 est écartée.** Cela tranche le choix ouvert de D-012 pour la preuve de concept ; la voie 3 reste conditionnée à l'accord écrit d'OTF. Conséquences pour la propriété en voie 3 : voir projet d'accord § 1 bis (le code intégré à OTF risque de devenir du code d'OTF ; l'accord doit dire d'avance ce qui reste à François, ce qui est commun, ce qui est cédé ou concédé, et sous quelle contrepartie, D-029, D-030). La voie 1 garde le code de François à lui ; elle reste le plan B si la voie 3 n'aboutit pas. Les règles de sécurité de D-024 restent valables.
Raison : voie 1 rapide et indépendante pour prouver ; voie 3 la plus durable puisque OTF porterait la maintenance, la sécurité et la conformité.
Tranché par : François (30/11/2026, « solution numéro 1 comme preuve de concept, puis la solution numéro 3 en accord avec Vincent »).



## D-033 — Premier chantier de code : un « nouveau Zandoly » indépendant, avec le stock collectif, sans lien avec Socleo (4/12/2026)
Chemin A de Q-052 retenu : le premier code remplace Zandoly, sans OTF au départ et sans lien automatique avec Socleo (l'accès à l'API de Socleo n'est pas acquis ; Zandoly ne marche déjà pas bien, donc le risque est faible).
- Périmètre : toutes les fonctions de Zandoly (offres, planification, produits, commandes, rapports, stock longue conservation) avec une ergonomie améliorée (règles de clics, D-016) et les règles de cybersécurité et de fiabilité (D-010, E7).
- Ajout demandé par François : un module de gestion de stock qui reprend le stock longue conservation de Zandoly **et** la partie stock du bâtiment de Socleo (fiche F12, avec F11 et F13 selon besoin). Socleo n'est plus la source du stock du bâtiment après la bascule (plan de transfert et dates à fixer avec F23).
- Pas de lien avec Socleo : la recopie reste manuelle, avec un export « tableau prêt à saisir » ; le lien avec OTF (API ou intégration au code d'OTF, D-032) attend les nouvelles d'OTF.
- Conditions : cœur séparé de toute connexion externe, API d'abord (D-017), modèle de données multi-fermes (instructions du projet, règle 15) pour que le lien avec OTF reste faisable sans refonte.
- Pas de code avant : cette PR fusionnée, puis un fil à part en Opus 5.5 · Élevé (ROADMAP étape 11), un seul chantier de code à la fois. Le chiffrage (12 à 16 PR pour Zandoly seul) est à recompter avec le stock.
Raison : François (4/12/2026) : « on va déjà commencer par remplacer Zandoly » ; « notre nouveau Zandoly ait un module de gestion des stocks » reprenant le stock longue durée de Zandoly et le stock de Socleo. Claude a donné son accord avec quatre réserves (périmètre en deux temps, cœur découplé, export vers Socleo, règles métier de répartition encore manquantes).
Tranché par : François (4/12/2026), réponse à Q-052.

## D-034 — Exigences de conduite du service tirées de l'incident du 30/11/2026 (30/11/2026)
Retour d'expérience anonymisé d'un incident chez un de nos outils actuels (changement d'adresse sans préavis en semaine de saisie, deux rapports en panne sans message, erreur de certificat, aucun contact joignable, secours monté dans l'urgence). Exigence E7 ajoutée à la section 1 du cahier des charges du module (E7.1 à E7.10) : préavis de 7 jours, créneaux de saisie protégés, tests avant et après chaque changement avec retour en arrière, jamais d'écran muet, solution de secours prête et testée, contact d'urgence et page d'état hébergée à part, certificats et adresses surveillés, export des données à tout moment, cybersécurité (relecture, environnements séparés, procédure d'incident), mêmes engagements demandés à OTF (projet d'accord, § 5 bis). Complète D-010 sans le répéter : D-010 couvre la perte de données et la reprise après panne ; E7 couvre la manière de conduire le service et de prévenir les utilisateurs. Délais et durées sont des propositions à valider par le bureau (§ 1.7, point 8).
Raison : « ça renforce l'idée de créer notre propre outil, avec des notions de cybersécurité qui tiennent la route » ; l'incident montre ce qu'il faut exiger de nous comme de tout prestataire.
Tranché par : François (30/11/2026, « Oui » à la proposition) ; chiffres à valider par le bureau.

## D-035 — Stock du bâtiment : le relevé validé recale le stock de notre outil tant que la répartition reste dans Socleo (5/12/2026)
D-033 prévoit que notre outil tienne le stock du bâtiment. Or les sorties de stock se font aujourd'hui dans Socleo, à chaque répartition. Tant que la répartition reste dans Socleo : le chauffeur-livreur relève le stock sur son téléphone, la coordination valide, et **le relevé validé recale le stock de notre outil** (circuit des requêtes, D-020) ; Socleo continue de décompter les sorties comme aujourd'hui. Aucune sortie n'est ressaisie dans notre outil. Entre deux relevés, le stock affiché par notre outil est celui du dernier relevé validé, avec sa date bien visible. Le stock ne devient la source officielle chez nous que le jour où la répartition y arrive ; le transfert se date à ce moment-là (F23). Les deux autres options (saisir chaque sortie chez nous ; reprendre tout de suite la répartition) sont écartées : nouvelle double saisie pour l'une, chantier trop gros pour l'autre.
Raison : aucune saisie en plus et aucun risque pour les tournées.
Tranché par : François (5/12/2026, option recommandée).

## D-036 — Exigences de François issues de la maquette : prix commun, planification collective par lots, type de caisse, règle 15/7 non appliquée (4/12/2026)
En essayant la maquette du nouveau Zandoly, François a donné vingt exigences, consignées dans docs/cahier-des-charges/exigences-maquette.md (E-01 à E-20). Les plus structurantes : le prix n'est jamais modifiable par la ferme (groupe prix, réponse à Q-004) ; la planification en cours n'est jamais modifiée par le producteur, la planification collective se fait par lots fixés par le conseil d'administration, répartis en réunion plénière sans règle automatique, avec requête d'aléa en pourcentage ; le type de caisse (PB, PH, GB, GH) est fixé par conditionnement ; la règle des 15 jours / 7 jours n'est ni appliquée ni affichée tant qu'elle n'est pas confirmée (Q-011 ouverte). Ces exigences l'emportent sur les fiches F01 à F25 en cas de contradiction, jusqu'à leur mise à jour.
Raison : paroles de François en essayant la maquette (journal du 4/12/2026).
Tranché par : François (4/12/2026).

## D-037 — Partage des rôles entre Sonnet et Opus (5/12/2026)
Toute réflexion, analyse, comparaison, recommandation, décision ou conclusion se fait en Opus 5.5 · Élevé. Sonnet 5.5 · Moyen sert seulement à rassembler des documents, mettre à jour des registres ou manipuler du texte sans jugement. Quand un travail mêle les deux, Sonnet rassemble sans résumer (chemins des fichiers et extraits exacts), puis Opus fait l'analyse et relit lui-même les sources pour tout point important. Pour un travail court, Opus fait tout seul. Un réglage différent de la roadmap se discute avec François avant le lancement du fil. Inscrit dans ROADMAP § 3 (intro), AGENTS.md et la règle 10 des instructions du projet.
Raison : rassembler, c'est déjà choisir ce qui compte ; un résumé de Sonnet peut omettre un détail utile à l'analyse, et les erreurs d'analyse coûtent cher. Sonnet reste utile là où il y a peu de jugement et un coût de forfait moindre.
Tranché par : François (5/12/2026, « je veux que tu inscrives cette règle »).

## D-038 — Le code du logiciel appartient au GAEC Le Champ de l'Aurore (5/12/2026)
François décide que le code du logiciel (Le Cageot, volet C) appartient au **GAEC Le Champ de l'Aurore**, l'entreprise de François. Cela précise D-029 : « le code de François » est celui du GAEC. Mise en œuvre :
- Tout le code se range dans le dossier `logiciel/`, qui a sa propre licence (`logiciel/LICENSE`, PolyForm Shield 1.0.0) avec la mention « Required Notice: Copyright 2026 GAEC Le Champ de l'Aurore ». Le fichier NOTICE, à la racine, dit quelle mention couvre quel fichier.
- Les documents déjà publiés hors de `logiciel/` (registres, cahier des charges, procédures, cartes des outils) gardent la mention « Copyright 2026 AUVABIO » (fichier LICENSE à la racine) : en changer le titulaire suppose l'accord écrit de l'association (D-027, D-028).
- La licence cible reste l'AGPL-3.0 (D-028) ; pour le dossier `logiciel/`, la bascule ne dépend plus que de la licence d'OTF, de l'avis d'un juriste et du « vas-y » de François.
- La copropriété avec OTF pour le code fait ensemble (D-029) et l'option B (D-030) restent valables, avec le GAEC comme partie à la place de François à titre personnel.
Points de vigilance signalés à François : (1) le dépôt public nomme désormais une ferme adhérente, par choix exprès de François (l'identifiant GitHub la nommait déjà) ; (2) si l'association finance des outils ou du temps de développement (forfait Claude demandé au bureau le 9/11/2026), la propriété du code par le GAEC est à écrire avec le bureau pour éviter un désaccord plus tard. Ce n'est pas un avis juridique.
Raison : « je décide que le code m'appartient. Donc appartient à l'entreprise, le GAEC, le champ de l'aurore. »
Tranché par : François (5/12/2026).

## D-039 — Étapes 1, 3 bis, 4, 5 et 10 de la roadmap passées en Opus 5.5 · Élevé (5/12/2026)
Application de D-037 : ces cinq étapes comportent de l'analyse (synthèse de l'entretien, comparatif, recoupement des procédures, choix du contenu du kit, préparation de l'accord et de la démonstration OTF). Leur réglage passe de Sonnet 5.5 · Moyen à Opus 5.5 · Élevé ; Sonnet peut seulement rassembler les documents (chemins et extraits exacts) ou manipuler du texte.
Raison : règle D-037.
Tranché par : François (5/12/2026, « oui »).

## D-040 — Numérotation des voies techniques alignée sur D-032 ; code autorisé pour le premier chantier (5/12/2026)
Deux numérotations des voies coexistaient : la fiche principale du cahier des charges (§ 2.2) appelait « voie 1 » la modification du code d'OTF et « voie 2 » le logiciel à part ; D-032 appelle « voie 1 » le logiciel à part, « voie 2 » la copie modifiée du code d'OTF (écartée) et « voie 3 » les fonctions ajoutées dans OTF avec son développeur. La numérotation de D-032 fait foi partout : fiche principale § 2.2 et § 2.4, F07, F21, cadre commun, première version, méthode de coordination avec OTF. La fiche principale § 2.1 et la ROADMAP § 2 disent désormais que le premier chantier de code est lancé (D-033), à ses conditions : choix de la technique par François avant tout code, lots un à un, écrans attendant les retours sur la maquette non codés.
Raison : écart relevé dans l'analyse du 5/12/2026 ; question de rangement, ni métier, ni budget, ni contact extérieur, tranchée par l'option recommandée (instructions du projet, règle 4).
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.

## D-041 — Exigences de François issues de la maquette, série 2 suite (E-21 à E-31) (5/12/2026)
Onze exigences de plus, données par François en essayant la maquette le 5/12/2026, reportées dans docs/cahier-des-charges/exigences-maquette.md. Les plus structurantes : la ferme fait une offre pour n'importe quelle livraison ouverte, en choisissant la date puis le débouché, avec un rappel du calendrier (E-21, E-22) ; la coordination imprime des étiquettes de lot à code-barres (E-23) ; pas de « demande de relevé » envoyée au bâtiment (E-24) ; le relevé peut ajouter un lot non prévu (E-25) ; la photo ouvre l'appareil photo, se rattache au lot et se range côté coordination (E-26, E-27) ; justificatif de perte pré-rempli pour la ferme, envoyé seulement après relecture (E-28) ; nom court de la ferme sur les lots (E-29) ; **toute la partie bâtiment fonctionne hors ligne**, saisies gardées sur le téléphone sans limite de durée jusqu'à l'envoi, avec alerte à 24 h (E-30) ; l'accueil annonce que Le Cageot est prévu pour être relié directement à OTF pour la commercialisation et la facturation, la manière restant à décider (E-31, D-033). Comme pour D-036, ces exigences l'emportent sur les fiches F01 à F25 en cas de contradiction, jusqu'à leur mise à jour.
Raison : paroles de François en essayant la maquette (journal du 5/12/2026, tenu hors dépôt).
Tranché par : François (5/12/2026).

## D-042 — Découpage du premier chantier de code en lots (5/12/2026)
Le premier chantier (D-033) est découpé en lots dans docs/cahier-des-charges/premier-chantier-lots.md. Avant les retours sur la maquette : lot 0 socle (comptes, rôles, sécurité, historique, API d'abord, exports, sauvegardes), lot 1 référentiels (fermes, produits, caisses, zones), lot 2 circuit des requêtes, lot 3 stock avec relevé en requête et hors ligne du bâtiment, lot 4 calendrier en réglages ; 12 à 14 PR estimées. Après les retours : offres, planification par lots, mercuriale et prix, commandes de stock, inventaire, rapports, étiquette, connecteur pour assistant IA, reprise et mise en service. Chaque critère de recette d'un lot devient un test automatique en données fictives.
Raison : faire d'abord ce que les retours ne changeront pas (analyse du 5/12/2026) ; découpage technique, ni métier, ni budget, ni contact extérieur, tranché par l'option recommandée (instructions du projet, règle 4).
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.

## D-043 — Modèle des données du premier chantier, version 1 (5/12/2026)
Le modèle des données des lots 0 à 4 est figé dans docs/cahier-des-charges/modele-des-donnees.md, avec le catalogue des actions de l'API et leur niveau d'autorisation. Choix principaux : identifiants uniques universels (possibles hors ligne) ; aucune suppression définitive et historique non effaçable ; colis en nombres entiers, poids en grammes entiers, argent en centimes entiers ; le niveau d'un lot est la somme de ses mouvements, jamais saisi ; un mouvement ne se modifie jamais ; une requête porte l'instant de sa saisie sur l'appareil et une clé qui empêche les doublons ; le nom court de la ferme est unique ; le type de caisse est porté par le conditionnement (corrigé par D-045 : il est porté par le produit) ; une installation sert un seul groupement. Les objets des lots 5 à 13 (offres, planification par lots, prix, mercuriale, commandes de stock, inventaire) sont esquissés et seront figés après les retours sur la maquette. Ce modèle l'emporte sur le cadre commun § 5 pour le premier chantier.
Raison : sous-étape 9.5 limitée au premier chantier (D-033, D-042) ; choix techniques sans enjeu métier, tranchés par l'option recommandée (instructions du projet, règle 4) ; les points métier encore ouverts deviennent des réglages.
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.

## D-044 — Plan de reprise des données de Zandoly dans Le Cageot (5/12/2026)
Le plan est dans docs/cahier-des-charges/plan-reprise-zandoly.md. Principes retenus : archive figée de tout ce qui est extrait ; reprise de ce qui sert à travailler (référentiels, planifications et offres en lecture, stocks de longue conservation), seulement des totaux pour l'historique des ventes ; un contrôle chiffré par objet, avec les totaux réels tenus hors dépôt ; **stock de départ = inventaire complet du jour de bascule**, car la « quantité restante » de quelques stocks de longue conservation de Zandoly ne correspond pas à « quantité initiale moins sorties » ; aucun compte utilisateur importé (invitation et double authentification pour chacun) ; programme de reprise passant par l'API, rejouable sans doublon, toujours simulé d'abord, essayé au dépôt sur des fichiers fictifs. Sept cas à trancher avant la reprise sont listés (produits rattachés à plusieurs produits planifiables ou à aucun, fournisseurs qui ne sont pas des fermes, offres sans débouché, sens des suffixes Q-005, noms courts, rôle des « commandes »).
Raison : étape 10 bis et F23, appliquées au premier chantier (D-033, D-043) ; choix de méthode sans enjeu métier, tranchés par l'option recommandée (instructions du projet, règle 4) ; les cas métier sont renvoyés à la coordination et à Romain.
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.

## D-045 — Scénarios de test du premier chantier ; type de caisse porté par le produit (5/12/2026)
Les scénarios en données fictives sont dans docs/cahier-des-charges/scenarios/ : un jeu de base (huit fermes de la maquette, six produits, trois zones, trois tournées, sept lots), 52 scénarios chiffrés des lots 0 à 4 qui deviendront des tests automatiques, une semaine type de l'offre au relevé (parties d'écran marquées « après les retours »), un jeu de performance de cinq campagnes deux fois plus gros que les ordres de grandeur connus, et des fichiers fictifs pour essayer la reprise. En écrivant les scénarios, une erreur du modèle (D-043) est apparue : un même conditionnement (« colis 10 kg ») peut aller en caisse PH pour un produit et GH pour un autre ; le **type de caisse est donc porté par le produit**, pas par le conditionnement ; modele-des-donnees.md est corrigé.
Raison : sous-étape 9.3 limitée au premier chantier (D-042) ; méthode de test sans enjeu métier, tranchée par l'option recommandée (instructions du projet, règle 4).
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.

## D-046 — Grille de séance pour les essais de la maquette, sans relance (5/12/2026)
Une grille unique sert les essais de la maquette par Romain puis par un ou deux producteurs (docs/cahier-des-charges/grille-seance-essais.md) : déroulé, dix tâches chronométrées tirées du cadre commun § 10.2, retours écran par écran, et les questions qui bloquent ou orientent le code (Q-001, Q-003, Q-005, Q-012, Q-013, Q-022, Q-023, Q-027, Q-037, plus cinq nouvelles : livraison de la veille tombant un dimanche, rôle des « commandes » de Zandoly, imprimante et format d'étiquette, horaires des commandes de stock, cas à trancher du plan de reprise), chacune avec sa recommandation par défaut. Les questions du bureau sont listées à part. La grille ne déclenche aucune relance : elle attend que chacun soit disponible.
Raison : obtenir en une seule séance les retours et les réponses qui débloquent les lots 5 à 13 (D-042) ; méthode sans enjeu métier, tranchée par l'option recommandée (instructions du projet, règle 4) ; François refuse toute relance de Romain (4/12/2026).
Tranché par : Claude, option recommandée (5/12/2026), dans le fil d'enchaînement lancé par François.
