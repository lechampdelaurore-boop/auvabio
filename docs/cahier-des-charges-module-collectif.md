# Cahier des charges du module collectif (volet C)

Statut : **brouillon, en construction** (étape 9 de la ROADMAP). Ce fichier contient la section 1 « Fiabilité, sécurité et reprise après panne », demandée par François le 28/11/2026 avec une exigence de « très haut niveau », et la section 2 « Choix de la voie technique ». Le détail des fonctions (sections 3 à 6) est rédigé depuis le 28/11/2026 dans le dossier [cahier-des-charges/](cahier-des-charges/README.md), une fiche par fonction (D-013).

**Mise à jour du 18/12/2026 (D-142, D-149, D-150).** Le Cageot sera intégré au code source d'OTF. La **section 1** (fiabilité, sécurité, reprise après panne, coûts) a été écrite pour un outil que nous aurions hébergé nous-mêmes : ses exigences restent le niveau attendu, mais chacune sera triée à la sous-étape 14.2 de la roadmap (portée par OTF, à demander à OTF, ou restant à l'association) avant d'aller au bureau. La **section 2** (voie technique) est tranchée : voir sa mise à jour du même jour au § 2.2.

Règles qui s'appliquent à tout ce document : le dépôt est public, donc aucune donnée réelle, aucun nom, aucun secret. Les coûts sont des **estimations à vérifier** par devis avant tout engagement. Le module est conçu pour l'association et tous ses adhérents, jamais pour une seule ferme.

## Sommaire
1. Fiabilité, sécurité et reprise après panne, dont 1.8 « Pistes pour aller plus loin (non retenues) »
2. Choix de la voie technique et démarche de cadrage
3. Détail des fonctions : [cadre commun](cahier-des-charges/00-cadre-commun.md) (acteurs, semaine type, périmètre OTF / module, modèle des données) et fiches F01 à F25 (F25 : API et pilotage par un assistant IA), dont la planification collective ([F04](cahier-des-charges/F04-planification-commune.md)) et le stock collectif ([F12](cahier-des-charges/F12-stock-collectif.md), [F13](cahier-des-charges/F13-inventaire.md)) ; liste dans le [README du dossier](cahier-des-charges/README.md)
4. Questions ouvertes pour l'employé de la coordination, le bureau, l'expert-comptable et OTF : [questions-ouvertes.md](cahier-des-charges/questions-ouvertes.md)
5. Liens avec OTF : le Cageot entre dans son code source (§ 2.2, D-142) ; l'ancien lien par l'API, [F21](cahier-des-charges/F21-lien-avec-otf.md), est dépassé (D-218)
6. Reprise des données de Zandoly et Socleo : [F23](cahier-des-charges/F23-reprise-des-donnees.md) (voir D-005, ROADMAP étape 10 bis)

---

## 1. Fiabilité, sécurité et reprise après panne

### 1.1 Pourquoi cette section
Notre association a déjà perdu des informations lors du départ de deux cadres. Le module va porter nos stocks, nos commandes et nos tournées : une panne ou une perte de données arrêterait les chargements de camions. Nous demandons donc un niveau de fiabilité très élevé, avec plusieurs filets de sécurité indépendants.

**1/1/2027 (D-231, François)** : pour la cybersécurité, nous nous en remettons à OTF, qui hébergera le Cageot. Les exigences marquées « Abandonné » ci-dessous restent pour mémoire : elles ne sont plus à tenir ni à demander. Ce qui reste à faire tient dans la liste courte de [tri-fiabilite-securite.md](cahier-des-charges/tri-fiabilite-securite.md), § 1.

### 1.2 Objectifs chiffrés (propositions à valider par le bureau)
Abandonné (D-231), sauf la dernière ligne : charger les camions et livrer le jour même.

| Mesure | Signification | Objectif proposé |
|---|---|---|
| Perte de données maximale | Combien de travail on accepte de ressaisir après un incident | 1 h au plus même en cas de sinistre grave (sauvegarde horaire, E6.2) ; quelques minutes avec la sauvegarde en continu ; 24 h au pire si seule la copie hors ligne reste |
| Retour en service | Temps pour retrouver un outil qui marche | quelques minutes avec le serveur de bascule (E6.1, à valider) ; sinon 4 h en jour de tournée et 24 h les autres jours |
| Disponibilité | Part du temps où le module répond | 99,5 % au moins sur l'année, hors maintenance annoncée |
| Activité vitale | Ce qui doit toujours être possible, même en panne | Charger les camions et livrer le jour même |

Ces chiffres sont des points de départ. Plus on monte, plus c'est cher : le bureau tranche, puis on consigne dans DECISIONS.md.

### 1.3 Exigences, de la plus importante à la moins urgente

