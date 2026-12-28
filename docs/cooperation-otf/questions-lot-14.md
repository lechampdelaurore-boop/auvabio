# Questions au développeur d'OTF pour le lot 14 (logistique et préparation)

**28/12/2026 (D-218) : liste sans objet, gardée pour mémoire ; rien ne sera envoyé.** Elle préparait la lecture des commandes par l'API d'OTF ; le Cageot entre dans son code source.

Statut : **préparées le 11/12/2026, rien n'est envoyé.** François veut d'abord reprendre le détail en séance (Q-062) ; ces questions partent seulement après cette séance, par lui. Aucune donnée réelle : les exemples sont fictifs. Le développeur d'OTF est désigné par sa fonction (D-025). Marques de source : **[D]** écrit dans la documentation d'OTF ; **[O]** dit oralement ; **[S]** suggestion de notre part.

**Relecture du 17/12/2026 au soir (étude d'écart, D-136)** : chaque question est marquée « répondue par la source », « en partie » ou « à poser » dans [../outils/ecart-otf-vente.md](../outils/ecart-otf-vente.md) § 3. Restent à poser : L14-05 (filtre « modifié depuis » pour une vente saisie hors boutique), L14-07 (effet d'un import qui écrase), L14-09 (codes d'accès dans les consignes), L14-13 (droit de l'association à l'API) et L14-17 (chiffres des plafonds, question 15). Rien n'est envoyé.

**Mise à jour du 17/12/2026 (D-126, D-129) : une partie des réponses se lit désormais dans les sources publiques d'OTF.** Rien n'est envoyé. Avant tout envoi, la liste est à refaire (ROADMAP sous-étape 10.1 et étape 3 ter), pour n'y laisser que ce que ni la documentation ni le code ne disent. Relevé du 17/12/2026, à vérifier par ces deux étapes :
- **L14-01 et L14-02 (commandes réparties)** : une commande de boutique collective est répartie en une vente par producteur [D]. Un même produit offert par plusieurs fermes puis réparti entre elles reste à demander (question 14 de [code-otf-libre.md](code-otf-libre.md) § 4).
- **L14-13 (accès)** : clé personnelle d'un administrateur, valable un an, ou accès OAuth2 pour un outil qui sert plusieurs structures, à demander à OTF par un formulaire ; droits par domaine, en lecture ou en écriture [D]. Reste pour OTF : le droit de l'association à l'API (question 13).
- **L14-14 (structure de test)** : bac à sable en libre-service ; la structure de test porte 6 produits, 3 clients et 3 séries d'exemple, et l'écriture y est ouverte : elle peut donc se remplir de notre côté [D]. Reste pour OTF : peut-on y essayer une boutique collective à plusieurs producteurs (question 16) ?
- **L14-15 (notifications)** : elles existent ; seule une clé personnelle peut s'y abonner ; une structure de test n'en envoie pas [D].
- **L14-16 (lecture groupée)** : la référence a une route qui liste, par pages, les articles de toutes les ventes d'une date de vente d'une boutique [D]. Le coût réel en appels se mesurera à la sous-étape 10.3.
- **L14-17 (comptage)** : les plafonds se comptent par structure ; pour une boutique collective, le plafond du jour est celui de la meilleure offre parmi ses structures ; un dépassement est refusé avec le délai à attendre [D]. Les chiffres par minute et par jour ont deux versions chez OTF (question 15).
- **Tournées et préparation** : le code publié contient des points de livraison « en tournée » et, sur chaque article d'une vente, une marque « préparé » ; une vente y passe par les états « préparée » puis « livrée ». La phrase du § 2 « absents de l'API et de l'application : tournées » est donc à revoir par l'étude d'écart. Les lots et les dates limites restent absents : le stock d'OTF est un solde unique par produit.

## 1. Pourquoi ces questions
Le lot 14 du Cageot (fiches de tournée, jauge des camions, liste de préparation à cocher, réserves, caisses par client) **lit** dans OTF, en lecture seule, ce qui reste dans l'outil de vente (D-077, D-092) :
- les **commandes des clients et leur répartition entre les fermes** ;
- les **coordonnées de livraison** des clients (adresse, téléphone, consignes) ;
- le **nombre de colis** de chaque ligne.

Le code du lot 14 avance en données fictives, derrière une **prise fictive** (D-105). Les réponses du développeur d'OTF décident de la forme du vrai branchement, de l'accès et du budget d'appels. Elles ne bloquent pas le code ; elles bloquent la mise en service.

## 2. Ce que l'on sait déjà (ne pas redemander)
**Déjà lu dans la documentation d'OTF** (docs/outils/otf-vente.md § 5 ; F21 § 3) :
- Ressources lisibles : ventes et articles de vente, clients et groupes de clients, points de retrait, produits, unités, boutiques collectives (une commande de boutique collective est découpée en autant de ventes que de producteurs), événements de vente, factures, mouvements de stock d'un produit (un produit par appel) [D].
- Absents de l'API et de l'application : **tournées**, lots et DLC, consignes [D]. Les tournées vivront donc dans Le Cageot de toute façon.
  - À revoir (17/12/2026) : voir « Tournées et préparation » dans la mise à jour en tête.
- Une clé ou un jeton = une seule structure ; clé personnelle d'un administrateur, valable un an, ou OAuth2 sur demande pour une application qui sert plusieurs structures ; droits par domaine (vente, gestion…), en lecture ou en écriture [D].
- Limites par structure, toutes clés confondues : 4 requêtes par seconde dans la documentation, **8 annoncées oralement** le 29/11/2026 [O] (D-024) ; 30 par minute ; par jour 100 avec l'offre Gestion, 1 000 avec Pilotage ; jusqu'à 500 éléments par appel ; relecture « identifiant supérieur à » [D].
  - Corrigé le 17/12/2026 : 8 par seconde est écrit dans la documentation ; pour la minute et le jour, voir la mise à jour en tête (D-129).

**Déjà prêtes ailleurs** (à envoyer dans le même message, mais pas à répéter ici) : les onze questions de la fiche principale § 2.5 (licence, écriture, quotas, offre, structure de test, sauvegarde, préavis, panne, disponibilités en direct) ; Q-029 ; Q-051 (confirmation écrite de l'écriture) ; les dix-neuf questions de la méthode ([README.md](README.md) § 8), dont OAuth2 (8), données personnelles (10) et répartition côté OTF (19).

**Déjà envoyée par François** (9/12/2026, réponse attendue) : une note sur cinq besoins de la vente (frais de transport et d'emballage ajoutés seuls, remises de surplus, relances, offres commerciales). Rien de cette note n'est repris ici.

**Pas encore relu** : la référence détaillée des routes de l'API, champ par champ (ROADMAP § 3.10). Les questions marquées « peut-être dans la référence » s'y trouvent peut-être : **la relire avant d'envoyer**, pour ne garder que ce qu'elle ne dit pas.

**17/12/2026** : la référence est publique. Les pages des boutiques, des ventes de boutique, des points de retrait, des offres de catalogue et de la boutique collective ont été lues (docs/outils/couverture.md § 2 bis) ; le reste se lit à la sous-étape 10.1, avant tout envoi.

## 3. Les questions
Pour chacune : pourquoi on la pose, notre hypothèse de travail en attendant (D-105), et ce qu'elle bloque.

### A. Commandes réparties
**L14-01 — Où sera rangée la vente de l'association ?** Une seule structure « association » qui vend tout, avec une vente par client et par date de livraison ? Ou une boutique collective, qui découpe chaque commande en une vente par producteur, dans la structure de chaque ferme ?
- Pourquoi : dans le second cas, il faut un accès par ferme, les quotas se comptent ferme par ferme, et la commande d'un client se recompose à partir de plusieurs structures.
- Hypothèse : une structure de l'association, une vente par client et par date de livraison.
- Bloque : la forme du branchement, l'accès (L14-13), le budget (L14-16).

**L14-02 — Comment lire la répartition entre les fermes ?** Pour chaque ligne de commande, quelle ferme fournit, et combien ? Comment se lit une ligne partagée entre deux fermes (exemple fictif : 10 colis de carottes, 6 de la ferme A et 4 de la ferme B) ? La documentation ne montre pas d'écran de répartition : existe-t-elle déjà, ou est-elle à ajouter dans OTF (D-077, question 19 de la méthode) ?
- Pourquoi : la liste de préparation se trie et se filtre par fournisseur (F16-R13, F16-R17), et le transit se calcule d'après la ferme (F15-R21).
- Hypothèse : une ligne lue = vente, client, date de livraison, produit, ferme, quantité ; une ligne partagée arrive en deux lignes.
- Bloque : le modèle du branchement.

**L14-03 — Une ligne servie par le stock commun se reconnaît-elle ?** Aujourd'hui, le bon de préparation de Socleo marque « O » une ligne qui sort du stock (D-096). OTF le saura-t-il, et sous quelle forme (marque sur la ligne, numéro de lot du Cageot, autre) ?
- Pourquoi : la liste dit sur chaque ligne si elle vient du stock ou de l'apport du jour d'une ferme (F16-R14) ; le chauffeur-livreur commence par le stock.
- Hypothèse [S] : Le Cageot le sait par ses propres sorties de stock validées (F21 § 4.3, attributions renvoyées par OTF) ; sans information, la ligne est marquée « provenance à préciser », jamais devinée.
- Bloque : le tri « stock d'abord » sur des vraies données.

**L14-04 — Chaque vente porte-t-elle une date de livraison ?** Distincte de la date de commande et de la date de facture ? Peut-on filtrer les ventes par date de livraison ? Un mode ou un point de livraison y est-il attaché ? *(peut-être dans la référence)*
- Hypothèse : oui ; la tournée vient du Cageot (client rattaché à une tournée, F15), puisque OTF n'a pas de tournées.
- Bloque : la lecture des commandes du jour.

**L14-05 — Comment voir qu'une commande a changé ?** Quel état veut dire « commande fermée, à préparer » ? Comment se voit une commande annulée, ou une ligne modifiée après la fermeture ? La relecture « identifiant supérieur à » ne voit que les nouvelles ventes : existe-t-il un filtre « modifié depuis », ou les événements de vente couvrent-ils les changements de lignes ?
- Pourquoi : une liste de préparation qui ignore une modification de la dernière heure fait préparer faux.
- Hypothèse : Le Cageot relit les commandes de la date juste avant d'imprimer la liste, et signale toute différence avec la lecture précédente.
- Bloque : la mise en service.

**L14-06 — Les lignes donnent-elles un nombre de colis ?** Ou seulement une quantité dans l'unité de vente (kilo, pièce, botte) ? Si c'est au kilo, le « colis de base en kg » du produit est-il lisible par l'API ? *(peut-être dans la référence)*
- Pourquoi : la préparation, la jauge et les caisses se comptent en colis (F16-R13, F15-R15).
- Hypothèse : Le Cageot convertit avec le poids par colis de sa fiche produit (F01-R05) ; une quantité qui ne tombe pas juste est signalée, pas arrondie en silence.

**L14-07 — Identifiants stables des produits et des clients.** L'identifiant d'un produit et d'un client reste-t-il le même pour toujours (même après un import qui écrase les valeurs) ? Le champ « référence » du produit est-il lisible par l'API, et peut-on y mettre notre code produit ? *(peut-être dans la référence)*
- Pourquoi : la table de correspondance OTF ↔ Le Cageot (F21-R14) ne doit jamais créer de doublon.

### B. Adresses et téléphones des clients
**L14-08 — Qu'est-ce que la fiche client donne par l'API ?** Nom, adresse de livraison distincte de l'adresse de facturation, plusieurs adresses de livraison pour un même client (plusieurs magasins), téléphones, consignes de livraison (accès, horaires, où déposer), créneaux : lesquels existent, et lesquels se lisent avec la seule lecture « vente » ? *(peut-être dans la référence)*
- Pourquoi : nom, adresse, nombre de colis et poids sont **obligatoires** sur la synthèse transporteur, téléphone et observations très utiles (D-094, F15-R23) ; la fiche de tournée les reprend (F15-R10).
- Hypothèse : on lit dans OTF tout ce qui y est ; Le Cageot ne tient que ce qui manque, et toujours le point GPS du client (F17-R18), qui sert à la navigation.
- Bloque : la synthèse transporteur sur des vraies données.

**L14-09 — Les consignes de livraison contiennent parfois des codes d'accès.** Notre copie locale de ces données (F21-R18) est-elle conforme à ses conditions d'utilisation de l'API ? Recommande-t-il de les garder dans OTF ou ailleurs ? Complète la question 10 de la méthode (données personnelles).
- Hypothèse : copie locale chiffrée, visible seulement par la coordination et le chauffeur du jour (D-094).

### C. Colis, caisses et poids sur le bon de livraison (demandes à OTF)
**L14-10 — Nombre de colis prévu par client** sur le bon de livraison (L-9, F16-R18). Est-ce déjà possible par le réglage des documents de vente, ou est-ce à ajouter ?
- Pourquoi : à la fin de la préparation, le chauffeur-livreur compare chaque palette à ce total (D-097).

**L14-11 — Nombre de colis par type de caisse (GH, GB, PH, PB)** sur le bon de livraison et la facture (L-11, F18-R12). OTF ne gère pas de consignes : où rangerait-il le type de caisse d'un produit (champ « conditionnement », champ à ajouter) ? Ce nombre serait-il lisible par l'API ?
- Hypothèse : Le Cageot calcule déjà lui-même les caisses déposées à partir de son référentiel (type de caisse de chaque produit, F01-R18) et du nombre de colis ; il n'a donc pas besoin d'OTF pour pré-remplir l'écran du livreur (F18-R10). La demande sert le papier remis au client.

**L14-12 — Poids** : le poids d'une ligne et le poids total d'un bon de livraison sont-ils lisibles par l'API, et imprimables sur le bon ?
- Hypothèse : Le Cageot calcule le poids (colis × poids par colis, plus les caisses vides, F15-R16) ; un poids inconnu est signalé avant l'impression (F15-R23).

### D. Accès pour notre application
**L14-13 — Quel accès pour Le Cageot ?** Pour une application qui lit la structure de l'association (et celles des fermes si L14-01 l'exige) : accès d'application OAuth2, ou clé d'un administrateur de l'association ? Peut-on limiter l'accès à la **lecture « vente »** seule ? L'accès peut-il être rattaché à l'association plutôt qu'à une personne (F21-R03) ? Complète la question 8 de la méthode.
- Hypothèse : lecture « vente » seule ; la clé est saisie par la personne habilitée, jamais par Claude, jamais au dépôt (F21-R01).

**L14-14 — Une structure de test avec une journée fictive.** Peut-il fournir, ou nous laisser remplir, une structure de test avec des clients fictifs (adresses inventées), des ventes réparties entre plusieurs fermes fictives, une ligne partagée, une commande modifiée et une annulée ? Complète la question 7 de la fiche principale § 2.5.
- Pourquoi : essayer le vrai branchement sans jamais toucher une vraie structure (F21-R17).

**L14-15 — Prévenir plutôt que relire.** OTF peut-il nous prévenir d'un changement (notification envoyée à une adresse de notre application, quand une vente est créée, modifiée ou annulée) ?
- Pourquoi : chaque relecture coûte un appel ; une notification économise le budget (L14-16).

### E. Quotas
**L14-16 — Peut-on lire d'un seul appel toutes les lignes d'une date de livraison ?** Jusqu'à 500 lignes par appel, toutes ventes confondues ? Ou faut-il un appel par vente pour en avoir les lignes ? *(peut-être dans la référence)*
- Pourquoi, calcul [S] : pour une journée de préparation, la lecture groupée coûte environ 5 à 10 appels (ventes, lignes, clients, produits, relecture avant impression). Avec un appel par vente et deux lectures dans la journée, il faut 2 × N appels pour N commandes. Avec l'offre Gestion (100 par jour, arrêt à 90 % prévu par F21-R06), cela ne tient plus au-delà d'environ 40 commandes par jour de préparation, sans compter les autres échanges.
- Bloque : le choix de l'offre (Gestion ou Pilotage), question d'argent pour le bureau (F21-R09).

**L14-17 — Comment se comptent les quotas d'une application ?** Le budget par jour d'une application OAuth2 est-il celui de la structure, partagé avec tous ses autres usages ? Si L14-01 conduit à lire plusieurs structures, chacune a-t-elle son propre budget ? Une réponse en erreur compte-t-elle ? Les chiffres eux-mêmes (8 par seconde, par jour selon l'offre) sont déjà demandés (§ 2.5, questions 3 et 14 de la méthode).

### Pour plus tard (pas le lot 14)
La vente à la sauvette (L-13) et les réserves à la livraison (L-12) pourraient un jour être écrites dans OTF par l'API (ligne ajoutée à une vente, avoir). Cela relève de l'écriture : périmètre « ventes » de Q-051. En attendant, la coordination les reporte à la main.

## 4. Ordre recommandé pour la conversation
1. L14-01 et L14-02 : la forme des commandes réparties ; tout le reste en dépend.
2. L14-16 : la lecture groupée, qui décide de l'offre.
3. L14-05 : les commandes modifiées après la fermeture.
4. L14-08 : les coordonnées des clients.
5. L14-10 à L14-12 : les demandes sur le bon de livraison.
6. L14-13 à L14-15 et L14-17 : accès, structure de test, notifications, quotas.

Recommandation : un seul message, avec ces questions, la confirmation écrite de l'écriture (Q-051) et les questions générales déjà prêtes, après la séance avec François et la relecture de la référence détaillée des routes. Un brouillon au ton de François, hors dépôt, est prêt dans l'espace privé du projet.

## 5. Après les réponses
- Recopier les réponses dans ce dossier, sans nom ni adresse ; une réponse qui tranche une règle va dans DECISIONS.md.
- Mettre à jour F21 et préparer le contrat d'échange (méthode, étape 3).
- Ne changer que l'adaptateur du branchement : le reste du lot 14 ne dépend que du format neutre (D-105).
