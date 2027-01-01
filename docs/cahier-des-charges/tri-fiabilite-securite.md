# Fiabilité et sécurité : ce qui reste à faire, et l'ancien tri

Statut : **décidé par François le 1/1/2027** (D-231). Pour la cybersécurité, notre cahier des charges est abandonné : OTF hébergera le Cageot, et nous nous en remettons à lui. La suite du document est le tri préparé le même jour (D-230), gardé **pour mémoire**.

## 1. Ce qui reste

**À l'association**, parce qu'OTF ne peut pas le faire à notre place :
1. **Deux administrateurs** dans OTF, chacun avec son compte (E5.1).
2. **Retirer les accès** d'une personne le jour de son départ (E3.7).
3. **Dire qui prévient en cas de fuite de données** : OTF annonce qu'il prévient l'association, et que c'est à elle de prévenir la CNIL. Le règlement européen donne 72 h ⚖ (E7.9).
4. **Le plan papier et les secours** : le classeur du bâtiment et la fiche affichée, avec deux personnes à appeler (E2.2, E4.4, E5.3, E7.6) ; les secours des offres, de la mercuriale, de la répartition et de la vente (E7.5, E7.11) ; la 4G de secours (E6.7) ; l'exercice de panne deux fois par an (E6.5).
5. **Notre copie des données** : chaque mois, l'archive d'OTF sur le serveur de stockage du bâtiment, puis sur le disque débranché (E1.2, E5.4, E6.6). L'extraction de Zandoly et de Socleo continue (E1.7).

**À demander à OTF**, à l'étape 14 et sur accord de François ; rien n'est envoyé :
1. Faire entrer les données du Cageot et les images de livraison dans l'archive d'une structure. Elles n'y sont pas aujourd'hui, et notre copie en dépend (E5.4).
2. Convenir d'un contact en cas de panne un jour de livraison (E7.6).
3. Convenir de 7 jours de préavis avant un changement visible du Cageot, et d'aucune mise en ligne pendant les saisies et les livraisons, avec un retour en arrière rapide (E2.5, E7.1, E7.2). Ces points viennent de la panne du 30/11/2026 (D-034), pas de la cybersécurité.

**Sur la cybersécurité** (précision de François, 1/1/2027) : OTF est interrogé sur sa procédure, puis sa réponse est comparée à nos attentes ; une question précise n'est posée que si un point ne suffit pas. Ce n'est plus une liste d'exigences. Message rédigé, non envoyé.

**Dans le logiciel** : quatre règles restent, comme fonctions du Cageot et non comme exigences de cybersécurité : l'historique des modifications (E1.6), le travail sans réseau (E2.1), chaque ferme ne voit que ses données (E3.2), jamais d'écran muet (E7.4). Effacer les copies gardées sur le téléphone à la déconnexion reste à faire avant toute donnée réelle (D-228).

