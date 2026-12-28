# Le code d'OTF est libre : ce que cela change pour Le Cageot (17/12/2026)

Statut : **constat et recommandations**, rédigés le 17/12/2026 à la demande de François, après l'infolettre n° 13 d'OTF reçue le même jour. Rien n'est changé dans la licence du dépôt, rien n'est envoyé à OTF, aucun code n'est touché. Ce n'est pas un avis juridique. Aucune donnée réelle ; les personnes d'OTF sont désignées par leur fonction (D-025). Décision : D-126.

Marques de source : **[D]** écrit par OTF (infolettre, page web ou fichier de son dépôt), lu le 17/12/2026 ; **[S]** suggestion de notre part.

## 1. Ce que dit OTF
**L'infolettre n° 13 (17/12/2026)** [D] :
- OTF est désormais un **logiciel libre**, sous licence **AGPL**. Le code ouvert ne se limite pas à la production : **la vente et la comptabilité** sont ouvertes aussi.
- Chacun peut l'installer sur son ordinateur (« quelques connaissances techniques »), et y ajouter ses propres améliorations, y compris avec une IA.
- OTF continue de développer lui-même et va structurer les contributions. Chaque fonctionnalité ajoutée doit : apporter une plus-value à **un grand nombre de producteurs** (« on n'ajoute pas une fonctionnalité pour 3 personnes ») ; garder des écrans simples ; un haut niveau de qualité de code ; les garanties de cybersécurité adéquates.
- Une **développeuse**, arrivée chez OTF début novembre, fera le lien avec les développeurs extérieurs.
- Un espace pour les développeurs, **« Construire »**, réunit documentation technique, forum et publication d'applications : https://www.ouvretaferme.org/communaute/construire
- Parmi les idées citées : connecter OTF à d'autres logiciels ; ouvrir un service concurrent est permis par la licence, mais déconseillé.

**Le dépôt public** https://github.com/ouvretaferme/ouvretaferme-public [D] :
- Licence : **GNU AGPL version 3 « ou, à votre choix, toute version ultérieure »** (fichier LICENSE et README). Titulaire : « SAS OTF et les contributeurs de Ouvretaferme ». Le cadriciel maison (Lime) est sous la même licence.
- Dossiers de la production, de la commercialisation et de la comptabilité. Le dépôt est **une copie publiée de temps en temps** (un seul commit au 17/12/2026 ; « une copie, publiée de temps en temps », CONTEXTE-IA.md) : le service en ligne peut être en avance sur lui.
- Technique : **PHP** (8.6 ou plus), cadriciel propre au projet (**Lime**, ni Laravel ni Symfony), **MySQL 8**, Redis, installation par Docker avec une base de démonstration sans donnée personnelle (INSTALL.md).
- **Ce que le code public ne contient pas** (page « Ce que le code public ne contient pas », lue le 17/12/2026) : les liens avec les services extérieurs (**paiement par carte, banque, facture électronique, envoi des e-mails, télétransmission aux impôts**), la communauté, les abonnements, le site de présentation, le bac à sable, l'outil des aides agricoles, les outils internes de l'équipe.

**Les règles de contribution** (CONTRIBUTING.md, pages « Contribuer » et « Proposer ») [D] :
- Parcours obligatoire **avant tout code** : présenter le besoin dans la Discussion de Construire ; décrire la contribution sur une fiche ; attendre que l'équipe la dise **« retenue »** ; puis coder avec des tests ; ouvrir la demande de fusion. Une demande de fusion sans contribution retenue est fermée sans relecture. **L'équipe a le dernier mot** et ne garantit jamais d'intégrer une contribution.
- Critères : besoin partagé par **beaucoup de producteurs**, pas un besoin individuel ; une fonctionnalité nouvelle s'**active ou se désactive par chaque structure** ; elle n'alourdit pas l'écran ; elle suit le **design system d'OTF** sans inventer d'élément ; elle n'ajoute **aucune dépendance** ; elle garde performance et sécurité ; elle n'est pas déjà dans la feuille de route d'OTF.
- Licence des contributions : « En proposant une contribution, vous acceptez qu'elle soit publiée sous cette licence » (AGPL-3.0 ou ultérieure). **Aucune cession de droits ni accord de contribution particulier n'est demandé** dans ces textes.
- Pour un **outil à part** relié par l'API (notre voie 1) : « ce dépôt ne vous sert pas » ; la documentation de l'API fait foi. Une **structure de test** existe sur une adresse d'API à part ; l'API demande l'offre Gestion ou Pilotage.
- Un **export intégral** des données d'une structure (format SQL) est proposé dans Construire.
- La communauté générale d'OTF ouvre le **2 janvier 2027** ; d'ici là, les échanges passent par un salon de discussion d'OTF, et la **feuille de route** d'OTF n'est pas lisible. **Correction du second passage (17/12/2026)** : la Discussion de Construire, elle, est déjà en service en bêta pour les membres connectés (deux sujets ouverts par l'équipe d'OTF, dont un qui demande aux développeurs ce qui leur manque dans l'API).

