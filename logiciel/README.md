# Le Cageot : code du logiciel

Ce dossier reçoit tout le code du logiciel Le Cageot (volet C, premier chantier décidé en D-033). Découpage en lots : [premier-chantier-lots.md](../docs/cahier-des-charges/premier-chantier-lots.md). Choix technique : D-047.

Titulaire : GAEC Le Champ de l'Aurore (D-038). Licence : PolyForm Shield 1.0.0, voir [LICENSE](LICENSE) ; licence cible GNU AGPL-3.0, pas encore en vigueur (D-028).

Règles : aucune donnée réelle (dépôt public) ; un seul chantier de code à la fois ; lint, typage, tests et build avant chaque PR (AGENTS.md).

## Technique

TypeScript, SvelteKit (adaptateur Node), Node.js 22. Base PostgreSQL à partir du lot 0.2. Aucun frais pendant le développement : les contrôles tournent sur GitHub Actions (gratuit pour un dépôt public).

## Commandes

À lancer dans ce dossier :

| Commande           | Rôle                                                |
| ------------------ | --------------------------------------------------- |
| `npm ci`           | installer les dépendances exactes                   |
| `npm run dev`      | lancer en local (http://localhost:5173)             |
| `npm run verifier` | lint, typage, tests puis build, comme les contrôles |
| `npm run format`   | remettre le code en forme                           |

Image de conteneur : `docker build -t le-cageot .` puis `docker run -p 3000:3000 le-cageot`.

Point de contrôle : `GET /api/v1/sante` répond `{ "etat": "ok" }`.