**Les six changements proposés** au § 7 : les cinq premiers n'ont plus d'objet (double authentification, clés physiques, serveur de bascule, copie non modifiable de 30 jours, scan d'attaque). Le sixième, employer ou non les fonctions d'IA d'OTF, n'est pas une exigence : il se décidera le jour où l'association voudra s'en servir.

**Compte sur les 46 exigences** : 21 abandonnées, 18 gardées dans les listes ci-dessus, 4 gardées comme fonctions du logiciel, 3 sans objet.

---

# Pour mémoire : le tri du 1/1/2027 (D-230)
Proposition remplacée le même jour par D-231. Les lignes marquées « Abandonné » ne sont plus à tenir ni à demander. L'étape 14 n'est pas ouverte, et rien n'a été envoyé à OTF.

Source : les 46 exigences E1.1 à E7.11 et les quatre objectifs de la [fiche principale](../cahier-des-charges-module-collectif.md), § 1, écrites pour un outil que nous aurions hébergé (D-142 : le Cageot entre dans le code d'OTF).

## 2. L'essentiel du tri

| Verdict | Nombre | En clair |
|---|---|---|
| **OTF** | 9 | OTF le fait déjà, d'après son code publié ou ses documents publics |
| **À demander** | 15 | rien trouvé, ou pas assez : la question est au § 5 |
| **Cageot** | 4 | c'est une fonction du logiciel à écrire ; qui l'écrit se décide en 14.3 |
| **Association** | 15 | personne ne le fera à notre place, même une fois dans OTF |
| **Sans objet** | 3 | l'exigence ne valait que pour un outil à part |

Le rang « Cageot » s'ajoute aux trois prévus par la roadmap : ces fonctions ne sont ni un service qu'OTF rend déjà, ni une tâche de l'association.

Les cinq points qui comptent le plus :
1. **L'archive qu'OTF remet à une structure ne contient aucune donnée du Cageot aujourd'hui** (offres, stock, répartition, tournées, caisses). Nous l'avons réglé ainsi dans la preuve de concept, en attendant d'en convenir avec OTF. Tant que ce n'est pas changé, nous ne pouvons ni partir, ni garder notre propre copie.
2. **OTF sauvegarde une fois par jour.** Notre objectif est d'une heure de travail perdue au plus. L'écart est à discuter avec lui.
3. **OTF garde ses sauvegardes 15 jours, et s'engage à ce qu'une donnée supprimée en disparaisse dans ce délai.** La copie non modifiable de 30 jours que nous voulons ne peut donc pas lui être demandée : c'est à l'association de la garder.
4. **OTF annonce qu'il ne fournit pas d'assistance individuelle.** Il faut convenir d'un contact pour les jours de livraison, et l'association garde de toute façon ses deux personnes d'urgence.
5. **Le plan papier, les secours et les exercices de panne restent à l'association.** C'est ce qui permet de charger les camions le jour même, quel que soit l'hébergeur.

## 3. D'où viennent les constats
Une ligne peut mêler plusieurs acteurs : le verdict nomme celui qui en porte l'essentiel, et le texte dit la part des autres.

- **[V]** vu dans le code publié par OTF, version du 30/12/2026, lu le 1/1/2027. Le code montre ce qui est prévu ; il ne prouve pas ce qui tourne sur les serveurs d'OTF.
- **[A]** annoncé par OTF dans ses documents publics, lus le 1/1/2027 : conditions d'utilisation (CGU, version 1.1), conditions de vente (CGV, version 1.1), politique de confidentialité (version 4.1), accord de traitement des données (version 2.1), tous du 14/11/2026 ; pages « Offres », « Questions fréquentes » et « Signaler une faille ». Lecture faite par un outil qui résume les pages : **relire la phrase exacte avant de la citer à OTF ou dans un accord**.
- **[N]** non trouvé dans ces deux sources. Cela ne veut pas dire qu'OTF ne le fait pas : une partie de son code n'est pas publiée.

## 4. Le tri, exigence par exigence

### E1. Ne jamais perdre une donnée
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E1.1 | Sauvegarde chaque nuit, journal continu | **OTF** | *Abandonné (D-231).* Sauvegarde quotidienne gardée 15 jours [A] CGU art. 10 ; faite chaque nuit et envoyée sur un autre serveur [V] `main/main/lib/Backup.l.php`. Les tables du Cageot sont aujourd'hui dans la base commune, donc comprises. Le journal continu : non trouvé [N], voir E6.2 |
| E1.2 | Trois copies, deux supports, une hors du site | **Association** | OTF en porte deux (son serveur et son serveur de sauvegarde) [V]. La troisième est la nôtre : l'archive de la structure, sur le serveur de stockage du bâtiment (D-074, D-079). À demander : la sauvegarde d'OTF est-elle sur un autre site, chez un autre fournisseur ? |
| E1.3 | Une copie non modifiable pendant 30 jours | **Association** | *Abandonné (D-231).* Impossible à demander à OTF, qui s'engage sur 15 jours [A]. À faire sur notre propre copie, par exemple avec les instantanés du serveur de stockage, s'il les permet (non vérifié). Notre copie devra suivre les mêmes règles de suppression des données personnelles (⚖ durée à fixer) |
| E1.4 | Copies chiffrées, clés gardées à part | **À demander** | *Abandonné (D-231).* Chiffrement des sauvegardes : non trouvé [N]. Pour notre copie : à notre charge |
| E1.5 | Test de restauration chaque mois | **OTF** | *Abandonné (D-231).* Le code parle d'une copie de la veille « restaurée chaque nuit » sur un serveur à part [V] `main/Lime.s.php`. C'est mieux que notre exigence, mais ce module n'est pas publié : à confirmer. Reste à nous : réinstaller **notre** archive au moins une fois par trimestre |
| E1.6 | Historique de chaque modification, suppression récupérable 90 jours | **Cageot** | OTF a un journal pour la comptabilité et les ventes, pas un historique général [V] `internal/securing`, `selling`. La preuve de concept a son propre journal. Lequel garder : point A-07 de la [table de correspondance](../cooperation-otf/table-correspondance-otf.md) |
| E1.7 | Extraction de Zandoly et Socleo avant la reprise | **Association** | Étape 10 bis, en cours (D-005, D-205) |

### E2. Continuer à travailler en cas de panne
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E2.1 | Travail sans réseau | **Cageot** | OTF le fait pour sa caisse de marché [V]. La preuve de concept le fait pour la livraison et le relevé du stock ; manquent les réserves, les corrections de caisses et la fin de tournée (D-184). À régler avant toute donnée réelle : effacer les copies du téléphone à la déconnexion (D-228) |
| E2.2 | Plan papier automatique chaque matin | **Cageot** | Pas encore écrit (F24-R05). Le logiciel prépare le document et l'envoie ; **l'association** l'imprime, le range et s'en sert |
| E2.3 | Continuer si OTF tombe | **Sans objet** | Le Cageot sera dans OTF (D-149). Ce qui protège à la place : plan papier (E2.2), secours de la vente (E7.11), archive chez nous (E5.4) |
| E2.4 | Relancer l'outil chez un autre hébergeur | **Association** | *Abandonné (D-231).* Le code est libre, et un guide installe l'archive d'une structure sur une machine neuve [V] `INSTALL.md`. Ce guide prévient qu'il ne convient pas à une mise en service : c'est un moyen de **relire et reprendre nos données**, pas un remplaçant immédiat. Certaines parties d'OTF ne sont pas publiées |
| E2.5 | Pas de coupure en période de tournée, retour en arrière rapide | **À demander** | Interruptions programmées annoncées « avec un préavis raisonnable » [A] CGU art. 4. Créneaux et retour en arrière : non trouvés [N] |

### E3. Sécurité des accès
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E3.1 | Double authentification pour tous | **À demander** | *Abandonné (D-231).* Elle existe dans OTF pour les administrateurs de la plateforme (point A-08) ; pour les comptes des structures : non trouvée [N]. Voir la proposition n° 1 du § 7 |
| E3.2 | Droits par rôle, chaque ferme ne voit que ses données | **OTF** | Données séparées par structure et droits par rôle [A] accord, annexe 3 ; des tests essaient de passer d'une structure à l'autre [V] `AttackBenchSentinel`. La séparation **entre les fermes d'un même groupement** est à écrire avec le Cageot : la preuve de concept a ses rôles et ses tests |
| E3.3 | Un jeton OTF par ferme | **Sans objet** | Plus de lien par l'API (D-218). La règle reste pour les clés de l'assistant IA (F25) |
| E3.4 | Échanges et disques chiffrés, hébergement dans l'Union européenne | **OTF** | *Abandonné (D-231).* Échanges chiffrés, serveurs en France chez OVH, centres certifiés ISO 27001 [A]. Chiffrement des disques : non trouvé [N], à demander. Certaines fonctions d'IA, lancées seulement à la demande, passent par un prestataire hors de l'Union [A] : proposition n° 6 du § 7 |
| E3.5 | Journal des connexions et des actions sensibles, 12 mois, alertes | **À demander** | *Abandonné (D-231).* Connexions journalisées 90 jours, connexions anormales détectées [A] accord, annexe 3 ; alertes envoyées à l'équipe d'OTF [V]. À demander : 12 mois, et ce que l'association peut consulter |
| E3.6 | Mises à jour de sécurité suivies | **OTF** | *Abandonné (D-231).* Veille automatique sur les logiciels et bibliothèques [V] `internal/security` ; recherche de secrets sur chaque contribution [V] ; page et adresse pour signaler une faille [A] |
| E3.7 | Retrait des accès au départ d'une personne | **Association** | L'outil permet de retirer un accès. La liste de contrôle de départ est à écrire, et quelqu'un doit la suivre : OTF, messagerie, banque, clés du bâtiment |

### E4. Surveillance et alertes
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E4.1 | Sonde extérieure chaque minute, alerte à deux personnes | **À demander** | *Abandonné (D-231).* Non trouvée [N]. Nous ne pouvons pas poser la nôtre sans accord : les CGU n'autorisent l'accès automatique que par l'API [A] art. 9 |
| E4.2 | Alerte si une sauvegarde échoue | **OTF** | *Abandonné (D-231).* Alerte si une sauvegarde manque, si le serveur ne répond pas ou si la place manque [V] `Backup.l.php`. Reste à nous : surveiller **notre** copie |
| E4.3 | Tableau d'état vert, orange, rouge | **À demander** | *Abandonné (D-231).* À remplacer par la page d'état d'OTF (E7.6), plutôt qu'un écran à nous |
| E4.4 | Fiche à afficher « Que faire si le logiciel ne répond plus » | **Association** | [Fiche écrite](../fiches/logiciel-ne-repond-plus.html) ; manque le numéro d'astreinte ; à relire à la bascule (étape 16) |

### E5. Ne dépendre d'aucune personne seule
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E5.1 | Comptes au nom de l'association, deux personnes capables d'agir | **Association** | Deux administrateurs de la structure dans OTF, avec chacun son compte. OTF refuse le départ du dernier administrateur [V], mais n'en exige pas deux |
| E5.2 | Accès d'urgence sous scellé | **Association** | *Abandonné (D-231).* À étendre à la **boîte aux lettres électronique** des administrateurs, nécessaire pour télécharger l'archive |
| E5.3 | Guide de reprise pour un non spécialiste | **Association** | À récrire : récupérer l'archive, la relire, prévenir, passer au papier |
| E5.4 | Export complet à tout moment | **Cageot** | OTF remet à l'administrateur une archive complète de sa structure [V], et s'engage sur l'export « à tout moment » et pendant 90 jours après la fermeture [A] CGU art. 11. Il faut y faire entrer les données du Cageot et les images de livraison ; les photos n'en font pas partie aujourd'hui. **L'association** l'essaie chaque trimestre |
| E5.5 | Dépôt public sous PolyForm Shield | **Sans objet** | Le logiciel suivra la licence d'OTF (D-144). La règle « aucune donnée réelle dans un dépôt » reste |

### E6. Mesures renforcées
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E6.1 | Deuxième serveur prêt à prendre le relais | **À demander** | *Abandonné (D-231).* Non trouvé [N] ; OTF s'engage à rétablir « dans les meilleurs délais » [A] CGV art. 6. L'association n'a plus de serveur à louer pour cela |
| E6.2 | Sauvegarde toutes les heures | **À demander** | *Abandonné (D-231).* Une par jour aujourd'hui [A] [V] |
| E6.3 | Clés de sécurité physiques | **À demander** | *Abandonné (D-231).* Non trouvées dans le code publié [N]. Suit la réponse à E3.1 : ne rien acheter avant |
| E6.4 | Quatre contrôles de sécurité avant la mise en service (D-070) | **Association** | *Abandonné (D-231).* 1) Analyses automatiques : reprises par OTF sur chaque contribution [V]. 2) Scan d'attaque : **seulement sur notre copie**, jamais sur les sites d'OTF, qui interdit les robots [A]. 3) Relecture indépendante : sur notre code avant la remise, puis par OTF (14.1). 4) Diagnostic MonAideCyber : inchangé |
| E6.5 | Exercice de panne deux fois par an | **Association** | Inchangé |
| E6.6 | Copie hors ligne chaque mois | **Association** | Inchangé (D-074) ; on y met l'archive d'OTF |
| E6.7 | 4G de secours au bâtiment | **Association** | Inchangé |