**E1. Ne jamais perdre une donnée**
- E1.1 **(Abandonné, D-231)** Sauvegarde automatique chaque nuit, avec en plus un journal continu des changements pour limiter la perte à quelques minutes.
- E1.2 Règle « 3-2-1 » : au moins 3 copies, sur 2 types de supports différents, dont 1 hors du site principal. Concrètement : chez l'hébergeur, chez un deuxième fournisseur indépendant, et sur le serveur de stockage en réseau (NAS) que l'association possède déjà au bâtiment (D-074). Modèle relevé le 8/12/2026 (noté hors dépôt) : il reçoit encore les mises à jour complètes du fabricant en 2026 ; fin probable de ces mises à jour vers 2028-2030, puis correctifs de sécurité seuls pendant quelques années, à surveiller (D-079). Conditions : jamais joignable depuis Internet, mises à jour de sécurité automatiques, double authentification pour l'administration, compte « admin » d'origine désactivé, instantanés non modifiables si le modèle le permet, état des disques contrôlé chaque mois.
- E1.3 **(Abandonné, D-231)** Au moins une copie **non modifiable et non effaçable pendant 30 jours** (protection contre une fausse manipulation, un compte piraté ou un rançongiciel, c'est-à-dire un virus qui chiffre les fichiers pour réclamer de l'argent).
- E1.4 **(Abandonné, D-231)** Les copies sont chiffrées. Les clés de déchiffrement sont gardées à part, en double exemplaire, par l'association (voir E5).
- E1.5 **(Abandonné, D-231)** **Test de restauration chaque mois** sur un environnement de test, avec un compte rendu daté. Une sauvegarde jamais restaurée n'est pas une sauvegarde. Un exercice complet de reprise (tout reconstruire de zéro) au moins une fois par an.
- E1.6 Historique de chaque modification (qui, quand, quoi, valeur avant et après), non effaçable, pour retrouver et annuler une erreur. Suppression « douce » : une donnée supprimée reste récupérable pendant au moins 90 jours.
- E1.7 Avant toute reprise de données de Zandoly et Socleo : extraction complète conservée hors dépôt (D-005).

**E1 bis.** Les mesures renforcées de E6 complètent E1 : elles ramènent la perte de données à quelques minutes et ajoutent une copie hors ligne.

**E2. Continuer à travailler en cas de panne**
- E2.1 **Mode hors ligne** : le module garde sur l'appareil une copie locale des commandes, du stock et des tournées du jour et du lendemain. La saisie reste possible sans internet ; elle est renvoyée au retour de la connexion, avec une règle claire si deux personnes ont modifié la même chose (conflit signalé, jamais écrasé en silence).
- E2.2 **Plan papier automatique** : chaque matin, et chaque fois que la préparation change, le module produit en PDF les bons de préparation, les tournées et les coordonnées utiles du jour. Le PDF est déposé sur le poste du bâtiment et envoyé par courriel à au moins deux personnes. Il suffit à charger les camions même si tout est en panne.
- E2.3 **(Sans objet, D-231)** **Autonomie vis-à-vis d'OTF** : si OTF ne répond plus ou si son quota d'appels est atteint, le module continue avec ses données propres et se resynchronise ensuite, sans doublon (échanges rejouables sans effet double). Rappel : la limite de 8 requêtes par seconde (D-024, à confirmer par écrit) et la lecture seule tant qu'OTF n'a pas autorisé l'écriture par écrit restent obligatoires.
- E2.4 **(Abandonné, D-231)** **Autonomie vis-à-vis de l'hébergeur** : une copie complète du module et de ses données peut être relancée sur un autre hébergeur ou sur une machine de l'association, avec un mode d'emploi testé (voir E5.3).
- E2.5 Mises à jour sans coupure en période de tournées ; jamais de mise en ligne un jour de préparation sans accord du bureau ; retour en arrière possible en quelques minutes.

**E3. Sécurité des accès**
- E3.1 **(Abandonné, D-231)** **Double authentification** obligatoire pour tout compte (mot de passe plus code sur le téléphone ou clé de sécurité). Aucun mot de passe n'est vu ni saisi par Claude.
- E3.2 **Droits par rôle**, au moindre privilège : une ferme ne voit que ses propres données ; l'employé de la coordination voit ce qui sert à son travail ; le bureau voit l'ensemble ; un compte « lecture seule » existe pour les contrôles. Les droits sont vérifiés côté serveur, pas seulement à l'écran.
- E3.3 **(Sans objet, D-231)** Un jeton OTF par ferme, stocké chiffré, jamais dans le dépôt ni dans les journaux ; renouvelable en quelques minutes.
- E3.4 **(Abandonné, D-231)** Chiffrement des échanges (TLS) et des disques ; hébergement **en France ou dans l'Union européenne**, contrats conformes au RGPD ; données d'adhérents jamais partagées entre fermes.
- E3.5 **(Abandonné, D-231)** Journal des connexions et des actions sensibles (export, changement de droits), conservé au moins 12 mois ; alerte sur les comportements anormaux (nombreux échecs de connexion, export massif).
- E3.6 **(Abandonné, D-231)** Mises à jour de sécurité suivies ; analyse automatique des dépendances et des secrets avant chaque mise en ligne.
- E3.7 Retrait immédiat des accès d'une personne qui quitte l'association ou son poste (liste de contrôle de départ).

