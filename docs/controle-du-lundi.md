# Contrôle automatique du lundi (D-212)

Demandé par François le 28/12/2026. Une tâche programmée réveille chaque lundi à 6 h 32 (heure de Paris) le fil « Contrôler le Cageot chaque lundi ». Premier passage : lundi 4 janvier 2027. Réglage : Opus 5.6 · Élevé. Les scripts sont dans l'espace privé du projet (`controle-lundi/`) : `installer.sh`, `tests.sh`, `registres.py`.

## 1. Les tests
Sur une copie de test installée dans l'environnement de travail de Claude, à la dernière version de `main`, en données inventées :
- tous les tests du Cageot (`lecageot/`) : 30 classes le 28/12/2026 ;
- les contrôles généraux du code d'OTF (les « sentinelles »).

Les autres tests d'OTF ne sont pas rejoués : chaque pull request de code les passe déjà. Le serveur d'essai et le code gelé de `logiciel/` ne sont pas essayés.

Rouges connus au 28/12/2026, sans lien avec une panne du Cageot :

| Test | Raison |
|---|---|
| `AnchorSentinel`, `PublicDataSentinel` | contrôles prévus pour le dépôt de l'équipe d'OTF, rouges sur sa copie |
| « Contribution » sur GitHub | jusqu'à la PR 86, la machine de GitHub avait PHP 8.3 et le script d'OTF demandait 8.4 ; la panne suivante (`mbstring` absent du PHP du contrôle) est réparée depuis la PR 89 du dépôt privé, le 1/1/2027, et la copie de `main` par l'essai depuis la PR 90. Depuis, seul « réservé à l'équipe » est un refus normal, quand une PR modifie un fichier d'outillage d'OTF |
| `calendrier/Calendrier` (`testPrevenir`) | vu le 1/1/2027 : le test dépend du jour où on le joue ; rouge aussi sans les corrections de la PR 88 |
| « Scorecard » sur GitHub | prévu par OTF pour son dépôt public, il n'arrive pas à lire notre copie privée |

`tournee/Reprise`, rouge le 28/12/2026 pour un défaut du test, est corrigé (dépôt privé, PR 66) : il n'est plus un rouge connu.

Un rouge connu se vérifie à chaque passage (même test, même message) avant d'être dit connu. Un test qui n'a pas tourné est dit « non lancé », jamais « vert ».

## 2. Les registres
Comparés aux deux dépôts : numéros des décisions, pull requests fusionnées citées, fichiers cités qui existent, liste des fichiers d'OTF modifiés, ajouts de la semaine sans donnée réelle ni secret, infographie à jour. Puis lecture de « Où on en est » contre les fusions de la semaine.

## 3. Ce que Claude corrige seul
- **Oui**, en une seule pull request sur ce dépôt : une pull request oubliée, un numéro, une date ou un lien faux, une action déjà faite encore listée quand un registre ou une fusion le prouve. L'infographie se met à jour sans pull request.
- **Non, signalé seulement** : le code, une décision, l'ordre ou l'état d'une étape qui demande un jugement, une question de métier, une donnée réelle trouvée dans le dépôt.
- Un écart de moins de 48 heures, ou du sujet d'un fil en cours, est laissé à ce fil.

## 4. Le message à François
Un seul message court : tests, registres, ce qui l'attend. Il arrive aussi quand tout est vert.

Pour arrêter le contrôle ou changer l'heure, le demander dans le projet.
