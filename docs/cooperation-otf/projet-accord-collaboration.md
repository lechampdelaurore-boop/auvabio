# Projet d'accord de collaboration avec OTF (brouillon, pas un avis juridique)

Statut : **projet de travail**, 30/11/2026, à la demande de François : un contrat clair de « qui fait quoi » entre OTF et lui, qui protège son travail et sa propriété intellectuelle. Rien n'est envoyé à OTF. Ce texte est une **trame de discussion**, pas un contrat prêt à signer : les clauses marquées ⚖ demandent un juriste (propriété intellectuelle, contrat). Aucun nom de personne : « le développeur d'OTF », « François ».

**Mise à jour du 18/12/2026 (D-142, D-144, D-149).** Ce projet a été écrit pour un module à part relié par l'API (§ 1, § 1 bis, § 2). Depuis le rendez-vous du 18/12/2026, l'outil est intégré au code source d'OTF : l'objet, le partage « qui fait quoi » et la clause « hors objet : toute modification du code d'OTF » sont **dépassés**. Pour la licence, on suit les règles d'OTF (D-144). Les sujets qui demandent toujours un accord sont : le partage du travail, la propriété et une éventuelle rémunération (D-029, D-030), l'exploitation (qui maintient quoi), l'offre et l'abonnement de l'association, la sortie. Ce projet est **à récrire à la sous-étape 14.4 de la roadmap**, après la preuve de concept, avec un juriste pour tout accord avec OTF ; rien n'est envoyé.

**Mise à jour du 17/12/2026 (D-126, D-127, D-129).** Ce projet date d'avant l'ouverture du code d'OTF ; il est en partie dépassé. Pour une contribution au code d'OTF, ses règles publiques suffisent : même licence (AGPL-3.0 ou ultérieure), chacun reste auteur de son code, pas de cession demandée. Un accord reste utile pour trois sujets : l'écriture réelle par l'API, l'exploitation (qui porte la maintenance, la sécurité et la conformité) et une éventuelle rémunération (option B, D-030). À reprendre après le rendez-vous du 18/12/2026 ; rien n'est envoyé.

## 0. Deux points à régler avant d'écrire à OTF
1. **Qui est la partie ?** **Réglé le 5/12/2026 (D-038)** : le code appartient au GAEC Le Champ de l'Aurore, l'entreprise de François ; il est rangé dans `logiciel/` sous la mention du GAEC. Les documents gardent la mention « Copyright AUVABIO ».
2. **Qui a écrit quoi ?** En droit français, l'auteur d'une œuvre en détient en principe les droits tant qu'il ne les cède pas **par écrit** ; une mention de copyright n'est pas une cession. Une partie du texte et du code est produite avec l'aide d'un assistant IA : le statut de ces contenus est une **question pour le juriste** ⚖. (Non vérifié : nous ne disposons d'aucune convention interne entre François et l'association.)

