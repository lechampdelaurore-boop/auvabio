# État du projet AUVABIO

## Où on en est (mettre à jour à chaque fin de tâche)
- Date : 04/12/2026 (D-033 : premier code = nouveau Zandoly indépendant avec stock, chemin A). Avant : 28/11/2026. Cahier des charges du module : section 1 « Fiabilité, sécurité et reprise après panne » (D-010, chiffres et coûts à valider par le bureau) et section 2 « Voie technique » (D-012) dans docs/cahier-des-charges-module-collectif.md ; détail de toutes les fonctions rédigé dans docs/cahier-des-charges/ (cadre commun, 25 fiches, 51 questions (dont une réglée) ouvertes, D-013, D-014), à valider ; exigences de performance (D-015) et principe « conçu pour travailler vite » (D-016) ajoutés le 29/11, ainsi que l'API d'abord et le pilotage complet par un assistant IA (fiche F25, D-017) et vingt ambitions, dont quatre prioritaires (cadre commun § 11, D-018, D-019), et le circuit des requêtes de saisie à contrôler, pour le stock, les colis non conformes et les changements de disponibilité des fermes (cadre commun § 12, D-020 à D-022). Exigences de conduite du service (E7, incident du 30/11) ajoutées le 30/11 (D-034). Première version courte : proposition du 29/11 dans docs/cahier-des-charges/premiere-version.md, alignée le 4/12 sur D-033 (§ 0 : ce que D-033 change, réserves, questions restantes Q-021, Q-057 et sorties de stock). Prochaine sous-étape : 9.2, faire répondre les questions (voir ROADMAP § 3.9). Avant : 23/11/2026. Cinq brouillons de procédures, recoupés le 23/11 avec la documentation de Socleo et Zandoly (tableau en bas de chacune, D-009) reconstituées d'après les vidéos laissées par les anciens cadres, dans docs/procedures/ (tous « à vérifier », sans capture). Dépôt public. Cartes de Zandoly, Socleo et OTF (vente) et comparatif déposés dans docs/outils/ (lecture seule, à vérifier avec Romain). Aide de Socleo (833 sections) et documentation d'OTF (49 pages) lues en entier le 14/11 ; liste de couverture dans docs/outils/couverture.md. Étape 1 (inventaire des tâches) reste à faire ; mesure des clics abandonnée (D-006).
- Contexte : deux cadres licenciés, passation en une semaine à deux membres du bureau, informations perdues. Un nouvel employé, Romain, remplace les deux postes.
- Volets : A (assistant Zandoly/Socleo, recopie, veille des prix), B (documentation), C (module sur mesure adossé à OTF).
- Prochaine étape : voir ROADMAP, étape 1 (documentation) ; pour le volet C, sous-étape 9.2 (réponses aux questions du cahier des charges), qui peut se faire dans le même entretien que l'étape 1.
- Actions en attente de François : voir la liste en bas.

## Faits connus
- AUVABIO : maraîchers bio d'Auvergne, créé en 2018 (association à l'origine ; statut actuel à confirmer). Logistique près de Clermont-Ferrand. 47 adhérents en 2020 (chiffre ancien).
- Zandoly : stocks communs et planification culturale commune.
- Socleo : commercialisation, facturation, gestion des tournées, une partie du stock du bâtiment.
- Zandoly et Socleo ne communiquent pas : à chaque vente (3 fois par semaine), les données saisies par chaque adhérent dans Zandoly sont recopiées à la main dans Socleo.
- Socleo : nombre de clics et de connaissances nécessaires jugé excessif pour la moindre action.
- Compte Claude de Romain : abonnement à 20 €, usage quasi exclusif par Romain.

## À compléter
- Statut juridique actuel, nombre d'adhérents, volumes et chiffres récents.
- Qui sont les deux membres du bureau qui ont repris les tâches ; qui valide les procédures.
- Offres et droits d'accès de Zandoly et Socleo (export, API, import par fichier ?).
- Liste exacte des tâches des deux anciens cadres (voir ROADMAP étape 1).
- Interlocuteur chez OTF pour l'API.

