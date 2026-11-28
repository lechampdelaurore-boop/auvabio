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
