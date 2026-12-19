# Installation locale d'OTF (base de démonstration)

Statut : **faite le 17/12/2026 au soir**, sur décision de François (Q-073, complément de D-126). Aucune donnée réelle : seule la base de démonstration publiée par OTF est chargée, jamais l'export d'une vraie ferme. Aucune ligne du code d'OTF n'entre dans `logiciel/` (AGENTS.md).

## 1. Ce qui est installé, et où
- **Où** : dans l'environnement de travail de Claude (une machine dans le nuage, Linux), **pas sur l'ordinateur de François**. Cet environnement est temporaire : l'installation disparaît quand il est recréé et se refait en suivant le § 4.
- **Quoi** : la copie publique d'OTF du 16/12/2026 (dernier dépôt lu : commit `152b3aa`), sa base de démonstration (`docker/mysql/init/ouvretaferme.sql.gz`, « sans donnée personnelle » d'après OTF), mise au niveau du code, et le décor des tests d'OTF.
- **Comment** : **sans Docker**. La voie Docker du guide d'OTF (INSTALL.md) n'a pas pu servir : le réseau de l'environnement refuse les serveurs qui distribuent les images et les paquets Debian. On a suivi la voie « sans Docker » du même guide : MySQL 8.0, Redis et nginx d'Ubuntu, PHP 8.6.1 compilé depuis ses sources, avec les extensions demandées (dont redis, yaml et imagick aux versions épinglées par OTF).
- **Ce qui marche** (vérifié le 17/12/2026) : la mise au niveau du code dit « REUSSI » ; la page de connexion d'OTF s'affiche ; l'API répond (refus attendu d'une requête vide). Aucune erreur dans les journaux de PHP.
- **Écrans après connexion** : vus le 17/12/2026 au soir pour l'étude d'écart (D-136), sur une installation refaite dans un autre environnement de travail de Claude, d'après le § 4, avec la même copie (`152b3aa`). **Connexion sans aucun mot de passe** : un petit script local, hors de tout dépôt et effacé après usage, ouvre un lien de connexion à usage unique (le mécanisme du « mot de passe oublié » d'OTF, valable dix minutes) pour l'administrateur de la démonstration et l'écrit dans un fichier privé ; le navigateur automatique l'ouvre et garde la session dans un fichier privé. Ni le lien ni la session ne sont affichés ; `main/localLogin`, qui affiche un mot de passe, n'est jamais lancé. Le mot de passe de l'archive, publié dans le code d'OTF, n'est pas lu.
- **Pas installé** : la cartographie (il faut une clé Mapbox), l'envoi d'e-mails (aucun serveur déclaré : chaque e-mail est enregistré en erreur, rien ne part), le rendu des PDF par Chrome.

## 2. Place occupée, mesurée sur l'installation du 17/12/2026
| Partie | Place sur le disque |
|---|---|
| Code d'OTF (copie publique, sans l'historique) | 273 Mo |
| Historique Git (une seule version téléchargée) | 83 Mo |
| Base de démonstration chargée dans MySQL (22 bases : celle du site et une par structure de démonstration) | 678 Mo |
| Fichiers propres à MySQL (journaux, tables système) | 262 Mo |
| PHP 8.6 compilé | 308 Mo (135 Mo une fois allégé) |
| Programmes MySQL, Redis, nginx | 181 Mo |
| **Total** | **environ 1,8 Go** |

- L'archive de la base pèse 8,4 Mo compressée, 83 Mo une fois décompressée ; MySQL en occupe 678 Mo sur le disque (index et place réservée).
- Les sources de PHP et les outils de compilation (environ 0,8 Go de plus) ne servent qu'à l'installation et peuvent être effacés ensuite.
- **Mémoire vive en marche** : environ 760 Mo (MySQL 590 Mo, PHP 140 Mo, nginx 24 Mo, Redis 7 Mo).
- **Chargement de la base** : environ une minute.
- **Non mesuré** : la voie Docker du guide d'OTF, celle qu'on prendrait sur un ordinateur ordinaire. Ses images (dont Chrome, pour les PDF) ajoutent de la place qu'on n'a pas pu mesurer ici.

## 3. À quoi elle sert
- **Étude d'écart** (étape 3 ter) : lire OTF en marche, à côté de son code, sans plafond d'appels et sans toucher au service d'OTF.
- **Essais du lien** (sous-étapes 10.3 et 10.4) : lecture puis écriture sur cette installation, avec les mêmes règles qu'ailleurs (aperçu et confirmation humaine avant toute écriture).
- **Le bac à sable d'OTF garde son rôle** : vérifier le service en ligne, qui peut avoir jusqu'à une semaine d'avance sur la copie publique (code-otf-libre.md § 7).

## 4. La refaire
1. Récupérer la copie publique d'OTF hors de ce dépôt (par exemple `/opt/otf-local/otf`).
2. Installer MySQL 8.0, Redis et nginx ; compiler PHP 8.6 avec les extensions de la liste d'INSTALL.md, puis redis, yaml et imagick aux versions du `docker/php-fpm/Dockerfile` d'OTF.
3. Suivre l'étape 4 d'INSTALL.md (« Sans Docker ») : configuration locale, chargement de l'archive dans une base vide, puis les commandes `main/secret`, `data/upgrade` et `structure/fixture`. Le compte de connexion se tire par `main/localLogin` ; son mot de passe ne se recopie ni dans ce dépôt ni dans un message.
4. Faire pointer les noms `*.dev-ouvretaferme.org` vers la machine (INSTALL.md, étape 5).
5. Mesurer à nouveau la place et la noter ici avec la date de la copie lue.
6. Pour voir les écrans : se connecter par un lien à usage unique, comme au § 1, jamais par `main/localLogin`.

Notes de la seconde installation (17/12/2026 au soir) : sur Ubuntu 24.04, le MySQL 8.0 d'Ubuntu demande un compte root joignable sans mot de passe en local (comme la configuration d'exemple d'OTF) ; PHP 8.6.1 se compile depuis l'étiquette `php-8.6.1` du dépôt de PHP sur GitHub, les extensions redis, yaml et imagick depuis leurs dépôts GitHub aux versions du `Dockerfile` d'OTF ; le dossier d'OTF doit appartenir à l'utilisateur du serveur web (PHP y écrit un fichier de configuration du JavaScript, et Git doit pouvoir lire le dépôt). Compilation et chargement : environ un quart d'heure en tout.

Notes de la troisième installation (19/12/2026, même version `152b3aa`, D-157) : même voie sans Docker ; le MySQL 8.0 d'Ubuntu ouvre le compte root par le seul socket local, alors que PHP s'y connecte par TCP : il faut lui donner un mot de passe vide pour la connexion locale, sinon `data/upgrade` échoue sur « Access denied ». Le gestionnaire de PHP (php-fpm) demande ses réglages de processus (`pm`), absents du `www.conf` d'OTF. Connexion aux écrans par lien à usage unique, comme au § 1 ; lien et session gardés hors de tout dépôt et effacés après usage. Compilation, chargement et réglages : environ vingt minutes.
