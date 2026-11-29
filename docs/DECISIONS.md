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