**E4. Surveillance et alertes**
- E4.1 **(Abandonné, D-231)** Sonde extérieure qui vérifie le site toutes les minutes ; alerte par SMS et courriel à au moins deux personnes en cas de panne.
- E4.2 **(Abandonné, D-231)** Alerte si une sauvegarde échoue, si elle n'a pas eu lieu dans les 26 h, si l'espace disque approche de la limite ou si un test de restauration n'a pas été fait.
- E4.3 **(Abandonné, D-231)** Tableau de bord d'état très simple (vert / orange / rouge) visible par le bureau.
- E4.4 **Fiche à afficher au bâtiment** : « Que faire si le logiciel ne répond plus » : une page, gros caractères, pictogrammes (volet B, ROADMAP étape 6) : 1) ouvrir le plan papier du jour, 2) appeler la personne d'astreinte, 3) noter les saisies sur papier, 4) ne pas ressaisir deux fois au retour.

**E5. Ne dépendre d'aucune personne seule**
- E5.1 Le code, les comptes d'hébergement, les noms de domaine, les sauvegardes et la documentation sont **au nom de l'association** et non d'une personne. Au moins **deux membres du bureau** peuvent agir en urgence (accès, restauration, coupure d'un compte).
- E5.2 **(Abandonné, D-231)** Accès d'urgence (« bris de glace ») : secrets conservés dans un gestionnaire de mots de passe de l'association, avec une copie papier scellée gardée par le bureau. Jamais dans le dépôt.
- E5.3 Documentation de reprise écrite pour une personne non spécialiste : comment restaurer, comment relancer ailleurs, qui appeler. Testée par quelqu'un qui n'a pas écrit le code.
- E5.4 **Export complet de toutes nos données à tout moment**, en tableaux simples (CSV) et formats ouverts, sans dépendre d'un fournisseur. Export testé chaque trimestre.
- E5.5 **(Sans objet, D-231)** Licence et dépôt publics (PolyForm Shield, D-004) : le code reste lisible, mais aucune donnée réelle n'y entre.

**E6. Mesures renforcées (ajoutées le 28/11/2026 sur demande de François)**
- E6.1 **(Abandonné, D-231)** **Deuxième serveur toujours prêt**, dans une autre ville, qui prend le relais tout seul en quelques minutes si le premier tombe. **À valider par le bureau (budget : environ deux fois l'hébergement).**
- E6.2 **(Abandonné, D-231)** **Sauvegarde toutes les heures, et si possible en continu**, au lieu d'une seule par nuit : au pire quelques minutes de saisie perdues.
- E6.3 **(Abandonné, D-231)** **Clés de sécurité physiques** (petites clés USB, environ 70 € TTC pièce) pour les comptes du bureau et de l'administrateur, à la place du code sur le téléphone. **Deux clés en tout** au départ : une pour l'administration technique, une pour un membre du bureau ; le code reste accepté pour qui n'a pas de clé, et une clé perdue se retire depuis l'autre compte (D-068, D-074).
- E6.4 **(Abandonné, D-231)** **Contrôles de sécurité avant la mise en service, sans audit extérieur payant** (D-070, 7/12/2026) : 1) analyses automatiques à chaque modification (dépendances, code, secrets oubliés) ; 2) scan d'attaque automatique du logiciel avec un outil libre (OWASP ZAP) sur l'environnement d'essai ; 3) relecture de sécurité indépendante du code par une session de Claude qui ne l'a pas écrit, avec compte rendu daté ; 4) diagnostic MonAideCyber de l'ANSSI pour l'organisation de l'association, si elle est éligible. L'audit par un professionnel extérieur (4 000 à 6 000 € HT pour un audit ciblé, 8 000 à 12 000 € pour un audit complet, prix indicatifs relevés le 7/12/2026) est écarté pour son coût ; il pourra être repris si un assureur le demande ou si d'autres groupements en partagent le coût.
- E6.5 **Exercice de panne deux fois par an** : on coupe le logiciel exprès et l'équipe travaille avec le plan de secours ; compte rendu daté et corrections suivies.
- E6.6 **Copie hors ligne mensuelle** : **un seul disque**, débranché, gardé chez un membre du bureau ; une fois par mois, il est apporté au bâtiment, branché sur le serveur de stockage le temps de la copie, puis remporté. Il ne reste jamais au bâtiment. Le jour de la copie, les copies chez l'hébergeur et chez le second fournisseur restent hors d'atteinte (D-074).
- E6.7 **4G de secours au bâtiment** (environ 10 € par mois) si la ligne internet tombe, avec bascule automatique du routeur.

