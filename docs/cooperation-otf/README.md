# Coordination avec OTF : notre méthode (brouillon à valider)

Statut : **proposition à valider par François**, rédigée le 30/11/2026. Rien n'est décidé ici. Aucun message n'a été envoyé à OTF, aucun dépôt commun n'a été créé. Aucune donnée réelle : ni nom d'adhérent, ni prix, ni jeton. Le développeur d'OTF est désigné par sa fonction, sans nom (dépôt public, D-025).

**Mise à jour du 18/12/2026 (D-142, D-143, D-149).** Au rendez-vous du 18/12/2026, il a été décidé d'intégrer Le Cageot au code source d'OTF. La méthode en 11 étapes ci-dessous a été écrite pour un outil à part relié par l'API : ses étapes 2 à 8 et 10 (droits de l'API, contrat d'échange, structure de test, branchement, écriture pilote, marche en parallèle, veille de l'API) sont **abandonnées depuis le 28/12/2026** (D-218) : rien du Cageot ne passera par l'API. La méthode en vigueur est dans [methode-preuve-de-concept.md](methode-preuve-de-concept.md) (conclusions, cinq phases, règles de la preuve de concept) et dans [canal-github-otf.md](canal-github-otf.md) (échanges avec OTF). Ce qui reste vrai ici : tout par écrit, des décisions numérotées, aucune donnée réelle ni nom au dépôt, et la preuve de concept menée par François sans décision du bureau (§ 1 bis, D-026), le bureau n'étant consulté que pour ce qui engage l'association.

**Mise à jour du 17/12/2026 (D-126, D-129).** Cette méthode date du 30/11/2026, quand OTF était un logiciel fermé. Depuis, son code est libre, la référence de son API est publique et un bac à sable existe. Ce qui change dans la façon de travailler :
- **Lire avant de demander.** Une question à OTF se cherche d'abord dans la documentation de son API, puis dans son code publié. On ne lui pose que ce qu'aucune des deux ne dit (ROADMAP sous-étape 10.1 et étape 3 ter). Si elles se contredisent, la documentation de l'API fait foi (OTF l'écrit lui-même), on retient la valeur la plus prudente et la question est posée.
- **Essayer sans attendre OTF.** La structure de test se crée en libre-service (étape 4 du tableau). La lecture, puis une écriture pilote, s'y essaient sur décision de François (Q-072, D-026).
- **Une troisième façon d'obtenir une fonction** : proposer une contribution par le parcours public « Construire » d'OTF. Pour chaque manque, l'ordre de préférence est : un réglage existant d'OTF, puis Le Cageot par l'API, puis une demande ou une contribution (ROADMAP § 2 et § 3.13). Chaque proposition est un contact extérieur : François la décide et l'envoie lui-même.
- **Aucune copie de code.** Le code d'OTF se lit pour comprendre ; rien n'en est copié ni traduit dans `logiciel/` avant la bascule AGPL (AGENTS.md).
- **Ce qui reste vrai** : tout par écrit, des décisions numérotées, aucune écriture réelle sans écrit d'OTF et « vas-y » de François, aucun nom ni donnée réelle au dépôt.

Les passages marqués « 17/12/2026 » ci-dessous sont corrigés ; le reste est l'état du 30/11/2026.

Marques de source (comme dans le cahier des charges) : **[D]** écrit dans une documentation ; **[C]** constaté ; **[S]** suggestion de notre part ; **[O]** dit oralement ; **non vérifié** = à confirmer.