### E7. Conduite du service
| N° | Exigence | Verdict | Constat et suite |
|---|---|---|---|
| E7.1 | Prévenir 7 jours avant un changement visible | **À demander** | Préavis « raisonnable » pour une interruption, 60 jours pour le retrait d'une fonction de l'offre, 30 jours pour les conditions [A]. Rien de trouvé pour un écran ou un calcul qui change [N] |
| E7.2 | Pas d'intervention pendant les créneaux de saisie et de livraison | **À demander** | Non trouvé [N]. **L'association** fournit d'abord ses créneaux, reconfirmés (Q-001) |
| E7.3 | Essais avant et après chaque changement | **À demander** | *Abandonné (D-231).* OTF a de nombreux tests automatiques [V]. À demander : que nos scénarios chiffrés en fassent partie, et un essai possible avant une mise en ligne qui touche le Cageot |
| E7.4 | Jamais d'écran muet | **OTF** | Une action qui échoue affiche un message en français [V] `main/main/view/Root.php`. Pas d'heure ni de numéro d'incident. Les écrans du Cageot suivent la même règle |
| E7.5 | Secours prêt pour les offres, la mercuriale et la répartition | **Association** | Le formulaire d'offres de secours existe ; les deux autres sont à écrire |
| E7.6 | Contact d'urgence et page d'état | **À demander** | Pas d'assistance individuelle [A] CGV art. 6 ; page d'état non trouvée [N]. **L'association** garde ses deux personnes d'urgence |
| E7.7 | Certificats et adresses surveillés | **OTF** | *Abandonné (D-231).* Par nature : l'adresse est la sienne. Surveillance non vérifiée. Reste à nous : les noms de domaine de l'association |
| E7.8 | Sortir ses données même pendant une panne | **À demander** | *Abandonné (D-231).* L'archive se demande à l'écran et se prépare la nuit [V] : elle n'aide pas pendant une panne. À demander : un envoi automatique. Une « sauvegarde de la veille » consultable existe chez OTF, hors des offres Essentiel et Gestion [A] |
| E7.9 | Cybersécurité suivie, procédure d'incident | **OTF** | Environnements séparés et données fictives en test [A] [V]. OTF nous prévient d'une violation de données **au plus tard 48 h** après l'avoir apprise, et c'est à l'**association** de prévenir la CNIL [A] accord, art. 10. Notre procédure est donc à écrire |
| E7.10 | Engagements écrits du prestataire | **À demander** | *Abandonné (D-231).* CGU, CGV et accord de traitement couvrent déjà une partie (sauvegarde, export, violation de données, préavis). Ne mettre dans l'accord (14.4) que ce qui manque |
| E7.11 | Secours de la vente | **Association** | Inchangé (D-076). La photo du soir se fera en lecture par l'API d'OTF, ouverte aux offres Gestion et Pilotage [A] |

