# Cahier des charges du module : détail des fonctions

Statut : **brouillon à valider** avec l'employé de la coordination, le bureau et, pour la facturation, l'expert-comptable. Rédigé le 28/11/2026 (étape 9 de la ROADMAP, sans code, décision D-012). Ce dossier complète [la fiche principale](../cahier-des-charges-module-collectif.md), qui garde la section 1 (fiabilité et reprise après panne) et la section 2 (choix de la voie technique).

Le module doit remplacer le duo Zandoly + Socleo pour tout ce qu'Ouvre ta ferme (OTF) ne fait pas : peu de clics, peu d'erreurs, une seule source de données. Il sert à **toute l'association et à tous ses adhérents**, jamais à une seule ferme.

Rappels : dépôt public, donc **aucune donnée réelle** (ni nom, ni prix, ni volume, ni client). Les exemples sont fictifs (« ferme A », « client B », « produit P »). Les procédures réelles sont à reconstituer, pas à supposer : ce qui n'est pas confirmé est marqué et renvoie à une question de la [liste des questions](questions-ouvertes.md).

## 1. Comment lire une fiche

### 1.1 Les dix rubriques de chaque fiche
1. **Objectif** : à quoi sert la fonction, en une ou deux phrases.
2. **Utilisateurs** : qui s'en sert (rôles décrits dans le [cadre commun](00-cadre-commun.md), § 2).
3. **Ce qui se fait aujourd'hui** : dans Zandoly, dans Socleo, sur papier, avec sa source.
4. **Règles métier** : numérotées (par exemple F05-R03), chacune avec sa source.
5. **Données** : ce que la fonction lit, crée ou modifie (objets du modèle commun, § 5 du cadre commun).
6. **Écrans** : ce que voit chaque utilisateur, sans dessin (les maquettes viendront à l'étape 9.4).
7. **Cas d'erreur et garde-fous** : ce qui peut mal tourner et ce que le module fait pour l'empêcher.
8. **Critères de recette** : tests en données fictives, numérotés (F05-T01…), qui diront si la fonction est bonne.
9. **Questions ouvertes** : renvois vers la liste unique.
10. **Ce qui est mieux qu'aujourd'hui** : le gain attendu par rapport au duo Zandoly + Socleo.

Toutes les fiches obéissent d'abord au principe de premier rang du [cadre commun](00-cadre-commun.md), § 10 : **conçu dès le départ pour travailler vite** (nombre de gestes, objectif chiffré par tâche clé, une seule saisie par donnée, erreurs empêchées à la saisie), et aux seuils de vitesse du § 9. Elles visent aussi les douze ambitions du § 11 (D-018), dont quatre prioritaires : répartition équitable et transparente, espace de la ferme sur téléphone, aide dans chaque écran, traçabilité complète.

### 1.2 Marques de source (à côté de chaque règle)
| Marque | Sens | Exemple |
|---|---|---|
| **[C]** constaté | vu à l'écran lors du relevé du 14/11/2026, expliqué dans une vidéo des anciens cadres (procédures de docs/procedures/), ou écrit dans un document de l'association (pense-bête des fermes, version de février 2025, gardé hors dépôt) | « l'offre soumise n'est plus modifiable » |
| **[D]** documenté | décrit dans l'aide ou les manuels de Socleo, ou dans la documentation d'OTF ; cela dit ce que **l'outil sait faire**, pas ce que **nous faisons** | « Socleo bloque la commande en cas de rupture si l'option est choisie » |
| **[S]** supposé | proposition de rédaction, faite pour que le cahier soit complet ; à valider avant tout code | « le module prévient la ferme 2 h avant l'heure limite » |
| **Q-xxx** | renvoi à une question de la liste ; la règle reste « à confirmer » tant que la question n'a pas de réponse | Q-006 |

Une règle [C] reste « à vérifier » si elle vient d'une vidéo ou d'un document ancien : la pratique a pu changer. Une règle [S] n'est jamais présentée comme une pratique de l'association.

### 1.3 Identifiants
- Fonctions : F01 à F26. Règles : Fxx-Rnn. Tests : Fxx-Tnn. Questions : Q-nnn.
- Objets de données : noms en italique, définis au § 5 du cadre commun (par exemple *Offre*, *Lot*).

## 2. Liste des fonctions
| N° | Fonction | Remplace aujourd'hui | Fiche |
|---|---|---|---|
| — | Cadre commun : acteurs, semaine type, principes, périmètre OTF / module, modèle des données, **performance** (§ 9), **conçu pour travailler vite** (§ 10), **ambitions** (§ 11), **requêtes de saisie à contrôler** (§ 12) | — | [00-cadre-commun.md](00-cadre-commun.md) |
| F01 | Référentiels communs (fermes, produits, conditionnements, débouchés, sites, emballages) | référentiels de Zandoly et fiches produit et membres de Socleo | [F01](F01-referentiels.md) |
| F02 | Comptes, rôles, droits et espace adhérent | comptes Zandoly, droits Socleo, documents envoyés à part | [F02](F02-comptes-roles-espace-adherent.md) |
| F03 | Calendrier des ventes et heures limites | pense-bête papier, calendrier de livraisons Socleo (s'il est activé) | [F03](F03-calendrier-des-ventes.md) |
| F04 | Planification commune des cultures | Planification et rapports de Zandoly | [F04](F04-planification-commune.md) |
| F05 | Offres hebdomadaires des fermes | Offres de Zandoly | [F05](F05-offres-des-fermes.md) |
| F06 | Mercuriale et disponibilités publiées aux clients | Mercuriale de Zandoly + recopie dans Socleo | [F06](F06-mercuriale-et-disponibilites.md) |
| F07 | Commandes des clients (côté outil de vente, D-077) | Commandes de Socleo (en partie dans OTF demain) | [F07](F07-commandes-clients.md) |
| F08 | Commandes récurrentes et duplication (côté outil de vente, D-077) | Duplication de Socleo | [F08](F08-commandes-recurrentes.md) |
| F09 | Répartition des commandes entre les fermes (côté outil de vente, jamais dans Le Cageot, D-077) | répartitions du matin et du soir (Socleo + Zandoly + brouillon) | [F09](F09-repartition-entre-fermes.md) |
| F10 | Bons de commande aux fermes et messages aux clients (côté outil de vente, D-077) | envoi des bons de commande et courriels d'aléa de Socleo | [F10](F10-bons-de-commande-et-messages.md) |
| F11 | Réception à la plateforme et agréage | cahier des entrées, entrée en stock de Socleo, appels et photos | [F11](F11-reception-et-agreage.md) |
| F12 | Stock collectif (zones, lots, DLC, transit, longue conservation) | Stock de Socleo + stocks longue conservation de Zandoly | [F12](F12-stock-collectif.md) |
| F13 | Inventaire et écarts | inventaire hebdomadaire (cahier + Socleo) | [F13](F13-inventaire.md) |
| F14 | Non-conformités, pertes et réclamations | Demandes de Socleo, compte de régulation, appels | [F14](F14-non-conformites-et-pertes.md) |
| F15 | Tournées et collecte | plans de tournée de Socleo, organisation de la veille | [F15](F15-tournees-et-collecte.md) |
| F16 | Préparation et chargement | bons de préparation, écran Chargement de Socleo | [F16](F16-preparation-et-chargement.md) |
| F17 | Livraison (mobile, signature, hors ligne) | écran Livraisons de Socleo | [F17](F17-livraison.md) |
| F18 | Caisses consignées et emballages | emballages réemployables de Socleo, carnets | [F18](F18-caisses-consignees.md) |
| F19 | Prix, marge et remises (vente pour le compte des fermes) | tarifs fournisseur et client, règles tarifaires, bons plans de Socleo | [F19](F19-prix-marge-remises.md) |
| F20 | Facturation : clients, relevés et paiement des fermes, prestations, adhésions | facturation et comptabilité de Socleo | [F20](F20-facturation-et-paiement-des-fermes.md) |
| F21 | Lien avec OTF | aucun (nouveau) ; section 5 de la fiche principale | [F21](F21-lien-avec-otf.md) |
| F22 | Tableaux de bord et rapports | rapports de Zandoly, statistiques de Socleo | [F22](F22-tableaux-de-bord.md) |
| F23 | Reprise des données de Zandoly et de Socleo | aucune (D-005, étape 10 bis) ; section 6 de la fiche principale | [F23](F23-reprise-des-donnees.md) |
| F24 | Journal, alertes, exports et plan papier | renvoi vers la section 1 (E1.6, E2.2, E4, E5.4) | [F24](F24-journal-alertes-exports.md) |
| F25 | API et pilotage complet par un assistant IA (principe de premier rang, D-017) | aucun (nouveau) ; Socleo et OTF n'ont que des API partielles | [F25](F25-api-et-assistant-ia.md) |
| F26 | Absences, contraintes logistiques et ruptures déclarées par les fermes (demande du conseil d'administration du 18/12/2026, D-146) | appels et messages à la coordination ; indisponibilité par période du lot 4 | [F26](F26-absences-contraintes-ruptures.md) |

Fonctions écartées ou reportées : voir le cadre commun, § 4.3.

**Première version courte et utile** (proposition du 29/11/2026 ; chemin A retenu le 4/12/2026 avec un périmètre élargi, D-033, voir son § 0) : [premiere-version.md](premiere-version.md). Elle dit quelles règles de ces fiches seraient construites d'abord, ce qui est reporté et pourquoi.

**Premier chantier de code, découpage en lots** (5/12/2026, D-042) : [premier-chantier-lots.md](premier-chantier-lots.md). **Modèle des données** de ce chantier, avec le catalogue des actions de l'API (5/12/2026, D-043) : [modele-des-donnees.md](modele-des-donnees.md). **Plan de reprise des données de Zandoly** (5/12/2026, D-044) : [plan-reprise-zandoly.md](plan-reprise-zandoly.md). **Plan de reprise des données de Socleo** (2/1/2027, D-250) : [plan-reprise-socleo.md](plan-reprise-socleo.md). **Scénarios de test en données fictives** (5/12/2026, D-045) : [scenarios/](scenarios/README.md). **Grille de séance pour les essais de la maquette** (5/12/2026, D-046) : [grille-seance-essais.md](grille-seance-essais.md).

**Exigences issues de la maquette** (4, 5 et 7/12/2026, E-01 à E-46, D-036, D-041, D-078 ; retours des testeurs T-01 et T-02 du 9/12/2026, D-084) : [exigences-maquette.md](exigences-maquette.md). Elles l'emportent sur les fiches en cas de contradiction.

**Fonctions à ajouter côté OTF** (liste dictée par François le 10/12/2026, à préciser avec lui, D-088) : [fonctions-cote-otf.md](fonctions-cote-otf.md) : fiches de tournée, jauge des camions, préparation des commandes à cocher avec anomalies groupées, facturation mensuelle des fermes en un clic.

**Liste « utilisable à 100 % »** (19/12/2026, D-161) : [utilisable-a-100.md](utilisable-a-100.md) : les 66 fonctions de Zandoly et de Socleo que Le Cageot doit couvrir avant la bascule unique (D-151), avec ce qu'OTF fait déjà et le lot qui couvre chacune.

**Fiabilité et sécurité** (1/1/2027, D-231) : [tri-fiabilite-securite.md](tri-fiabilite-securite.md) : on s'en remet à OTF pour la cybersécurité ; la liste courte de ce qui reste à l'association, puis l'ancien tri des 46 exigences, pour mémoire.

## 3. Ce qui reste à faire pour que le cahier soit complet
Voir la ROADMAP, étape 9 et ses sous-étapes 9.1 à 9.9. En bref : faire répondre les questions (9.2), écrire les scénarios de test fictifs complets, dont le jeu de test de performance de cinq campagnes (9.3), faire les maquettes cliquables (9.4), figer le modèle des données (9.5), trancher la voie technique après les réponses d'OTF (9.7), puis relire et figer la version 1 (9.9).
