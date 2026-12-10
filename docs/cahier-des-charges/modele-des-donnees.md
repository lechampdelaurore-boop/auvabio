# Modèle des données du premier chantier (sous-étape 9.5)

Statut : **version 1, figée pour les lots 0 à 4** du premier chantier (D-033, découpage : [premier-chantier-lots.md](premier-chantier-lots.md)) ; rédigée le 5/12/2026 en Opus 5.5 · Élevé ; décision D-043. Les objets des lots 5 à 13 sont **esquissés** (§ 8) et seront figés après les retours sur la maquette. Ce modèle précise le cadre commun § 5 ; en cas d'écart, il l'emporte pour le premier chantier. Aucune donnée réelle : les exemples sont fictifs.

Sources : cadre commun (§ 5 objets, § 12 requêtes), F01, F02, F03, F12, F24, F25, exigences de la maquette (E-01 à E-31), D-035, et la **structure** (noms des tables et des champs, sans les valeurs) de l'extraction de Zandoly du 3/12/2026 (voir § 9).

## 1. Règles communes à tous les objets
| N° | Règle | Source |
|---|---|---|
| M-01 | Chaque objet a un **identifiant** unique universel (UUID, généré par le serveur ou par le téléphone hors ligne), jamais réutilisé | E-30, CTRL-08 |
| M-02 | Champs de suivi sur chaque objet : créé le, créé par, modifié le, modifié par, **numéro de version** (une modification faite sur une version dépassée est refusée et le conflit est montré) | F24-R03 ; P05 |
| M-03 | **Aucune suppression définitive** : un objet est archivé (date d'archivage, auteur, motif) et reste lisible dans l'historique ; purge éventuelle seulement par une action d'administration, après 90 jours au moins | cadre commun § 5 ; F01-R07 |
| M-04 | **Historique non effaçable** : chaque création, modification, archivage ou validation écrit une ligne d'historique (objet, action, avant, après, auteur, voie : écran, API ou assistant, clé de la demande) ; aucune action ne peut la modifier ni l'effacer | F24-R03 ; F25-R21 ; E1.6 |
| M-05 | **Quantités** : les colis sont des **nombres entiers** ; les poids sont en **grammes entiers** ; jamais de nombre à virgule flottante. Une quantité s'affiche en colis et en kg grâce au poids par colis du produit | F01-R05 ; F01-T04 |
| M-06 | **Argent** : en **centimes entiers**, hors taxes, avec la devise implicite (euro) | F19 (lots ultérieurs) |
| M-07 | **Heures** : un instant est enregistré en temps universel et affiché à l'heure de Paris ; une **date de vente** est une date locale sans heure | F03 |
| M-08 | **Une installation = un groupement** : pas de champ « groupement » ; les fermes sont séparées par le champ *ferme* et par les droits vérifiés côté serveur | DURE-06 ; F02-R02 |
| M-09 | **Rien de propre à l'association écrit en dur** : noms, horaires, tournées, zones, seuils, motifs, modèles de messages sont des **réglages** ou des fiches de référentiel | DURE-05 |
| M-10 | **Clé unique par demande d'écriture** : une demande rejouée (réseau coupé, double appui) n'a d'effet qu'une fois ; la réponse de la première est renvoyée | F25-R06 ; E-30 |
| M-11 | Données personnelles (nom, adresse électronique, téléphone d'un utilisateur) : seulement dans la base, jamais dans le dépôt, les journaux techniques ni les messages d'erreur | E3 ; règle 5 du projet |

Types utilisés ci-dessous : *texte*, *entier*, *booléen*, *date* (sans heure), *instant* (date et heure), *liste* (valeurs fixées dans le code ou par un réglage, dites ci-dessous), *lien* (vers un autre objet), *document* (structure libre, pour les réglages et l'historique), *fichier* (image compressée).

## 2. Socle : personnes, droits, historique (lot 0)

### Utilisateur
| Champ | Type | Contraintes |
|---|---|---|
| nom affiché | texte | obligatoire |
| adresse électronique | texte | unique, sert à se connecter ; jamais affichée à une autre ferme |
| double authentification | document chiffré | obligatoire pour tous (F02-R04) ; secret jamais lisible par l'API |
| état | liste : actif, suspendu, retiré | retiré = plus aucune connexion (F02-R08, F02-T05) |
| dernier accès | instant | |

### Attribution de rôle
Un utilisateur peut avoir plusieurs rôles (F02-R05 : jamais de compte partagé).
| Champ | Type | Contraintes |
|---|---|---|
| utilisateur | lien | obligatoire |
| rôle | liste : ferme, coordination, bâtiment (chauffeur-livreur), bureau (lecture), administration | |
| ferme | lien | obligatoire si le rôle est « ferme », interdit sinon |
| droit S « saisir pour contrôle » | booléen | donné par le bureau (F02-R13) |
| du, au | date | « au » vide = sans fin |
Contrainte : un utilisateur ne peut donner un rôle qu'il n'a pas, ni le rôle « bureau » s'il est coordinateur (F02-R06, F02-T04).

### Accès de service (assistant IA ou programme)
| Champ | Type | Contraintes |
|---|---|---|
| nom | texte | |
| personne responsable | lien vers Utilisateur | obligatoire (F25-R10) |
| rôle et ferme | comme l'attribution de rôle | périmètre de l'accès (F25-R17) |
| niveau d'autorisation | liste : 1 lire, 2 préparer, 3 valider | **1 par défaut** (F25-R11) ; le niveau 4 « engager » n'est jamais donné à un accès de service (F25-R13) |
| limites d'appels | document | réglage du bureau (F25-R18) |
| état | liste : actif, suspendu, révoqué | suspension automatique sur action anormale (F25-R19) |
Le secret de l'accès est montré **une seule fois** à la personne qui le crée, puis seulement son empreinte est gardée ; Claude ne le voit jamais.

### Ligne d'historique (M-04)
objet (type et identifiant), action, avant (document), après (document), auteur (utilisateur ou accès de service), personne qui a confirmé (si assistant), voie (écran, API, assistant), clé de la demande, instant. **Aucune modification ni suppression possible**, y compris par l'administration.

### Journal des accès et des exports
utilisateur ou accès, action (connexion, échec de connexion, export, changement de droit), instant, résultat. Gardé 12 mois au moins (F24-R08).

### Clé de demande (M-10)
clé, auteur, action, empreinte du contenu, réponse, instant. Unique par (auteur, clé). Gardée 30 jours au moins.

### Réglage
clé (par exemple « contrôle.relevé.seuil_écart »), valeur (document), valable à partir du, auteur. Un changement crée une nouvelle ligne datée ; l'ancienne reste (F03-R11).

## 3. Référentiels (lot 1)

### Ferme
| Champ | Type | Contraintes |
|---|---|---|
| nom | texte | obligatoire |
| **nom court** | texte | obligatoire, **unique**, 20 caractères au plus ; affiché sur les lots, au bâtiment et sur l'étiquette (E-29) |
| état | liste : active, suspendue, sortie | suspendue = ne peut pas offrir (F01-R08, F01-T06) ; sortie = lecture de son historique seulement |
| secteur de livraison | lien vers Secteur | sert au calendrier (E-22) |
| nom masqué aux clients | booléen | F01-R09 |
| références anciennes | Zandoly, Socleo, OTF : textes | pour la reprise (F01-R06) ; uniques quand renseignées |

### Famille
nom (unique), ordre d'affichage.

### Produit planifiable
| Champ | Type | Contraintes |
|---|---|---|
| nom | texte | unique parmi les actifs |
| famille | lien | obligatoire |
| unité de planification | liste : colis, kg, pièce | question ouverte « colis ou kg » : réglable par produit planifiable |
| actif | booléen | seuls les actifs se planifient (F04-R04) |
| référence Zandoly | texte | reprise |

### Emballage (type de caisse)
code (unique : PB, PH, GB, GH, et autres si besoin), nom (« petite basse »…), contenance, valeur de consigne (centimes, peut rester vide). F01-R13, E-05.

### Conditionnement
| Champ | Type | Contraintes |
|---|---|---|
| nom | texte | « colis 10 kg », « botte de 6 »… |
| unités par colis | entier | |
| poids net par colis | entier (grammes) | |
Le type de caisse n'est **pas** porté par le conditionnement, car un même conditionnement (« colis 10 kg ») peut aller en caisse PH pour un produit et GH pour un autre : il est porté par le produit (ci-dessous).

### Produit (ce qui se vend)
| Champ | Type | Contraintes |
|---|---|---|
| produit planifiable | lien | obligatoire (F01-R02) |
| conditionnement | lien | obligatoire |
| débouché réservé | lien vers Débouché | vide = tous les débouchés permis |
| libellé | texte | dit en clair ce qui le distingue de ses variantes (F01-R03) |
| unité de stock | liste : kg, pièce | F01-R05 |
| poids par colis | entier (grammes) | obligatoire pour l'unité kg |
| zone par défaut | lien vers Zone | F01-R12 |
| type de caisse | lien vers Emballage | fixé par la norme de l'association pour ce produit dans ce conditionnement (E-05, E-06) ; vide si **sans caisse** (sacs, filets, sachets…) |
| caisse à préciser | booléen | vrai quand la norme ne dit rien (E-06) ; l'écran affiche « caisse à préciser » |
| durée de conservation type | entier (jours) | sert à proposer la DLC ou la DDM |
| géré par lot | booléen | vrai par défaut (F12-R01) |
| actif | booléen | **jamais supprimé** (F01-R07) ; désactivation refusée s'il est dans une offre ouverte (F01-T03) |
| références anciennes | Zandoly, Socleo, OTF | reprise (F01-R06) |
Contrainte d'unicité : (produit planifiable, conditionnement, débouché réservé) parmi les produits actifs (F01-T01, F01-T02).

### Débouché
code (unique), nom (magasin, restauration collective, transformation, maraîchers… F01-R10), ordre d'affichage.

### Site et zone
Site : nom, rôle (plateforme principale, plateforme secondaire). Zone : site, nom (chambre froide, chambre chaude, entrepôt), ordre de relevé. Unicité (site, nom).

### Secteur
nom (unique). Rattache les fermes au jour et au lieu de leur livraison (E-22).

## 4. Circuit des requêtes (lot 2)

### Requête
| Champ | Type | Contraintes |
|---|---|---|
| type | liste : relevé de stock, lot non prévu, (plus tard) changement de disponibilité, aléa de planification, positionnement sur un lot, comptage d'inventaire, colis non conforme, proposition d'un assistant | CTRL-10, CTRL-11 |
| état | liste : brouillon, envoyée, en contrôle, validée, validée en partie, renvoyée, annulée | |
| auteur | lien vers Utilisateur ou Accès de service | |
| ferme concernée | lien | vide pour le stock du bâtiment |
| zone | lien | pour un relevé |
| saisie le | instant | **moment de la saisie sur l'appareil**, même hors ligne (CTRL-05) |
| reçue le | instant | arrivée au serveur |
| clé de l'appareil | texte | unique : un renvoi ne crée pas de doublon (E-30, CTRL-08) |
| contrôlée par, contrôlée le | lien, instant | **jamais l'auteur** (CTRL-06, CTRL-T04) |
| commentaire | texte | données, jamais des instructions (F25-R09) |

### Ligne de requête
| Champ | Type | Contraintes |
|---|---|---|
| requête | lien | |
| lot visé | lien vers Lot | vide pour un lot non prévu |
| produit, ferme proposés | liens | pour un lot non prévu ; ferme vide = « à identifier » (E-25) |
| quantité saisie | entier (colis) | |
| poids saisi | entier (grammes) | facultatif |
| « non trouvé » | booléen | lot absent au relevé |
| quantité théorique | entier (colis) | **calculée à l'instant de la saisie** (CTRL-03, CTRL-07) |
| écart | entier | saisie − théorique ; couleur à l'écran |
| état de la ligne | liste : en attente, validée, renvoyée | validation partielle possible (CTRL-04) |
| commentaire du contrôle | texte | renvoi avec commentaire (CTRL-T03) |

### Réglage du contrôle (CTRL-09)
Pour chaque type de requête : rôles qui saisissent, rôle qui contrôle, suppléant, seuil d'écart au-delà duquel la ligne ne se valide pas en un geste, délai avant alerte (24 h proposé, CTRL-02). Valeurs de départ : le bâtiment saisit, la coordination contrôle.

## 5. Stock (lot 3)

### Lot
| Champ | Type | Contraintes |
|---|---|---|
| numéro | texte | **unique**, court et lisible (par exemple « L-26-00123 ») ; c'est le code-barres de l'étiquette (E-23) |
| produit | lien | obligatoire |
| ferme | lien | obligatoire, sauf lot non prévu encore « à identifier » (il n'entre au stock qu'une fois la ferme choisie, E-25) |
| type de stock | liste : courte durée, longue conservation, achat-revente, dépôt-vente (D-080 ; au code depuis D-083, migration 0016) | F12-R02 ; règle des 15 jours / 7 jours proposée puis confirmée (D-081 ; au code depuis D-085, migration 0017) |
| entré le | date | |
| DLC ou DDM | date | facultative |
| zone | lien | |
| origine | liste : réception, trouvé au relevé, reprise de Zandoly, déclaration de longue conservation | E-25 ; F23 |
| campagne, nombre de palox, commentaire | lien, entier, texte | longue conservation (F12-R12) |
| quantité initiale | entier (colis) ; poids initial (grammes) | |
Le **niveau** d'un lot n'est pas un champ saisi : c'est la somme de ses mouvements (F12-R03), recalculée et vérifiée par un test. Un lot à zéro reste visible (F12-R04).

### Mouvement de stock
| Champ | Type | Contraintes |
|---|---|---|
| lot | lien | obligatoire |
| type | liste : entrée, sortie, transfert de zone, recalage par relevé, perte, retour à la ferme, correction | F12-R03 ; recalage = D-035 |
| quantité | entier signé (colis) ; poids signé (grammes) | jamais nul |
| prend effet le | instant | moment de la saisie (CTRL-05) |
| motif | texte ou liste | obligatoire pour perte, correction, recalage |
| requête d'origine | lien vers Ligne de requête | obligatoire pour un recalage |
| zone de départ, zone d'arrivée | liens | pour un transfert |
Un mouvement ne se modifie jamais : une erreur se corrige par un mouvement inverse motivé.

### Photo
fichier (image compressée sur le téléphone, 300 Ko au plus), prise le, auteur, **lot** (obligatoire une fois la requête validée) et ligne de requête d'origine (E-27). Rangée dans la base au départ (une pièce de moins, DURE-01).

### Charge d'une perte (règle des 15 jours, D-081, D-085)
Une par perte d'un lot de courte durée, écrite avec le mouvement, jamais modifiée : mouvement, lot, ferme, entré le, sorti le, âge en jours, **proposée** (ferme ou association, d'après l'âge : moins de 15 jours = ferme), **retenue** (confirmée ou changée par la coordination), motif du changement (obligatoire si retenue ≠ proposée), récupérable jusqu'au (sorti le + 7, seulement si la ferme porte la perte), confirmée par. La ferme voit la charge retenue et le délai, pas le motif ni la personne.

### Justificatif de perte (E-28)
lot, ferme, texte pré-rempli (lot, produit, attendu, compté, perte en colis et en kg, constat, photos), état (brouillon, relu, envoyé), relu par, envoyé par, envoyé le. **L'envoi est une action de niveau 4** : rien ne part sans validation humaine dans l'écran.

### File d'envoi du téléphone (hors ligne, E-30)
Sur le téléphone seulement, pas dans la base du serveur : requêtes et photos en attente, avec leur clé d'appareil, leur instant de saisie, le nombre d'essais, le dernier essai. **Aucun effacement avant la réponse « reçu » du serveur** ; compteur « en attente d'envoi » toujours visible ; alerte au téléphone et à la coordination si rien n'est parti au bout de 24 h. Avant d'entrer en chambre froide, le téléphone garde une copie des lots attendus de la zone.

## 6. Calendrier en réglages (lot 4)

### Tournée type
| Champ | Type | Contraintes |
|---|---|---|
| nom | texte | unique |
| jour de livraison aux clients | liste : lundi à samedi | |
| débouchés servis | liens | |
| limite des offres | jour relatif (J−n) et heure | F03-R03 |
| bon de commande aux fermes | jour relatif et heure | |
| valable du, au | date | un changement est daté et ne touche pas les dates déjà ouvertes (F03-R11) |

### Livraison par secteur
tournée type, secteur, jour relatif de livraison de la ferme, heure de début et de fin, site de livraison. Permet le cas « livraison client le mercredi, la ferme livre le jeudi » (E-22).

### Date de vente
date, tournée type, débouché, limite des offres (instant calculé), bon de commande (instant calculé), état (ouverte, fermée, annulée, déplacée). Générée **quatre semaines à l'avance** (F03-R02, réglage) ; unicité (date, tournée type, débouché).

### Indisponibilité de ferme
ferme, du, au, motif. Pas de rappel ni d'attribution pendant la période (F03-R07, F03-T04).

### Jour férié
date, règle (avancer, reculer, supprimer), choisie par le bureau (F03-R08).

## 7. Catalogue des actions de l'API (lots 0 à 4)
Chaque geste d'écran correspond à une action (F25-R01, F25-T01). Colonne « Niveau » : niveau d'autorisation exigé **d'un assistant** (F25-R27 : 1 lire, 2 préparer, 3 valider, 4 engager) ; pour une personne, seul compte son rôle. Toute action d'écriture accepte le mode **simulation** (F25-R25) et une **clé de demande** (M-10).

| Action | Effet | Rôles qui peuvent | Niveau |
|---|---|---|---|
| moi.lire | ses rôles, sa ferme, ses droits | tous | 1 |
| historique.lire | historique d'un objet | coordination, bureau, administration ; ferme pour ses objets | 1 |
| export.complet | toutes les données, formats ouverts | administration, bureau | 4 |
| utilisateurs.inviter / changer_roles / retirer | gestion des personnes | administration ; coordination pour les rôles « ferme » et « bâtiment » | 4 |
| acces_service.creer / suspendre / revoquer | accès d'un assistant | administration, bureau | 4 |
| reglages.lire | réglages en vigueur | tous (selon le réglage) | 1 |
| reglages.modifier | nouveau réglage daté | coordination, bureau selon la clé | 3 |
| fermes.lister / lire | fiches des fermes | coordination, bureau ; ferme : la sienne seulement | 1 |
| fermes.creer / modifier / changer_etat | fiche ferme | coordination | 3 |
| produits.lister / lire (et familles, produits planifiables, conditionnements, emballages, débouchés, zones, secteurs) | référentiels | tous | 1 |
| produits.creer / modifier / desactiver (idem pour les autres référentiels) | référentiels | coordination | 3 |
| produits.importer | import d'une liste de produits, toujours simulé d'abord | coordination, administration | 3 |
| requetes.lister_miennes / a_controler | listes CTRL-12 | auteur ; contrôleur | 1 |
| requetes.creer_brouillon / modifier_brouillon / envoyer | saisie, puis envoi en contrôle ; aucun effet sur les données officielles | rôles du réglage CTRL-09 | 2 |
| requetes.annuler | annule sa requête non contrôlée | auteur | 2 |
| requetes.valider_lignes | valide toutes les lignes sans écart, ou les lignes choisies ; crée les mouvements | contrôleur, jamais l'auteur | 3 |
| requetes.renvoyer_ligne | renvoi avec commentaire | contrôleur | 3 |
| stock.lots.lister / lire / tracer | lots, niveau, historique, traçabilité | coordination, bâtiment, bureau ; ferme : ses lots | 1 |
| stock.niveau_a_date | niveau à une date, y compris aujourd'hui (F12-R15) | idem | 1 |
| stock.lots.creer | entrée directe d'un lot (en attendant la réception, lot 9 et suivants) | coordination | 3 |
| stock.transferer | changement de zone | coordination, bâtiment (en requête) | 3 |
| stock.corriger | mouvement de correction motivé | coordination | 3 |
| stock.photo.ajouter | photo rattachée à une ligne de requête ou à un lot | bâtiment, coordination | 2 |
| stock.justificatif_perte.preparer | brouillon pré-rempli | coordination | 2 |
| stock.justificatif_perte.envoyer | envoi à la ferme | coordination, dans l'écran | 4 |
| calendrier.tournees.lister / dates_vente.lister | calendrier | tous ; ferme : ses dates | 1 |
| calendrier.tournees.creer / modifier | tournées types, livraisons par secteur, jours fériés | coordination | 3 |
| calendrier.dates_vente.generer / fermer / deplacer | dates de vente | coordination | 3 |
| calendrier.indisponibilite.declarer / retirer | indisponibilité d'une ferme | ferme (la sienne), coordination | 2 pour la ferme, 3 pour la coordination |
| idees.signaler | boîte à idées (F24-R09) | tous | 2 |

## 8. Objets esquissés pour les lots 5 à 13 (à figer après les retours)
| Objet | Champs pressentis | Question qui peut le changer |
|---|---|---|
| Offre, ligne d'offre | ferme, date de vente, débouché, état (brouillon, envoyée, validée, close), mot pour la coordination (facultatif, F05-R11) ; produit, quantité en colis | retours des producteurs (E-21, E-22) |
| Campagne | année, du, au, état | — |
| Lot de planification | campagne, produit planifiable, débouché (ou commun), quantité par mois, période, unité | lots par débouché ou communs ; colis ou kg |
| Part de lot | lot de planification, ferme, fraction (¼, ½, ¾, 1 ou autre), état ; la planification de la ferme **se déduit** des parts (E-10 : aucune double saisie) | parts autres que lot entier ou demi-lot |
| Aléa de planification | requête de type « aléa » : mois, pourcentage, motif (mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre), commentaire (E-15, E-16) | — |
| Prix | produit, débouché (vide = tous), prix client HT commission incluse (centimes), valable du, saisi par (E-04) | un prix par débouché ; qui saisit |
| Mercuriale | date de vente, débouché, version, publiée le, lignes | retours |
| Commande de stock | ferme, produit, quantité, date et créneau de livraison (réglage), heure limite de réponse (réglage), état (envoyée, « je livrerai », « je livrerai une partie », « je ne peux pas » avec motif, livrée) ; pour une réponse partielle : quantité promise par ligne (jamais au-dessus de la quantité demandée), motif, mot, quand et par qui (E-18, E-19, F12-R24, D-084) | horaires ; heure limite (Q-059) |
| Inventaire | zones, état, lignes en requête (F13-R17) | procédure avec Romain |
| Véhicule (jauge des camions, D-086 ; plusieurs, D-089) | nom, capacité en équivalent GH (décimal, peut rester vide), charge utile (kg, peut rester vide), réserve en équivalent GH et en kg (0 par défaut ; capacité disponible = capacité − réserve), avec des réserves par période datée et un changement possible sur la tournée du jour (tracé), actif, valable du (une capacité changée ne réécrit pas les jauges passées) | capacités réelles (Q-060) |
| Compléments pour la jauge | sur *Emballage* (déjà codé au lot 1.2) : coefficient en équivalent GH (fraction exacte, saisie comme « 3 GB = 2 GH » ; GH = 1, départ GB = 2/3, PH = 1/2, PB = 1/3) poids à vide (grammes, vide au départ) et place d'une caisse vide empilée (équivalent GH, par défaut celle d'une caisse pleine) ; sur *Produit* : encombrement en équivalent GH, pour un produit sans caisse ; sur la tournée du jour : jauge au départ gardée (volume, poids, pourcentages, « incomplète ») et état constaté au chargement (F16-R11) | coefficients et poids mesurés (Q-060) |
| Chargement en plus (D-087) | tournée du jour (ou tournée type, s'il revient chaque semaine), libellé, quantité (caisses par type ou équivalent GH), poids (kg), arrêt de chargement, arrêt de dépose, saisi par ; le **transit entre tournées** n'est pas saisi : il se déduit des commandes et bons de commande lus (F15-R21) | Q-061 |
| Planification et offres reprises | copie lisible des planifications, offres et ventes de Zandoly, sans recalcul | plan de reprise (F23) |

## 9. Correspondance avec Zandoly (structure seulement)
| Zandoly (table extraite le 3/12/2026) | Le Cageot | Remarque |
|---|---|---|
| fournisseur (« supplier ») | Ferme | le nom court est à créer (E-29) |
| groupe de produits (« item group ») | Famille | |
| produit planifiable (+ liste des produits rattachés) | Produit planifiable | |
| article (« item ») | Produit + Conditionnement | le conditionnement est lu dans le libellé : à vérifier produit par produit |
| entrepôt (« warehouse ») | Site et Zone | |
| campagne de production | Campagne | |
| planification (+ quantités par période) | Planification reprise (lecture), puis lots de planification | la nouvelle planification se fait par lots (E-09) |
| offre (+ lignes de produit) | Offre reprise (lecture) | |
| longue conservation (+ commandes de stock long) | Lot de type « longue conservation » + mouvements | niveau de départ = inventaire complet du jour de bascule, pas la « quantité restante » (plan de reprise, principe 4) |
| commande | à décider (rôle des « commandes » à confirmer avec Romain) | ventes de mai 2023 à début décembre 2026 dans la copie complète de la base (D-075) ; reprises en totaux (plan de reprise, ligne 11) |
Le détail (ordre, transformations, contrôles) est dans le [plan de reprise](plan-reprise-zandoly.md) ; les totaux de contrôle réels sont tenus hors dépôt.
