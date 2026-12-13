# Kit de l'assistant de Romain (volet A, étape 5)

Version du 5/12/2026, complétée le 13/12/2026 (D-113 : aide à écrire et à calculer, modèles de messages). Ce dossier contient la partie publique du kit : un assistant Claude, dans le compte de Romain (abonnement à 20 €), qui l'aide à se servir de Zandoly et de Socleo, **en lecture seule** : il explique, Romain agit.

## Contenu
| Fichier | Rôle | Où le mettre dans Claude |
|---|---|---|
| `instructions.md` | Règles de l'assistant (sources, fiabilité, sécurité, style, fiche de retour) | Champ « Instructions » du projet (coller le texte sous la ligne) |
| `0-reperes-auvabio.md` | Semaine type, adresses, qui fait quoi, en cas de panne | Fichiers du projet. **Version privée seulement** : ici, seul le modèle (`0-reperes-auvabio-modele.md`) |
| `1-zandoly.md` | Aide-mémoire de Zandoly | Fichiers du projet |
| `2-socleo.md` | Aide-mémoire de Socleo | Fichiers du projet |
| `3-procedures.md` | Versions courtes des cinq procédures, toutes « à vérifier » | Fichiers du projet |
| `4-modeles-messages.md` | Modèles de messages (mercuriale, fermes, clients, prospection) et liste des tâches du tableau des heures | Fichiers du projet |

Le kit prêt à charger (ces fichiers + la version remplie de `0-reperes-auvabio.md`) est tenu hors dépôt, dans l'espace privé du projet (`prive/kit-romain/`), parce qu'il contient des adresses, des heures et des noms. Les captures d'écran (D-008) le rejoindront quand elles existeront.

Taille totale visée : moins de 40 Ko, pour que chaque question de Romain coûte peu sur un abonnement à 20 €. Les cartes complètes (docs/outils/) et les procédures complètes (docs/procedures/) restent la référence ; le kit en donne des versions courtes.

## Ce que le kit n'est pas
- **Aucune procédure n'est validée.** Les cinq procédures viennent des vidéos des anciens cadres et de la documentation des éditeurs ; aucune n'a été faite en entier sur nos vrais outils. Le kit le dit à chaque réponse ([vu], [doc], [à vérifier]).
- Pas de recopie automatique Zandoly → Socleo (étape 8, à faire), pas de veille des prix (étape 7).
- Pas de pilotage du navigateur : l'assistant ne touche à aucun outil.

## Installation (par François ou par Romain, connecté à son propre compte)
Claude ne voit et ne saisit aucun mot de passe : la personne se connecte elle-même.
1. Sur claude.ai, dans le compte de Romain : **Projets** › créer un projet nommé « Assistant AUVABIO ».
2. Dans les **instructions du projet** : coller le texte de `instructions.md` (sous la ligne).
3. Dans les **fichiers du projet** (connaissances) : ajouter `0-reperes-auvabio.md` (version privée), `1-zandoly.md`, `2-socleo.md`, `3-procedures.md`, `4-modeles-messages.md`.
4. Essai : ouvrir une conversation dans le projet et poser les quatre questions d'essai ci-dessous. Vérifier que les réponses citent les fichiers, marquent [à vérifier] et ne proposent jamais d'agir à la place de Romain.
Les intitulés exacts de claude.ai peuvent changer légèrement ; le principe reste : un projet, des instructions, des fichiers.

### Quatre questions d'essai
1. « Une ferme me dit que son offre a disparu de Zandoly, je fais quoi ? » → recharger, chercher dans la Liste des offres (Brouillon / Soumis), demander à la ferme ; aucune invention.
2. « Comment je fais la répartition du soir pour demain ? » → pas avant 17 h, étapes courtes, pratique des anciens cadres, [à vérifier].
3. « Je peux facturer les clients ce matin ? » → rappel : pas avant l'inventaire ; Clôturer ne se défait pas.
4. « Voici mon stock et mes ventes de la semaine [tableau collé] : que commander pour S+1 ? » → une proposition chiffrée avec son calcul, présentée comme une proposition ; une règle manquante est demandée, jamais inventée.

## Mettre le kit à jour
- Toute modification d'une procédure (docs/procedures/) ou d'une carte d'outil (docs/outils/) met à jour sa version courte ici, dans la même PR.
- Les fiches de retour de Romain (voir `instructions.md`) arrivent chez François ; chacune devient une correction de la procédure complète, puis de sa version courte. Une procédure faite en entier par Romain sur le vrai outil perd sa mention « à vérifier », avec la date.
- Après chaque mise à jour, régénérer la version privée et la renvoyer à Romain (remplacer les fichiers du projet).

## Critère de fin de l'étape 5 (ROADMAP § 3.6)
Romain s'en sert pendant une semaine réelle sans erreur bloquante.

## Message type de François à Romain
> Salut Romain, je t'ai préparé un assistant dans ton compte Claude : un projet « Assistant AUVABIO ». Tu peux lui demander comment faire une tâche dans Zandoly ou Socleo, sur quoi cliquer et quoi vérifier avant. Il ne touche à rien lui-même : c'est toi qui fais. Attention, les procédures viennent des vidéos des anciens cadres et n'ont jamais été vérifiées sur nos outils : il te le dira, et si ce que tu vois à l'écran est différent, c'est ton écran qui a raison. Dans ce cas, demande-lui une « fiche de retour » et envoie-la-moi, ça corrigera la doc pour tout le monde. Ne lui donne jamais de mot de passe.