### Les quatre objectifs chiffrés (§ 1.2)
| Objectif | Ce qu'OTF annonce | Proposition |
|---|---|---|
| 1 h de travail perdue au plus | une sauvegarde par jour, donc jusqu'à une journée | à demander (E6.2) ; en attendant, garder le papier signé des livraisons et du relevé jusqu'au lendemain |
| Retour en 4 h un jour de tournée, 24 h sinon | « dans les meilleurs délais », sans chiffre | à demander comme objectif, pas comme garantie |
| 99,5 % de disponibilité | moyens raisonnables pour un accès 24 h sur 24, sans taux | ne pas en faire une condition ; préférer les créneaux protégés et le contact |
| Charger et livrer le jour même | ne dépend pas d'OTF | reste à l'association : plan papier et exercices |

## 5. Ce qu'il faudrait demander à OTF
**Abandonné (D-231), sauf les demandes 1, 4 et 5.** Liste non envoyée. Elle complète les questions du dossier de relecture (journal, droits, archive, travail sans réseau) et remplace, pour la fiabilité, les questions 8 et 10 du § 2.5 de la fiche principale.

**Avant la bascule** (ces cinq points sont à régler avant de compter sur le Cageot pour livrer) :
1. **Archive** : comment y faire entrer les données du Cageot et les images de livraison ? (E5.4)
2. **Accès** : la double authentification peut-elle s'ouvrir aux comptes des structures, au moins à ceux qui voient tout ? Une clé physique est-elle envisagée ? (E3.1, E6.3)
3. **Sauvegardes** : sont-elles sur un autre site ou chez un autre fournisseur, chiffrées, protégées contre l'effacement ? La restauration de chaque nuit est-elle bien en service ? Les disques sont-ils chiffrés ? (E1.2, E1.4, E1.5, E3.4)
4. **Panne un jour de livraison** : qui prévenir, comment, et sous quel délai de réponse ? (E7.6)
5. **Changements** : peut-on convenir de 7 jours de préavis pour ce qui touche les écrans du Cageot, et de créneaux sans mise en ligne ? Un retour en arrière rapide est-il possible ? (E2.5, E7.1, E7.2)

