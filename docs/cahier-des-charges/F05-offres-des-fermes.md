# F05 — Offres hebdomadaires des fermes

Statut : **brouillon à valider** ; pour le code, le lot 5 suit le [modèle des données § 11](modele-des-donnees.md#11-lot-5--offres-des-fermes-d-119-d-120) (OFF-01 à OFF-12, D-120), qui tranche R03 (E-44), R05 (prix commun, E-04) et R08 (une offre par débouché, D-082). Lot 5 codé le 16/12/2026 (PR 118 à 122) ; prix et total en euros ajoutés avec le lot 7 (D-121, MER-11) ; attributions et site marchand lus plus tard dans l'outil de vente (D-092). Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Chaque semaine, pour chaque date de vente et chaque débouché, chaque ferme dit ce qu'elle peut livrer (produit, quantité, prix demandé). L'association valide, corrige au besoin, et ces offres forment la mercuriale (F06).

## 2. Utilisateurs
Fermes (saisissent) ; coordination et production (valident, corrigent, relancent) ; commercial (lit).

## 3. Ce qui se fait aujourd'hui
- Zandoly : « Saisir une offre » ; champs date de livraison et débouché obligatoires, producteur rempli d'office ; le tableau des lignes (produit, prix, quantité, unité, total) n'apparaît **qu'après un premier enregistrement** ; statut Brouillon ou Soumis ; une offre soumise **n'est plus modifiable** ; bouton « Dupliquer cette offre » ; commentaires ; un administrateur valide et corrige parfois le prix (exemple vu : quelques centimes) [C] carte Zandoly.
- Identifiant d'offre « AAAAMMJJ-FERME » [C].
- Heures limites : avant 10 h ou 13 h 30 selon la tournée [C] pense-bête.
- Erreurs connues : faute de frappe sur une quantité (un « 28 » saisi « 8 »), repérée seulement à la pré-répartition de 9 h [C] vidéo.
- Quand la disponibilité d'une ferme change en cours de vente (récolte plus faible ou plus forte que prévu), l'offre soumise dans Zandoly ne peut plus être modifiée : la ferme prévient la coordination, qui corrige à la main [C] (offre figée de Zandoly ; demande de François, 29/11/2026).
- Socleo sait faire saisir les disponibilités par chaque fournisseur (droit « gestion des disponibilités ») ; activé chez nous ? [D] ; Q-021.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F05-R01 | Une offre = ferme × date de vente × débouché ; elle a des lignes produit, quantité (en colis ou en kg selon le produit), prix demandé | [C] Zandoly |
| F05-R02 | Les lignes se saisissent **dès l'ouverture** de l'offre (pas d'enregistrement préalable) | [C] défaut de Zandoly ; [S] |
| F05-R03 | États : brouillon → envoyée → validée (ou corrigée) → close (date passée). La ferme modifie librement jusqu'à l'heure limite, **même après l'envoi**, et à partir du début des offres quand la coordination en choisit un (F03-R01, D-247) ; après l'heure limite, seule la coordination modifie, avec motif. Une offre envoyée **sans alerte est validée aussitôt, sans personne** ; une offre avec alerte (R07) reste envoyée et attend la coordination (D-210) | [C] offre figée de Zandoly (défaut) ; [S] ; Q-003 |
| F05-R04 | **Validation** par la coordination ou la production, pour les offres avec alerte (R17, D-210) ; sur toute offre, elle peut accepter, refuser une ligne avec motif, ou corriger le prix ; la ferme est prévenue de toute correction et voit l'ancien et le nouveau prix | [C] correction de prix dans Zandoly ; [S] pour la prévenance ; Q-003, Q-004 |
| F05-R05 | Règle de prix d'une offre : prix libre de la ferme, ou prix fixé par l'association par produit et débouché (la ferme ne saisit alors que la quantité) : à décider | Q-004 |
| F05-R06 | Bouton **« Reprendre ma dernière offre »** pour le même débouché et la même tournée, avec les quantités à revoir | [C] « Dupliquer cette offre » de Zandoly |
| F05-R07 | Contrôle de vraisemblance à l'envoi, deux alertes : **inhabituelle**, moins du tiers ou plus du triple de la moyenne des 8 dernières offres de la ferme (même produit, même débouché) **et** au moins 5 colis d'écart ; **produit nouveau**, moins de 3 offres passées et 10 colis ou plus. La ferme confirme d'abord (« 8 colis, d'habitude 28 »), puis la coordination regarde l'offre. Seuils réglables par la coordination, tracés | [C] erreur « 28 / 8 » ; D-210 |
| F05-R08 | Une offre peut viser **plusieurs débouchés** avec la même quantité partagée ? Ou une quantité par débouché ? (Zandoly : une offre par débouché) | [C] ; Q-037 |
| F05-R09 | La ferme ne peut offrir que des produits actifs et permis pour le débouché | [S] |
| F05-R10 | Une ferme suspendue ou indisponible pour la date ne peut pas offrir ; une ferme en **rupture totale** d'un produit ne se le voit plus proposer dans ses offres (fiche [F26](F26-absences-contraintes-ruptures.md), D-146) | F01-R08, F03-R07 ; F26-R13, F26-R23 |
| F05-R11 | **Mot pour la coordination** : commentaire libre et facultatif de la ferme (« livraison vers 15 h », « calibre petit cette semaine », « pensez à ma commande de stock »), saisi dans un champ **toujours ouvert**, sous la liste des produits de l'offre, jamais replié (un champ replié est oublié : retour d'un producteur, T-01). La coordination le voit en tête de la consultation de l'offre (« Offres reçues ») et, quand il y en a un, dans « ma journée » (VITE-M1), avec le nom court de la ferme. Il évite un SMS ou un appel | [C] commentaire affiché dans Zandoly ; T-01, D-084 |
| F05-R12 | **Reste** d'une ligne = quantité offerte − quantité attribuée (F09), mis à jour en direct | [D] quantité restante de Socleo ; [S] |
| F05-R13 | Une offre en transit (produit livré pour une date mais pas vendu) peut basculer en **stock** si l'association le décide : la ferme est prévenue et une entrée en stock est créée (F12) | [C] procédure Répartition du soir, étape 3 |
| F05-R14 | Relance automatique des fermes sans offre (F03-R10) ; liste « fermes sans offre » pour la coordination, avec les relances déjà parties ; après l'heure limite, ces fermes passent dans « À appeler » jusqu'au bon de commande | D-213 ; [C] tâche probable |
| F05-R16 | Saisie **en tableau au clavier** (Entrée = ligne suivante) et **copier-coller depuis un tableur** ; les lignes collées sont contrôlées (produit reconnu, quantité vraisemblable) avant l'enregistrement (VITE-M4) | D-016 |
| F05-R17 | **Validation automatique** : le Cageot valide seul chaque offre sans alerte, à l'envoi. La coordination peut couper ce réglage ; elle garde alors la **validation groupée** en un clic (VITE-M5). Les changements après l'heure limite restent validés à la main (R18 à R22) | D-210 ; D-016 |
| F05-R15 | Stock de courte durée : une ferme peut proposer un dépôt en stock (appel du lundi ou du jeudi) ; la demande est saisie comme une offre de type « stock » | [C] pense-bête ; [S] pour la saisie |
| F05-R18 | **Requête « changement de disponibilité »** : après l'heure limite (ou une fois l'offre validée), la ferme ne modifie plus son offre elle-même ; depuis son espace, sur téléphone (F02-R12), elle envoie une requête : produit, **nouvelle quantité** (en baisse ou en hausse), motif (récolte plus faible, récolte plus forte, casse, erreur de saisie, autre), commentaire, photo facultative ; la requête part en contrôle à la coordination (circuit des requêtes, cadre commun § 12) | François (29/11/2026) ; D-022 ; [C] offre figée de Zandoly |
| F05-R19 | **Impact affiché tout de suite**, avant l'envoi et dans l'écran de contrôle : quantité déjà attribuée sur cette ligne (commandes prises), reste, **manque à couvrir** en cas de baisse, autres fermes qui ont encore du reste sur le même produit planifiable, stock disponible ; la coordination voit en plus les clients touchés. La ferme ne voit que ses propres chiffres (F02-R02) | D-022 ; F05-R12, F09 |
| F05-R20 | Tant que la requête n'est pas validée, l'offre officielle, la mercuriale et les attributions ne changent pas ; la coordination est prévenue aussitôt, en tête de « ma journée », parce que la vente est en cours (délai de traitement proposé : 30 minutes, Q-050) | D-022 ; [S] délai |
| F05-R21 | **À la validation** : le **site marchand**, c'est-à-dire ce que les clients peuvent commander, est mis à jour **en premier et aussitôt** (F06-R15), pour ne jamais vendre ce qui n'existe plus ; puis l'offre, son reste (F05-R12) et la mercuriale (F06-R14) ; en cas de baisse sous la quantité déjà attribuée, le module propose une nouvelle répartition qui compense par les autres fermes ou le stock (F09-R29) ; le bon de commande de la ferme passe à une nouvelle version (F10-R02) ; les messages aux clients touchés (manque, F10-R08) sont **préparés**, puis envoyés seulement après confirmation par une personne | D-022 ; D-023 ; F10-R08, F10-R09 |
| F05-R22 | La coordination peut aussi **refuser** la requête avec un motif (par exemple commandes déjà préparées) ; la ferme est prévenue et voit la décision. Règles à fixer par le bureau : jusqu'à quelle heure une requête est possible, qui arbitre un manque, et si une hausse sans commande touchée peut être validée automatiquement (proposition de départ : jamais automatique, validation en un geste) | D-022 ; Q-050 |
| F05-R23 | Quitter une saisie non enregistrée (autre jour, autre débouché, autre écran) demande **confirmation** ; aucune quantité tapée ne se perd sans avertissement | D-208 |
| F05-R24 | La saisie de l'offre rappelle les colis **déjà demandés ou confirmés pour un client** ce jour-là (F12-R28) : l'offre les comprend | D-211 |
| F05-R25 | **« Rien à offrir »** : la ferme peut répondre qu'elle n'offre rien pour une date, et revenir dessus, jusqu'à l'heure limite ; elle ne reçoit alors plus de rappel et n'est pas à appeler. Une offre envoyée remplace cette réponse | D-213 |
| F05-R26 | **Une offre neuve s'ouvre vide** : la ferme ajoute ses produits un par un, par une recherche qui propose d'abord ses produits habituels, ou reprend sa dernière offre (R06). Un produit ajouté sans quantité est signalé, jamais retiré en silence | D-252 |
| F05-R27 | La ferme et la coordination lisent le **jour de livraison des clients**, le jour où la ferme apporte ses produits et le débouché, jamais le code de la tournée : pour l'association, le jour de livraison et la tournée sont la même chose. Le nom de la tournée ne sert qu'à distinguer deux livraisons du même jour | D-252 |