## 1. D'où vient cette méthode, et pourquoi elle diffère
François a déjà mené un projet commun avec un autre développeur (module d'irrigation) : un dépôt public commun, un moteur de calcul commun, des contrats numérotés, des cas de test des deux côtés, des relectures croisées. Nous en reprenons les principes, pas la forme. Le cas OTF est différent :

| | Cas d'origine (irrigation) | Cas OTF |
|---|---|---|
| Le partenaire | un développeur indépendant, avec son propre logiciel, qui relit nos PR | l'éditeur d'un **logiciel commercial existant** ; nous sommes un **client de son API** [D] ; depuis le 17/12/2026 son code est libre, mais OTF reste l'éditeur et décide seul de ce qui y entre |
| Ce qui est commun | un moteur de calcul, **écrit ensemble** | **rien au départ** : OTF garde sa plateforme ; nous écrivons notre module ; le lien est **un contrat d'échange** (l'API) ; depuis le 17/12/2026, une contribution à son code est possible par son parcours « Construire » (ROADMAP étape 12, inscrite, pas ouverte) |
| Qui relit quoi | chacun relit le code de l'autre | OTF ne relit pas forcément notre code : il **confirme par écrit** ce qui le concerne (droits, quotas, écriture, objets échangés) ; une contribution à son code, elle, doit être retenue par son équipe avant tout code, puis relue [D] |
| Pouvoir de décision | égal | **inégal** : OTF peut changer son API, ses quotas, son prix. Nous devons rester autonomes (E2.3) |
| Licence | les deux auteurs, PolyForm Shield | notre dépôt : PolyForm Shield, Copyright AUVABIO [C]. Code d'OTF : **libre depuis le 17/12/2026, AGPL-3.0 ou ultérieure** [D] ([code-otf-libre.md](code-otf-libre.md), D-126) |
| Support | dépôt public commun | notre dépôt actuel (question A, tranchée le 30/11/2026, § 10). Canal d'OTF pour une contribution : la Discussion de son parcours « Construire », en service en bêta (vue le 17/12/2026) ; pour le reste, le canal convenu avec son développeur (question 1 du § 8) |

Inconnues au 30/11/2026 : si OTF utilise GitHub ; s'il a un agent IA ; s'il relit des demandes de fusion ; s'il tient un journal public des changements de l'API ; s'il veut des contributions. **Levées le 17/12/2026, sauf une** [D] : OTF publie une copie de son code sur GitHub, avec des fichiers de consignes pour les assistants IA ; il accepte des contributions et relit les demandes de fusion, selon les règles de son parcours « Construire » (D-126). Reste ouvert : le préavis des changements de l'API ; sa documentation dit qu'en bêta elle peut changer sans préavis (question 7 du § 8). D'après François, OTF est d'accord et encourage le développement indépendant [O] ; accord oral d'OTF pour l'écriture par l'API le 29/11/2026, **confirmation écrite à obtenir** (D-024, Q-051).

