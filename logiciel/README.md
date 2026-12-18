# Le Cageot : code du logiciel

> **Depuis le 18/12/2026 : code gelé (D-142, D-151).** Le Cageot sera intégré au code source d'Ouvre ta ferme (OTF). Ce dossier n'est pas mis en service et ne reçoit plus de nouveau lot. Il reste le **modèle** de la preuve de concept (règles, écrans, scénarios, tests), qui se code dans une copie du code d'OTF, hors de ce dépôt : [ROADMAP](../docs/ROADMAP.md), étape 13 ; [méthode](../docs/cooperation-otf/methode-preuve-de-concept.md). La suite de ce fichier décrit le code tel qu'il est.

Ce dossier reçoit tout le code du logiciel Le Cageot (volet C, premier chantier décidé en D-033). Découpage en lots : [premier-chantier-lots.md](../docs/cahier-des-charges/premier-chantier-lots.md). Choix technique : D-047.

Titulaire : GAEC Le Champ de l'Aurore (D-038). Licence : PolyForm Shield 1.0.0, voir [LICENSE](LICENSE) ; licence cible GNU AGPL-3.0, pas encore en vigueur (D-028).

Règles : aucune donnée réelle (dépôt public) ; un seul chantier de code à la fois ; lint, typage, tests et build avant chaque PR (AGENTS.md).

## Technique

TypeScript, SvelteKit (adaptateur Node), Node.js 22, base PostgreSQL (accès par Drizzle). Les migrations sont des fichiers SQL dans `migrations/`, appliqués dans l'ordre ; une migration appliquée ne se modifie jamais. L'historique et les réglages refusent toute modification ou suppression, au niveau de la base elle-même. Aucun frais pendant le développement : les contrôles tournent sur GitHub Actions (gratuit pour un dépôt public).

## Commandes

À lancer dans ce dossier :

| Commande           | Rôle                                                |
| ------------------ | --------------------------------------------------- |
| `npm ci`           | installer les dépendances exactes                   |
| `npm run dev`      | lancer en local (http://localhost:5173)             |
| `npm run verifier` | lint, typage, tests puis build, comme les contrôles |
| `npm run format`   | remettre le code en forme                           |

Image de conteneur : `docker build -t le-cageot .` puis `docker run -p 3000:3000 le-cageot`.

Tests sur une vraie base : définir `DATABASE_URL_TEST` (une base PostgreSQL de test, vidée à chaque lancement, jamais une base réelle), puis `npm test`. Sans elle, ces tests sont sautés en local ; les contrôles automatiques les exigent (`EXIGER_BASE=1`). `npm run base:migrer` applique les migrations à la base de `DATABASE_URL`.

Variables de l'installation (saisies par la personne qui installe, jamais au dépôt) : `DATABASE_URL` (adresse de la base) et `CLE_CHIFFREMENT` (32 octets aléatoires en base64, par exemple `openssl rand -base64 32`), qui chiffre les secrets du second facteur. Perdre cette clé oblige chaque personne à relier de nouveau son application d'authentification.

Essais de bout en bout (vrai serveur, vrai navigateur, base jetable) : `npm run build`, puis `DATABASE_URL_E2E=… npm run test:bout`.

En production, définir aussi `ORIGIN` (adresse publique du site, exigée pour accepter les formulaires) et, pour créer le premier compte, `JETON_INSTALLATION` (une phrase secrète choisie par la personne qui installe) : la page `/installation` ne sert qu'une fois, puis disparaît.

Bac à sable (F25-R22) : `DATABASE_URL_BAC_A_SABLE=… npm run bac-a-sable` remet à zéro la base indiquée (son nom doit contenir `bac_a_sable` ou `essai`) et y charge le jeu de base, entièrement fictif (8 fermes, 12 personnes, 6 produits, 7 lots de stock de départ, l'assistant A). Les liens d'activation des personnes fictives et la clé de l'assistant A s'affichent une seule fois, pour la personne qui lance la commande. L'essai F25-T11 (aucun nom fictif n'est un nom réel) se lance avec `LISTE_NOMS_REELS=<fichier hors dépôt, un nom par ligne> npm test`.

Sauvegarde et restauration (format JSON ouvert, chiffré avec la clé de sauvegarde de l'association `CLE_SAUVEGARDE`, distincte de `CLE_CHIFFREMENT` et gardée à part) : `node scripts/sauvegarde.js sauvegarder <fichier>`, puis, dans une base neuve aux mêmes migrations, `node scripts/sauvegarde.js restaurer <fichier>` (refusé si la base n'est pas vide). L'export complet sans secret, pour le bureau, est l'action `export.complet` de l'API.

Point de contrôle : `GET /api/v1/sante` répond `{ "etat": "ok" }`.

Relevé du bâtiment (D-063) : la page `/batiment` s'installe sur le téléphone (« Ajouter à l'écran d'accueil ») et s'ouvre sans réseau. L'ouvrir une fois avec du réseau avant d'entrer en chambre froide (copie du stock attendu). Les relevés restent sur le téléphone jusqu'à la réponse « reçu » du serveur. Le service du navigateur (`src/service-worker/`) ne garde que l'application, jamais une donnée ; il ne fonctionne qu'en HTTPS (ou sur `localhost`).

Calendrier des ventes (D-064) : les dates de vente des semaines à venir s'engendrent seules, au plus une fois par heure, à l'occasion d'une visite du serveur (aucune tâche planifiée à installer). Le nombre de semaines se règle par `calendrier.semaines_avance` (4 par défaut).

Connecteur pour assistant (D-066) : adresse `https://<adresse du Cageot>/mcp`, au standard MCP (révision 2026-07-28 sans état, et les clients de 2025 sans session). Il faut un accès de service créé par le bureau (action `acces_service.creer`) ; la personne responsable colle elle-même sa clé dans la configuration de son assistant, en en-tête `Authorization: Bearer <clé>` : Claude ne la voit jamais. Les outils sont les actions de lecture (niveau 1) que le rôle de l'accès permet, nommées avec « _ » à la place des points (`stock_lots_lister`, `journee_resume`, `recherche_lancer`…). Aucune écriture par ce chemin : une écriture passe par l'API et devient une proposition à confirmer (D-065).

Vigilance sur les assistants (D-067) : un accès de service à la conduite anormale est suspendu tout seul et une alerte apparaît dans l'écran `/alertes` (bureau, administration). Seuils dans le réglage `securite.vigilance` (par exemple `{ "retraits_par_heure": 20, "refus_par_heure": 10, "propositions_refusees_par_jour": 5, "heures_habituelles": { "de": "06:00", "a": "21:00" } }`) ; délai de remontée au suppléant dans `alertes.delai_remontee_heures` (4 par défaut).

Clé physique (D-068) : chacun l'ajoute dans « Mon compte » (`/compte`). Le réglage `securite.cle_physique_roles` (par exemple `["bureau", "administration"]`) la rend obligatoire pour ces rôles dès qu'une clé est enregistrée. Il faut le HTTPS (ou `localhost`) : le navigateur refuse sinon.
