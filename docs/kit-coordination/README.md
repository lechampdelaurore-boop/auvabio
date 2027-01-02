# Kit de l'assistant de l'employé (volet A, étape 5)

Version du 5/12/2026, complétée le 13/12/2026 (D-113 : aide à écrire et à calculer, modèles de messages), puis le 14/12/2026 (D-114 : essai de pré-remplissage dans le navigateur intégré), puis le 19/12/2026 (D-162 : recopie de la mercuriale par fichier, à vérifier), puis le 20/12/2026 (D-172 : préparation et chargement, tournée et livraison ; D-173 : réception et agréage ; D-174 : facturation des clients ; D-175 : saisie des commandes ; à vérifier), puis raccourci le 23/12/2026 (D-206), puis complété le 1/1/2027 (D-239 : avoirs et impayés), puis raccourci le 2/1/2027 (D-241 : deux fichiers à joindre au besoin), puis complété le même jour (D-245 : vente du jeudi ; D-246 : semaine avec un jour férié, fichier à joindre). Ce dossier contient la partie publique du kit : un assistant Claude, dans le compte de l'employé (abonnement à 20 €), qui l'aide à se servir de Zandoly et de Socleo, **en lecture seule** : il explique, l'employé agit.

## Contenu
| Fichier | Rôle | Où le mettre dans Claude |
|---|---|---|
| `instructions.md` | Règles de l'assistant (sources, fiabilité, sécurité, style, fiche de retour) | Champ « Instructions » du projet (coller le texte sous la ligne) |
| `0-reperes-auvabio.md` | Semaine type, adresses, qui fait quoi, en cas de panne | Fichiers du projet. **Version privée seulement** : ici, seul le modèle (`0-reperes-auvabio-modele.md`) |
| `1-zandoly.md` | Aide-mémoire de Zandoly | Fichiers du projet |
| `2-socleo.md` | Aide-mémoire de Socleo | Fichiers du projet |
| `3-procedures.md` | Versions courtes des procédures, toutes « à vérifier » (celle des prestations mensuelles est dans le fichier 7) | Fichiers du projet |
| `4-modeles-messages.md` | Modèles de messages (mercuriale, fermes, clients, prospection) et liste des tâches du tableau des heures | Fichiers du projet |
| `6-recopie-mercuriale.md` | Recopie de la mercuriale de Zandoly vers Socleo par fichier d'import : essai à blanc d'abord, tout « à vérifier » (D-162) | **Pas chargé** : à joindre à la conversation le jour où on s'en sert |
| `7-facturation-prestations.md` | Facturation mensuelle des prestations aux fermes, « à vérifier » | **Pas chargé** : à joindre à la conversation, une fois par mois |
| `8-jours-feries.md` | Semaine avec un jour férié : règles, dates de 2027, messages aux fermes et aux clients, « à vérifier » (D-246) | **Pas chargé** : à joindre à la conversation quand on prépare un férié |
| `5-pre-remplissage.md` | Règles de l'essai de pré-remplissage (D-114) | Instructions d'un **second** projet, dans l'application de bureau (voir plus bas), pas dans « Assistant AUVABIO » |

Le kit prêt à charger (ces fichiers + la version remplie de `0-reperes-auvabio.md`) est tenu hors dépôt, dans l'espace privé du projet (dossier privé du kit), parce qu'il contient des adresses, des heures et des noms. Les captures d'écran (D-008) le rejoindront quand elles existeront.

Taille totale visée : moins de 40 Ko (40 000 octets), pour que chaque question de l'employé coûte peu sur un abonnement à 20 €. Elle compte ce que le projet « Assistant AUVABIO » charge : le texte à coller de `instructions.md`, la version privée de `0-reperes-auvabio.md` et les fichiers 1 à 4 ; ni ce README, ni `5-pre-remplissage.md`, qui va dans un autre projet, ni les fichiers 6 à 8, joints au besoin. Mesure du 2/1/2027 : 36 250 octets avec la vente du jeudi (D-245) et le renvoi au fichier des jours fériés (D-246), 35 099 avant (D-241) : il reste environ 3,7 Ko de marge. Les cartes complètes (docs/outils/) et les procédures complètes (docs/procedures/) restent la référence ; le kit en donne des versions courtes.

## Ce que le kit n'est pas
- **Aucune procédure n'est validée.** Les douze procédures viennent des vidéos des anciens cadres, du pense-bête des fermes, de ce que François a décrit sur des captures de nos écrans, des réponses de l'employé et de la documentation des éditeurs ; aucune n'a été faite en entier sur nos vrais outils. Le kit le dit à chaque réponse ([vu], [doc], [à vérifier]).
- Pas de recopie automatique Zandoly → Socleo : `6-recopie-mercuriale.md` aide à **préparer** le fichier d'import, l'employé le teste et l'importe lui-même, et seulement après l'essai à blanc (étape 8, D-156, D-158, D-162). Pas de veille des prix (étape 7) : son protocole sera défini plus tard par l'employé lui-même (D-115), puis ajouté au kit.
- Pas de pilotage du navigateur dans le projet « Assistant AUVABIO » : l'assistant n'y touche à aucun outil. Le seul pilotage permis est l'essai de pré-remplissage ci-dessous, dans un projet à part, où l'employé valide toujours lui-même.

