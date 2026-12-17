# AGENTS.md — règles de travail du projet AUVABIO

Ce fichier est lu au début de chaque conversation. Les instructions du projet (dans Claude) en donnent l'essentiel ; ce fichier donne le détail.

## Reprise obligatoire
1. Lire ce fichier.
2. Lire « Où on en est » en tête de docs/ETAT_DU_PROJET.md.
3. Lire la ligne de la tâche dans docs/ROADMAP.md, dont la colonne « Modèle · effort » ; vérifier que la session actuelle la respecte, sinon s'arrêter et le dire.
3 bis. Partage des rôles (D-037) : réflexion, analyse, comparaison, recommandation, décision = Opus 5.5 · Élevé ; Sonnet 5.5 · Moyen seulement pour rassembler (sans résumer : chemins et extraits exacts), mettre à jour des registres, manipuler du texte. Travail mixte : Sonnet rassemble, puis Opus analyse et relit les sources importantes. Travail court : Opus seul.
4. Dire à François en deux lignes : l'étape, le point ouvert, le réglage recommandé.

## Registres
- docs/ETAT_DU_PROJET.md : où on en est, journal court.
- docs/ROADMAP.md : tableau des étapes (section 1), ordre (section 2), détail par étape.
- docs/DECISIONS.md : une décision par entrée, numérotée D-001…, avec date, raison, qui a tranché.
- CHANGELOG.md : ce qui a changé et quand.
- docs/procedures/ : procédures métier avec captures. docs/fiches/ : fiches visuelles à afficher.
- docs/outils/zandoly.md et docs/outils/socleo.md : cartes de chaque outil (écrans, boutons, à quoi ils servent).
- docs/kit-romain/ : kit de l'assistant de Romain (D-049). Toute modification d'une procédure ou d'une carte d'outil met à jour sa version courte dans ce dossier, dans la même PR ; la version complète (avec adresses et heures) se régénère hors dépôt.
Toute modification de l'état du projet met les registres à jour dans la même PR (ou le même commit tant que le dépôt n'existe pas).

## Sécurité (absolue)
- Jamais de mot de passe, clé, jeton, code ou e-mail vu, saisi ou écrit par Claude.
- Zandoly, Socleo, OTF : lecture seule. Toute écriture exige la validation humaine écrite, action par action.
- Le dépôt est PUBLIC (décision D-004) : aucune donnée réelle dedans (clients, adhérents, prix, noms, e-mails, secrets). Captures floutées ou prises en données de test. En cas de doute, ne pas déposer et demander à François.
- API OTF : 8 requêtes par seconde au plus (limite écrite dans la documentation publique d'OTF, lue le 17/12/2026, D-129 ; D-024), un jeton par ferme, lecture seule sans accord écrit d'OTF (accord oral du 29/11/2026 : aucune écriture réelle avant la confirmation écrite).
- Code d'OTF (libre depuis le 17/12/2026, AGPL-3.0 ou ultérieure, D-126) : on peut le lire pour comprendre. Aucune ligne n'en est copiée ni traduite dans `logiciel/` tant que ce dossier n'est pas passé sous AGPL (D-127) ; ensuite, toute reprise est notée dans le fichier NOTICE. Le lien avec OTF se code d'après la documentation de son API, pas d'après son code (D-129).

## Code (volet C)
Tout le code va dans le dossier `logiciel/`, sous la mention « Copyright 2026 GAEC Le Champ de l'Aurore » (D-038, fichier NOTICE) ; aucun code hors de ce dossier, sauf le fichier de contrôles automatiques `.github/workflows/logiciel.yml` (D-047). Technique : TypeScript, SvelteKit, PostgreSQL, aucun frais pendant le développement (D-047) ; `npm run verifier` dans `logiciel/` lance lint, typage, tests et build. Les documents restent sous la mention AUVABIO.
Un chantier à la fois ; une PR par point ouvert ; lint, typage, tests, build avant PR ; sorties collées ; fusion une à une après déploiement vérifié ; surveillance au plus toutes les 5 minutes.

## Style
Français, vouvoiement de François, phrases simples, l'essentiel d'abord, une question par message numérotée.