**Ensuite** :

6. **Perte de travail** : une sauvegarde plus fréquente, ou un journal continu, est-elle prévue ? (E6.2)
7. **Serveur en panne** : qu'est-ce qui prend le relais, et en combien de temps en général ? La sauvegarde de la veille pourrait-elle servir à lire pendant une panne, et avec quelle offre ? (E6.1, E7.8)
8. **Envoi automatique de l'archive** : peut-elle partir seule, chaque semaine, vers un espace de l'association ? (E7.8, E1.2)
9. **État du service** : une page d'état est-elle prévue ? À défaut, nous autorisez-vous une sonde qui ouvre une page publique à intervalle régulier ? (E4.1, E4.3, E7.6)
10. **Journaux** : les connexions peuvent-elles se garder 12 mois, et l'association peut-elle consulter celles de sa structure ? (E3.5)
11. **Essais** : nos scénarios chiffrés peuvent-ils entrer dans vos tests, et pouvons-nous essayer avant une mise en ligne qui touche le Cageot ? (E7.3)

Les réponses diront ce qu'il reste à écrire dans l'accord de la sous-étape 14.4 (E7.10).

## 6. Ce qui restait à l'association
Remplacé par la liste du § 1 (D-231).

**Possible dès maintenant, sans attendre OTF**
- Désigner les deux personnes d'urgence et écrire leur numéro sur la fiche affichée, à la main (E4.4, E7.6).
- Un gestionnaire de mots de passe au nom de l'association, et l'enveloppe scellée (E5.2).
- La liste de contrôle du départ d'une personne (E3.7).
- La procédure « fuite de données » : qui prévient la CNIL et les personnes concernées. Le règlement européen donne 72 h à partir du moment où l'association l'apprend ⚖ (E7.9).
- Le diagnostic MonAideCyber, si l'association y a droit (E6.4).
- Reconfirmer les créneaux de saisie, de répartition et de livraison (Q-001, E7.2).
- Le secours de la vente, utile aussi avec Socleo (E7.11), et la 4G de secours (E6.7).