## Actions en attente de François
- Créer le compte Claude de Romain (François ou l'association).
- Créer le dépôt GitHub privé du projet : fait le 8/11/2026 (voir journal).
- Fournir l'accès aux deux logiciels pour le scan (il se connecte lui-même ; Claude ne voit aucun mot de passe).
- Relire le détail des fonctions (docs/cahier-des-charges/) et transmettre les questions ouvertes à Romain, au bureau, à l'expert-comptable et à OTF.
- Obtenir d'OTF une confirmation écrite (par exemple un courriel) de l'accord oral du 29/11/2026 pour l'écriture par l'API et de la limite de 8 requêtes par seconde, avec le périmètre et les quotas par jour (Q-051, D-024).
- Changer le mot de passe du compte administrateur de Zandoly utilisé le 3/12 pour l'extraction. Décider s'il faut demander à l'éditeur de Zandoly une copie complète de la base (historique complet, prix, paramétrage), étape 10 bis.

- Première version (D-033) : répondre aux questions restantes, une à la fois : Q-021 (service « disponibilités par fournisseur » de Socleo), Q-057 (pilote).

## Journal
- 05/12/2026 : sorties de stock : tant que la répartition reste dans Socleo, le relevé validé du chauffeur-livreur recale le stock de notre outil (D-035).
- 04/12/2026 : proposition de première version alignée sur D-033 (premiere-version.md § 0) : Q-052 réglée (chemin A), Q-053 à Q-055 sans objet pour le premier chantier, réserve notée sur les sorties de stock tant que la répartition reste dans Socleo.
- 04/12/2026 : type de caisse (PB, PH, GB, GH) de chaque produit relevé sur les fiches d'agréage MAGASINS (docs/referentiels/agreage-caisses.md, norme seule) ; rapprochement avec les 761 produits actifs de Zandoly fait hors dépôt, produits sans fiche listés à part. À vérifier avec Romain.
- 04/12/2026 : François tranche Q-052 : chemin A. Le premier code sera un « nouveau Zandoly » indépendant, avec le stock (longue conservation de Zandoly + stock du bâtiment de Socleo), sans lien avec Socleo (D-033). Pas de code avant fusion de cette décision et fil dédié Opus 5.5 · Élevé.
- 03/12/2026 : extraction de Zandoly en lecture seule avec le compte d'une ferme (étape 10 bis, D-005) : tout ce que ce compte peut lire est sauvegardé hors dépôt, dans l'espace privé du projet, avec une liste de couverture et des totaux contrôlés contre le serveur et l'écran. Adresses e-mail retirées avant enregistrement. Non lisible avec ce compte : commandes et ventes, données de répartition, historique complet des modifications, clients, prix, paramétrage. Message au conseil d'administration rédigé pour obtenir l'accès administrateur. Le soir même, complément avec ce compte (rôle coordinateur) : ventes extraites et contrôlées ; elles s'arrêtent fin octobre 2026 dans Zandoly (la suite est dans Socleo). Les rapports répartition et planification, en panne le 30/11, remarchaient le soir du 3/12 : sauvegardés aussi. Rien modifié dans Zandoly.
- 30/11/2026 : exigences de conduite du service tirées de l'incident du jour chez un outil actuel (préavis, créneaux protégés, tests avant et après, secours prêt, contact d'urgence, page d'état, export, cybersécurité) : cahier des charges § 1.3 E7 et projet d'accord OTF § 5 bis (D-034). Délais à valider par le bureau.
- 30/11/2026 : méthode de coordination avec OTF rédigée en brouillon (docs/cooperation-otf/, D-025) : étapes, règle de fusion, risques, licence, questions pour la première conversation, trois modèles. Rien envoyé à OTF ; choix A, B, C tranchés ; preuve de concept d'abord, sans décision du bureau (D-026).
- 29/11/2026 : proposition de première version courte et utile du volet C (docs/cahier-des-charges/premiere-version.md) : trois briques (offres des fermes sur téléphone, mercuriale calculée, relevé de stock envoyé en contrôle), environ 60 règles sur plus de 430, à côté de Socleo et sans dépendre d'OTF ; suite en trois étapes (planification et aide à la répartition, puis vente dans OTF, puis ambitions). Proposition, rien de décidé ; questions Q-052 à Q-057. Sans code.
- 23/11/2026 : cinq vidéos d'explication (4 h 28) transcrites en local (rien envoyé à un service externe), transcriptions, audio et images gardés hors dépôt. Quatre procédures rédigées dans docs/procedures/ : répartition du matin, répartition du soir, inventaire hebdomadaire du stock, facturation mensuelle des prestations. Non testées sur le vrai outil. Vidéo du 8/09 (site et mercuriale) : son inaudible ; procédure « mise à jour de la mercuriale » tirée des seules images, très incertaine ; partie « site » non reconstituée.
- 14/11/2026 : premier relevé de Zandoly en lecture seule (François connecté) ; carte de structure dans docs/outils/zandoly.md, détail avec données hors dépôt. Rien modifié dans Zandoly.
- 8/11/2026 : création du projet, instructions et registres de départ.
- 8/11/2026 : dépôt GitHub privé « auvabio » créé ; registres de départ déposés (commit initial). Désormais tout passe par PR.
- 8/11/2026 : décision D-004 : dépôt public sous licence PolyForm Shield 1.0.0, aucune donnée réelle dedans. Passage en public à faire après fusion de la PR de licence.
- 14/11/2026 : cartes des trois outils et comparatif (docs/outils/), relevé en lecture seule ; rien saisi ni modifié.
- 14/11/2026 : lecture intégrale de l'aide de Socleo et de la documentation d'OTF ; comparatif refait ; question de fond au bureau : le service « disponibilités par fournisseur » de Socleo est-il activé chez nous ?
- 28/11/2026 : exigences de fiabilité de très haut niveau inscrites au cahier des charges du volet C (D-010) ; objectifs chiffrés et coût estimé à valider.
- 29/11/2026 : François a eu OTF au téléphone : accord oral pour l'écriture par l'API, limite annoncée de 8 requêtes par seconde (D-024) ; confirmation écrite à obtenir avant toute écriture réelle ; limite passée à 8 sur demande de François, à confirmer par écrit (Q-051).
- 29/11/2026 : le site marchand d'abord (D-023) : la boutique affiche toujours la disponibilité du module, mise à jour aussitôt ; avec la boutique d'OTF, il faut l'accord d'OTF pour l'écriture et un budget d'appels suffisant, argument pour le choix de la voie ; question Q-051.
- 29/11/2026 : changement de disponibilité d'une ferme en cours de vente, en requête (F05-R18 à R22, D-022) : impact affiché aussitôt, la coordination valide, compensation et messages aux clients préparés puis confirmés ; question Q-050.
- 29/11/2026 : signalement des colis non conformes par les livreurs, en requête (F14-R11 à R15, D-021) : rangé au bon endroit par le code-barres, colis bloqué en attendant, la coordination vérifie et valide, suites préparées puis confirmées ; question Q-049.
- 29/11/2026 : circuit des « requêtes » inscrit (cadre commun § 12, D-020) : le chauffeur-livreur saisit le stock sur téléphone au lieu du papier ressaisi, et l'envoie en contrôle ; le stock officiel ne change qu'après validation par la coordination ; question Q-048 (qui saisit, qui contrôle).
- 29/11/2026 : huit ambitions de plus inscrites au même rang (cadre commun § 11.4, D-019) : qualité et litiges, relance des caisses, étiquettes en un geste, certificats bio, appels d'offres et EGalim, tableau de bord du bureau, anti-gaspillage, boîte à idées ; questions Q-046 et Q-047.
- 29/11/2026 : douze ambitions inscrites (cadre commun § 11, D-018) ; prioritaires : répartition équitable et transparente, espace de la ferme sur téléphone, aide dans chaque écran avec mode débutant, traçabilité complète lot par lot ; les autres par étapes ; questions Q-042 à Q-045 au bureau et à OTF.
- 29/11/2026 : API d'abord inscrite (fiche F25, D-017) : le module pourra être entièrement piloté par un assistant IA, avec lecture seule par défaut, simulation, confirmation humaine action par action, actions à fort enjeu confirmées dans l'écran du module, journal avec annulation, arrêt automatique, bac à sable fictif ; question Q-041 au bureau.
- 29/11/2026 : principe « conçu dès le départ pour travailler vite » inscrit (cadre commun § 10, D-016) : objectifs de gestes et de temps par tâche clé, une seule saisie par donnée, essais chronométrés sur les maquettes ; dix mesures d'efficacité validées par François (§ 10.4).
- 29/11/2026 : exigences de performance inscrites au cahier des charges (cadre commun § 9, D-015) : seuils de vitesse testés, calculs préparés à l'avance, copie locale d'OTF, écrans légers et hors ligne, moins de clics, surveillance avec alerte.
- 28/11/2026 : détail des fonctions du module rédigé (docs/cahier-des-charges/, F01 à F24), avec règles sourcées, écrans, cas d'erreur, critères de recette en données fictives et 51 questions (dont une réglée) pour Romain, le bureau, l'expert-comptable et OTF ; ROADMAP détaillée étape par étape (D-013, D-014). Sans code.