## 1 bis. Phase actuelle : preuve de concept, sans le bureau (décision de François, 30/11/2026)
Pour l'instant, le travail avec OTF est une **preuve de concept** menée par François, **sans décision du bureau**. Le bureau n'est consulté qu'une fois la preuve faite : « une fois que ça marchera, on verra avec le bureau ce qu'on fait ».
- **Qui décide, pendant la preuve** : François seul, pour chaque étape (étapes 1 à 8 ci-dessous), avec OTF pour ce qui est de sa plateforme.
- **Ce que la preuve fait** : lecture, essais sur une structure de test d'OTF, données fictives, une écriture pilote sur la structure de test seulement. Pas de bascule, pas d'abonnement nouveau, pas de donnée réelle d'adhérent dans le dépôt.
- **Ce qui attend le bureau, après la preuve** : bascule (étape 9), plan de sortie (étape 11), choix d'offre et budget, tout engagement durable au nom de l'association (abonnement, accord de propriété), toute écriture sur les vraies structures des fermes.
- **À dire à OTF dès le début** (recommandation) : c'est une preuve de concept menée par François, pas encore un engagement de l'association ; ainsi OTF ne prend pas un accord pour une décision du bureau. À valider par François.
- Ce que la preuve laisse intact : les règles de sécurité (lecture seule sans écrit d'OTF, 8 requêtes par seconde, un jeton par ferme, dépôt public sans donnée réelle).

Accord de collaboration (rôles, propriété, contrepartie, sortie) : voir [projet-accord-collaboration.md](projet-accord-collaboration.md), à régler **avant** l'étape 1 ci-dessous.

## 2. La méthode en 11 étapes
Chaque étape : but, livrable écrit, qui décide, fini quand. « Écrit » = courriel ou commentaire d'OTF recopié dans le dépôt **sans adresse ni nom** (règle de sécurité du projet).

| N° | Étape | But | Livrable écrit | Qui décide | Fini quand |
|---|---|---|---|---|---|
| 1 | Accord de rôles | dire qui fait quoi : OTF = plateforme et API ; association = module, données propres, jetons ; rien partagé en code | page « Accord de rôles » (§ 4 du contrat) + décision CO-01 | François seul pendant la preuve de concept (§ 1 bis) ; le bureau ensuite, pour ce qui engage l'association ; OTF | OTF a répondu « d'accord » par écrit |
| 2 | Confirmation écrite des droits | écriture par l'API, périmètre, quotas par seconde/minute/jour, offre (association ou par ferme), un jeton par ferme | courriel de confirmation consigné dans DECISIONS.md (Q-051, Q-029) | OTF accorde ; François accepte | confirmation reçue avec périmètre et quotas chiffrés ; 17/12/2026 : la limite par seconde et le bac à sable sont écrits dans la documentation publique ; restent à obtenir par écrit la participation à la bêta de l'écriture, la bonne version des plafonds par minute et par jour, et l'accès pour plusieurs structures ([code-otf-libre.md](code-otf-libre.md) § 4, questions 12, 13 et 15) |
| 3 | Contrat d'échange v0.1 | lister, ressource par ressource, ce que nous lisons, ce que nous écrivons, à quelle fréquence, avec quels droits (point de départ : F21 § 4.3) | `contrat-echange.md` avec marques « décidé / à faire / à trancher » et journal des versions | notre côté rédige ; OTF confirme ligne par ligne | chaque ligne « décidée » porte la référence de la confirmation d'OTF |
| 4 | Environnement de test | ne jamais essayer sur une vraie ferme (F21-R17) | structure de test d'OTF, jeu de données **fictives**, procédure de remise à zéro | 30/11/2026 : OTF fournit ; **17/12/2026 : libre-service**, François crée lui-même la structure de test dans le bac à sable d'OTF et y saisit la clé (ROADMAP 10.2, Q-072) | une lecture complète passe sur la structure de test |
| 5 | Cas d'essai des deux côtés | vérifier le contrat sur des exemples chiffrés | scénarios fictifs de l'étape 9.3 + réponses réelles de l'API relevées sur la structure de test ; chaque cas marqué « exécuté » ou « écrit à la main » | nous ; OTF confirme les réponses attendues | tous les cas « à la main » sont soit exécutés, soit signalés dans le rapport |
| 6 | Branchement unique en lecture seule | un seul endroit du code parle à OTF (§ 2.4 du cahier) ; file d'attente à 8 requêtes par seconde au plus ; budget d'appels par jour | code du branchement, derrière un interrupteur (module seul / avec OTF) | François (une PR à la fois) | essais verts sur la structure de test ; budget mesuré sur la semaine fictive, calculé pour le plafond le plus bas publié par OTF (ROADMAP 10.3) |
| 7 | Écriture pilote | une seule écriture au début : la disponibilité de la boutique (D-023) | PR dédiée, preuve de l'accord écrit, aperçu avant envoi, confirmation humaine action par action (D-017) | François, par écrit, pour chaque type d'écriture | écriture réussie sur la structure de test, puis accord écrit de François pour la vraie ; sur une vraie structure, il faut aussi la participation à la bêta de l'écriture d'OTF [D] |
| 8 | Marche en parallèle | comparer module et OTF sur plusieurs semaines réelles, en lecture | rapport d'écarts (nombre de lignes, totaux, écarts expliqués), sans donnée réelle dans le dépôt | François et l'employé de la coordination | écart nul ou expliqué sur 4 semaines (proposition) |
| 9 | Bascule | passer la vente d'un outil à l'autre | plan de bascule (étape 10 bis, tranche T7, F23) | bureau et François (après la preuve de concept) | extraction complète faite et contrôlée, anciens outils arrêtés seulement ensuite |
| 10 | Veille et maintenance | suivre les changements de l'API, les quotas, les prix, l'expiration des clés | contrôle quotidien d'API (F21-R16) ; revue du contrat tous les 3 mois ; alerte 30 jours avant l'expiration d'une clé (F21-R03) ; point annuel sur l'offre | François ; OTF informé | calendrier tenu, journal de versions à jour |
| 11 | Plan de sortie | rester autonomes si OTF change, devient trop cher ou s'arrête | page « Si OTF n'est plus là » : export complet, copie locale (F21-R18), fichiers d'import, délai de retour | bureau | exercice de reprise réussi une fois |

## 3. Ce qui est général, ce qui est à adapter, ce qui est à décider
**(a) Général, à reprendre tel quel**
- Tout par écrit, une décision = un numéro, on cite le numéro au lieu de répéter.
- Contrat court et versionné, avec trois marques : décidé / à faire / à trancher, et un journal des changements.
- Une PR = un sujet, avec l'ordre de fusion dit dans la description.
- Chaque côté contrôle ses propres données ; ce qui n'est pas couvert est **dit** dans les rapports.
- Cas d'essai chiffrés, « exécuté » ou « écrit à la main », tolérance fixée d'avance ; un cas faux se corrige dans le contrat, pas en forçant le code.
- Si deux choix se défendent : un paramètre, pas un compromis bancal.
- Le choix de fond métier revient à l'humain concerné ; l'agent recommande, ne tranche pas.
- Les humains tranchent par écrit et leur mot est le dernier.

**(b) Propre au cas d'origine, à adapter**
| Dans le cas d'origine | Pour OTF |
|---|---|
| dépôt public commun | notre dépôt public pour notre côté ; notre dépôt actuel, choisi par François (question A) |
| relecture croisée du code | confirmation écrite d'OTF sur le contrat (droits, quotas, objets) ; pas de relecture de notre code exigée |
| moteur commun, deux formats de livraison | pas de moteur commun ; un branchement unique de notre côté |
| banc d'essai de trois années | essai sur structure de test, puis marche en parallèle (étape 8) |
| NOTICE avec un auteur par ligne | à voir si OTF contribue un jour du code ; sinon seulement « Copyright AUVABIO » (§ 6) |
| même rythme des deux côtés | le contrat doit supposer qu'OTF **peut changer** : étape 10 et plan de sortie |

**(c) À décider avec OTF** : canal d'échange ; écriture, périmètre et quotas ; offre ; structure de test ; préavis des changements ; licence du code d'OTF ; ce qu'OTF prévoit de développer lui-même ; qui fait quoi en cas de panne. Questions au § 8. **17/12/2026** : la licence est connue et la structure de test est en libre-service ; la liste des questions qui fait foi est celle de [code-otf-libre.md](code-otf-libre.md) § 4.

## 4. Documents de départ
Trois modèles dans [modeles/](modeles/) :
- [README-regles.md](modeles/README-regles.md) : sept règles, à placer en tête de l'espace commun (notre dossier docs/cooperation-otf/).
- [modele-contrat.md](modeles/modele-contrat.md) : plan du contrat d'échange avec les trois marques et le journal de versions.
- [modele-decisions.md](modeles/modele-decisions.md) : page de décisions numérotées `CO-01`, `CO-02`… (CO = coordination OTF), à ne pas mélanger avec nos `D-xxx`.

**Mise à jour du 18/12/2026 (D-142, D-143)** : le Cageot est intégré au code source d'OTF (preuve de concept dans une copie de son code) ; les échanges avec OTF passent par un dépôt GitHub privé d'OTF ([canal-github-otf.md](canal-github-otf.md)) ; ce qui suit sur « notre dépôt actuel » vaut pour nos registres seulement.

Où ils vivent : **décision de François (30/11/2026, question A, précisée le même jour) : tout dans le même dépôt, notre dépôt actuel, pour des échanges les plus fluides et automatisés possible ; aucun second dépôt.** Dossier `docs/cooperation-otf/`. OTF y commente, ouvre des demandes et propose par PR ; un accès en écriture ne lui est donné que sur invitation expresse de François. OTF voit aussi nos registres (déjà publics). Raisons de notre première recommandation, à garder en tête : OTF n'a pas dit utiliser GitHub (question 1 du § 8) ; le dépôt commun devra être public et sous la même règle « aucune donnée réelle ». Ancienne proposition : dossier `docs/cooperation-otf/`, parce que le dépôt est déjà public, relu et sauvegardé ; OTF reçoit les pages par le canal qu'il choisit et répond par écrit ; ses réponses sont recopiées (sans adresse) et datées. Aucun second dépôt n'est créé.

## 5. Règle de fusion et de surveillance
**Fusion.**
1. Toute modification passe par une PR, registres compris (règle 8 du projet). Une PR de cette coordination = un sujet.
2. Le propriétaire (Claude pour François) ne fusionne qu'avec : jobs verts, pas de conflit, à jour, **et un « vas-y » de François pour cette PR** (**autorisation donnée par François le 30/11/2026, question B** : fusion sans « vas-y » par PR, limitée aux PR qui ne touchent que `docs/cooperation-otf/` du dépôt lechampdelaurore-boop/auvabio, jobs verts, sans conflit, sans écriture réelle dans OTF ; une PR qui touche d'autres fichiers, registres compris, garde son « vas-y »).
3. Une ligne du contrat ne passe en **« décidé »** que si elle cite la confirmation écrite d'OTF (date, canal). Sans cela elle reste « à trancher » ou « proposée ». Une PR qui change un « décidé » sans nouvelle référence n'est pas fusionnée.
4. Aucune **écriture réelle** dans OTF tant que la confirmation écrite n'est pas consignée dans DECISIONS.md et que François n'a pas dit « vas-y » pour cette opération précise (règle 5 du projet, D-024).
5. Fusion annoncée à François en une ligne avec le lien. Si une réponse d'OTF attend un choix de François, il en est prévenu **tout de suite** : OTF ne doit pas attendre.

