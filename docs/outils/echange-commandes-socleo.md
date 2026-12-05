# Échange de commandes entre structures qui utilisent Socleo

Statut : **lu dans les manuels, non testé, à vérifier** (5/12/2026). Lecture seule, rien n'a été activé ni demandé à Socleo.

## 1. Ce que nous a rapporté, par téléphone, un responsable d'une autre structure de producteurs bio (5/12/2026)
- Cette structure regroupe les offres de ses producteurs dans un simple dossier partagé en ligne ; elle n'a pas d'outil propre de planification.
- Elle ne vend pas elle-même : une autre structure, un grossiste bio, vend en son nom. Ce grossiste utilise aussi Socleo.
- Quand le grossiste reçoit des commandes, elles sont envoyées « de Socleo à Socleo », sans ressaisie (récit oral, non vérifié, mécanisme exact inconnu).
- Noms des structures et de la personne : volontairement absents du dépôt (dépôt public). Détail dans le dossier privé.

## 2. Ce que disent les manuels de Socleo (lus le 5/12/2026)
| Mécanisme | Ce que c'est | Sens des commandes | Utile pour Le Cageot ? |
|---|---|---|---|
| **Passerelle des bons de commande par e-mail** (manuel de septembre 2026, service payant) | Une adresse e-mail reçoit des bons de commande en pièce jointe ; un traitement d'intelligence artificielle les lit (date de livraison, numéro de bon, référence produit, quantité) et crée la commande par API, avec les prix du site. En cas d'échec : e-mail d'erreur à une adresse de la coordination. | Client → structure qui vend | Piste **secondaire** : c'est un moyen d'envoyer une commande à Socleo **sans API**, mais par e-mail et pièce jointe, payant, et réservé à des clients identifiés par leur adresse. À chiffrer. |
| **API « Circuit ouvert » 2.4.0** (gratuite sur demande, clé secrète, en maintenance seulement) | Actions `SET_COMMANDES` (envoi de commandes ; le client est créé s'il n'existe pas), `GET_COMMANDES`, `GET_LIGNES_COMMANDES`, `SET_PRODUITS`, `SET_INVENTAIRE`, etc. | Dans les deux sens | **Oui, c'est le vrai canal technique** pour relier un outil externe à Socleo. C'est l'API, donc ce que cherchait l'idée « sans API » n'existe pas à ce niveau. |
| **Copie et synchronisation de produits entre deux sites Socleo** (aide en ligne) | Copie du catalogue (prix, disponibilité, quantité, colisage) d'un site à un autre. | Produits, pas commandes | Montre qu'un lien entre sites existe pour les **produits**. |
| **Synchronisation des commandes entre sites Socleo** (aide en ligne) | Mentionnée dans notre relevé du 14/11, mais le détail n'a pas été conservé. | À établir | **À relire : c'est probablement le mécanisme décrit au téléphone.** |
| **Nouvelle API commune avec le Data Food Consortium** | Annoncée par Socleo pour remplacer Circuit ouvert. | À établir | À suivre ; pas de manuel disponible. |

## 3. Réponse à la question « peut-on relier Le Cageot à Socleo sans API ? »
- **Pas démontré.** Rien dans les manuels lus ne décrit un échange « de Socleo à Socleo » ouvert à un logiciel tiers : les deux seuls canaux documentés pour un logiciel tiers sont l'API Circuit ouvert (commandes dans les deux sens) et la passerelle e-mail (commandes entrantes seulement).
- L'échange entre deux sites Socleo existe sans doute dans l'aide en ligne (« synchronisation des commandes entre sites »), mais son détail manque dans nos notes, et il suppose que **les deux côtés soient des sites Socleo**. Le Cageot n'en est pas un.
- Conséquence prudente : pour le lien avec Socleo, rester sur le plan déjà décidé (D-033 : aucun lien automatique, « tableau prêt à saisir », D-035). Si un lien devient utile, la voie à étudier est l'API Circuit ouvert (accord de Socleo, clé gardée par le bureau), pas un échange entre sites.

## 4. À faire pour lever le doute (rien n'est lancé)
1. Relire dans l'aide en ligne de Socleo la section « synchronisation des commandes entre sites » (lecture seule, François se connecte lui-même), et noter : qui peut l'activer, sur quelles offres, quelles commandes passent, avec quels droits.
2. Demander à l'interlocuteur d'une autre structure, si François le juge utile, comment ils l'ont mis en place (sans lui demander de noms ni de données).
3. Si besoin, demander à Socleo par le formulaire d'assistance : conditions de l'échange entre sites et de l'API commune annoncée.