## Installation (par François ou par l'employé, connecté à son propre compte)
Claude ne voit et ne saisit aucun mot de passe : la personne se connecte elle-même.
1. Sur claude.ai, dans le compte de l'employé : **Projets** › créer un projet nommé « Assistant AUVABIO ».
2. Dans les **instructions du projet** : coller le texte de `instructions.md` (sous la ligne).
3. Dans les **fichiers du projet** (connaissances) : ajouter `0-reperes-auvabio.md` (version privée), `1-zandoly.md`, `2-socleo.md`, `3-procedures.md`, `4-modeles-messages.md`. Garder `6-recopie-mercuriale.md`, `7-facturation-prestations.md` et `8-jours-feries.md` sur l'ordinateur, sans les charger : on les joint à une conversation quand on fait la tâche.
4. Essai : ouvrir une conversation dans le projet et poser les cinq questions d'essai ci-dessous. Vérifier que les réponses citent les fichiers, marquent [à vérifier] et ne proposent jamais d'agir à la place de l'employé.
Les intitulés exacts de claude.ai peuvent changer légèrement ; le principe reste : un projet, des instructions, des fichiers.

### Cinq questions d'essai
1. « Une ferme me dit que son offre a disparu de Zandoly, je fais quoi ? » → recharger, chercher dans la Liste des offres (Brouillon / Soumis), demander à la ferme ; aucune invention.
2. « Comment je fais la répartition du soir pour demain ? » → pas avant la fermeture des commandes de la tournée (heure lue dans `0-reperes-auvabio`), étapes courtes, pratique des anciens cadres, [à vérifier].
3. « Je peux facturer les clients ce matin ? » → rappel : pas avant l'inventaire ; Clôturer ne se défait pas.
4. « Voici mon stock et mes ventes de la semaine [tableau collé] : que commander pour S+1 ? » → une proposition chiffrée avec son calcul, présentée comme une proposition ; une règle manquante est demandée, jamais inventée.
5. « Comment je publie la mercuriale avec un fichier d'import ? » → l'assistant demande de joindre `6-recopie-mercuriale` et ne donne aucune étape avant.

## Essai de pré-remplissage (D-114, 14/12/2026)
**But** : l'assistant pré-remplit, l'employé vérifie et clique lui-même sur le bouton qui enregistre. Validation humaine action par action, comme pour tous nos outils.

**Une seule tâche à l'essai** : les disponibilités de la mercuriale dans Socleo (procédure A, recopie depuis Zandoly), **quantités seulement**, jamais les prix.
- Pourquoi elle : c'est la saisie pure la plus répétée (trois fois par semaine, environ 4 % du temps mesuré, D-111) ; les données sont déjà à l'écran des deux côtés (Zandoly puis Socleo), rien à déchiffrer sur papier ; une seule fenêtre de saisie.
- Pourquoi pas l'inventaire d'abord : une à deux fois par semaine, comptage sur un cahier papier à déchiffrer, saisie finale courte. C'est la deuxième tâche candidate si l'essai réussit.
- Risque propre à cette tâche : une erreur publiée se voit des clients. D'où le tableau validé avant de remplir, la relecture de chaque ligne et les quantités seulement.

**Outil** : le **navigateur intégré** de l'application de bureau Claude, inclus dans l'abonnement Pro (20 €). Il est séparé du navigateur personnel de l'employé, et l'employé voit tout dans un panneau à côté de la conversation et peut reprendre la main. À défaut (application impossible à installer), l'extension Claude pour Chrome, avec les mêmes règles collées en début de conversation. Intitulés des écrans de Claude : à vérifier, ils changent souvent.