**Décision D-027 (30/11/2026) :** l'outil n'appartiendra pas à l'association ; son code finira libre, en accès libre, sur le même principe qu'OTF (licence d'OTF connue depuis le 17/12/2026 : AGPL-3.0 ou ultérieure, D-126). Conséquences pour cet accord : la propriété et la licence ci-dessous sont à relire dans cette perspective ; la partie à l'accord est François (ou une autre entité à désigner), pas l'association ; la protection du travail passe alors par la **licence choisie**, les mentions d'auteur, la contrepartie (§ 4) et l'accord avec OTF, et non par un droit exclusif. Licence libre : AGPL-3.0 ou ultérieure (D-127, qui précise D-028) ; bascule du dossier `logiciel/` sur « vas-y » exprès de François, après le rendez-vous du 18/12/2026, sans avis de juriste exigé pour ce seul dossier (complément de D-127) ; les fichiers déjà « Copyright AUVABIO » ne peuvent être relicenciés que par leur titulaire ⚖.

## 1. Parties et objet
- Parties : OTF (l'éditeur) et le GAEC Le Champ de l'Aurore (D-038).
- Objet : un module complémentaire à OTF, relié par son API, pour la planification et le stock collectifs des fermes ; une preuve de concept d'abord, puis, si elle réussit, une suite à définir.
- Hors objet : toute modification du code d'OTF (voies 2 et 3 du cahier des charges, § 2.2, numérotation de D-032 ; depuis le 17/12/2026, une contribution au code d'OTF suit ses règles publiques, voir la mise à jour en tête) ; elle exigerait un autre accord ⚖.

## 1 bis. Voie technique et propriété (décision D-032)
Voie retenue : **preuve de concept en module séparé relié par l'API (voie 1)**, puis, **en accord avec OTF, intégration des fonctions dans OTF (voie 3)** ; la copie modifiée du code d'OTF (voie 2) est écartée.
Conséquences à écrire dans l'accord ⚖ :
- **Voie 1** : le code de François reste au GAEC Le Champ de l'Aurore (D-038) ; le lien avec OTF est le contrat d'échange.
- **Passage en voie 3** : conditionné à un accord écrit d'OTF. Le code destiné à entrer dans OTF doit être listé à l'avance (quel dossier, quelles fonctions) ; pour chaque morceau, dire s'il **reste à François et est concédé sous licence**, devient **commun** (D-029) ou est **cédé** à OTF, et contre quelle contrepartie (§ 4, D-030). Sans cette liste, ce qui est mêlé au code d'OTF devient difficile à reprendre.
- **Maintenance, sécurité, conformité** : en voie 3 portées par OTF (c'est l'avantage), à condition que l'accord le dise (§ 4 bis).
- **Plan B** : si la voie 3 n'aboutit pas, le module séparé continue en voie 1, avec ses données propres (E2.3).
- **Ce qui se réutilise vraiment au passage en voie 3** : les règles métier, les écrans pensés, les cas de test et les données ; pas forcément le code (OTF a sa propre technique). La preuve de concept sépare donc la logique métier de l'interface et convient tôt de formats et de cas de test communs avec OTF (question 17 du README).
- **Licence d'OTF** : sa nature (code ouvert ou non) conditionne la voie 3 : **réglé le 17/12/2026**, AGPL-3.0 ou ultérieure, titulaire « SAS OTF et les contributeurs », contributions publiées sous la même licence sans cession demandée ([code-otf-libre.md](code-otf-libre.md), D-126).

## 2. Qui fait quoi
| OTF | Partie AUVABIO |
|---|---|
| garde sa plateforme, son code, son API | écrit et héberge le module, son code et ses données propres |
| fournit une structure de test (17/12/2026 : en libre-service dans son bac à sable), un accès API, les quotas convenus par écrit | respecte les quotas (8 requêtes par seconde au plus, écrit dans la documentation publique d'OTF lue le 17/12/2026 ; plafonds par minute et par jour à confirmer, D-129), un jeton par ferme, lecture seule tant que l'écriture n'est pas confirmée par écrit |
| prévient des changements d'API (préavis à convenir) | adapte le module, détecte les écarts |
| répond dans un délai convenu | tient le contrat d'échange à jour (modèle dans [modeles/](modeles/)) |
Ce que chacun **ne** fait **pas** : OTF ne reprend pas notre code sans accord écrit ; nous ne copions ni ne republions le code ou la documentation non publique d'OTF.

## 3. Propriété intellectuelle ⚖ (décision D-029)
Principe voulu par François : **chacun son code, et le code fait ensemble appartient aux deux.**
- **Code de François** (le module et ce qu'il écrit seul) : à lui, publié aujourd'hui sous PolyForm Shield 1.0.0 [C], appelée à être remplacée par l'AGPL-3.0 ou ultérieure (D-028, D-127).
- **Code d'OTF** : à « SAS OTF et les contributeurs », sous AGPL-3.0 ou ultérieure (D-126). Nous n'y touchons pas ; une contribution, si François en décide une et si OTF la retient, resterait à son auteur sous la même licence (ROADMAP étape 12, pas ouverte).
- **Code commun** : à définir **par fichier ou par dossier** (par exemple un dossier `commun/`), jamais par une formule vague. Il appartient aux deux, en copropriété.
- **Règle de décision sur le code commun** (à écrire) : accord écrit des deux pour changer la licence, le publier ailleurs, le céder ou en concéder l'exploitation à un tiers ; chacun peut l'utiliser et le modifier sous la licence en vigueur ; en cas de désaccord, délai de réponse, puis conciliation, puis choix du juriste ou du tribunal ; un copropriétaire qui se retire garde ce qu'il a déjà reçu sous licence.
- **Preuve d'auteur** : l'historique du dépôt (commits signés par leur auteur) et un fichier NOTICE avec **une ligne par auteur**, tenu à jour dans la même PR que le code ; une PR d'OTF garde son auteur. Rien n'est changé aujourd'hui dans le NOTICE ni dans la licence.
- **Contributions d'OTF à notre dépôt** : chaque contribution garde son auteur ; il l'indique et accorde par écrit la licence du dépôt.
- **Idées et fonctions** : une idée ne s'approprie pas ; point à poser à OTF (voir § 4).
- **Mentions et marques** : où figure le nom de chacun ; qui peut utiliser « OTF » et « AUVABIO » comme nom commercial.
- **Fichiers déjà « Copyright AUVABIO »** : leur titulaire doit consentir par écrit au passage ; voir D-027 et D-026.
Faisable ? Oui, c'est une construction courante (œuvre de collaboration, licence libre), à condition d'écrire la règle de décision et la définition du code commun ; sans écrit, le blocage mutuel est le risque principal. **Juriste obligatoire avant signature.**

### Option B (à discuter avec OTF, non tranchée) : tout le code en copropriété, contre rémunération
François n'est pas opposé à ce que **tout le code** (le sien, celui d'OTF et le commun) appartienne aux deux, **si son travail est rémunéré à hauteur de sa contribution**. L'option A (D-029) reste la base ; la B est une variante.
Pour la rendre sûre, il faut écrire :
- **Mesure de la contribution** : méthode convenue d'avance (heures déclarées et relues, jalons livrés, ou valeur convenue par lot) ; preuve par l'historique du dépôt et un journal de temps ; une personne chez OTF qui valide chaque période ; dans les trois cas, un barème (tarif horaire ou prix par jalon). Jamais « à l'appréciation d'OTF » seule.
- **Montant ou mode de rémunération** : forfait, tarif au temps, prix par jalon, redevance, ou crédit sur l'abonnement ; fréquence et délai de paiement ; plafond et budget annuel ; qui paie (OTF ou l'association) ; fiscalité et statut de François pour être payé (facture, statut, cotisations) ⚖.
- **Ce qui se passe sans paiement** : retard ou défaut de paiement après mise en demeure : la copropriété ne se transfère **qu'au fur et à mesure des paiements** ; faute de paiement, les parties du code non payées restent à François, qui garde le droit de les publier sous AGPL-3.0 (D-028) et de les utiliser ailleurs ; OTF n'a alors qu'une licence sur ce qui est payé. Arrêt du travail par François en cas d'impayé, sans pénalité.
- **Garde-fous** : un montant maximum avant tout nouveau travail ; revue de la mesure tous les trois mois ; sortie (§ 6) ; copropriété définie par fichiers.
Avantage : un seul régime, plus simple à lire. Inconvénient : OTF devient copropriétaire du code de François, donc décisions à deux sur ce code (licence, cession) ; la rémunération doit être réellement versée. Un juriste est indispensable ⚖. À présenter à OTF comme une option, sans rien promettre.

## 4. Contrepartie : ne pas travailler « pour rien »
Options à examiner avec OTF, avec ou sans argent. Aucune n'est supposée acceptée.
| Option | Principe | À vérifier |
|---|---|---|
| Accès et offre | abonnement offert ou remisé, quotas plus larges, structure de test (17/12/2026 : déjà en libre-service), support prioritaire | ce qu'OTF peut offrir |
| Rémunération du temps | forfait ou tarif pour le développement du module, par OTF ou par l'association | qui paie, budget (hors du dépôt) |
| Redevance | licence payante si OTF intègre ou distribue le module | licence ⚖ |
| Exclusivité de fait | pas d'exclusivité ; OTF s'engage à prévenir avant de développer une fonction équivalente | faisabilité |
| Reconnaissance | crédit nominatif, référence, co-communication | accord d'OTF |
| Droit de reprise | si OTF ne tient pas ses engagements ou change les conditions, le module reste utilisable ailleurs | export, sortie (§ 6) |
Recommandation : **ne pas écrire de grosse partie du module avant d'avoir au moins la contrepartie en principe** ; la preuve de concept reste limitée en temps et en périmètre (par exemple lecture et une écriture pilote sur structure de test).

## 4 bis. Exploitation : maintenance, sécurité, conformité, et modèle économique (question ouverte)
Constat de François (30/11/2026) : écrire le code coûte peu, car il est fait avec une IA ; le **vrai coût est après** : maintenance, cybersécurité, conformité réglementaire. La rémunération et la propriété dépendent donc du **modèle économique**, qui n'est **pas tranché**.
| Volet | Ce que cela recouvre | Qui le porte ? | Qui le finance ? |
|---|---|---|---|
| Maintenance | correctifs, adaptation aux changements de l'API d'OTF (documentation en bêta [D]), évolutions, support aux utilisateurs, astreinte pendant les tournées | à décider | à décider |
| Cybersécurité | gestion des jetons (un par ferme), sauvegardes et reprise (fiche principale § 1), mises à jour de sécurité, journal d'accès, réponse à incident, tests d'intrusion | à décider | à décider |
| Conformité | RGPD (données de fermes et de clients) ; facturation électronique et règles de facturation (Q-010, non tranchées) ; traçabilité des lots ; accessibilité | à décider ; juriste et expert-comptable ⚖ | à décider |
| Hébergement | serveur, sauvegardes, copie locale | à décider | l'ordre de grandeur actuel (quelques dizaines d'euros par mois) est une estimation non confirmée |
Pistes de modèle économique, à présenter sans rien promettre :
1. **Intégration à l'offre payante d'OTF** : le module devient une option de l'abonnement d'OTF, qui en porte l'exploitation ; François est rémunéré pour sa part (options B de la copropriété, § 3, ou redevance).
2. **Module à part, financé par les associations et fermes utilisatrices** (abonnement ou contribution par ferme), François ou une structure dédiée assure la maintenance contre rémunération.
3. **Financement partagé** : OTF finance la partie intégrée, les utilisateurs la partie spécifique.
4. **Aide de l'association** pendant la phase de démonstration, puis un des modèles ci-dessus (décision du bureau après la preuve de concept, D-026).
À trancher avant la mise en service réelle : qui répond en cas de panne ou de faille, qui paie la mise à jour réglementaire annuelle, et que devient le module si personne ne le maintient (sortie, § 6). Aucun chiffre n'est avancé ici.