**À préparer pour la bascule**
- Deux administrateurs dans OTF, chacun avec son compte (E5.1).
- La copie mensuelle : une personne télécharge l'archive, la range sur le serveur de stockage, puis sur le disque débranché (E1.2, E1.3, E6.6). Rythme à resserrer si OTF ne peut pas l'envoyer seul.
- Un essai de réinstallation de l'archive, puis un par trimestre (E1.5, E2.4, E5.4).
- Le classeur du plan papier au bâtiment, la fiche affichée relue et le guide de reprise (E2.2, E4.4, E5.3).
- Les secours des offres, de la mercuriale et de la répartition, écrits et essayés (E7.5).
- L'extraction de Zandoly et de Socleo, déjà en cours (E1.7).

**Ensuite, chaque année** : deux exercices de panne (E6.5), et la vérification du serveur de stockage (D-079).

## 7. Six changements proposés, à trancher en 14.2
Les cinq premiers n'ont plus d'objet (D-231, § 1).
1. **Double authentification obligatoire pour ceux qui voient tout** (administration, coordination, trésorier), proposée aux autres. Aujourd'hui E3.1 et F02-R04 la veulent pour tous. Raison : l'imposer à chaque ferme et au livreur gênerait beaucoup, pour des comptes qui voient peu.
2. **Aucune clé physique achetée** avant la réponse d'OTF (modifie D-074).
3. **Plus de serveur de bascule à notre charge** (E6.1) : le point 6 du § 1.7 ne va plus au bureau.
4. **La copie de 30 jours devient la nôtre**, et non celle de l'hébergeur (E1.3).
5. **Le scan d'attaque (D-070) ne vise que notre copie.**
6. **Fonctions d'IA d'OTF** : décider si l'association les emploie, puisque certaines passent par un prestataire hors de l'Union européenne (E3.4).

Conséquence pour le budget : la part « hébergement » écrite au § 1.5 de la fiche principale ne correspond plus à ce tri. Le budget est à reprendre en 14.4, avec l'offre d'OTF.

## 8. Limites
- Aucun essai sur les serveurs d'OTF, et aucune question posée à son équipe.
- Une partie du code d'OTF n'est pas publiée, dont la copie de la veille.
- Les documents d'OTF peuvent changer : les relire avant l'étape 14.
- Ce tri n'est pas un avis de juriste. Les points ⚖ sont à faire relire.