**Surveillance.**
- PR ouverte : vérifier jobs et déploiement toutes les 5 minutes au plus (règle 9).
- Réponse d'OTF attendue par courriel : Claude **ne lit pas** les courriels (règle de sécurité sur les adresses) ; François colle la réponse (sans adresse). Rappel à François si rien après 7 jours.
- Dans notre dépôt, dès qu'OTF y participe : relire toutes les 5 minutes quand une réponse est attendue, toutes les 30 minutes sinon, **y compris les commentaires des PR déjà fusionnées** (notifications non fiables).
- Une fois branché : appel de contrôle quotidien de l'API, alerte en cas d'écart, arrêt propre (F21-R16).
- Quand la limite change (8 par seconde ; par minute et par jour, OTF publie deux versions depuis le 17/12/2026 et la plus basse est retenue, D-129) : réglage dans le contrat, jamais dans le code en dur.

## 6. Risques et parades
| N° | Risque | Parade |
|---|---|---|
| 1 | OTF change son API ou ses quotas (documentation en bêta [D]) | contrôle quotidien (F21-R16), préavis demandé (question 7), contrat versionné, copie locale (F21-R18), plan de sortie |
| 2 | Accord oral jamais confirmé par écrit, ou périmètre plus étroit que prévu | aucune écriture réelle sans écrit ; fichiers d'import contrôlés par un humain en attendant (F21-R15) ; consigner le périmètre exact |
| 3 | Budget d'appels insuffisant (100 par jour avec Gestion [D] ; 17/12/2026 : 500 d'après le code publié par OTF, question 15 de code-otf-libre.md § 4) | regrouper en lots de 500, budget chiffré à l'étape 9.3, question de l'offre Pilotage au bureau avec le chiffre (F21-R09) |
| 4 | Échange sans réponse, ou réponse non vue | un seul canal convenu, rappel à 7 jours, François alerté  ; dans notre dépôt, relecture y compris des PR fusionnées |
| 5 | Une donnée réelle (client, prix, jeton) entre dans le dépôt public en recopiant un échange | relecture avant chaque PR (règle 5) ; exemples fictifs seulement ; réponses d'OTF recopiées sans adresse ni nom |
| 6 | Un cas d'essai « écrit à la main » jamais exécuté se révèle faux | marque « exécuté / écrit à la main » ; exécution sur la structure de test avant toute écriture |
| 7 | Dépendance trop forte à OTF (panne, tarif, arrêt) | exigence E2.3 : le module garde ses données ; export complet ; exercice de reprise (étape 11) |
| 8 | Doublons ou écrasement dans OTF (l'import de produits écrase toutes les valeurs [D]) | clés uniques, table de correspondance (F21-R10, R14), aucun import écrasant sans contrôle humain |
| 9 | Clé personnelle qui expire (un an) ou dont la personne part | alerte 30 jours avant (F21-R03) ; OAuth2 demandé à OTF (question 8 ; 17/12/2026 : il se demande par un formulaire d'OTF [D]) ; clé créée au nom de l'association |
| 10 | Désaccord de fond : notre module recoupe ce qu'OTF prévoit | étude d'écart sur le code publié avant de coder ce qu'OTF a peut-être déjà (ROADMAP étape 3 ter, depuis le 17/12/2026) ; question 9 posée dès la première conversation ; décision numérotée ; la limite « produit concurrent » de la licence est dite franchement (§ 7) |

## 7. Licence et propriété : points à poser (pas un avis juridique)
Situation connue : notre dépôt est public sous PolyForm Shield 1.0.0, Copyright AUVABIO [C] (D-004). Elle autorise l'usage, l'étude et la modification, mais pas la revente ni l'offre d'un service concurrent.
Points à poser à OTF :
1. **Licence du code d'OTF** et droit de le modifier ou de publier des extensions (cahier § 2.5, question 1) : **réglé le 17/12/2026** : AGPL-3.0 ou ultérieure, contributions par le parcours « Construire » d'OTF ([code-otf-libre.md](code-otf-libre.md), D-126) ; c'est ce qui sépare la voie 1 (module à part) des voies 2 et 3 (dans le code d'OTF), numérotation de D-032.
2. **Conditions d'utilisation de l'API** : usage pour une association, un module qui sert plusieurs fermes, stockage d'une copie locale des données.
3. **Propriété du code et des contrats** : notre code appartient au GAEC Le Champ de l'Aurore (D-038, dossier `logiciel/`) ; le contrat d'échange est-il un document commun ou le nôtre ? Si OTF écrit un jour une partie, une ligne par auteur dans un fichier NOTICE (modèle du cas d'origine).
4. **Données** : les données des fermes et des clients restent à leurs propriétaires ; qui est responsable de quoi quand elles passent par l'API (RGPD) ?
5. **Concurrence** : si le module offre sa propre boutique (F07-R02) et se rapproche de ce que fait OTF, la licence Shield interdit à un tiers de revendre notre code comme service concurrent, mais cela n'empêche pas OTF de se sentir concurrencé. À dire dès le début.
**Un juriste est nécessaire** : avant toute modification du code d'OTF ; avant tout accord où OTF reçoit du code ou des droits sur notre travail ; pour les conditions d'utilisation de l'API et le traitement des données personnelles (RGPD) ; avant de changer la licence. **Mise à jour du 17/12/2026** (D-127 et son complément) : pas d'avis de juriste exigé pour passer le seul dossier `logiciel/` sous AGPL ; une contribution au code d'OTF suit ses règles publiques (même licence, pas de cession demandée) ; le juriste reste prévu pour les documents de l'association et pour tout accord avec OTF. Pendant la preuve de concept, François décide seul (§ 1 bis) ; après, le bureau doit voir et valider tout engagement au nom de l'association.

## 8. Questions pour la première conversation avec le développeur d'OTF
À poser une par une, dans cet ordre ; chacune avec notre recommandation. Les questions techniques détaillées restent dans cahier § 2.5, Q-029 et Q-051 ; ici, l'ordre de la conversation.
1. **Canal** : quel moyen d'échange par écrit (courriel, dépôt, messagerie) et quel délai de réponse ? *Recommandation : courriel à une adresse unique pour le projet, réponses recopiées dans notre dépôt.*
2. **Écrit** : peut-il confirmer par écrit l'accord du 29/11/2026 pour l'écriture, avec périmètre (disponibilités de la boutique, prix, ventes, tiers, mouvements de stock) ? *Recommandation : commencer par les disponibilités de la boutique (D-023).* (Q-051)
3. **Quotas** : 8 requêtes par seconde confirmées ? combien par minute et par jour selon l'offre ? *Recommandation : demander le chiffre par jour de l'offre Gestion avant tout calcul.*
4. **Offre** : abonnement unique pour l'association ou un par ferme ? un jeton par ferme toujours exigé ? *Recommandation : une structure pour l'association, une par ferme qui le souhaite.*
5. **Test** : existe-t-il une structure de démonstration ? *Recommandation : l'exiger avant toute écriture.*
6. **Licence du code** : droit de modifier, d'héberger, de publier des extensions ? *Réponse publique du 17/12/2026 : AGPL-3.0 ou ultérieure ; questions qui en découlent dans [code-otf-libre.md](code-otf-libre.md) § 4 (D-126).*
7. **Changements** : préavis, journal des versions, interlocuteur en cas de panne ? *Recommandation : demander un préavis écrit et une adresse de signalement.*
8. **OAuth2** : accès d'application pour plusieurs structures possible ? *Recommandation : oui si possible, pour ne plus dépendre d'une clé personnelle.*
9. **Feuille de route d'OTF** : prévoit-il de développer lui-même une planification ou un stock collectifs ? *Recommandation : poser la question franchement pour ne pas construire en double.*
10. **Données** : export complet, sauvegardes, traitement des données personnelles, qui est responsable de quoi. *Recommandation : demander les conditions écrites, puis les montrer à un juriste.*
11. **Mode de travail** : veut-il relire nos pages de contrat, ou seulement confirmer ce qui le concerne ? *Recommandation : confirmation par écrit ligne par ligne, relecture libre s'il le souhaite.*
12. **Exploitation** : qui porte et finance la maintenance, la sécurité et la conformité (RGPD, facturation électronique), et quel modèle économique envisage-t-il (intégration à son offre, redevance, autre) ? *Recommandation : poser la question ouverte, sans proposer de chiffre.* (projet d'accord § 4 bis)
13. **Voie technique** : accepte-t-il, après la preuve de concept en module séparé relié par l'API, d'intégrer la planification et le stock collectifs dans OTF ? À quelles conditions (propriété, contrepartie, maintenance, calendrier) ? *Recommandation : poser la question dès la première conversation, sans rien promettre ; la voie 3 reste une évolution possible, la voie 1 le plan B.* (D-032)
14. **Quotas pour la preuve de concept** : l'offre Gestion (100 appels par jour [D]) ou Pilotage (1 000 par jour [D]) suffit-elle pour une dizaine de fermes qui saisissent leurs offres trois fois par semaine ? *Recommandation : demander le chiffre exact par offre et par jour avant de coder, et chiffrer le besoin sur la semaine fictive (étape 9.3).*
15. **Écriture avant la preuve de concept** : la confirmation écrite de l'écriture par l'API (stocks, offres, disponibilités) peut-elle arriver **avant** le début de la preuve ? *Recommandation : oui, sinon la preuve reste en lecture seule et ne remplace pas encore Zandoly (accord oral du 29/11/2026 seulement, D-024).*
16. **Ce que l'API expose** : quelles données (stock commun, offres, planification) sont lisibles et écrivables ? *Recommandation : relire la documentation de l'API avec lui ; ce qu'elle n'expose pas, le module le garde chez lui.*
17. **Préparer la voie 3** : sont-ils d'accord pour convenir tôt de formats d'échange et de cas de test communs, avec la logique métier séparée de l'interface ? *Recommandation : oui ; le code de la preuve de concept ne sera pas forcément repris tel quel dans OTF, mais les règles métier, les écrans pensés, les cas de test et les données se réutilisent (D-032).*
18. **Annonce** : peut-on le nommer dans nos documents publics ? *Recommandation : non tant qu'il ne l'a pas dit ; pas de nom de personne dans le dépôt.*
19. **Répartition côté OTF** (D-077) : la répartition des commandes entre les fermes, les commandes des clients et les bons de commande seront dans la partie d'OTF, jamais dans Le Cageot. Est-il d'accord pour les porter, avec les règles écrites et équitables de l'association (F09, AMB-02) ? Pour répartir, OTF devra lire dans Le Cageot les offres, la planification par lots et le stock, et renvoyer les attributions et sorties de stock validées. *Recommandation : convenir tôt de ce contrat d'échange (F21 § 4.3) et de cas de test communs.*

**Mise à jour du 17/12/2026 : ce que les sources publiques d'OTF répondent déjà** (documentation de l'API, parcours « Construire » et code publié ; D-126, D-129). Question 3 : 8 par seconde est écrit ; par minute et par jour, OTF publie deux versions (100 ou 200 par minute ; par jour 100 ou 500 avec Gestion, 2 000 ou 5 000 avec Pilotage) et la plus basse est retenue. Question 5 : oui, un bac à sable en libre-service. Question 6 : réglée. Question 8 : oui, sur demande par un formulaire d'OTF. Question 14 : le chiffre de 1 000 par jour avec Pilotage est dépassé ; voir la question 3. Question 16 : la référence de l'API est publique, route par route. Les autres questions restent à poser. **La liste qui fait foi pour le rendez-vous du 18/12/2026 est celle de [code-otf-libre.md](code-otf-libre.md) § 4 (17 questions).**

Code d'OTF devenu libre (17/12/2026) : constat, conséquences et questions du rendez-vous du 18/12/2026 dans [code-otf-libre.md](code-otf-libre.md) (D-126).

Pour le lot 14 (logistique et préparation), questions plus précises, préparées le 11/12/2026 et non envoyées : [questions-lot-14.md](questions-lot-14.md) (D-105).

## 9. Mise en regard de la première version (PR 12, Q-052)
La proposition de première version (PR 12, en attente de décision, Q-052) recommande le **chemin A** : un module à côté de Socleo, **sans OTF**. Si François la retient, la coordination avec OTF **n'est plus sur le chemin de la première version** ; elle le redevient au chemin B (vente dans OTF). Ce que la méthode ci-dessus recommande dans les deux cas :
- Les étapes 1 et 2 (accord de rôles, confirmation écrite) se lancent **maintenant**, car elles ne coûtent rien, prennent du temps et ne dépendent pas du chemin ; ce sont les actions déjà en attente de François (ETAT_DU_PROJET).
- Les étapes 3 à 9 ne démarrent que si le chemin B est choisi ; l'étape 3 peut se préparer sur papier.
- Le « branchement unique » du cahier (§ 2.4) garde le travail utile dans les deux chemins.
Cette page ne tranche pas Q-052.

**Mise à jour du 17/12/2026.** Q-052 a été tranchée le 4/12/2026 (D-033 : chemin A, un « nouveau Zandoly » indépendant). Depuis D-129, la suite se lit en deux jalons (ROADMAP § 2) : le jalon 1 (remplacer Zandoly) ne dépend pas d'OTF ; les étapes 3 à 9 de cette méthode servent le jalon 2 (la vente passe de Socleo à OTF). Les étapes 4 à 7 peuvent commencer sur la structure de test sans attendre OTF (ROADMAP 10.2 à 10.4, Q-071 et Q-072).

## 10. Questions pour François (une à la fois)
- A. **Tranchée le 30/11/2026 : tout dans notre dépôt actuel** (pas de second dépôt). **Remplacée le 18/12/2026 pour les échanges avec OTF (D-143)** : canal sur un dépôt GitHub privé d'OTF, méthode dans [canal-github-otf.md](canal-github-otf.md) ; nos registres restent dans notre dépôt.
- B. **Tranchée le 30/11/2026 : autorisation pour le dossier `docs/cooperation-otf/`** (voir § 5).
- C. **Tranchée le 30/11/2026 : points du § 7 acceptés comme base, sans juriste pour l'instant.** Le juriste n'est consulté que si OTF propose un accord qui engage l'association ; le bureau valide tout engagement (§ 7).