## 5. Données, confidentialité, responsabilité ⚖
- Données des fermes et des clients : restent à leurs propriétaires ; qui est responsable de quoi quand elles transitent par l'API (RGPD) ; pas de donnée réelle dans le dépôt public.
- Confidentialité : ce qu'OTF nous communique hors documentation publique ; ce qu'il peut citer de nous.
- Responsabilité : pas de garantie de disponibilité entre les parties ; chacun répond de ses propres pannes ; limitation de responsabilité.
- Conditions d'utilisation de l'API : à lire et à rattacher à cet accord.

## 5 bis. Engagements de service : prévenir, tester, secours, contact, sortie (D-034)
Retour d'expérience du 30/11/2026 (anonymisé) : un outil actuel de l'association a changé d'adresse sans prévenir en pleine semaine de saisie, deux rapports sont tombés en panne sans message, un certificat de sécurité était en erreur et aucun contact n'était joignable. Pour ne pas revivre cela, nous proposons à OTF des engagements **réciproques** (chacun pour ce qu'il héberge ou développe), détaillés dans le cahier des charges (docs/cahier-des-charges-module-collectif.md, E7) :
| Engagement | Proposition |
|---|---|
| Préavis | changement de l'API, d'une adresse, d'un quota ou d'un comportement annoncé **au moins 7 jours avant** par écrit ; urgence de sécurité annoncée dès le lancement |
| Calendrier protégé | pas de mise en ligne ni de maintenance planifiée pendant les créneaux de saisie et de livraison (calendrier de l'association communiqué à OTF) |
| Tests | liste de contrôle des fonctions clés passée avant et après chaque changement touchant l'API ; environnement de test avec données fictives ; retour en arrière rapide |
| Contact d'urgence | une personne joignable par téléphone pour chaque partie, y compris les jours de saisie et de tournée ; délai de réponse à convenir (⚖ : sans garantie de disponibilité, voir § 5) |
| Page d'état | chaque partie publie l'état de ce qu'elle héberge ; incident annoncé dans l'heure, explication écrite après la reprise |
| Sortie des données | export complet possible à tout moment, y compris pendant un incident (voir § 6) |
| Sécurité | un jeton par ferme, journal d'accès, signalement mutuel d'une faille ou d'une fuite sans délai, notification RGPD respectée ⚖ |
**1/1/2027 (D-231)** : de ce tableau, il reste à demander le préavis, le calendrier protégé, le contact d'urgence et la sortie des données, avec celles du Cageot. Les autres lignes sont abandonnées.

Ces points sont à discuter avec OTF, sans rien promettre à sa place. Un juriste doit relire ce qui engage une responsabilité (§ 7).

## 6. Durée et sortie
- Durée : preuve de concept d'une durée fixée (par exemple trois mois, à décider), puis revue.
- Sortie à tout moment avec préavis écrit (à fixer) ; chacun garde son code ; l'export complet des données propres est possible (E2.3, F23) ; le module reste utilisable sans OTF dans la limite de ses fonctions ; les licences déjà accordées sur du code publié restent valables.
- Changement des conditions d'OTF (quotas, prix, API) : préavis et droit de sortie sans pénalité.
- Litiges : conciliation d'abord ; droit et tribunal à choisir ⚖.

## 7. Où un juriste est nécessaire
Avant toute signature : le choix de la partie et la propriété du code (§ 0), l'effet de la mention « Copyright AUVABIO » déjà publiée, le statut des contenus produits avec une IA, les licences et cessions (§ 3), la contrepartie et la fiscalité d'une rémunération (§ 4), le RGPD et la responsabilité (§ 5), la clause de sortie et la loi applicable (§ 6). La décision C du 30/11/2026 (« sans juriste pour l'instant ») couvre la discussion préparatoire ; **elle ne couvre pas la signature d'un accord**.

## 8. Étapes proposées
1. François choisit la partie et la mention de propriété (question en cours).
2. François discute la trame avec OTF **oralement ou par écrit, sans engagement** ; chaque point accepté est noté dans la page de décisions (CO-xx).
3. Un juriste relit avant signature.
4. Signature par la partie choisie ; le bureau ensuite, si l'association devient partie (D-026).
5. Seulement alors, le contrat d'échange passe en « décidé » ligne par ligne.