**E7. Conduite du service : ne jamais surprendre les utilisateurs (retour d'expérience du 30/11/2026, D-034)**
Retour d'expérience anonymisé. Le lundi 30/11/2026, en pleine semaine de saisie des offres, un de nos outils actuels a changé d'adresse sans prévenir les fermes. Des offres saisies le matin ne se sont pas enregistrées chez certaines fermes. Ensuite, deux rapports essentiels (répartition et planification) sont tombés en panne : la page restait sur « Chargement… » sans message, alors que les données étaient intactes. Le site vitrine affichait en plus une erreur de certificat de sécurité, et aucun contact d'urgence n'était joignable. L'association a dû monter un formulaire de secours dans l'urgence. Ce sont surtout des fautes de méthode, pas de technique ; notre module ne serait pas à l'abri du même accident. Nous nous l'imposons donc, et nous l'exigerons de tout prestataire (dont OTF pour ce qu'il héberge).
- E7.1 **Prévenir avant d'intervenir.** Tout changement visible (adresse, écran, calcul, maintenance) est annoncé aux utilisateurs concernés **au moins 7 jours avant**, par courriel et par un bandeau dans le module, avec la date, la durée prévue et ce qui change. Une intervention d'urgence (faille de sécurité) est annoncée dès qu'elle est lancée.
- E7.2 **Calendrier protégé.** Aucune mise en ligne, changement d'adresse, migration ni maintenance planifiée pendant les créneaux de saisie des offres, de répartition, de préparation et de livraison (calendrier hebdomadaire du cadre commun § 3.1), sauf urgence de sécurité décidée par deux personnes du bureau. Les fenêtres de maintenance sont choisies hors de ces créneaux.
- E7.3 **(Abandonné, D-231)** **Tester avant et après chaque changement.** Une liste de contrôle des fonctions clés (saisie d'une offre, mercuriale, répartition, rapport de planification, bons de commande, export) est déroulée sur un environnement de test **avant** la mise en ligne, puis sur le vrai service **juste après**, avec un compte rendu daté. Chaque fonction clé a un test automatique qui tourne en continu (sonde « de bout en bout » : se connecter, ouvrir le rapport, vérifier qu'il répond). En cas d'échec après mise en ligne : retour en arrière immédiat (E2.5) avant toute analyse.
- E7.4 **Jamais d'écran muet.** Un rapport ou une saisie qui échoue affiche un message clair en français (« ce rapport ne répond pas, voici quoi faire »), avec l'heure et un numéro d'incident ; jamais un « Chargement… » sans fin. Une saisie qui n'a pas pu être enregistrée est gardée sur l'appareil et signalée (E2.1), jamais perdue en silence.
- E7.5 **Solution de secours prête avant d'en avoir besoin.** Pour chaque fonction critique de la semaine de saisie (offres, mercuriale, répartition), un secours est écrit, testé deux fois par an (E6.5) et affiché : formulaire d'offres de secours sur tableur, plan papier, tableau de répartition prêt à remplir. Le secours est utilisable en moins d'une heure par une personne non spécialiste. La vente (commandes des clients, bons de livraison) a aussi son secours : voir E7.11 (D-076).
- E7.6 **Contact d'urgence joignable et page d'état.** Au moins deux personnes d'astreinte, avec un numéro de téléphone, un jour de saisie et de tournée (désignées par le bureau, § 1.7). Une **page d'état du service** publique, hébergée ailleurs que le service lui-même, indique en clair : tout va bien / incident en cours / maintenance prévue, avec l'historique des incidents. Un incident est annoncé aux utilisateurs dans l'heure, puis une explication écrite après la reprise (cause, durée, mesures prises).
- E7.7 **(Abandonné, D-231)** **Certificats, adresses et noms de domaine surveillés.** Alerte 30 jours avant l'expiration d'un certificat de sécurité ou d'un nom de domaine ; renouvellement automatique ; une ancienne adresse redirige pendant au moins 12 mois en conservant la page demandée et la connexion ; aucun site (module, vitrine, page d'état) n'affiche d'erreur de certificat.
- E7.8 **(Abandonné, D-231)** **Sortie des données à tout moment** (rappel d'E5.4), y compris **pendant** un incident : l'export des offres, du stock et des tournées se fait depuis la copie locale ou la sauvegarde, sans passer par le service en panne. Les fermes peuvent aussi exporter leurs propres données.
- E7.9 **Cybersécurité qui tient la route.** En plus d'E3 et E6.4 : relecture de sécurité de chaque changement avant mise en ligne (deux paires d'yeux) ; séparation des environnements (test, réel) avec des données fictives en test ; secrets jamais dans le code ; journal d'accès et alertes (E3.5) ; mise à jour des dépendances suivie ; procédure d'incident de sécurité écrite (qui coupe, qui prévient les fermes, délai de notification RGPD de 72 h à la CNIL quand des données personnelles sont touchées ⚖). Contrôles de sécurité de E6.4 avant la mise en service.
- E7.10 **(Abandonné, D-231)** **Engagements de service avec tout prestataire.** Les mêmes exigences (E7.1 à E7.8) sont demandées par écrit à OTF et à tout hébergeur : préavis de changement, contact d'urgence, page d'état, export des données, droit de sortie. Voir le projet d'accord, § 5 bis (docs/cooperation-otf/).
- E7.11 **Secours de la vente** (D-076, 7/12/2026). Si l'outil de vente tombe (Socleo aujourd'hui, OTF demain), la prise de commandes et les livraisons continuent ; la facturation attend. La grande majorité des commandes arrive par le site marchand : le secours doit donc aussi servir aux clients.
  1. **Photo du soir** : chaque soir, une copie du catalogue (avec les prix), de la liste des clients et des commandes déjà passées pour les jours suivants est faite **hors de l'outil de vente**, en lecture seule (par l'API de l'outil, la clé saisie par la personne habilitée). Elle reste dans l'espace privé de l'association, jamais dans le dépôt.
  2. **Formulaire de commande de secours pour les clients**, prêt d'avance et fermé hors incident, rempli depuis la photo du soir (produits, prix, dates de livraison). La coordination l'ouvre et envoie le lien aux clients ; chaque commande reçue est relue par la coordination avant d'être prise en compte.
  3. **Feuille de commandes de la coordination** pour les commandes reçues par téléphone ou courriel, à partir du même catalogue.
  4. **Bons de livraison de secours** remplis tout seuls depuis ces commandes, à imprimer pour la tournée ; le plan papier (E2.2) sert au chargement.
  5. **Facturation différée** : au retour de l'outil, les commandes de secours sont saisies **une seule fois** (contrôle des doublons, l'import de Socleo crée les commandes deux fois si on importe deux fois le même fichier), puis facturées normalement.
  6. Écrit, affiché, essayé deux fois par an (E6.5), utilisable en moins d'une heure par une personne non spécialiste (E7.5).
  **Forme retenue** (7/12/2026) : un classeur Google Sheets avec une page de formulaire (Apps Script), comme le formulaire d'offres de secours, créé dans un **compte Google de l'association** (pas un compte personnel, E5.1). Onglets : Catalogue (photo du soir, mise à jour seule chaque soir par l'API de l'outil de vente, en lecture seule), Clients (un lien personnel par client, pour que personne ne commande au nom d'un autre), Commandes (avec une case « relu »), Bons de livraison (prêts à imprimer). La page de commande est fermée hors incident. Il restera utile comme secours du secours quand le module aura son propre écran, puisqu'il est chez un autre fournisseur.
  Plus tard, le module pourra porter lui-même un écran « commandes de secours », hébergé ailleurs que l'outil de vente (lot de code à décider après les retours sur la maquette).

### 1.4 Scénarios de panne à prévoir (tableau de réflexion)
Pour mémoire (D-231) : restent utiles les lignes qui parlent du plan papier, des secours de la vente, du réseau au bâtiment et de notre copie.

| Scénario | Ce qui reste possible | Reprise |
|---|---|---|
| Outil de vente (Socleo, puis OTF) en panne | Photo du soir, formulaire de commande de secours pour les clients, bons de livraison de secours, plan papier (E7.11) | Saisie unique des commandes de secours, puis facturation |
| Plus d'internet au bâtiment | Plan papier, copie locale, saisie hors ligne | Renvoi automatique au retour |
| Hébergeur en panne | Plan papier, copie locale | Relance sur autre hébergeur (E2.4) |
| OTF en panne ou quota atteint | Module seul avec ses données | Resynchronisation sans doublon (E2.3) |
| Suppression par erreur | Annulation par l'historique, suppression douce | Immédiate |
| Rançongiciel ou compte piraté | Copie non modifiable 30 jours | Restauration puis changement de tous les accès |
| Départ ou indisponibilité d'une personne clé | Deux membres du bureau formés | Documentation de reprise (E5.3) |
| Panne du serveur de stockage du bâtiment | Autres copies, dont le disque hors ligne | Réparation ou remplacement, recopie |
| Fin des correctifs de sécurité du serveur de stockage | Contrôle une fois par an de son état chez le fabricant (D-079) | Remplacement budgété avant la fin des correctifs |
| Serveur principal en panne | Serveur de bascule (E6.1, si validé) | Automatique en quelques minutes |
| Ligne internet coupée | 4G de secours (E6.7) | Automatique |
| Changement d'adresse ou mise en ligne qui casse une fonction en semaine de saisie | Solution de secours prête (E7.5), copie locale (E2.1), export (E7.8) | Retour en arrière immédiat (E2.5, E7.3), annonce dans l'heure (E7.6) |
| Rapport qui ne répond plus sans message | Message clair et numéro d'incident (E7.4), secours | Test de bout en bout qui alerte avant les utilisateurs (E7.3) |
| Certificat de sécurité ou nom de domaine expiré | Redirection de l'ancienne adresse, page d'état | Alerte 30 jours avant, renouvellement automatique (E7.7) |

### 1.5 Coût estimé (à vérifier par devis)
Abandonné (D-231) pour l'hébergement, la surveillance, la sauvegarde horaire, les clés physiques et le deuxième serveur. Restent le disque débranché et la 4G de secours.

Estimations de François et de Claude, **non vérifiées** :
Socle (E1 à E5) :
- Hébergement complet en France (service réel, environnement de test, sauvegardes chez un second fournisseur, surveillance) : environ 62 à 81 € HT par mois selon le niveau, d'après les tarifs publics relevés le 7/12/2026 ; le chiffre de 35 € HT par mois de D-047 ne couvrait que le service réel. L'ancien chiffre de 5 $ par mois est abandonné (D-047).
- Copie au bâtiment : sur le serveur de stockage que l'association possède déjà, sans achat (D-074). À prévoir plus tard (D-079) : changer ses deux disques s'ils montrent des signes d'usure (environ 200 à 300 € TTC les deux, ordre de grandeur) et remplacer l'appareil quand le fabricant arrêtera les correctifs de sécurité, probablement vers 2029-2030 (environ 400 € TTC sans disques au prix public relevé le 8/12/2026).
- Alertes SMS et sonde : souvent gratuites à ce volume, à vérifier.
Mesures renforcées (E6) :
- Sauvegarde horaire ou continue : quelques euros par mois de plus (stockage et fréquence), à vérifier.
- Clés de sécurité : deux en tout, environ 140 € TTC (D-074).
- 4G de secours : environ 10 € par mois, plus un routeur d'environ 100 à 200 € (à vérifier).
- Un disque hors ligne : environ 100 € une fois, à renouveler tous les 4 à 5 ans (D-074).
- **À valider par le bureau** : deuxième serveur, environ le double de l'hébergement. Audit externe écarté pour son coût (D-070).
- Exercices de panne : du temps, pas d'achat.

Temps de mise en place et d'exercice annuel : en bénévolat ou en maintenance, à chiffrer.
Ces coûts s'ajoutent à OTF Gestion (120 € par an HT) et aux comptes Claude déjà décrits au bureau.

### 1.6 Comment on saura que c'est atteint (critères de recette)
Abandonné (D-231), sauf l'exercice avec le seul plan papier, l'exercice de panne, l'export complet relu, le changement annoncé 7 jours avant et l'essai des secours.

- Un test de restauration réussi, daté, avec un compte rendu, avant la première mise en service.
- Un exercice « tout est en panne » : charger les camions avec le seul plan papier.
- Un test de coupure d'internet de 2 h avec saisie hors ligne, sans perte ni doublon.
- Un accès d'urgence utilisé avec succès par un second membre du bureau.
- Un exercice de panne complet (E6.5), puis deux par an.
- Une bascule vers le deuxième serveur et vers la 4G testées, si validées.
- Un export complet relu par une personne extérieure au développement.
- Un changement de test mis en ligne hors des créneaux de saisie, annoncé 7 jours avant, avec liste de contrôle avant et après et compte rendu daté (E7.1 à E7.3) ; un retour en arrière réussi en moins de 15 minutes.
- Un échec provoqué exprès sur un rapport : message clair affiché, alerte reçue par les deux personnes d'astreinte avant tout appel d'un utilisateur, page d'état mise à jour dans l'heure (E7.4, E7.6).
- Le formulaire ou le tableau de secours des offres utilisé par une personne non spécialiste, en moins d'une heure (E7.5).

### 1.7 Points ouverts pour le bureau
Abandonné (D-231), sauf désigner les deux personnes d'urgence (point 2) et la personne qui garde le disque (point 7). Le préavis et les créneaux protégés (point 8) se demandent à OTF à l'étape 14.

1. Valider ou ajuster les objectifs chiffrés du 1.2.
2. Désigner les deux personnes d'urgence et l'astreinte les jours de tournée.
3. Choisir le deuxième fournisseur de sauvegarde (la copie au bâtiment se fait sur le serveur de stockage existant, D-074).
4. Confirmer le budget (voir 1.5) après devis.
5. Faire relire par une personne compétente en sécurité avant la mise en service.
6. Décider du deuxième serveur de bascule (E6.1) : budget à valider. L'audit externe est écarté (D-070).
7. Désigner qui garde le disque hors ligne et l'apporte au bâtiment chaque mois (E6.6).
8. Valider le préavis de 7 jours, les créneaux protégés et la page d'état hébergée à part (E7.1, E7.2, E7.6) ; désigner les deux personnes d'astreinte avec un numéro joignable (E7.6).

### 1.8 Pistes pour aller plus loin (non retenues pour l'instant)
François a demandé (28/11/2026) de **noter** ces pistes sans les inclure dans les exigences. Elles ne font **pas** partie du cahier des charges tant que le bureau ne les décide pas. Toutes les estimations sont faites de mémoire, sans devis : **à vérifier**. Au-delà du socle et des mesures E6, le coût monte vite, le risque restant est déjà faible pour une association de notre taille, et plus un système est complexe, plus il demande d'entretien, ce qui pose problème quand les personnes changent.

| Piste | Ce que cela apporte | Coût et limites (estimations) |
|---|---|---|
| Trois serveurs dans trois villes qui se surveillent et se remplacent sans perdre une saisie | Aucune perte de saisie, même si un serveur tombe | Environ 50 à 150 € par mois, soit 600 à 1 800 € par an, plus plusieurs jours de mise en place et un entretien compétent (quelques centaines d'euros par an si payé). Le serveur de bascule E6.1 apporte déjà l'essentiel. |
| Hébergeur certifié « SecNumCloud » (label de sécurité de l'État français) | Niveau de sécurité administratif | Correction du 7/12/2026 : chez Scalingo, la région qui s'appuie sur l'infrastructure SecNumCloud de son fournisseur coûte 20 % de plus que la région standard (tarifs publics). L'ancienne estimation de 5 000 à 15 000 € par an visait un service complet qualifié ; elle reste à vérifier pour ce cas. |
| Surveillance de sécurité 24 h sur 24 par une société spécialisée | Détection d'intrusion et réaction la nuit | Coût non estimé, à demander en devis. |
| Test d'intrusion (professionnels payés pour essayer de pirater le logiciel) | Failles trouvées avant les pirates | 8 000 à 12 000 € HT pour une application à plusieurs rôles avec API (prix indicatifs 2026) ; écarté pour son coût (D-070). |
| Chiffrement de bout en bout (même l'hébergeur ne peut pas lire les données) | Confidentialité maximale | Peu d'hébergement en plus, mais 2 à 4 semaines de développement. Le serveur ne pourrait plus calculer mercuriale, rapports, factures ni alertes de rupture ; la perte de la clé entraînerait la perte définitive de toutes les données ; l'échange avec OTF serait plus compliqué. |
| **Chiffrement des sauvegardes avec une clé de l'association**, gardée en deux exemplaires par deux membres du bureau | Une sauvegarde volée est illisible ; le logiciel fonctionne normalement | Coût proche de zéro. Déjà couvert en principe par E1.4 et E5 ; à confirmer s'il faut le préciser. |
| Assurance cyber | Couvre des pertes et donne accès à des experts en cas d'attaque | Quelques centaines d'euros par an. |
| Plan de continuité écrit et signé par le bureau (qui décide quoi en cas de crise) | Décisions claires en crise | Du temps seulement. |

Si le bureau veut retenir une piste, elle passe dans les exigences (section 1.3) et une décision est consignée dans DECISIONS.md.

---

## 2. Choix de la voie technique et démarche de cadrage

### 2.1 Cadrage d'abord, puis premier chantier de code
François avait décidé (28/11/2026) : **aucun code pour l'instant**, le temps de cadrer le projet. Le 4/12/2026, il a lancé un premier chantier de code avant la fin du cadrage : un « nouveau Zandoly » indépendant, avec le stock collectif (D-033). Ce chantier se fait par lots, un à la fois (ROADMAP étape 11), après le choix de la technique par François ; les écrans qui attendent les retours sur la maquette ne sont pas codés avant ces retours. Les tâches de cadrage ci-dessous continuent en parallèle.

### 2.2 Les voies techniques (numérotation de D-032)
Trois voies ont été examinées ; la numérotation est celle de D-032 (alignée le 5/12/2026, D-040) :
- **voie 1** : logiciel à part, relié à OTF par l'API ;
- **voie 2** : copie modifiée du code d'OTF ; **écartée** (D-032) ;
- **voie 3** : fonctions ajoutées dans OTF lui-même, avec son développeur.

**Choix fait (D-032)** : la preuve de concept se fait en voie 1 ; ensuite, en accord avec le développeur d'OTF, voie 3 ; la voie 1 reste le plan B. Le premier chantier de code (D-033) est en voie 1, sans lien avec OTF au départ.

**Mise à jour du 17/12/2026 (D-126, D-127, D-129).** Le code d'OTF est libre (AGPL-3.0 ou ultérieure). La voie 2 reste écartée. La voie 3 passe aujourd'hui par le parcours public « Construire » d'OTF : chaque contribution doit être retenue par son équipe avant tout code, avec une demande de fusion par sujet ; un travail commun plus large est une question posée à son développeur ([cooperation-otf/code-otf-libre.md](cooperation-otf/code-otf-libre.md) § 4, question 17). D-032 reste en vigueur ; François la confirme ou la revoit après le rendez-vous du 18/12/2026 (Q-070). Pour chaque manque du côté de la vente, l'ordre de préférence est : un réglage existant d'OTF, puis Le Cageot par l'API, puis une demande ou une contribution (ROADMAP § 2).

**Mise à jour du 18/12/2026 (D-142, D-149) : tranché.** Le Cageot est intégré au code source d'OTF. La preuve de concept ne se fait plus en voie 1 : elle se fait dans une copie du code d'OTF, en code jetable, puis OTF la relit et le logiciel est recodé en entier avec ses règles (D-219) ; D-032 est remplacée. L'objection faite à la voie 2 (maintenir seuls une copie mise en service) ne vaut pas pour une preuve de concept qui ne sera jamais mise en service. Le tableau ci-dessous et le § 2.4 sont gardés pour mémoire. Suite et méthode : [cooperation-otf/methode-preuve-de-concept.md](cooperation-otf/methode-preuve-de-concept.md), ROADMAP § 2 et § 3.14 à § 3.17.

| | Voie 1 : logiciel à part relié à OTF par l'API | Voies 2 et 3 : dans le code d'OTF |
|---|---|---|
| Principe | Notre module est indépendant et échange avec OTF par son API | Le module est ajouté au code d'OTF : par une copie modifiée (voie 2, écartée) ou avec son développeur (voie 3) |
| Points à vérifier | Quotas d'appels (8 requêtes par seconde au plus, indiqué oralement par OTF le 29/11/2026, à confirmer par écrit ; offre Gestion limitée à 100 appels par jour à vérifier ; **17/12/2026** : 8 par seconde est écrit dans la documentation publique d'OTF ; par minute et par jour, OTF publie deux versions et la plus basse est retenue, D-129) ; lecture seule tant qu'OTF n'autorise pas l'écriture par écrit (accord oral du 29/11/2026, D-024) | Licence du code d'OTF : **connue le 17/12/2026**, AGPL-3.0 ou ultérieure, avec le droit de le modifier et de le redistribuer sous la même licence (D-126) ; reste l'accord d'OTF pour la voie 3 (contribution retenue par son équipe) |
| Vigilance | Dépendre de ce que l'API permet réellement | Voie 2 : suivre chacune de leurs mises à jour et les réappliquer à nos changements ; voie 3 : propriété du code intégré (D-029, D-030) |
| Fiabilité | Compatible avec E2.3 : le module garde ses données propres | Le module partagerait les pannes d'OTF, ce qui est contraire à E2.3 (autonomie si OTF est en panne), sauf garde-fous à convenir avec OTF |

Remarque : les exigences de la section 1 (autonomie si OTF tombe, sauvegardes propres, export complet) s'appliquent aux deux voies.

Argument ajouté le 29/11/2026 (D-023) : la disponibilité de la boutique où commandent les clients doit suivre **aussitôt** chaque changement validé (une ferme qui baisse son offre en cours de vente, un colis refusé). Voie 1 avec la boutique d'OTF : il faut écrire les disponibilités par l'API (accord oral d'OTF le 29/11/2026, confirmation écrite à obtenir, D-024) avec un budget d'appels suffisant ; voie 1 avec la boutique du module : pas d'écriture dans OTF pour cela ; voie 3 : la question ne se pose pas de la même façon. Détail : [F06-R15](cahier-des-charges/F06-mercuriale-et-disponibilites.md) et [F21-R19](cahier-des-charges/F21-lien-avec-otf.md).

### 2.3 Démarche de cadrage commune aux deux voies
Ces travaux servent quelle que soit la voie ; ils sont sans risque et sans code :
1. **Règles métier écrites** : calcul de la mercuriale, validation d'une offre, entrées et sorties de stock, facturation à chaque ferme.
2. **Modèle des données** : liste des objets (ferme, produit, conditionnement, offre, planification, lot, tournée, etc.) et de leurs liens.
3. **Scénarios de test en données fictives** : par exemple « la ferme A offre 10 colis, le magasin B en commande 6, il doit en rester 4 ». Ils vérifieront le logiciel, quelle que soit la voie.
4. **Maquettes d'écrans cliquables**, sans vrai logiciel derrière, à montrer à l'employé de la coordination et aux fermes pour valider la façon de travailler.
Les règles réelles viennent des procédures reconstituées (docs/procedures/), à vérifier avec l'employé de la coordination et le bureau. Aucune donnée réelle dans le dépôt : scénarios et maquettes en données fictives.

### 2.4 Principe d'architecture
Le **cœur métier** (calculs et règles) est écrit à part, sans dépendre d'OTF. Tout ce qui touche OTF passe par **un seul « branchement »** : voie 1, il parle à l'API ; voie 3, il greffe le même cœur dans le code d'OTF. Ainsi, une grande partie du travail est conservée quelle que soit la voie, et la section 1 (reprise après panne) est plus facile à tenir. **18/12/2026 (D-149)** : ce qui est conservé, ce sont les règles, les scénarios chiffrés et les maquettes ; le code est réécrit dans la technique d'OTF, en s'appuyant sur ce qu'OTF a déjà.

### 2.5 Questions à poser au développeur d'OTF
**28/12/2026 (D-218) : les questions sur l'API (3, 4, 5, 9 et 11) sont sans objet.** Le Cageot entre dans le code source d'OTF. Les autres se traitent à l'étape 14 de la roadmap.

1. Sous quelle licence est le code d'OTF ? Avons-nous le droit de le modifier, de l'héberger nous-mêmes, d'en publier des extensions ? **Réponse publique du 17/12/2026 : AGPL-3.0 ou ultérieure (D-126).**
2. Comment les mises à jour sont-elles publiées, et comment garder nos changements compatibles ?
3. Que permet réellement l'API : lecture, écriture, quels objets (stocks, offres, commandes, factures) ? **17/12/2026 : la référence de l'API est publique, route par route ; elle se relit à la sous-étape 10.1 de la roadmap avant de poser cette question.**
4. L'écriture par l'API peut-elle être autorisée par écrit ? À quelles conditions ? (29/11/2026 : accord oral obtenu par François ; demander la confirmation écrite, avec le périmètre)
5. Quels quotas (par jour, par seconde) selon l'offre ? L'offre Gestion suffit-elle ? (29/11/2026 : 8 requêtes par seconde annoncées oralement ; limite par jour à vérifier) **17/12/2026 : 8 par seconde est écrit ; par minute et par jour, OTF publie deux versions (D-129).**
6. Offre pour une association : abonnement unique ou par ferme ? Un jeton par ferme est-il toujours exigé ?
7. Existe-t-il un environnement de test ? **Réponse publique du 17/12/2026 : oui, un bac à sable en libre-service (D-129).**
8. Quelles garanties de disponibilité et de sauvegarde, et quel export complet de nos données ?
9. Quel préavis en cas de changement de l'API ?
10. Quel interlocuteur et quel délai de réponse en cas de panne ?
11. Peut-on mettre à jour **en direct** les disponibilités de notre boutique OTF par l'API, à chaque changement en cours de vente ? Avec quel délai d'affichage pour les clients, et combien d'appels cela coûte-t-il ? (ajout du 29/11/2026, Q-051)

Liste à jour pour le rendez-vous du 18/12/2026 (17 questions) : [cooperation-otf/code-otf-libre.md](cooperation-otf/code-otf-libre.md) § 4.
Ces questions alimentaient l'étape 10 de la ROADMAP, fermée (D-218).