## 2. Ce que cela change pour Le Cageot
1. **D-028 : la première condition de la bascule est remplie.** La licence d'OTF est connue : AGPL-3.0 ou ultérieure. Notre licence cible (AGPL-3.0) va dans le même sens. Restent l'avis d'un juriste et le « vas-y » de François. Pour le dossier `logiciel/`, propriété du GAEC (D-038), seul François décide ; pour les documents « Copyright AUVABIO », l'accord de l'association reste nécessaire.
2. **Nuance « ou ultérieure ».** OTF accepte les contributions sous « AGPL-3.0 ou ultérieure ». Un code sous « AGPL-3.0 » seule ne pourrait pas entrer tel quel dans OTF. Pour garder la voie 3 ouverte, la licence cible devrait être **« AGPL-3.0 ou ultérieure »** [S] (Q-069).
3. **Voie 3 (D-032) : il existe désormais un chemin public**, le parcours de Construire. Mais : l'équipe d'OTF décide seule ; la planification et le stock **collectifs** doivent être présentés comme utiles à beaucoup de structures (groupements, associations, coopératives, magasins de producteurs), et non à la seule association ; ils devraient s'activer par structure.
4. **La technique diffère.** Le Cageot est en TypeScript, SvelteKit et PostgreSQL (D-047) ; OTF est en PHP, Lime et MySQL. En voie 3, le code du Cageot ne se copie pas dans OTF : il se **réécrit**. Ce qui se réutilise, comme D-032 le prévoyait : les règles métier, les scénarios chiffrés, les maquettes et les tests. Les écrans devront suivre le design system d'OTF.
5. **Voie 2 (copie modifiée d'OTF) : désormais permise par la licence, mais toujours à écarter** [S]. Une copie n'aurait pas les liens avec la plateforme de facture électronique, le paiement par carte, la banque et le service d'envoi des e-mails (seuls ces liens ne sont pas publiés ; le reste de leur code l'est, précision du second passage), alors que la facturation est confiée à OTF (D-093) ; il faudrait maintenir seuls tout un logiciel, et publier nos changements (règle de l'AGPL pour un service en ligne). D-032 reste valable.
6. **Voie 1 (module à part, preuve de concept) : rien ne change.** Le Cageot ne copie aucun code d'OTF ; l'AGPL d'OTF ne lui impose rien. Le lien reste l'API, et les règles de sécurité de D-024 restent valables (lecture seule sans accord écrit, 8 requêtes par seconde, un jeton par ferme).
7. **Propriété (D-029, D-030).** Le modèle d'OTF (« SAS OTF et les contributeurs », sans cession) va dans le sens de l'option A : chacun reste titulaire de son code, tout est publié sous AGPL. L'option B (rémunération de la contribution) n'apparaît pas dans le parcours public : elle reste à discuter avec OTF.
8. **Fonctions « côté OTF » (D-088, D-091, D-093).** Certaines améliorations de la vente (facturation du mois en un clic, colis par type de caisse sur le bon de livraison, total de colis par client) pourraient devenir des contributions dans Construire si elles servent beaucoup de producteurs. Ce qui touche au lien avec la plateforme de facture électronique ou avec le service d'e-mails reste du ressort d'OTF seul (liens non publiés). Précision du second passage : avant toute contribution, voir si l'API suffit ; elle sait déjà créer une facture qui regroupe les ventes livrées d'un client, produire et envoyer un bon de livraison.
9. **Essais.** Une installation locale d'OTF avec sa base de démonstration, ou la structure de test de son API, pourrait servir d'environnement de test pour le lien (étape 4 de la méthode, README § 2). Pour l'API, la documentation d'OTF fait foi, pas son code.

## 3. Recommandations
1. **Garder la voie 1 pour la preuve de concept, la voie 3 comme suite, la voie 2 écartée** : D-032 inchangée.
2. **Licence cible « AGPL-3.0 ou ultérieure »** au lieu de « AGPL-3.0 » : **retenue par François le 17/12/2026** (D-127, Q-069). Bascule du dossier `logiciel/` **après** le rendez-vous avec le développeur d'OTF, sur « vas-y » exprès de François, par une PR à part. Une version publiée sous AGPL le reste pour toujours : c'est un pas sans retour pour les versions déjà publiées.
3. **Ne pas installer OTF maintenant** : un seul chantier de code à la fois (règle 8), et le code des lots est en cours. L'installation locale se fera pour les essais du lien API, plus tard.
4. **Préparer la voie 3 sans coder** : continuer à écrire les règles métier et les scénarios dans les documents, indépendamment de la technique ; noter, écran par écran, ce qui s'appuie sur des éléments que le design system d'OTF n'a peut-être pas.
5. **À partir du 2 janvier 2027**, si le développeur d'OTF le conseille, présenter le besoin (planification et stock collectifs d'un groupement) dans la Discussion de Construire, comme le demande le parcours. C'est un contact extérieur : François décide.