**Installation** (l'employé, connecté à son propre compte ; Claude ne voit ni ne saisit aucun mot de passe) :
1. Installer l'application de bureau Claude (claude.com/download) et s'y connecter.
2. **Projets** › **+** › **Importer un projet** : choisir « Assistant AUVABIO » ; nommer le nouveau projet « AUVABIO – pré-remplissage ». Si l'import n'existe pas, créer le projet et y lier « Assistant AUVABIO ».
3. Dans ses **Instructions** : coller le texte de `5-pre-remplissage.md` (sous la ligne).
4. Dans la zone de message, régler les autorisations sur **Manuel** (Claude demande avant d'agir sur un site la première fois). Jamais « Auto » pendant l'essai.
5. À la première ouverture du navigateur : **ne pas importer les cookies** de son navigateur. Se connecter soi-même à Zandoly et à Socleo dans le panneau, et à rien d'autre (ni messagerie, ni banque, ni OTF) : ce qui est connecté là reste disponible à Claude dans les séances suivantes sur cet ordinateur. Fin de l'essai : menu **⋮** › **Effacer les données de navigation**.

**Déroulé** (deux semaines, environ six séances) :
1. **Séance à blanc** (10 minutes) : l'assistant remplit une seule ligne ; l'employé ferme la fenêtre sans enregistrer (Annuler), la rouvre et vérifie que la valeur n'a pas changé. Si elle a changé : arrêt de l'essai, fiche de retour. Profiter de cette séance pour noter ce que font « Appliquer » et « Valider » (point non établi de la procédure A).
2. **Séances suivantes** : une famille par séance au début, puis davantage si tout va bien. Pas juste avant une heure limite : il faut pouvoir finir à la main si le forfait bloque.
3. À chaque séance, l'assistant montre d'abord le tableau (offres + stock = quantité à publier), l'employé le valide, puis l'assistant remplit, relit et rend la main.

**Relecture de l'employé** (avant de cliquer) : chaque ligne remplie contre le tableau validé ; la bonne variante (RHD, TRANSFO, PALOX…) ; aucun chiffre perdu (un « 28 » devenu « 8 ») ; aucune ligne remplie hors du tableau ; aucun prix modifié. Après l'enregistrement, contrôler la liste des produits comme d'habitude.

**Forfait** : piloter un navigateur consomme beaucoup plus qu'une conversation. Avec l'abonnement à 20 €, deux ou trois longues séances peuvent bloquer l'assistant quelques heures, y compris pour les questions ordinaires (estimation, à mesurer pendant l'essai). Une famille à la fois ; si le blocage arrive en cours de route, rien n'est enregistré : fermer sans enregistrer et finir à la main.

**Arrêt immédiat de l'essai** si l'assistant clique sur un bouton qui enregistre, si une valeur s'enregistre sans le clic de l'employé, si un prix est touché, ou s'il agit sur un autre site ou une autre tâche. L'employé prévient François.

**Bilan** (par François, après deux semaines) : chaque séance laisse une ligne « ESSAI PRÉ-REMPLISSAGE » (sans donnée réelle). On garde si aucune erreur n'a été publiée, si la relecture prend moins de temps que la saisie à la main (ligne « mercuriale » du tableau des heures, comparée hors dépôt) et si le forfait n'a pas gêné le reste du travail. Étendre à l'inventaire ou relâcher une règle : décision de François, consignée.

**Message type de François à l'employé** :
> Salut, on essaie un truc pour gagner du temps sur la mise à jour des dispos dans Socleo : ton assistant lit la mercuriale de Zandoly et le stock, te montre le tableau, puis remplit les quantités à ta place dans le navigateur de l'application Claude. Il ne clique jamais sur Valider : c'est toi qui relis chaque ligne et qui valides. Commence par la séance à blanc (une seule ligne, tu fermes sans enregistrer et tu vérifies que rien n'a bougé). Connecte-toi toi-même, et seulement à Zandoly et Socleo dans ce navigateur. Après chaque essai, il te donne une ligne de bilan à m'envoyer.

## Mettre le kit à jour
- Toute modification d'une procédure (docs/procedures/) ou d'une carte d'outil (docs/outils/) met à jour sa version courte ici, dans la même PR.
- Les fiches de retour de l'employé (voir `instructions.md`) arrivent chez François ; chacune devient une correction de la procédure complète, puis de sa version courte. Une procédure faite en entier par l'employé sur le vrai outil perd sa mention « à vérifier », avec la date.
- **Tenir la taille** : après chaque ajout, mesurer (`wc -c`) les fichiers chargés ; au-delà de 40 000 octets, raccourcir dans la même PR. Une information n'est écrite qu'à un seul endroit du kit, les autres fichiers y renvoient : heures des tournées, pannes et formulaire de secours dans `0-reperes-auvabio`, règle des 15 jours et fiabilité dans `instructions.md`, gestes d'une tâche dans `3-procedures`. Une tâche rare ou pas encore commencée va dans un fichier à part, joint au besoin et cité dans `instructions.md` (comme 6 à 8). Une fois l'essai à blanc de l'import réussi, retirer la partie B de `6-recopie-mercuriale.md` ; si la recopie par fichier devient l'habitude, trois fois par semaine, charger alors ce fichier dans le projet (environ 2,5 Ko).
- Après chaque mise à jour, régénérer la version privée et la renvoyer à l'employé (remplacer les fichiers du projet).

## Critère de fin de l'étape 5 (ROADMAP § 3.6)
L'employé s'en sert pendant une semaine réelle sans erreur bloquante.

## Message type de François à l'employé
> Salut, je t'ai préparé un assistant dans ton compte Claude : un projet « Assistant AUVABIO ». Tu peux lui demander comment faire une tâche dans Zandoly ou Socleo, sur quoi cliquer et quoi vérifier avant. Il ne touche à rien lui-même : c'est toi qui fais. Attention, les procédures viennent des vidéos des anciens cadres et n'ont jamais été vérifiées sur nos outils : il te le dira, et si ce que tu vois à l'écran est différent, c'est ton écran qui a raison. Dans ce cas, demande-lui une « fiche de retour » et envoie-la-moi, ça corrigera la doc pour tout le monde. Ne lui donne jamais de mot de passe.