## 5. Données
Crée et modifie : *Offre*, *Ligne d'offre*. Lit : *Date de vente*, *Produit*, *Débouché*, *Ferme*, *Attribution*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Mes offres** (ferme) : par date de vente à venir, état et heure limite ; bouton « Préparer mon offre ».
2. **Saisie d'offre** : calendrier par mois où seuls les jours de vente s'ouvrent, et une phrase qui dit quand les clients sont livrés et quand la ferme apporte ses produits (R27) ; liste vide à l'ouverture, encart « Ajouter un produit » (R26), boutons « Reprendre ma dernière offre » et « Rien à offrir » ; une case quantité et (si R05) une case prix par ligne, et un geste pour la retirer ; sous la liste, le champ « Un mot pour la coordination », toujours ouvert (F05-R11) ; bouton « Envoyer » ; total en colis et en kg.
3. **Offres reçues** (coordination) : par date et débouché, une ligne par ferme : état, nombre de lignes, alertes (chaque ligne en alerte, sa raison et l'habitude de la ferme), mot de la ferme (F05-R11) ; les mots du jour sont aussi repris dans « ma journée » ; validation en un clic ou ligne par ligne ; liste des fermes sans offre.
5. **Changer ma disponibilité** (ferme, téléphone) : la ligne, la nouvelle quantité, le motif, l'impact sur ses propres chiffres, « Envoyer en contrôle » ; **Changements à contrôler** (coordination) : impact complet (commandes prises, manque, fermes qui peuvent compenser, clients touchés), « Valider », « Refuser avec un motif », puis la nouvelle répartition et les messages proposés, à confirmer.
4. **Consultation par produit** : pour une date, par produit planifiable, qui offre quoi, à quel prix, et le reste.

## 7. Cas d'erreur et garde-fous
- Quantité inhabituelle : demande de confirmation (R07).
- Envoi après l'heure limite : refus, bouton « Demander une exception ».
- Correction de prix par la coordination : motif obligatoire, ferme prévenue.
- Deux personnes de la même ferme modifient la même offre : la seconde voit un avertissement et la version la plus récente (pas d'écrasement silencieux, E2.1).
- Offre d'un produit désactivé : refus.

## 8. Critères de recette (données fictives)
- F05-T01 : la ferme A ouvre une offre pour la date D, débouché « magasin » : aucun produit n'est listé (D-252) ; « Ajouter un produit » propose d'abord ses produits habituels ; elle ajoute P, saisit 10 colis, proche de son habitude, et envoie : état « validée ».
- F05-T02 : la ferme A change 10 en 12 avant l'heure limite : accepté ; après l'heure limite : refusé.
- F05-T03 : la ferme A saisit 8 colis alors que sa moyenne est 28 : demande de confirmation ; confirmée, l'offre reste « envoyée » et la coordination la voit en alerte.
- F05-T04 : la coordination corrige le prix d'une ligne : la ferme A voit l'ancien et le nouveau prix et le motif.
- F05-T05 : 6 colis de la ligne de 12 sont attribués (F09) : le reste affiche 6.
- F05-T06 : « Reprendre ma dernière offre » remplit les lignes de la semaine précédente, quantités modifiables.
- F05-T07 : la ferme C, suspendue, ne peut pas ouvrir d'offre.
- F05-T08 : après l'heure limite, la ferme A, qui a offert 10 colis de P dont 8 déjà attribués, demande 5 colis (« récolte plus faible ») : elle voit le manque de 3 colis ; la mercuriale ne change pas ; la coordination est prévenue.
- F05-T09 : la coordination valide : en moins d'une minute, le site marchand ne permet plus de commander plus que le nouveau disponible de P ; l'offre de A passe à 5, la ferme B (reste de 4 colis) est proposée pour compenser 3 colis ; après confirmation, les bons de commande de A et B passent à une nouvelle version ; aucun message n'est parti vers un client avant confirmation.
- F05-T10 : la ferme A demande 14 colis au lieu de 10 : après validation, le reste et le disponible de la mercuriale augmentent de 4.
- F05-T11 : la coordination refuse une requête avec le motif « commandes déjà préparées » : rien ne change, la ferme A voit le refus et son motif.
- F05-T12 : la ferme A écrit « livraison vers 15 h » dans son offre : le champ est visible sans aucun clic ; la coordination voit ce mot dans « Offres reçues » et dans « ma journée » ; l'offre de la ferme B, sans mot, n'ajoute rien à « ma journée » (T-01).
- F05-T13 : la ferme A, moyenne 1 colis, en offre 4 : aucune alerte, l'écart est sous 5 colis ; l'offre est validée sans personne.
- F05-T14 : la ferme B offre un produit pour la première fois : 9 colis, offre validée sans personne ; 10 colis, confirmation demandée puis coordination.
- F05-T15 : la coordination coupe la validation automatique : une offre sans alerte reste « envoyée » jusqu'à son geste.
- F05-T16 : la ferme A répond « Rien à offrir » pour D : aucune relance, et la coordination la lit parmi les fermes qui n'ont rien à offrir ; la ferme B, sans réponse, reçoit deux relances puis passe dans « À appeler » (F05-R14, F05-R25).

## 9. Questions ouvertes
Q-003 (validation), Q-004 (règle de prix), Q-021 (disponibilités dans Socleo), Q-037 (débouchés multiples), Q-027 (relances), Q-050 (changement de disponibilité en cours de vente).

## 10. Ce qui est mieux qu'aujourd'hui
Offre modifiable jusqu'à l'heure limite, saisie immédiate des lignes, contrôle des fautes de frappe à la saisie (au lieu de 9 h le lendemain), reste calculé en direct, et plus aucune recopie vers l'outil de vente.