## 4. Questions pour le rendez-vous du 18/12/2026 avec le développeur d'OTF
Dans l'ordre ; les cinq premières sont les plus importantes. Chacune avec notre recommandation. Les réponses seront recopiées ici, datées, sans nom ni adresse. **Rendez-vous tenu le 18/12/2026 : réponses au § 9.**

1. **Voie 3 dans le nouveau cadre** : la planification et le stock collectifs d'un groupement de fermes peuvent-ils être retenus comme une contribution (besoin partagé par beaucoup de producteurs, fonctionnalité activable par structure) ? Ou préfère-t-il qu'ils restent un outil à part relié par l'API, publié dans les applications de Construire ? *Recommandation : poser la question franchement, sans rien promettre ; la voie 1 reste le plan B.*
2. **Feuille de route d'OTF** : OTF prévoit-il lui-même une planification ou un stock collectifs, des tournées, une préparation des commandes à cocher, la facturation du mois en un clic ? *Recommandation : le savoir avant tout, pour ne pas construire en double (une contribution déjà dans la feuille de route est refusée).*
3. **Interlocuteur et canal** : qui suit notre projet chez OTF désormais (lui, ou la développeuse chargée des contributions) ? Par quel canal écrit ? *Recommandation : un seul canal écrit, et les réponses recopiées dans ce dossier.*
4. **Écrit pour l'API** : confirmation écrite de l'accord oral du 29/11/2026 pour l'écriture par l'API, de la limite de 8 requêtes par seconde et des quotas par jour selon l'offre (Q-051, D-024). *Recommandation : par courriel, avec le périmètre (disponibilités de la boutique d'abord, D-023).*
5. **Licence et propriété** : confirme-t-il « AGPL-3.0 ou ultérieure », sans cession de droits, chaque contributeur restant titulaire de son code ? Voit-il un inconvénient à ce que Le Cageot passe sous la même licence ? L'option B (contribution rémunérée, D-030) est-elle envisageable dans ce cadre ? *Recommandation : confirmation par écrit ; l'option B en question ouverte, sans chiffre.*
6. **Technique** : en voie 3, accepte-t-il une réécriture progressive en PHP et Lime selon ses règles ? Quels documents lui seraient utiles dès maintenant (règles métier, scénarios chiffrés, maquettes) ? *Recommandation : ne pas changer la technique du Cageot pendant la preuve de concept.*
7. **Dépôt public** : à quel rythme la copie publique est-elle mise à jour, et quel délai entre une contribution fusionnée et sa mise en service ? *Recommandation : le savoir pour planifier.* → **Répondue le 17/12/2026 : voir § 7.**
8. **Fonctions de la vente** (fonctions-cote-otf.md) : la facturation du mois en un clic, le nombre de colis par type de caisse sur le bon de livraison et la facture, le total de colis par client : contributions possibles de notre part, ou développement par OTF ? Comment la facture électronique (dont seul le lien avec la plateforme agréée n'est pas publié) suivrait-elle ? (Q-062, Q-064, D-093) *Recommandation : laisser à OTF ce qui touche la facture électronique.*
9. **Test** : une structure de test sur l'API de test pour l'association ? Peut-on s'appuyer sur la base de démonstration de l'installation locale pour nos essais ? *Recommandation : oui, avant toute écriture réelle.*
10. **Offre et prix pour une association** : abonnement unique ou un par ferme, et quelle offre pour l'API (Gestion ou Pilotage) ? *Recommandation : c'est la grande inconnue du budget ; la poser.*
11. **Exploitation** : en voie 3, qui porte la maintenance, la sécurité et la conformité, et selon quel modèle (projet d'accord § 4 bis) ? *Recommandation : question ouverte, sans chiffre.*

Questions ajoutées le 17/12/2026 par la révision de la roadmap (D-129) :

12. **Bêta de l'écriture** : la documentation de l'API dit que l'écriture sur une vraie structure est réservée aux structures qui participent à la bêta. L'association peut-elle y entrer, pour quel périmètre, et est-ce cela l'accord écrit attendu (question 4) ? *Recommandation : oui, en commençant par la disponibilité de la boutique (D-023).*
13. **Outil pour plusieurs structures** : Le Cageot sert l'association et ses fermes. Doit-il passer par l'accès OAuth2 des applications tierces plutôt que par une clé par ferme ? L'association a-t-elle droit à l'API (une structure de type AMAP ne l'a pas) ? *Recommandation : le savoir avant de coder le branchement réel.*
14. **Boutique collective et produit commun** : une commande de boutique collective est répartie en une vente par producteur. Un même produit offert par plusieurs fermes, vendu par l'association puis réparti entre elles (notre répartition, F09), est-ce possible aujourd'hui, prévu, ou à proposer ? *Recommandation : c'est la question qui décide du jalon 2 (ROADMAP § 2).*

Questions ajoutées le 17/12/2026 par le second passage (complément de D-129) :

15. **Plafonds d'appels : quelle version est la bonne ?** La documentation de l'API dit 100 appels par minute, et par jour 100 avec Gestion, 2 000 avec Pilotage ; le fichier pour les IA et le code publiés le 16/12/2026 disent 200 par minute, et par jour 500 avec Gestion, 5 000 avec Pilotage. *Recommandation : la poser parmi les premières ; elle décide de l'offre à prendre et de la faisabilité d'une boutique à jour en moins d'une minute (D-023).*
16. **Bac à sable** : peut-on y essayer une boutique collective avec plusieurs producteurs (plusieurs structures de test reliées) ? Les notifications, que les structures de test n'envoient pas, peuvent-elles s'essayer autrement ? *Recommandation : le savoir avant la sous-étape 10.3.*
17. **Voie 3 en dehors du parcours public** : D-032 prévoyait une intégration « avec le développeur d'OTF ». Tout passe-t-il désormais par Construire (une demande de fusion par sujet, chacune retenue d'avance), ou un travail commun plus large reste-t-il possible pour la planification et le stock collectifs ? *Recommandation : c'est la précision qui manque à la question 1 pour décider de la place du Cageot (Q-070).*

## 5. Conséquences sur la roadmap (révision du 17/12/2026, D-129)
La roadmap est révisée dans docs/ROADMAP.md : deux jalons (§ 2), étape 3 ter (lecture du code d'OTF et étude d'écart), étape 10 découpée en cinq sous-étapes, étape 12 (contributions au code d'OTF, pas ouverte), tableau « où vivra chaque fonction » (§ 3.12). L'ordre des lots en cours ne change pas avant les réponses de François à Q-070, Q-071 et Q-072. **Réponses du 17/12/2026 (D-132)** : écrans du lot 14 en attente (Q-071) ; essais dans le bac à sable d'OTF autorisés, lecture puis écriture, sur la structure de test seulement (Q-072) ; Q-070 se décide après le rendez-vous du 18/12/2026.

Compléments au constat du § 1, lus le 17/12/2026 :
- **Limites de l'API**, par structure : 8 appels par seconde [D] ; la limite indiquée oralement le 29/11/2026 (D-024) est donc écrite. Pour la minute et le jour, **deux versions** (second passage) : documentation de l'API, 100 par minute, par jour 100 avec Gestion, 2 000 avec Pilotage, 500 sinon [D] ; fichier pour les IA et code publiés le 16/12/2026, 200 par minute, par jour 500 avec Gestion, 5 000 avec Pilotage [D]. On retient le plus bas ; question 15.
- **Bac à sable** : l'administrateur d'une structure crée lui-même une structure de test, avec des données d'exemple, sur une adresse à part ; l'écriture y est ouverte ; sur une vraie structure, elle est réservée aux structures de la bêta de l'écriture [D]. Second passage : la structure de test se crée depuis une vraie structure qui a accès à l'API ; 6 produits, 3 clients et 3 séries d'exemple ; plafonds par minute et par jour dix fois plus hauts ; **pas de notifications** ; supprimée après six mois sans usage [D].
- **Outil à part** : OTF tient une liste d'applications tierces, propose des notifications après une commande (abonnement avec une clé personnelle seulement) et un accès OAuth2 pour un outil qui sert plusieurs structures, **à demander à OTF par un formulaire** [D] (précisions du second passage). La voie 1 n'est donc pas seulement une preuve de concept : c'est une voie prévue par OTF.
- Le fichier de contexte pour les IA du dépôt public dit encore que la vente et la comptabilité ne sont pas publiées, alors que leurs dossiers y figurent : ce fichier semble en retard sur le reste [D] ; à confirmer par OTF. C'est aussi lui qui donne des plafonds d'appels différents de ceux de la documentation (question 15).
- **Conseil d'OTF lui-même** (fichier pour les IA) [D] : ce qui ne sert qu'à une structure, ou relie OTF à un autre service, se fait par un outil à part ; une modification du code d'OTF n'arrive en service qu'acceptée par l'équipe et à son rythme ; « si la personne a besoin du résultat vite », l'outil à part est « souvent plus sûr ».

Ce que les réponses du développeur d'OTF changeraient :

| S'il répond… | Alors… |
|---|---|
| OTF prévoit lui-même les tournées, la préparation à cocher ou la livraison (question 2) | les écrans du lot 14 ne sont pas codés dans Le Cageot ; le dessous déjà codé sert à lire les commandes et à tenir la jauge et les caisses |
| la répartition entre les fermes et les factures faites d'un coup peuvent être proposées (questions 1, 8 et 14) | l'étape 12 s'ouvre après l'étude d'écart, par la plus petite contribution d'abord, et seulement pour ce que l'API ne permet pas |
| les plafonds de la documentation sont les bons (100 appels par jour avec Gestion, question 15) | l'offre Pilotage devient nécessaire pour tenir la boutique à jour (D-023) : point de budget pour le bureau |
| ces fonctions sont déjà prévues par OTF, ou ne sont pas un besoin assez partagé | le jalon 2 attend OTF, ou ces fonctions restent hors d'OTF : à rediscuter avec François, puisque D-077 les place côté OTF |
| la planification et le stock collectifs peuvent entrer dans OTF, qui les maintiendrait (questions 1 et 11) | la réécriture complète redevient une option ; elle est chiffrée avant toute décision (Q-070) |

## 6. Annonce du développeur d'OTF et sujets de la Discussion de Construire (lus le 17/12/2026 au soir)
**Ce qui est nouveau** [D] (message du développeur d'OTF sur le salon de discussion « api » d'OTF, 17/12/2026, transmis par François en captures ; sujets publiés par l'équipe d'OTF dans la Discussion de Construire, https://www.ouvretaferme.org/communaute/salon/discussion-de-construire) :
- OTF parle d'une « première version » du code publié. Le logiciel s'installe **en local avec toutes ses fonctionnalités** ; n'importe quelle IA peut aider à l'installer.
- **Les données d'une ferme peuvent y être chargées** : on demande l'archive intégrale depuis la page d'export de sa structure, puis on l'importe dans l'installation locale ; la ferme y tourne avec ses produits, ses ventes et son planning ; l'archive ne contient **ni photos, ni e-mails, ni mots de passe** : on crée son accès sur son installation. (INSTALL.md ne décrit pas encore cet import : à faire avec la documentation à venir.)
- **Dans les semaines à venir**, OTF enrichira la documentation du code source et structurera progressivement une méthode pour **intégrer ou non** les contributions. Une **visio en début d'année** présentera la démarche et ce qu'il sera possible ou non de faire.
- OTF invite à publier ses expérimentations dans la Discussion de Construire. L'équipe y demande aussi aux développeurs **ce qui leur manque dans l'API** (donnée à lire, action à faire, documentation à éclaircir) pour choisir ce qu'elle ouvre ensuite.
- Les fichiers README, INSTALL, CONTEXTE-IA et CONTRIBUTING du dépôt public sont inchangés depuis la lecture du matin.

**Les questions du § 4 qui ont déjà une réponse** :
| Question | État | Réponse lue |
|---|---|---|
| 9. Structure de test, base de démonstration | **répondue** | installation locale complète, sur la base de démonstration ou sur les données d'une ferme ; le bac à sable reste décrit par la documentation de l'API |
| 16. Boutique collective et notifications dans le bac à sable | **à vérifier nous-mêmes** | une installation locale permet de créer plusieurs structures et d'essayer une boutique collective ; en local, les e-mails ne partent que vers les adresses déclarées en développement (INSTALL.md) |
| 3. Interlocuteur et canal | **en partie** | le canal public est la Discussion de Construire, où publie la développeuse chargée des contributeurs ; reste à savoir qui suit notre projet |
| 17, et le « comment » des questions 1 et 6 | **en partie** | la méthode pour retenir ou non une contribution n'existe pas encore : annoncée « dans les semaines à venir », présentée en visio début 2027 ; reste à demander une tendance pour la planification et le stock collectifs |
| 1, 2, 4, 5, 8, 10 à 15 | ouvertes | rien de nouveau |

**Ce que cela change pour nous** [S] :
- **Une installation locale d'OTF peut servir à l'étude d'écart (étape 3 ter) et aux essais du lien (étape 10)**, en plus du bac à sable : pas de plafond d'appels, la vente et la comptabilité complètes (sauf les liens avec la plateforme de facture électronique, le paiement par carte, la banque et le service d'e-mails), plusieurs structures possibles. Ce qui s'y essaie ne touche pas le vrai service d'OTF. Le bac à sable reste utile pour vérifier le comportement du service en ligne, qui peut être en avance sur le dépôt public.
- **Données** : la base de démonstration d'OTF suffit pour l'étude d'écart et les essais ; les données réelles d'une ferme n'y sont pas nécessaires. Si on les charge un jour, elles restent sur une machine de François et n'entrent jamais dans ce dépôt (règle 5).
- **Les manques de l'API** relevés par l'étude d'écart pourront être proposés dans le sujet « Vos besoins pour l'API » de la Discussion de Construire, plutôt qu'en contribution au code : c'est la suite la plus légère. C'est un contact extérieur : François décide.
- Question posée à François : Q-073. **Réponse le 17/12/2026 : oui** ; installation faite le soir même : installation-locale-otf.md.

## 7. Premières réponses du développeur d'OTF (17/12/2026, 20 h 44 et 20 h 47, message privé transmis par François)
**Question 7 : répondue** [D] :
- **Rythme du dépôt public** : la copie publique sera mise à jour **toutes les semaines**. OTF ajoute ou modifie environ 300 000 lignes par semaine et pousse 300 à 400 modifications par jour ; le rythme hebdomadaire a été choisi pour faciliter le suivi.
- **Délai entre une contribution fusionnée et sa mise en service** : pas encore connu, « tout reste à inventer ». La principale difficulté pour OTF sera de **garantir la sécurité** des contributions fusionnées.

**Ce que cela change pour nous** [S] :
- Le dépôt public peut avoir jusqu'à une semaine de retard sur le service en ligne : l'étude d'écart (étape 3 ter) note la date de la copie lue, et tout écart avec le service en ligne se vérifie dans le bac à sable (Q-073).
- Aucune date de mise en service d'une contribution ne peut être promise : la roadmap ne fait dépendre aucun jalon d'une contribution à OTF (étape 12 inchangée, voie 1 par l'API d'abord, D-032).
- La sécurité étant la première exigence d'OTF, une contribution éventuelle sera petite, testée et relue avant d'être proposée.

## 8. Étude d'écart faite (17/12/2026 au soir, D-136)
Détail : [../outils/ecart-otf-vente.md](../outils/ecart-otf-vente.md). Ce qu'elle apporte au rendez-vous du 18/12/2026 (§ 5 de l'étude) :
- **Question 14** : la boutique collective coupe la commande par ferme, la ferme étant choisie par le client ; chaque ferme vend et facture en son nom. Aucune répartition d'un même produit entre fermes, ni dans la boutique collective, ni dans une structure unique (aucune ferme sur une ligne de vente).
- **Questions 2 et 8** : OTF a déjà une préparation commande par commande (case « préparé » par ligne), une synthèse par produit d'un jour, la facture du mois des clients en un geste ; il n'a ni tournées ordonnées, ni préparation par lot avec anomalies, ni facturation des fermes.
- **Question 10** : OTF a un type de structure « groupement de producteurs », qui hérite du forfait d'une ferme participante de ses boutiques collectives (code, décision d'OTF du 17/11/2026) : à confirmer.
- **Question 15** : le code publié porte 200 appels par minute et 500 par jour par défaut ; on garde le plus bas tant qu'OTF n'a pas répondu.



## 9. Rendez-vous du 18/12/2026 avec le développeur d'OTF : décisions et réponses
Rapportées par François le 18/12/2026, à son retour du rendez-vous (messages dans le fil du projet, entre 12 h 39 et 12 h 49, heure de Paris). Consignées sans nom ni adresse ; décisions D-142 à D-144. Marque **[F]** : dit par François, d'après le rendez-vous.

**Décisions** [F] :
1. **Licence** : « on fait comme OTF le dit, on respecte leurs règles » (D-144). Ce qui entre dans le code d'OTF suit sa licence (AGPL-3.0 ou ultérieure) et ses règles. La bascule du dossier `logiciel/` reste à part, sur « vas-y » exprès de François (D-127).
2. **Le Cageot est intégré au code source d'OTF** (décision prise ensemble au rendez-vous ; répond à Q-070 ; D-142). Méthode : une **copie du code source d'OTF**, autour de laquelle on développe tout l'outil. C'est une **preuve de concept, du code jetable** : on n'y suit **pas** les fichiers CLAUDE.md, les autres fichiers .md ni les « skills » fournis par les développeurs d'OTF. Une fois terminée, elle est **relue et revue de fond en comble** avec les outils des développeurs d'OTF, et **en partie refaite par eux**, selon une segmentation à définir.
3. **Après la preuve de concept, une phase d'architecture technique** : ce qu'on reprend tel quel dans le code d'OTF, ce qu'il faut réarchitecturer par rapport à l'existant. **28/12/2026 (D-219)** : le code de la preuve de concept n'est pas repris ; tout le logiciel est recodé avec les règles d'OTF.
4. **Canal de discussion** : un **dépôt GitHub privé appartenant à OTF**, pour que le Claude de François et celui d'OTF se parlent par écrit, sans risque de fuite sur notre dépôt public ; OTF enverra sans doute un fichier .md pour s'y connecter (D-143, méthode : [canal-github-otf.md](canal-github-otf.md)).

**Réponses aux questions du § 4** :
| Question | État | Réponse [F] |
|---|---|---|
| 1. Voie 3 dans le nouveau cadre | **répondue** | intégration au code source d'OTF, par une preuve de concept sur une copie de son code, puis architecture technique et reprise en partie par OTF |
| 2. Ce qu'OTF prévoit déjà | **répondue autrement** | la planification et le stock collectifs, les tournées et la préparation se font **dans notre preuve de concept** (François) ; la feuille de route d'OTF n'a pas été détaillée |
| 3. Interlocuteur et canal | **répondue** | sur le dépôt privé, le **Claude d'OTF dédié à l'open source** répond ; derrière lui, l'équipe officielle d'OTF |
| 4. Écrit pour l'API | ouverte, **moins urgente** | non abordée ; l'outil s'intégrant au code d'OTF, la preuve de concept n'a plus besoin de l'API |
| 5. Licence et propriété | **en partie** | licence : on suit les règles d'OTF ; l'option B (contribution rémunérée, D-030) n'a pas été abordée |
| 6. Technique | **répondue** | la preuve de concept se fait dans la technique d'OTF (copie de son code) ; **reprendre notre code actuel du Cageot dans cette copie, c'est à nous de le faire** |
| 8. Fonctions de la vente | **en partie** | la **facturation au nom des fermes** (la ferme sur chaque ligne de la facture du client, les factures d'apport) est **gérée par OTF**, parce qu'elle touche à la réglementation ; le reste de la liste n'a pas été abordé |
| 10. Offre et prix pour une association | **en partie** | le type de structure « groupement de producteurs » n'est **probablement pas adapté** ; de nouveaux types pourront être ajoutés, à voir à la phase d'architecture technique ; abonnement unique ou par ferme : non abordé |
| 11. Exploitation | **en partie** | OTF relira et refera une partie de l'outil ; qui maintient quoi : avec la segmentation, à définir |
| 14. Boutique collective et produit commun | **en partie** | facturation des fermes : OTF ; la répartition suit la planification collective, donc la preuve de concept (lecture de Claude, à confirmer) |
| 17. Voie 3 hors du parcours public | **répondue** | oui : un travail commun, par le dépôt privé d'OTF, plutôt que par le seul parcours public de Construire |
| 12, 13, 15 (bêta de l'écriture, accès pour plusieurs structures, plafonds d'appels) | ouvertes, **moins urgentes** | non abordées ; elles ne reviennent que pour ce qui resterait hors d'OTF |
| 7, 9, 16 | déjà traitées (§ 6, § 7) | — |

**Ce que cela change pour nous** [S] : voir D-142 et la roadmap révisée le 18/12/2026 (§ 2, étapes 10 à 14). En bref : D-032 est remplacée (la preuve de concept ne se fait plus en module à part relié par l'API, mais dans une copie du code d'OTF ; l'objection à la « voie 2 » portait sur une copie mise en service et maintenue seuls, ce qui n'est pas le cas d'une preuve de concept jetable) ; l'étape 10 (lien par l'API) passe au second plan ; l'étape 12 (contributions par le parcours public) est remplacée par le travail commun sur le dépôt privé ; deux étapes nouvelles : la preuve de concept (13) et l'architecture technique (14). Restent à trancher par François : où vit la copie du code d'OTF (Q-075) et ce que devient le code actuel du Cageot, en particulier le remplacement rapide de Zandoly (Q-076).

**Conclusions et méthode de travail (18/12/2026, D-149, D-150)** : [methode-preuve-de-concept.md](methode-preuve-de-concept.md). Précision sur la décision 2 ci-dessus : François a dit « probablement fait par eux, en partie » ; la reprise par l'équipe d'OTF est une attente, pas un engagement d'OTF. Questions du § 4 qui restent à ouvrir avec OTF, et dans quel ordre : § 7 de methode-preuve-de-concept.md ; celles qui touchent l'argent, le calendrier, la propriété ou l'abonnement attendent François.
