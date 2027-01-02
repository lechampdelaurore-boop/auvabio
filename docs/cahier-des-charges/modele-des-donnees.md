# Modèle des données du premier chantier (sous-étape 9.5)

Statut : **version 1, figée pour les lots 0 à 4** du premier chantier, complétée le 11/12/2026 pour le lot 14 (§ 10, D-107) (D-033, découpage : [premier-chantier-lots.md](premier-chantier-lots.md)) ; rédigée le 5/12/2026 en Opus 5.5 · Élevé ; décision D-043. Les objets des lots 5 à 13 sont **esquissés** (§ 8) et seront figés après les retours sur la maquette. Ce modèle précise le cadre commun § 5 ; en cas d'écart, il l'emporte pour le premier chantier. Aucune donnée réelle : les exemples sont fictifs.

**28/12/2026 (D-218) : lecture par l'API d'OTF dépassée.** Là où ce modèle prévoit de lire plus tard les commandes par l'API d'OTF (§ 10, OFF-10, MER-04), le Cageot les lit dans OTF même, puisqu'il entre dans son code source (D-142).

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
| unité de planification | liste : colis, kg, pièce | **kg ou pièce**, comme dans Zandoly (Q-067, D-110) ; « colis » reste possible mais n'est pas proposé par défaut |
| conditionnement de référence | lien vers un produit (conditionnement) du même produit planifiable, facultatif | sert seulement à afficher l'équivalent approximatif en colis (D-110) ; choisi par la coordination |
| actif | booléen | seuls les actifs se planifient (F04-R04) |
| référence Zandoly | texte | reprise |

### Emballage (type de caisse)
code (unique : PB, PH, GB, GH, et autres si besoin, dont les planches ou dessous de pile, les palettes EUR consignées et les palettes non consignées, F18-R15), nom (« petite basse »…), contenance, valeur de consigne (centimes, peut rester vide). F01-R13, E-05. Consigne facturée ou non : réglage daté `emballages.consigne` (case « facturer la consigne des caisses », date de départ, case « facturer le solde d'ouverture », délai de restitution en jours, 90 au départ, F18-R24), lu par toute règle de consigne (F18-R23, D-147, D-148) ; objets de la consigne (état de consigne, solde consigné, solde d'ouverture) à figer à l'ouverture du lot.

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
Contrainte d'unicité : (produit planifiable, conditionnement, débouché réservé, libellé sans tenir compte des majuscules ni des espaces autour) parmi les produits actifs (F01-T01, F01-T02, F01-T07) ; le libellé y entre depuis D-134 (réponse à Q-005 : un calibre, une variété ou un produit en conversion sont des produits distincts).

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
| type de stock | liste : courte durée, longue conservation, achat-revente, dépôt-vente (D-080 ; au code depuis D-083, migration 0016) | F12-R02 ; règle des 15 jours / 7 jours proposée puis confirmée (D-081 ; au code depuis D-085, migration 0017) ; « achat-revente » sans usage, retrait proposé (D-249) |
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
date, tournée type, débouché, début (facultatif) et limite des offres, début et fin (facultatifs) des commandes des clients, bon de commande (instants calculés, réglables pour une date), jour de livraison des fermes par secteur s'il diffère de la règle, réglée à la main (oui ou non), état (ouverte, fermée, annulée, déplacée). Générée **quatre semaines à l'avance** (F03-R02, réglage) ; unicité (date, tournée type, débouché).

### Indisponibilité de ferme
ferme, du, au, motif. Pas de rappel ni d'attribution pendant la période (F03-R07, F03-T04).

### Jour férié
date, nom, suit les routines (oui ou non), règle sans routine (choisir, avancer, reculer, supprimer) (F03-R08).

### Routine d'un jour férié
tournée type, jour de la semaine férié, écart entre le jour férié et la livraison, annulation ou décalage de la livraison, moments changés, jour de livraison des fermes par secteur ; unicité (tournée type, jour de la semaine, écart) (F03-R12).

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
Les lignes « Véhicule », « Compléments pour la jauge » et « Chargement en plus » sont **figées au § 10** (lot 14, D-107), qui l'emporte. La ligne « Offre, ligne d'offre » est **figée au § 11** (lot 5, D-120), qui l'emporte. Les lignes « Prix » et « Mercuriale » sont **figées au § 12** (lot 7, D-121), qui l'emporte. La ligne « Commande de stock » est **figée au § 13** (lot 8, D-122), qui l'emporte. Les lignes « Campagne », « Lot de planification », « Part de lot » et « Aléa de planification » sont **figées au § 14** (lot 6, D-123), qui l'emporte. L'aide aux entrées en stock (F12-R19 à R23) est **figée au § 15** (lot 10 bis, D-124).
| Objet | Champs pressentis | Question qui peut le changer |
|---|---|---|
| Offre, ligne d'offre | ferme, date de vente, débouché, état (brouillon, envoyée, validée, close), mot pour la coordination (facultatif, F05-R11) ; produit, quantité en colis | retours des producteurs (E-21, E-22) |
| Campagne | année, du, au, état | — |
| Lot de planification | campagne, produit planifiable, débouché (ou commun), quantité par mois, période, unité | lots par débouché ou communs ; unité : celle du produit planifiable, kg ou pièces (D-110) |
| Part de lot | lot de planification, ferme, fraction (¼, ½, ¾, 1 ou autre), état ; la planification de la ferme **se déduit** des parts (E-10 : aucune double saisie) | parts autres que lot entier ou demi-lot |
| Aléa de planification | requête de type « aléa » : mois, pourcentage, motif (mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre), commentaire (E-15, E-16) | — |
| Prix | produit, débouché (vide = tous), prix client HT commission incluse (centimes), valable du, saisi par (E-04) | un prix par débouché ; qui saisit |
| Mercuriale | date de vente, débouché, version, publiée le, lignes | retours |
| Commande de stock | ferme, produit, quantité, date et créneau de livraison (réglage), heure limite de réponse (réglage), état (envoyée, « je livrerai », « je livrerai une partie », « je ne peux pas » avec motif, livrée) ; pour une réponse partielle : quantité promise par ligne (jamais au-dessus de la quantité demandée), motif, mot, quand et par qui (E-18, E-19, F12-R24, D-084) | horaires ; heure limite (Q-059) |
| Inventaire | zones, état, lignes en requête (F13-R17) ; relevé par zone complété au § 16 (lot 9, D-125) | procédure avec l'employé de la coordination |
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
| commande | à décider (rôle des « commandes » à confirmer avec l'employé de la coordination) | ventes de mai 2023 à début décembre 2026 dans la copie complète de la base (D-075) ; reprises en totaux (plan de reprise, ligne 11) |
Le détail (ordre, transformations, contrôles) est dans le [plan de reprise](plan-reprise-zandoly.md) ; les totaux de contrôle réels sont tenus hors dépôt.

## 10. Lot 14 : logistique et préparation (ensemble séparé, D-091, D-107)
Statut : **version 1, figée pour le lot 14** (11/12/2026, Opus 5.5 · Élevé, D-107). Elle remplace, pour ce lot, les lignes « Véhicule », « Compléments pour la jauge » et « Chargement en plus » du § 8. Exemples et chiffres : [scénarios du lot 14](scenarios/lot-14.md), entièrement fictifs.

### 10.1 Règles propres au lot 14
| N° | Règle | Source |
|---|---|---|
| LOG-01 | **Ensemble séparé** : ses tables portent toutes le préfixe « logistique_ » (dans le schéma commun de la base, pour que la sauvegarde, la restauration et les essais les couvrent comme les autres) ; **aucune clé étrangère** vers les autres tables du Cageot ; un produit, une ferme, un client ou une personne y est désigné par sa **référence** (identifiant), lue par une action de l'API (§ 7, § 10.8). Le code est rangé dans un dossier à part, avec un cœur de calcul sans base de données ni écran. Ainsi l'ensemble peut rejoindre OTF plus tard sans être réécrit | D-091, D-092 |
| LOG-02 | Il **utilise le socle** comme tous les lots : comptes et droits, historique non effaçable (M-04), clé unique par demande (M-10), mode simulation, circuit des requêtes (§ 4) ; les anomalies de préparation, les réserves, les ventes à la sauvette et les écarts de fin de tournée passent par ce circuit | D-059, CTRL-06 |
| LOG-03 | Les **commandes**, les **clients** et la **répartition** sont **lus** dans l'outil de vente, jamais créés ni modifiés (lecture seule, D-077, F21) ; une lecture donne une **copie de lecture** datée, remplacée à la lecture suivante, jamais renvoyée à l'outil de vente | D-077, D-092 |
| LOG-04 | **Volumes en fractions exactes** d'équivalent caisse GH (numérateur et dénominateur entiers) : 9 PB + 2 PH + 3 GB = 6 GH tout juste, sans erreur d'arrondi ; affichage arrondi au dixième seulement à l'écran ; poids en grammes entiers (M-05) | F15-T14 |
| LOG-05 | **Rien n'est deviné** (F15-R15, F15-R16, F15-R18) : une donnée inconnue (coefficient, poids à vide, encombrement, poids par colis, capacité) rend la jauge « incomplète » et la liste de ce qui manque est donnée | D-086 |
| LOG-06 | **Réglages datés** : une capacité, une réserve, un coefficient ou un poids à vide changé vaut **à partir de sa date** ; la jauge d'une tournée se calcule avec les réglages **du jour de la tournée**, et la jauge au départ est gardée telle quelle | F15-R17, F15-T11 |
| LOG-07 | **Données personnelles des clients** (nom, adresse, téléphone, observations, position) : seulement dans la base, visibles de la coordination et du chauffeur du jour ; jamais dans le dépôt, les journaux techniques ni les messages d'erreur (M-11) | F15 § 3, F17 § 3 |

### 10.2 Véhicules et jauge (lot 14.2)
**Véhicule** : nom (unique), actif, version.

**Capacité de véhicule** (une ligne par changement, jamais modifiée) : véhicule, valable du, capacité en équivalent GH (fraction, **peut rester vide**), charge utile en grammes (peut rester vide), réserve par défaut en équivalent GH et en grammes (0 par défaut). Capacité disponible = capacité − réserve (F15-R17). Capacité vide = jauge sans pourcentage ni couleur (F15-R18).

**Réserve par période** (revient chaque année) : véhicule, du (jour et mois), au (jour et mois, peut passer le 31 décembre), réserve en équivalent GH et en grammes, valable du. Sur une date, la période qui la contient l'emporte sur la réserve par défaut ; la réserve du jour d'une tournée (§ 10.4) l'emporte sur les deux (F15-T17).

**Caisse pour la jauge** (une ligne par changement, par **code** d'emballage : GH, GB, PH, PB…) : valable du, coefficient en équivalent GH (fraction ; GH = 1 ; départ GB = 2/3, PH = 1/2, PB = 1/3, D-089), poids à vide en grammes (vide = inconnu), place d'une caisse vide en équivalent GH (vide = celle d'une caisse pleine). Rangé dans l'ensemble séparé, et non sur la fiche *Emballage* comme l'esquissait le § 8, pour que l'ensemble se déplace seul (LOG-01).

**Encombrement d'un produit sans caisse** (une ligne par changement) : référence du produit, valable du, encombrement en équivalent GH (fraction).

**Seuils de couleur** : réglage du socle « logistique.jauge.seuils » (orange 90 %, rouge 100 % au départ, F15-R04), daté comme tout réglage.

**Ce que la jauge rend** (calcul, rien d'enregistré sauf au départ) : volume et poids **au plus haut** le long du trajet, l'arrêt où ce plus haut est atteint, la part « dont transit », la capacité disponible, la réserve à part, les pourcentages, la couleur (la plus chargée des deux mesures), « incomplète » avec le nombre de colis non comptés et la liste des causes. Le trajet part de la plateforme (tout ce qui est à livrer est chargé), chaque livraison retire, chaque collecte, reprise de caisses ou chargement en plus ajoute, jusqu'au retour (F15-R19).

### 10.3 Commandes lues dans l'outil de vente (lot 14.3)
**Source de commandes** (la « prise » de D-105) : une interface unique, avec deux réalisations : la **source fictive** (données inventées, pour le développement et les essais) et, plus tard, la **source OTF** (API d'OTF en lecture, après l'accès à l'API, F21) ; seul l'adaptateur changera avec les réponses du développeur d'OTF (questions L14-01 à L14-17, D-105). Même forme de réponse pour les deux : **lecture groupée par date de livraison** (toutes les lignes d'un jour, pas un appel par vente, question L14-16), par pages de 500 éléments au plus, reprise par « identifiant supérieur à » (F21).

**Client lu** : référence dans l'outil de vente, nom, adresse de livraison, téléphone, observations de livraison, lu le ; copie de lecture pour les tournées du jour (téléphone du livreur hors ligne), remplacée à chaque lecture. **Complément de client** tenu par Le Cageot (D-105) : seulement ce qui manque dans l'outil de vente, et toujours la **position** (latitude, longitude, F17-R18). Une donnée absente est « à préciser », jamais inventée. Données personnelles : LOG-07.

**Commande lue** : source, référence dans l'outil de vente, jour de livraison, référence du client, état (active, annulée), lue le, empreinte du contenu (pour voir qu'elle a changé). **Ligne lue** (format neutre de D-105) : commande, référence de la ligne, référence du produit **dans l'outil de vente** (rapprochée du produit du Cageot par sa référence OTF, F01-R06), libellé, référence de la **ferme** qui sert la ligne, colis (entier), unités (entier, facultatif), **provenance** : **stock**, **apport du jour** (le « transit » au premier sens, D-092) ou **à préciser** (D-105) ; d'où l'outil de vente tire la provenance reste à voir avec le développeur d'OTF (question L14-03).

**Lecture** (journal) : commencée le, finie le, source, jour lu, appels faits, éléments lus, dernier identifiant lu, résultat (complète, arrêtée par le quota, erreur).

**Compteur d'appels à l'outil de vente** (F21-R05, F21-R06, règle 5 du projet) : un seul compteur pour toute l'association, toutes fonctions confondues ; jamais plus de **8 appels par seconde** ni **30 par minute** ; **budget du jour** de 100 appels (offre Gestion), partagé en parts (60 % commandes, 20 % clients et produits, 20 % de réserve, réglables) ; arrêt à **90 %** du budget avec une alerte ; limites et parts sont des réglages ; les appels du jour sont comptés dans la base (un redémarrage ne remet pas le compteur à zéro). Un appel refusé par le compteur **attend** (seconde, minute) ou **s'arrête** (budget du jour), jamais ne passe. Limites et parts : réglage du socle « logistique.appels.limites » ; jamais plus de 8 par seconde, même par réglage ; un réglage illisible garde les limites de départ. Une lecture n'applique les commandes que si elles ont toutes été lues (sinon une commande pas encore lue passerait pour « absente ») ; les coordonnées des clients s'appliquent au fil de l'eau.

### 10.4 Tournées (lot 14.4)
**Tournée type de livraison** (F15-R01) : nom (unique), jours de livraison (lundi à samedi, un ou plusieurs), véhicule habituel, **zone** (code court, par exemple un numéro de département, sert au sens du transit : « transit 03 vers 63 »), actif, version. À ne pas confondre avec la tournée type du **calendrier** (lot 4), qui règle les dates de vente : plusieurs tournées de livraison servent une même date de vente.

**Arrêt type** : tournée type, rang, nature : **client** (référence du client) ou **collecte** (libellé du point, références des fermes qui y remettent leurs colis, F15-R09). Un client inscrit dans deux tournées types du même jour est signalé (F15-R26).

**Chargement en plus** (F15-R22) : tournée du jour, ou tournée type s'il revient chaque semaine (alors proposé chaque jour, quantité changeable chaque jour) ; libellé, caisses par code (ex. 20 GH vides) ou volume en équivalent GH, poids en grammes, arrêt de chargement (départ ou rang), arrêt de dépose (rang ou retour), confirmé (pour un récurrent), saisi par.

**Tournée du jour** : jour, tournée type (vide = tournée **ponctuelle**, F15-R24), nom, véhicule (celui de la tournée type, changeable pour le jour), **réserve du jour** (facultative, avec son motif, tracée, F15-T17), état : **à valider**, **validée**, **partie**, **terminée** ; « à valider de nouveau » quand un changement suit une validation (F15-R25) ; **jauge au départ** gardée (document, F15-R20, F22-R08). Créée à partir de la tournée type et des commandes lues (F15-R02).

**Arrêt du jour** : tournée du jour, rang, nature (client ou collecte), référence, **hors tournée type** (signalé, F15-T01), état : à livrer, **livré**, non livré (motif). Un arrêt **livré** ne se retire plus, ne se déplace plus et ne change plus de rang (F15-R26).

**Client à placer** : se **calcule** (un client qui a une commande active du jour et n'a ni arrêt ni sortie). **Sortie** d'un client : jour, client, nature (transporteur, report), motif (obligatoire pour un report) ; se défait (« remettre à placer », F15-R25).

**Validation des tournées du jour** : jour, validée le, validée par ; impossible tant que la liste « à placer » n'est pas vide ; un changement ultérieur la remet « à valider de nouveau ».

Chaque changement (création, ajout, déplacement, retrait, ordre, véhicule, réserve) est tracé dans l'historique (M-04) avec son auteur, coordination ou livreur (F15-R26).

### 10.5 Liste de préparation (lot 14.5)
La **liste** se calcule à partir des lignes lues et des tournées du jour : une ligne par (tournée du jour, ligne lue), avec le produit, le client, la ferme, la provenance (S rond plein, T rond cerclé, D-097 ; « à préciser » signalée), les colis, les unités, le type de caisse, la zone et, plus tard, le lot à prendre (F09-R04). Les **tris** (produit, client par ordre alphabétique, livraison, fournisseur), l'**unité** (colis ou unités) et les **filtres** (stock seulement, transit seulement, clients, fermes) ne changent que la présentation (F16-R13, F16-R17 ; filtres « stock seulement » et « apports du jour seulement ») ; le dernier tri de chaque personne est gardé par l'écran (plus tard).

**Préparation** (une par tournée du jour) : état (**en cours**, **terminée**, figée ; **rouverte**), terminée le, par, rouverte le, par ; dernier envoi (pour qu'un nouvel envoi ne porte que ce qui a changé, F16-R20).

**État d'une ligne de préparation** (seulement ce qui a été touché) : préparation, référence de la ligne lue, cochée (par, le), anomalies.

**Prise d'un lot** (F16-R24, D-116 ; pas encore au code) : préparation, lot à prendre (produit, ferme, provenance et, pour le stock, lot), colis pris (de 0 au total du lot), par, le. Le total du lot se calcule à partir des lignes lues ; seule la prise est gardée.

**Anomalie de préparation** : ligne, nature (**manquant**, **refusé à l'agréage**, **quantité modifiée**, **autre lot**, **autre**), colis (au moins 1, au plus ce qui reste sur la ligne, F16-R21), commentaire, photo (refus à l'agréage), lot (autre lot), envoyée dans la requête n°, état (à envoyer, envoyée, validée, renvoyée).

**Transit entre départements** (F16-R22) : une ligne lue dont la ferme remet ses colis à un point de collecte d'une tournée d'une **autre zone** que celle de la tournée du client ; elle va dans un **bloc à part**, hors de l'avancement, avec le sens (« transit 03 vers 63 »). Règle de rapprochement à confirmer avec le chauffeur-livreur (Q-061, Q-063).

**Bon papier** (calcul) : mêmes lignes, blocs par groupe avec total (lignes, colis), « LISTE PARTIELLE » avec le filtre et « n lignes sur N » quand un filtre est appliqué (F16-R23).

### 10.6 Livraison, caisses, fin de tournée (lot 14.6)
**Livraison d'un arrêt** : arrêt du jour, état (livré, non livré), réceptionnaire (texte) ou **client absent** (photo du dépôt obligatoire, F17-R19), signature (fichier, facultative), motif du non livré, **note libre** (texte facultatif, pour information, F17-R22, D-116, pas encore au code), validée le, par, voie (téléphone, saisie différée F17-R09).

**Caisses d'une livraison** : par code (GH, GB, PH, PB, palox producteur, palox de l'association ; plus tard planches, palettes EUR consignées, palettes non consignées, jamais pré-remplies, F18-R15, D-116, pas encore au code) : **déposées** (pré-remplies d'après les lignes lues, moins les colis refusés ou manquants, F18-R10), **reprises** (saisies) ; enregistrées en **mouvements de caisses** (client, code, quantité signée, livraison) à la validation, une seule fois (F18-R04, F18-T03). Le **stock de caisses d'un client** est la somme de ses mouvements ; un stock qui deviendrait négatif **avertit sans bloquer** et l'écart est signalé (F18-R14).

**Réserve à la livraison** (F17-R16) : livraison, ligne lue, catégorie (manquant, détérioré, défaut de DLC ou DDM, défaut d'agréage, défaut d'étiquetage, autre), colis (au plus ce que la ligne compte, réserves déjà notées déduites), repris ou laissé (sans objet pour un manquant), commentaire (obligatoire pour « autre »), photo. Part en **requête** à la coordination à la validation de la livraison (F17-R15).

**Vente à la sauvette** (F17-R17, F17-R21) : livraison, référence du produit, référence de la ferme, colis, commentaire, caisse (code, ou « sans caisse ») ; part en requête ; la coordination l'ajoute à la commande dans l'outil de vente (à la main tant que l'écriture n'est pas permise).

**Fin de tournée** (F17-R08) : tournée du jour, compteur au départ (repris du dernier retour du véhicule), compteur au retour (obligatoire, pas inférieur au départ), kilomètres, heure de retour, caisses vides ramenées par code (pré-remplies d'après les reprises), écart par code ; un écart part en requête. Rouvrir une livraison rouvre la fin de tournée.

### 10.7 Requêtes du lot 14 (circuit du § 4)
| Type | Une ligne | Validation |
|---|---|---|
| anomalie_preparation | une anomalie (cible : la ligne de préparation) ; toutes les anomalies d'une préparation partent **ensemble** à « Préparation terminée », ou une seule avec « Envoyer maintenant » (F16-R16) | la coordination valide ou renvoie avec un commentaire ; une anomalie validée corrige la fiche du livreur, la synthèse transporteur et la jauge (« modifié à la préparation », F16-R21) |
| reserve_livraison | une réserve (cible : la ligne lue) | validée : suites F14 (plus tard) ; renvoyée : revient au livreur avec le commentaire (F17-R20) |
| vente_sauvette | une vente (cible : la livraison) | validée : à ajouter à la commande dans l'outil de vente |
| ecart_caisses | un écart de caisses par code (fin de tournée, stock négatif) | validée : pris en compte, sans autre effet |
Personne ne valide sa propre saisie (CTRL-06).

### 10.8 Catalogue des actions du lot 14
Toutes commencent par « logistique. ». Lectures : niveau 1 ; préparation et saisie : niveau 2 ; réglages, validation des tournées : niveau 3. Toute écriture accepte la simulation et la clé de demande (M-10). Les rôles : coordination pour les réglages et les tournées ; bâtiment (chauffeur-livreur) pour la préparation, la livraison et la fin de tournée, et pour changer l'ordre des arrêts qui restent sur sa tournée (F15-R07) ; bureau en lecture.

| Action | Effet | Lot |
|---|---|---|
| logistique.vehicules.lister / creer / modifier | fiches des véhicules | 14.2 |
| logistique.vehicules.capacite.fixer | nouvelle capacité datée (et réserve par défaut) | 14.2 |
| logistique.vehicules.reserve_periode.fixer | réserve par période, datée | 14.2 |
| logistique.caisses.lister / fixer | coefficient, poids à vide, place vide d'un code, datés | 14.2 |
| logistique.encombrements.lister / fixer | encombrement d'un produit sans caisse, daté | 14.2 |
| logistique.jauge.calculer | jauge d'un chargement donné (sans rien enregistrer) : pour essayer les réglages | 14.2 |
| logistique.commandes.lire_source | lit les commandes d'un jour dans la source, sous le compteur d'appels | 14.3 |
| logistique.commandes.lister | copie de lecture d'un jour | 14.3 |
| logistique.appels.etat | compteur d'appels du jour, parts, limites | 14.3 |
| logistique.tournees_types.lister / creer / modifier / arrets.ecrire | tournées types de livraison, arrêts et chargements récurrents, clients inscrits deux fois le même jour | 14.4 |
| logistique.tournees.preparer_jour | crée ou complète les tournées du jour à partir des tournées types et des commandes lues | 14.4 |
| logistique.tournees.lister / lire | tournées du jour, avec jauge, « à placer », alertes | 14.4 |
| logistique.tournees.creer_ponctuelle / ajouter_arret / deplacer_arret / retirer_arret / ordonner / changer_vehicule / changer_reserve | changements à tout moment (F15-R24) | 14.4 |
| logistique.tournees.sortir_client / remettre_a_placer / valider | « à placer » et validation (F15-R25) | 14.4 |
| logistique.tournees.supprimer / partir / avis.acquitter | suppression avec confirmation (F15-R26), départ avec jauge gardée (F15-R20), avis de changement lu par le livreur (D-101) | 14.4 |
| logistique.chargements.fixer / retirer | chargements en plus (ajout ou changement, confirmation d'un récurrent) | 14.4 |
| logistique.tournees.synthese | synthèse transporteur (mentions obligatoires, sans jauge ni chargement en plus, F15-R23) | 14.4 |
| logistique.preparation.lire | liste triée, filtrée, avancement, bloc transit | 14.5 |
| logistique.preparation.cocher / decocher / noter_anomalie / retirer_anomalie | coches et anomalies | 14.5 |
| logistique.preparation.terminer / envoyer_maintenant / rouvrir / recommencer | fin de préparation, envoi groupé en requête, effacement confirmé | 14.5 |
| logistique.preparation.bon_papier | bon papier en blocs, mention « LISTE PARTIELLE » | 14.5 |
| logistique.livraisons.lire / valider / non_livre / rouvrir | livraison d'un arrêt, caisses, réserves | 14.6 |
| logistique.livraisons.reserver / retirer_reserve | réserves à la livraison | 14.6 |
| logistique.livraisons.vendre / retirer_vente | vente à la sauvette | 14.6 |
| logistique.caisses_clients.lister | stock de caisses par client | 14.6 |
| logistique.tournees.finir | fin de tournée | 14.6 |

### 10.9 Écrans du lot 14 et compléments de la maquette « préparation et tournée » v16 (D-119, D-131)
Statut : **version 1, figée pour les écrans du lot 14** (17/12/2026, Opus 5.5 · Élevé, D-131). Écrans : maquette « préparation et tournée » validée (v16, D-119). Exemples : [scénarios des écrans du lot 14](scenarios/lot-14-ecrans.md), entièrement fictifs, sur le jeu du lot 14 (§ 1 de [lot-14.md](scenarios/lot-14.md)).

| N° | Règle | Source |
|---|---|---|
| LOG-08 | **Écran « Tournées »** (coordination, ordinateur), un jour choisi : lire les commandes du jour (compteur d'appels affiché) ; préparer les tournées du jour ; **« À placer »** en tête, chaque client avec ses colis et quatre sorties : une tournée, le **retrait à la plateforme** (tournée ponctuelle de ce nom, sans véhicule), un **transporteur**, un **report** avec motif ; une carte par tournée : véhicule, réserve du jour, **jauge** (volume et poids au plus haut, pourcentages, couleur, « incomplète » avec ce qui manque), arrêts dans l'ordre avec colis, monter ou descendre, déplacer vers une autre tournée, retirer, ajouter un client à un rang ; chargements en plus ; « Valider les tournées » (impossible tant qu'il reste des clients à placer, et le nombre est dit) ; « Partie » ; **journal des changements** du jour | F15 ; maquette v16 |
| LOG-09 | **Tournées types** (même écran, onglet « Les tournées types ») : jours, véhicule, zone, arrêts dans l'ordre, collectes, chargements récurrents ; un changement ne touche pas les tournées du jour déjà préparées | F15-R01 ; maquette v16 |
| LOG-10 | **Réglages de la logistique** (coordination) : véhicules, capacité et réserves datées, caisses pour la jauge (coefficient, poids à vide), encombrement des produits sans caisse ; une valeur inconnue reste vide et le dit (LOG-05) | Q-060 ; D-086 |
| LOG-11 | **Écran « Préparer »** (bâtiment, téléphone) d'une tournée : avancement ; tris produit, client, fournisseur, livraison ; colis ou unités ; filtres provenance (tout, stock, transit, un sens de transit), clients, fermes ; **prise par lot** pour les tris produit et fournisseur : en tête de chaque lot son total, « Tout pris » ou « pris N sur M », puis les clients, cochés « servis » ; anomalie sur une ligne (manquant, refusé à l'agréage avec photo, quantité modifiée, autre lot, autre) ; bloc **transit** à part ; « Préparation terminée » (annonce les lignes non cochées, demande confirmation), « Envoyer maintenant » pour un manque urgent ; liste figée ensuite, « Rouvrir » | F16 ; F16-R24 ; D-116 |
| LOG-12 | **Prise d'un lot** (F16-R24, D-116) : colis pris de 0 au total du lot, par, le ; « Tout pris » = total ; un lot pris en partie reste à finir dans l'avancement ; la coche des clients reste la preuve de la préparation | F16-R24 |
| LOG-13 | **Bon papier** et **synthèse transporteur** : pages à imprimer par le navigateur, sans menu (« LISTE PARTIELLE » et « n lignes sur N » si un filtre est mis ; synthèse sans jauge ni chargement en plus ; une mention manquante est signalée avant l'impression) | F16-R23 ; F15-R23 |
| LOG-14 | **Écran « Tournée »** du livreur (bâtiment ou livreur extérieur, téléphone) : livraisons faites sur le total ; clients dans l'ordre, « Changer l'ordre des clients » ; pour chaque client : adresse, **GPS** (ouvre la carte du téléphone à la position connue, sinon à l'adresse), informations client (téléphone, observations), produits, **emballages** (caisses déposées pré-remplies, reprises à compter, solde chez le client avant → après ; **planches, palettes et palox** ajoutés à la demande, jamais pré-remplis), réserves, **note pour la coordination** (facultative), vente à la sauvette, réception (réceptionnaire au choix ou « client absent » avec photo), signature facultative, « Valider la livraison » ou « Non livré » ; **fin de tournée** en bas, ouverte quand chaque client est livré ou non livré | F17 ; F18 ; D-102 ; D-116 |
| LOG-15 | **Note libre** d'une livraison (F17-R22, D-116) : texte facultatif, au plus 500 caractères ; part avec la livraison validée, pour information ; rien à valider | F17-R22 |
| LOG-16 | **Planches et palettes** (F18-R15, D-116) : codes d'emballage **PLANCH** (planche, dessous de pile 60 × 40), **PALEUR** (palette EUR consignée), **PALNC** (palette non consignée), **PALOXP** (palox producteur), **PALOXA** (palox de l'association) ; déposés et repris par client comme les caisses, jamais pré-remplis ; ils n'entrent pas dans la jauge tant qu'aucun coefficient n'est réglé (LOG-05) | F18-R15 |
| LOG-17 | **Position corrigée d'un client** : le livreur peut « Corriger la position » à l'arrêt (position du téléphone) ; elle part en **requête** à la coordination ; validée, elle remplace la position du complément de client et sert à tous les livreurs ; jamais dans les journaux techniques (LOG-07) | maquette v16 ; D-105 |
| LOG-18 | **Écran « Suivi des tournées »** (coordination) : tournée affichée (toutes ou une) ; réserves et refus, positions corrigées, ventes à la sauvette, anomalies de préparation (chaque bloc : à traiter, « Valider » ou « Renvoyer » avec commentaire, personne ne valide sa propre saisie) ; notes des livreurs (pour information) ; fins de tournée (retour, kilomètres, caisses ramenées, écarts) | F16-R16 ; F17-R16 à R22 ; F18 |
| LOG-19 | **Soldes d'emballages** (D-117, D-118) : un seul tableau, une ligne par client, colonnes GH, GB, PH, PB, total des caisses, palox producteur, palox de l'association, planche, palette EUR, palette non consignée ; dernière ligne = total de chaque colonne ; **orange** au-delà d'un seuil de caisses chez le client (réglage `logistique.soldes.seuil_caisses`, 20 au départ, valeur fictive à régler) ; **rouge** pour un solde sous zéro, à vérifier | D-117 ; D-118 |
| LOG-20 | **Droits des écrans** : coordination : tournées, réglages, suivi, soldes ; bâtiment : préparer, tournée du livreur, fin de tournée ; livreur extérieur : sa tournée seulement (D-069) ; bureau : lecture | F02 ; D-069 |
| LOG-21 | **Rectificatif d'une livraison validée** (F17-R23, F18-R16, D-140) : la livraison reste « livrée » ; un rectificatif (livraison, nature « emballages » ou « réserve », saisi le, par, état) s'ajoute. Emballages : **mouvements de nature « rectification »** rattachés à la livraison et au rectificatif (quantité signée, jamais d'effacement) ; réserve : une réserve de plus sur la livraison, marquée « ajoutée après validation », envoyée aussitôt dans la requête « reserve_livraison », avec, si elle retire des colis déposés (manquant ou repris), la rectification des caisses correspondante dans le même rectificatif. **Avant la fin de tournée** (fin absente ou « à refaire ») : appliqué tout de suite, état « appliqué ». **Après** (fin « terminée ») : état « demandé », une requête **rectification_livraison** part à la coordination ; rien ne s'écrit avant sa validation (CTRL-06, pas par son auteur) ; validée : mouvements écrits, écart de la fin de tournée recalculé, une nouvelle requête « ecart_caisses » si l'écart change ; renvoyée : rien n'est écrit, le livreur voit le commentaire. Le suivi (LOG-18) et la fiche du client montrent « RECTIFIÉ » (avant → après, heure, auteur). « Rouvrir » (annulation) reste séparé, pour un client validé par erreur | D-140 |

**Objets ajoutés** (lot 14.8, migration 0029) : note libre de la livraison (LOG-15) ; **prise d'un lot** (préparation, clé du lot, colis pris, par, le ; LOG-12) ; **position d'un client** au complément de client (latitude, longitude, corrigée le, par) et **position proposée** (livraison, latitude, longitude, état de la requête ; LOG-17). Les codes de LOG-16 n'ont besoin d'aucune table nouvelle (codes d'emballage libres, § 10.6).

**Actions ajoutées** (lot 14.8) : `logistique.preparation.prendre` (colis pris d'un lot) ; `logistique.livraisons.noter` (note libre, avant validation) ; `logistique.clients.corriger_position` (bâtiment) ; `logistique.soldes.lister` (tableau des soldes, LOG-19) ; `logistique.suivi.lire` (blocs du suivi d'un jour, LOG-18). Requête nouvelle : **position_client** (une ligne : la position proposée ; validée, elle remplace l'ancienne).

**Ajouts de D-140** (à coder avec les écrans du lot 14, en attente, D-132) : objet *Rectificatif de livraison* et nature « rectification » des mouvements de caisses (LOG-21) ; action `logistique.livraisons.rectifier` (bâtiment, livreur extérieur pour sa tournée : emballages en plus ou en moins par type, ou réserve ajoutée, appliqué ou demandé selon l'état de la fin de tournée) ; `logistique.livraisons.reserver` acceptée aussi sur une livraison validée, par ce chemin ; requête nouvelle **rectification_livraison**. « logistique.livraisons.rouvrir » : limite de 10 minutes pour le livreur, ensuite la coordination seule (F17 § 7), pas encore au code.

## 11. Lot 5 : offres des fermes (D-119, D-120)
Statut : **version 1, figée pour le lot 5** (16/12/2026, Opus 5.5 · Élevé, D-120). Elle remplace, pour ce lot, la ligne « Offre, ligne d'offre » du § 8. Exemples et chiffres : [scénarios du lot 5](scenarios/lot-05.md), entièrement fictifs. Écrans : maquette principale validée (v25, D-119), écrans « Mon offre », « Mes offres », « Offres reçues », « Changer ma disponibilité ».

### 11.1 Règles propres au lot 5
| N° | Règle | Source |
|---|---|---|
| OFF-01 | **Une offre = une ferme × une date de vente** ; la date de vente porte déjà le jour de livraison des clients, la tournée et le **débouché** : une offre par débouché (Q-037, D-082). Jamais deux offres d'une même ferme pour la même date de vente | F05-R01, D-082 |
| OFF-02 | **Date montrée à la ferme = le jour où elle livre la plateforme** (E-38) : jour de livraison des clients + jour relatif de son secteur (lot 4, livraison par secteur). La ferme choisit ce jour, puis le débouché ; le rappel du calendrier (heure limite, bon de commande, jour, heures et lieu de sa livraison) s'affiche dès ce choix (E-21, E-22) | E-21, E-22, E-38 |
| OFF-03 | **Quantités en colis entiers** du produit vendu (produit = produit planifiable + conditionnement), comme dans la maquette validée ; le total s'affiche en colis, en kg (poids par colis) et par type de caisse (E-05). Pas de prix saisi par la ferme (E-04) ; le prix commun et le total en euros, « commission incluse » (E-35), viendront avec le lot 7 | F05-R01, E-04, E-05, E-35 |
| OFF-04 | **États** : brouillon → envoyée → validée. Jusqu'à l'**heure limite**, la ferme modifie librement, même une offre envoyée ou validée ; chaque envoi rejoue le contrôle OFF-07 : sans alerte, l'offre est « validée » aussitôt, sans personne ; avec une alerte, elle est « envoyée », donc à valider (E-44, D-210). Après l'heure limite, la ferme ne modifie plus : elle passe par une **requête de changement de disponibilité** (OFF-09). « Close » n'est pas un état enregistré : une offre est close quand sa date de vente est passée | F05-R03, E-44, D-022 |
| OFF-05 | Après l'heure limite, **seule la coordination** modifie une offre, **avec un motif**, tracé ; la ferme est prévenue | F05-R03 |
| OFF-06 | **Validation** par la coordination des offres avec alerte, offre par offre ; si la validation automatique est coupée, **toutes les offres envoyées sans alerte** d'une date de vente en un geste ; une ligne peut être **refusée avec un motif** (puis rétablie) ; la ferme voit le refus et son motif et reçoit une alerte. Pas de correction de prix (E-04) | F05-R04, F05-R17, E-04 |
| OFF-07 | **Contrôle de vraisemblance** à l'envoi : pour chaque ligne, comparaison avec la moyenne des quantités de la ferme pour ce produit et ce débouché dans ses dernières offres envoyées ou validées. Alerte **inhabituelle** en dessous d'un tiers ou au-dessus du triple, avec un écart minimal en colis ; alerte **produit nouveau** quand il y a trop peu d'offres pour juger et que la quantité est grande ; alerte **modifiée après refus**. L'envoi demande une confirmation (« 8 colis, d'habitude 28 ») et l'alerte reste visible à la coordination. Une quantité envoyée et inchangée n'est pas jugée deux fois. La moyenne ne compte ni une ligne refusée, ni une ligne en alerte pas encore validée. Réglages par groupement, tracés : validation automatique (oui), offres regardées (8), minimum d'offres pour juger (3), rapport (3), écart minimal (5 colis), produit nouveau (10 colis) | F05-R07, F05-R17, D-210 |
| OFF-08 | **Garde-fous** : pas d'offre pour une date de vente fermée ou annulée, ni pour une ferme suspendue ou sortie, ni pour une ferme indisponible le jour où elle livrerait la plateforme (F03-R07) ; seulement des produits **actifs** et permis pour le débouché ; une offre envoyée a au moins une ligne ; deux personnes de la même ferme ne s'écrasent pas (numéro de version, E2.1) | F05-R09, F05-R10, F05 § 7 |
| OFF-09 | **Changement de disponibilité** après l'heure limite (D-022) : requête de la ferme (produit de l'offre, nouvelle quantité en hausse ou en baisse, motif, commentaire, photo facultative) envoyée en contrôle par le circuit des requêtes (§ 4) ; l'offre ne change pas avant la validation ; validée, la ligne prend la nouvelle quantité (tracé « changement de disponibilité ») ; refusée avec un motif, rien ne change. Jamais validée automatiquement, même une hausse (Q-050, proposition de départ). Possible jusqu'au **bon de commande** (réglage `offres.changement.jusqua` : « bon_commande » au départ, ou « livraison ») | F05-R18 à R22, Q-050 |
| OFF-10 | **Ce que Le Cageot ne connaît pas encore n'est pas deviné** : les attributions (commandes prises, reste d'une ligne, F05-R12), le site marchand et les bons de commande sont dans l'outil de vente (D-077) et se liront plus tard par l'API d'OTF (D-092). D'ici là, l'impact d'un changement affiche « commandes prises : pas encore lues dans l'outil de vente », et une requête validée porte la mention « À reporter dans l'outil de vente » | D-077, D-092 |
| OFF-11 | **Mot pour la coordination** : un seul champ par offre, toujours ouvert sous la liste des produits ; il remonte dans « Offres reçues » et dans « ma journée » de la coordination, avec le nom court de la ferme | F05-R11, T-01 |
| OFF-12 | **Produits habituels** et **reprise** : la saisie s'ouvre vide, et la recherche propose d'abord les produits offerts par la ferme dans ses offres récentes (même nombre d'offres que OFF-07 ; D-252) ; « Reprendre ma dernière offre » recopie en brouillon les lignes de sa dernière offre envoyée ou validée pour la même tournée et le même débouché, sauf les produits devenus inactifs ou non permis, qui sont signalés | F05-R06, F05 § 6 |

### 11.2 Objets
| Objet | Champs | Contraintes |
|---|---|---|
| Offre | ferme, date de vente, état (brouillon, envoyée, validée), mot pour la coordination (500 caractères au plus), envoyée le et par, validée le et par, version | unique (ferme, date de vente) ; la ferme et la date de vente ne changent jamais |
| Ligne d'offre | offre, produit, quantité (colis entiers, 1 à 9 999), alerte de vraisemblance (raison, moyenne de référence), refusée (motif, par, le), version | unique (offre, produit) ; une ligne retirée par la ferme est supprimée tant que l'offre est modifiable (l'historique garde avant et après) |
| Requête « changement de disponibilité » | type du § 4 ; une ligne : ligne d'offre visée, quantité avant, quantité demandée, motif (récolte plus faible, récolte plus forte, casse, erreur de saisie, autre), commentaire, photo facultative | la quantité avant est lue à l'instant de la saisie (CTRL-03) ; personne ne valide sa propre requête (CTRL-06) |

### 11.3 Catalogue des actions du lot 5
Toutes commencent par « offres. ». Lectures : niveau 1 ; saisie de la ferme : niveau 2 ; validation, refus de ligne et correction par la coordination : niveau 3. Toute écriture accepte la simulation et la clé de demande (M-10). Rôles : ferme pour ses propres offres (F02-R02) ; coordination pour toutes ; bureau en lecture.

| Action | Effet | Lot |
|---|---|---|
| offres.livraisons_ouvertes | pour une ferme : les dates de vente ouvertes, par jour de livraison à la plateforme, avec le rappel du calendrier et l'état de son offre | 5.2 |
| offres.lire | une offre, ses lignes, totaux (colis, kg, caisses), alertes, produits habituels | 5.2 |
| offres.lire_par_id | la même chose, à partir de l'identifiant de l'offre | 5.2 |
| offres.ecrire | crée ou modifie le brouillon ou l'offre (lignes, mot), avec le numéro de version | 5.2 |
| offres.envoyer | envoie (contrôle de vraisemblance, confirmation des lignes inhabituelles) | 5.2 |
| offres.reprendre_derniere | recopie la dernière offre en brouillon | 5.2 |
| offres.recues | pour une date de vente : une ligne par ferme (état, lignes, alertes, mot), fermes sans offre | 5.2 |
| offres.mots | mots des fermes des offres envoyées pour les livraisons d'une période, repris dans « ma journée » de la coordination et du bureau (S05-19) | 5.4 |
| offres.changer_disponibilite | « Changer ma disponibilité » : après l'heure limite et jusqu'à la fin des changements (réglage offres.changement.jusqua), une requête de type « changement de disponibilité » part en contrôle ; validée par la coordination dans « Requêtes », la ligne prend la nouvelle quantité (0 la retire) | 5.5 |
| offres.valider / valider_sans_alerte | validation d'une offre, ou de toutes les offres sans alerte d'une date de vente | 5.2 |
| offres.lignes.refuser / retablir | refus d'une ligne avec motif, ou retour sur ce refus | 5.2 |
| offres.corriger | modification par la coordination, avec motif, à tout moment jusqu'au jour de livraison (sauf livraison annulée) ; l'état de l'offre ne change pas ; la ferme est prévenue | 5.2 |
| offres.changement.demander | requête de changement de disponibilité (ferme) ; la validation passe par les actions du circuit des requêtes | 5.5 |

## 12. Lot 7 : prix communs et mercuriale (D-119, D-121)
Statut : **version 1, figée pour le lot 7** (17/12/2026, Opus 5.5 · Élevé, D-121). Elle remplace, pour ce lot, les lignes « Prix » et « Mercuriale » du § 8. Exemples et chiffres : [scénarios du lot 7](scenarios/lot-07.md), entièrement fictifs (prix inventés). Écrans : maquette principale validée (v25, D-119), écrans « Prix » et « Mercuriale » de la coordination, prix affiché dans « Mon offre » de la ferme.

### 12.1 Règles propres au lot 7
| N° | Règle | Source |
|---|---|---|
| PRX-01 | **Un prix commun par produit** : le « prix de vente client HT, commission incluse », décidé en commun par le groupe prix et **saisi par la coordination** ; la ferme ne le change jamais et le voit pour information. Le Cageot ne tient ni prix payé à la ferme, ni marge, ni remise, ni règle à coefficient : facturation et remises sont dans l'outil de vente (D-077) ; F19 reste l'exigence de l'association pour cette partie. Les limites de la délégation de l'employé de la coordination se règlent hors de l'outil (D-073) | E-04, E-35, D-073, D-077 |
| PRX-02 | **Unité du prix** : au kilo, à la pièce ou au colis ; l'écran propose d'office le kilo pour un produit au kilo, la pièce pour un produit à la pièce dont le conditionnement donne le nombre de pièces, le colis sinon. Le **prix du colis** se calcule : prix × poids du colis en kg, ou × nombre de pièces, arrondi au centime le plus proche. Montants en centimes entiers (M-06) | maquette v25 (écran « Prix ») ; M-06 |
| PRX-03 | **Un prix par débouché ou un seul** (question encore ouverte, D-119) : le modèle permet les deux. Le prix **commun** vaut pour tous les débouchés ; un prix **particulier** à un débouché l'emporte pour ce débouché. L'écran part du prix commun ; le prix particulier se saisit en choisissant le débouché | premier-chantier-lots § 3 ; F06-R03 |
| PRX-04 | **Prix daté, jamais modifié** : chaque saisie est valable à partir d'un jour (aujourd'hui par défaut, jamais un jour passé) ; un nouveau prix remplace l'ancien à partir de son jour, l'ancien reste dans l'historique ; « retirer le prix » écrit une saisie sans montant. Le prix d'un produit pour une livraison = la dernière saisie valable au plus tard le jour de livraison des clients, prix particulier du débouché d'abord, prix commun ensuite | F19-R04 (daté) ; M-03 |
| PRX-05 | **Garde-fou de saisie** : un prix plus de trois fois plus haut ou plus bas que le précédent du même produit (même débouché) demande une confirmation (« 21,00 € le kg, avant 2,10 € ») ; montant de 1 centime à 10 000 € par unité | F06 § 7 (écart fort), sur le modèle de OFF-07 |
| MER-01 | **Une mercuriale par date de vente**, donc par jour de livraison, tournée et débouché (D-082). Ses lignes : les produits actifs permis pour ce débouché qui ont une offre comptée (MER-02) ou du stock vendable (MER-03) | F06-R01, D-082 |
| MER-02 | **Offert** = somme des lignes non refusées des offres **envoyées ou validées** de la date de vente, dont « à valider » (offres envoyées) affiché à part, avec le bandeau « N colis viennent d'offres pas encore validées » et le lien vers « Offres reçues » ; les brouillons ne comptent pas | maquette v25 ; F05-R04 |
| MER-03 | **Stock vendable** = lots du produit au niveau positif à l'instant du calcul, sauf les lots en transit et les lots dont la DLC ou la DDM tombe avant le jour de livraison des clients. Le même stock paraît dans la mercuriale de chaque débouché du jour : l'écran le dit (« stock commun à tous les débouchés ») ; un lot dont la date limite tombe dans les 3 jours qui suivent la livraison est signalé « DLC proche » (réglage `mercuriale.dlc_proche_jours`, 3 au départ) | F06-R02, T-18 ; maquette v25 |
| MER-04 | **Déjà commandé : pas encore connu** : les commandes des clients sont dans l'outil de vente (D-077) ; Le Cageot ne les retranche pas et l'écran l'écrit (« commandes prises : pas encore lues dans l'outil de vente ») ; la soustraction de F06-R01 viendra avec la lecture par l'API d'OTF (D-092), comme pour OFF-10 | D-077, D-092, OFF-10, E-39 |
| MER-05 | **Disponible** = offert + stock vendable ; **prix** = prix en vigueur pour ce débouché au jour de livraison (PRX-04), à l'unité et au colis | F06-R01, F06-R03 |
| MER-06 | **Calculée à chaque ouverture**, jamais stockée en brouillon (toujours à jour, F06-R12) ; **« Publier »** fige une **version** numérotée (1, 2…) avec ses lignes, l'heure et l'auteur ; une version publiée ne change jamais ; publier à nouveau crée la version suivante | F06-R04, F06-R05 |
| MER-07 | **Changements depuis la dernière publication** : produit nouveau, produit retiré, disponible « a → b », prix « a → b » ; la case « Ne voir que les changements et alertes » ne garde que ces lignes et celles en alerte | F06-R04 ; maquette v25 |
| MER-08 | **Alertes** : prix manquant (la ligne **n'est pas publiée**, message « Prix client manquant pour P ») ; offres à valider ; DLC proche ; écart fort, quand le disponible d'un produit est plus de trois fois plus haut ou plus bas que dans la version précédente : la publication demande une confirmation | F06 § 7 |
| MER-09 | **Publication** par la coordination seulement (niveau 3), jamais automatique ; refusée pour une date de vente annulée ou dont le jour de livraison est passé ; la personne qui publie donne la dernière version qu'elle a vue, pour que deux personnes ne publient pas l'une sur l'autre sans le savoir (conflit, comme E2.1). La recopie dans l'outil de vente reste faite par une personne (règle 5 du projet, D-033) | F06-R05, E2.1, D-033 |
| MER-10 | **Tableau prêt à recopier** (D-033) : pour une version publiée, une ligne par produit au disponible positif : produit, conditionnement, disponible en colis, prix HT de l'unité et du colis ; à copier d'un geste (texte séparé par des tabulations) ou à télécharger (CSV) ; **aucun nom de ferme** | D-033, F06-R08, F06-R11 |
| MER-11 | **Côté ferme** : dans « Mon offre », chaque produit montre son prix en vigueur pour la livraison et son montant ; le total en euros dit « commission incluse » ; le libellé complet « Prix de vente client HT, commission incluse » paraît une fois par écran. La ferme ne voit pas la mercuriale (Q-034 ouverte) | E-04, E-35, E-37 ; OFF-03 |
| MER-12 | **Pas dans ce lot** : écriture dans la boutique d'OTF (F06-R06, F06-R15, après accord écrit), bons plans et anti-gaspillage (F06-R09, R13, Q-024), alertes de F06-R10, mercuriale imprimable en PDF, veille des prix (D-115) | D-024, D-115 |

### 12.2 Objets
| Objet | Champs | Contraintes |
|---|---|---|
| Prix | produit, débouché (vide = commun), unité (kg, pièce, colis), montant en centimes par unité (vide = prix retiré), valable du (jour), saisi le, saisi par, version | jamais modifié ni effacé (PRX-04) ; unité « kg » seulement si le produit a un poids par colis, « pièce » seulement si son conditionnement donne le nombre de pièces ; montant de 1 à 1 000 000 centimes |
| Mercuriale (version publiée) | date de vente, numéro de version, publiée le, publiée par, nombre de lignes | unique (date de vente, numéro) ; jamais modifiée |
| Ligne de mercuriale | mercuriale, produit, offert (colis), dont à valider, stock vendable (colis), disponible (colis), unité du prix, prix de l'unité (centimes), prix du colis (centimes) | unique (mercuriale, produit) ; seulement les produits au prix connu (MER-08) ; jamais modifiée |

### 12.3 Catalogue des actions du lot 7
Lectures : niveau 1 ; saisie d'un prix et publication : niveau 3 (effet visible aussitôt par les fermes, ou figé). Toute écriture accepte la simulation et la clé de demande (M-10). Rôles : coordination pour tout ; bureau en lecture ; ferme : seulement les prix (lecture), jamais la mercuriale.

| Action | Effet | Lot |
|---|---|---|
| prix.lire | les produits actifs avec, pour un jour et un débouché (facultatifs), le prix commun, le prix particulier, le prix en vigueur, l'unité, le prix du colis et la dernière mise à jour ; recherche par nom | 7.2 |
| prix.historique | toutes les saisies d'un produit, de la plus récente à la plus ancienne | 7.2 |
| prix.fixer | une ou plusieurs saisies (produit, débouché ou commun, unité, montant ou retrait, valable du) ; confirmation demandée pour un écart fort (PRX-05) ; tout ou rien | 7.2 |
| mercuriale.dates | les dates de vente à venir (deux semaines) et, pour chacune, la dernière version publiée et l'heure | 7.2 |
| mercuriale.calculer | pour une date de vente : lignes (offert, à valider, stock, disponible, prix, DLC proche), changements depuis la dernière publication, alertes, dernière version | 7.2 |
| mercuriale.publier | publie une nouvelle version (dernière version vue, confirmation des écarts forts) | 7.2 |
| mercuriale.lire_publiee | une version publiée (la dernière par défaut), avec le tableau prêt à recopier | 7.2 |
| offres.lire (complément) | prix en vigueur des produits permis pour la livraison et montant de l'offre, pour information (MER-11) | 7.4 |
| journee.resume (complément) | mercuriales à publier : livraisons des sept jours dont la limite des offres est passée et qui n'ont aucune version publiée | 7.4 |

## 13. Lot 8 : commandes de stock aux fermes (D-119, D-122)
Statut : **version 1, figée pour le lot 8** (17/12/2026, Opus 5.5 · Élevé, D-122). Elle remplace, pour ce lot, la ligne « Commande de stock » du § 8. Exemples : [scénarios du lot 8](scenarios/lot-08.md), entièrement fictifs. Écrans : maquette principale validée (v25, D-119) : bloc « Commandes de stock » de « Mes commandes » côté ferme, suivi des commandes de stock côté coordination.

### 13.1 Règles propres au lot 8
| N° | Règle | Source |
|---|---|---|
| CST-01 | **Une commande de stock** sert à regarnir le stock de la plateforme ; ce n'est pas une commande d'un client (celles-ci restent dans l'outil de vente, D-077). Elle a **un jour de livraison** et des lignes **par ferme** (ferme, produit, colis) : une même commande peut aller à plusieurs fermes, chacune ne voit que ses lignes. Numéro croissant (1, 2…) pour en parler au téléphone | F12-R08, E-18 ; maquette v25 |
| CST-02 | **Jour de livraison** : un jour à venir parmi les jours de livraison du stock (réglage `stock.commande.jours_livraison`, lundi et jeudi au départ, d'après le pense-bête, retenus par François le 4/12/2026) | E-19 |
| CST-03 | **Brouillon** : la coordination prépare la commande (jour, lignes) et la change autant qu'elle veut ; aucune ferme ne la voit. Lignes : produit actif, ferme active, de 1 à 10 000 colis, une seule ligne par ferme et par produit, au moins une ligne. La proposition automatique et le partage au prorata entre fermes (F12-R08, F12-R19 à R23) viennent avec le lot 10 bis : ici, la coordination tape les colis de chaque ferme | F12-R08, F12-R22 |
| CST-04 | **Envoyer** (coordination, niveau 3) : la commande passe « envoyée » et ne se change plus. Elle reçoit son **heure limite de réponse** : par défaut, le jour de l'envoi à l'heure du réglage `stock.commande.heure_limite` (18 h au départ, proposition de Q-059), ou le lendemain à la même heure si l'envoi a lieu après ; la coordination peut donner une autre heure. L'heure limite doit tomber après l'envoi et **avant le jour de livraison** ; sinon l'envoi est refusé avec le motif. La personne qui envoie donne la version qu'elle a vue (conflit, E2.1) | Q-059, F12-R24 |
| CST-05 | **Rappel des horaires** : le texte du réglage `stock.commande.horaires` (« Livraison du stock à la plateforme principale : le lundi ou le jeudi, entre 14 h et 17 h. ») est **copié sur la commande à l'envoi** ; un changement de réglage ne touche pas les commandes déjà envoyées | E-19 |
| CST-06 | **Côté ferme** : dans « Mes commandes », un bloc à part, étiqueté « Commande de stock », avec ses lignes, le jour de livraison, l'heure limite, le rappel des horaires et sa réponse ; les commandes annulées y restent, avec le motif. Les bons de commande des clients n'y sont pas (outil de vente) | E-18, E-19, F12-R24 |
| CST-07 | **Une réponse par ferme et par commande**, jusqu'à l'heure limite, jamais changée ni effacée ensuite : « Je livrerai », « Je livrerai une partie » ou « Je ne peux pas ». Après l'heure limite ou après sa réponse, la ferme appelle la coordination, comme aujourd'hui | F12-R24, D-084 |
| CST-08 | **« Je livrerai une partie »** : à la **baisse seulement**, ligne par ligne (de 0 à la quantité demandée), au moins une ligne baissée, jamais de hausse, ni d'autre produit, ni d'autre date ; **motif obligatoire** dans la liste : récolte plus faible, qualité insuffisante, erreur de ma part, autre (liste à confirmer, Q-059) ; un mot facultatif. Toutes les lignes à 0 : refus, « répondez « Je ne peux pas » » | F12-R24, T-02, D-084 |
| CST-09 | **« Je ne peux pas »** : motif obligatoire, en quelques mots | F12-R24, E-18 |
| CST-10 | **Coordination prévenue tout de suite, sans rien à accepter** : la réponse est acquise dès l'envoi ; « ma journée » de la coordination montre, pour les commandes dont la livraison n'est pas passée, les réponses partielles et les refus (« Combe livrera une partie : P3 2 → 1 ») et les fermes sans réponse après l'heure limite ; le **suivi** montre, par ferme, demandé, promis, manque, réponse, motif, mot, heure, et le manque total par produit. Le report d'un manque sur une autre ferme se fait par une nouvelle commande de stock (aide aux entrées en stock, lot 10 bis) | F12-R25, D-084 |
| CST-11 | **Annuler** (coordination, niveau 3, motif obligatoire) un brouillon ou une commande envoyée ; les fermes voient « Commande annulée » et le motif ; plus aucune réponse ensuite | F12-R08 |
| CST-12 | **Droits** : coordination pour tout ; bureau en lecture ; une ferme lit et répond seulement pour ses lignes, jamais pour une autre ferme | cadre commun |
| CST-13 | **Traces** : préparation, envoi, réponse, annulation au journal (qui, quand, avant, après). **Pas dans ce lot** : proposition automatique et partage au prorata (lot 10 bis), lien entre la commande et l'entrée en stock (« livrée », comparaison demandé, promis, entré : lot 10 bis), message envoyé hors de l'outil (aucun envoi de message, comme pour les offres) | F12-R25, F24 |
| CST-14 | **Commande pour un client** (hors du lot 8, preuve de concept) : une commande aux fermes peut porter un **client** de la liste réglable ; mêmes règles, sauf : le jour est celui de la livraison du client et ne se change pas (CST-02), l'heure limite passe au lundi si elle tombe un week-end (CST-04), les horaires viennent du calendrier et sont relus à l'envoi (CST-05), et le promis n'entre pas dans le commandé des entrées en stock (ENT-08) | D-211, F12-R28 |
| CST-15 | **Relances et heure limite** (hors du lot 8, preuve de concept) : l'heure limite évite le dimanche et le jour férié (CST-04) et se change après l'envoi, au journal ; annonce, relances et appels sont gardés à part de la réponse, qui reste celle de la ferme seule (CST-07) | D-213, F12-R29, F12-R30 |

### 13.2 Objets
| Objet | Champs | Contraintes |
|---|---|---|
| Commande de stock | numéro, jour de livraison, état (brouillon, envoyée, annulée), heure limite de réponse, texte des horaires, préparée le et par, envoyée le et par, annulée le et par, motif d'annulation, version | numéro unique ; heure limite et horaires remplis dès l'envoi ; motif rempli si annulée |
| Ligne de commande de stock | commande, ferme, produit, colis demandés | unique (commande, ferme, produit) ; colis de 1 à 10 000 ; ne change plus après l'envoi |
| Réponse à une commande de stock | commande, ferme, réponse (livrerai, partie, non), quantités promises par produit (pour « partie »), motif, mot, répondu le, répondu par | unique (commande, ferme) ; jamais modifiée ni effacée ; promis entre 0 et le demandé |

### 13.3 Catalogue des actions du lot 8
Lectures : niveau 1 ; préparer un brouillon : niveau 2 ; envoyer et annuler : niveau 3 ; répondre (ferme) : niveau 2. Toute écriture accepte la simulation et la clé de demande (M-10).

| Action | Effet | Lot |
|---|---|---|
| commandes_stock.lister | coordination et bureau : les commandes (brouillons, envoyées, annulées) d'une période, avec le suivi par ferme et le manque par produit ; ferme : ses commandes envoyées ou annulées, ses lignes seulement, avec sa réponse | 8.2 |
| commandes_stock.preparer | crée ou remplace un brouillon (jour de livraison, lignes) | 8.2 |
| commandes_stock.envoyer | envoie un brouillon (version vue, heure limite facultative) | 8.2 |
| commandes_stock.annuler | annule un brouillon ou une commande envoyée (version vue, motif) | 8.2 |
| commandes_stock.repondre | réponse d'une ferme : livrerai, partie (quantités promises, motif, mot) ou non (motif) | 8.2 |
| journee.resume (complément) | coordination : réponses partielles, refus et fermes sans réponse des commandes à livrer ; ferme : ses commandes de stock en attente de réponse | 8.2 |

## 14. Lot 6 : planification par lots (D-119, D-123)
Statut : **version 1, figée pour le lot 6** (17/12/2026, Opus 5.5 · Élevé, D-123). Elle remplace, pour ce lot, les lignes « Campagne », « Lot de planification », « Part de lot » et « Aléa de planification » du § 8, et l'ancienne saisie libre de F04 (E-08). Exemples : [scénarios du lot 6](scenarios/lot-06.md), entièrement fictifs. Écrans : maquette principale validée (v25, D-119) : « Ma planification » et « Planification collective » côté ferme, « Planification » et « Planification collective » côté coordination.

### 14.1 Règles propres au lot 6
| N° | Règle | Source |
|---|---|---|
| PLA-01 | **Campagne** : de mai à avril, désignée par ses deux années (« 2027-2028 ») ; une seule par année de départ ; créée par la coordination. La campagne **en cours** est celle qui contient le jour ; la campagne **à venir** est la suivante, si elle est créée. Les mois se comptent de mai (1er mois) à avril (12e mois) | F04-R01, E-08, E-09 |
| PLA-02 | **Unité** : celle du produit planifiable, kg ou pièces (D-110), en nombres entiers, sur tous les écrans de la planification. L'**équivalent en colis** (« environ 30 colis ») s'affiche quand le produit planifiable a un **conditionnement de référence** (nouveau champ facultatif) : quantité ÷ poids net ou nombre de pièces de ce conditionnement, arrondi ; il n'est jamais saisi. Sans conditionnement de référence, rien n'est deviné. Un produit planifiable resté « en colis » s'affiche en colis | F04-R15, F04-T07 |
| PLA-03 | **Ventes estimées** : la coordination tape, par produit planifiable et par mois, les ventes qu'elle estime (entier, 0 ou plus) ; elle les change quand elle veut ; chaque changement est tracé. Les ventes de l'an passé sont dans l'outil de vente, pas encore lues (D-077, D-092) : rien n'est calculé à leur place | E-09, F04-R08 |
| PLA-04 | **Lot** : fixé par le conseil d'administration, tapé par la coordination : produit planifiable actif, débouché ou « tous débouchés », **quantité par mois** (de 1 à 1 000 000) et **période** (mois de début et de fin dans la campagne, début avant ou égal à la fin). Numéro dans la campagne (« lot 3 ») pour en parler en réunion. Modifiable à tout moment (quantité, mois, débouché), dupliqué, supprimé puis remis (« Annuler ») ; jamais effacé ; tout est tracé. Aucune règle automatique : trop ou pas assez se tranche en réunion plénière | E-09, E-11, E-13 |
| PLA-05 | **Positionnement** ouvert ou fermé par la coordination (en général en septembre). Ouvert : les fermes voient tous les lots actifs de la campagne et peuvent en demander. Fermé : elles voient seulement leurs parts et leurs demandes | E-09, E-10 |
| PLA-06 | **Demande de lot** (ferme) : **lot entier ou demi-lot**, seulement quand le positionnement est ouvert, sur un lot actif, une seule demande en attente par lot et par ferme, ni quand la ferme a déjà une part de ce lot, ni quand le lot est déjà attribué en entier ; elle peut la **retirer** tant qu'elle attend. La coordination la voit tout de suite (repère « demandé » dans le tableau de la réunion) | E-10 ; maquette v25 |
| PLA-07 | **Parts** (coordination, en réunion) : pour chaque lot, la part de chaque ferme active, qu'elle ait demandé ou non : à l'écran ¼, ½, ¾ ou 1 ; dans l'API, de 1 à 100 % ; 0 retire la part. Enregistrée tout de suite ; « Annuler » à l'écran renvoie la valeur d'avant. Deux personnes qui changent le même lot en même temps : la seconde est refusée (version du lot, E2.1). Une somme des parts au-dessus de 100 % est **signalée** (« plus que le lot »), jamais bloquée | E-11, E-12 |
| PLA-08 | **Répondre aux demandes** (coordination) : d'un geste, chaque demande en attente de la campagne reçoit sa réponse d'après le tableau : **acceptée**, avec la part attribuée, si la ferme a une part du lot ; sinon **refusée** avec « Non retenu en réunion plénière. », ou « Lot supprimé en réunion plénière. » si le lot est supprimé. La ferme voit la réponse ; aucun message n'est envoyé hors de l'outil | E-10, E-12 ; maquette v25 |
| PLA-09 | **Planification d'une ferme = calculée**, jamais saisie : pour chaque lot actif où elle a une part, quantité par mois × part, arrondie à l'unité, sur les mois du lot, rangée par produit planifiable et par débouché (« tous débouchés » à part). Un changement de part ou de lot se voit tout de suite. La ferme la lit à tout moment, **en lecture seule**, pour la campagne en cours et pour la campagne à venir si elle y a des parts | E-08, E-10 |
| PLA-10 | **Aléa de planification** (ferme) : produit planifiable, campagne, débouché (facultatif), **moins ou plus** que planifié, ampleur **en pourcentage** (facultative ; de 1 à 100 en moins, de 1 à 1 000 en plus), mois à partir duquel (facultatif), **motif obligatoire** (mauvaises conditions climatiques, maladie ou ravageur, erreur humaine, autre), un mot (facultatif). Pour information : la planification ne change pas. Jamais modifié ensuite. La coordination le voit tout de suite et le marque « pris en compte » ; la ferme voit « Envoyé, pas encore lu » puis « Pris en compte » | F04-R13, E-15, E-16, T-05 |
| PLA-11 | **Fermes sans disponibilité** : une ferme qui a signalé un aléa « moins, 100 % » sur un produit planifiable pour la campagne est **grisée et rangée en bas** pour ce produit dans les vues de la coordination, avec un filtre « masquer les fermes sans disponibilité » ; sa planification ne change pas. Le « disponible réel à zéro » (F12-R26) vient avec le lot 10 bis | F04-R14, T-08, D-112 |
| PLA-12 | **Vues de la coordination** : par produit planifiable et par mois, ventes estimées, total des lots et total attribué (quantité × somme des parts, jusqu'à 100 %), un mois **surligné** quand les lots dépassent les ventes estimées ; tableau lots × fermes de la réunion, avec les demandes ; planification qui en découle, par ferme ; planification en cours, produit par ferme ; aléas non lus d'abord. Listes **repliées** par défaut, « Tout déplier » | E-09, E-12, E-17 |
| PLA-13 | **Droits** : coordination pour tout ; bureau en lecture ; une ferme lit les lots quand le positionnement est ouvert, ses parts, ses demandes, ses aléas et sa planification ; d'un lot, elle voit la part déjà attribuée et le nombre d'autres demandes, **jamais le nom des autres fermes** ni leur planification | cadre commun |
| PLA-14 | **Traces** : campagne, ouverture et fermeture du positionnement, ventes estimées, lots, parts, demandes, réponses, aléas, prise en compte, au journal (qui, quand, avant, après). **Pas dans ce lot** : « Planifié, offert, vendu », taux de réalisation, lecture par semaine, prévisions de manque (F04-R02, R05, R06, R12 : lot 10) ; reprise des planifications de Zandoly (lot 13) ; aucun message envoyé hors de l'outil | F24, D-123 |

### 14.2 Objets
| Objet | Champs | Contraintes |
|---|---|---|
| Produit planifiable (complément) | conditionnement de référence (facultatif) | conditionnement actif, avec un poids net (kg) ou un nombre de pièces (pièces) |
| Campagne de planification | année de départ, positionnement ouvert (oui, non), créée le et par, version | année unique ; mois de mai de l'année de départ à avril de la suivante |
| Ventes estimées | campagne, produit planifiable, douze quantités (mai à avril), version | unique (campagne, produit planifiable) ; quantités entières, 0 ou plus |
| Lot de planification | campagne, numéro, produit planifiable, débouché (vide = tous), quantité par mois, mois de début, mois de fin, état (actif, supprimé), version | numéro unique dans la campagne ; quantité de 1 à 1 000 000 ; mois de 1 à 12, début ≤ fin ; jamais effacé |
| Part de lot | lot, ferme, part (en %, de 1 à 100), changée le et par | unique (lot, ferme) ; retirée quand elle passe à 0 ; tout changement augmente la version du lot |
| Demande de lot | lot, ferme, part demandée (100 ou 50), état (en attente, retirée, acceptée, refusée), demandée le et par, réponse le et par, part attribuée, motif du refus | une seule demande en attente par (lot, ferme) ; jamais modifiée après la réponse |
| Aléa de planification | campagne, ferme, produit planifiable, débouché (facultatif), sens (moins, plus), pourcentage (facultatif), mois à partir duquel (facultatif), motif, mot, envoyé le et par, pris en compte le et par | jamais modifié, sauf la prise en compte, une seule fois |

### 14.3 Catalogue des actions du lot 6
Lectures : niveau 1 ; demander, retirer, signaler un aléa (ferme), ventes estimées, lots, parts, positionnement, « pris en compte » (coordination) : niveau 2 ; créer une campagne, répondre aux demandes : niveau 3. Toute écriture accepte la simulation et la clé de demande (M-10).

| Action | Effet | Lot |
|---|---|---|
| planification.campagnes | liste des campagnes, avec la campagne en cours et la campagne à venir | 6.2 |
| planification.lire | coordination et bureau : une campagne entière (ventes estimées, lots, parts, demandes, aléas, planification de chaque ferme) ; ferme : les lots visibles (PLA-05, PLA-13), ses parts, ses demandes, ses aléas | 6.2 |
| planification.ma_planification | ferme : sa planification calculée d'une campagne, par produit planifiable, débouché et mois, avec l'équivalent en colis ; coordination et bureau : celle d'une ferme donnée | 6.2 |
| planification.creer_campagne | crée la campagne d'une année de départ | 6.2 |
| planification.positionnement | ouvre ou ferme le positionnement d'une campagne (version vue) | 6.2 |
| planification.estimer | remplace les douze ventes estimées d'un produit planifiable (version vue s'il y en a déjà) | 6.2 |
| planification.creer_lot | crée un lot (produit planifiable, débouché ou tous, quantité par mois, mois de début et de fin) | 6.2 |
| planification.modifier_lot | change quantité, mois ou débouché d'un lot, ou le supprime ou le remet (version vue) | 6.2 |
| planification.changer_part | donne, change ou retire la part d'une ferme dans un lot (version du lot vue) | 6.2 |
| planification.demander | demande d'une ferme : lot entier ou demi-lot | 6.2 |
| planification.retirer | retire une demande en attente | 6.2 |
| planification.repondre | répond d'un geste aux demandes en attente d'une campagne d'après les parts | 6.2 |
| planification.signaler_alea | aléa de planification d'une ferme | 6.2 |
| planification.alea_pris_en_compte | la coordination marque un aléa « pris en compte » | 6.2 |
| produits_planifiables.creer et .modifier (complément) | conditionnement de référence | 6.2 |
| journee.resume (complément) | coordination : demandes de lot en attente, aléas non lus ; ferme : positionnement ouvert, réponses à ses demandes | 6.2 |

## 15. Lot 10 bis : aide aux entrées en stock (D-119, D-124)
Statut : **version 1, figée pour le lot 10 bis** (17/12/2026, Opus 5.5 · Élevé, D-124). Elle met en œuvre F12-R19 à R23 (D-082) et la part « disponible réel à zéro » de F04-R14 (PLA-11). Exemples : [scénarios du lot 10 bis](scenarios/lot-10bis.md), entièrement fictifs. Écran : maquette principale validée (v25, D-119), « Entrées en stock » de la coordination.

### 15.1 Règles propres au lot 10 bis
| N° | Règle | Source |
|---|---|---|
| ENT-01 | **Semaine** : du lundi au dimanche, désignée par son lundi (« semaine du 14/12 ») ; l'écran s'ouvre sur la semaine du jour, la coordination en choisit une autre | F12-R19 ; maquette v25 |
| ENT-02 | **Unité** : tout l'écran compte en **colis du conditionnement de référence** du produit planifiable (PLA-02), comme les commandes de stock. Un colis d'un autre conditionnement se convertit par son poids net (produit en kg) ou son nombre de pièces (produit en pièces) ; une ligne qui ne se convertit pas n'est pas comptée et l'écran le dit. Un produit planifiable **sans conditionnement de référence** est rangé à part, sans calcul, avec un lien vers sa fiche | D-110, PLA-02 |
| ENT-03 | **Ventes** : par produit planifiable et par semaine, en colis (entier de 0 à 100 000), saisies par la coordination ou **importées** d'un fichier (colonnes : produit planifiable, lundi de la semaine, colis) ; un fichier avec une ligne fautive est refusé en entier, lignes citées. Chaque saisie dit **jusqu'à quand** les ventes sont connues (« à jour au »). Une nouvelle saisie remplace la valeur de la semaine ; le journal garde l'avant et l'après. Tant qu'aucun lien n'existe avec l'outil de vente (F21), c'est la seule source ; le format réel de l'export de l'outil de vente sera relié quand un exemple fictif ou anonymisé sera fourni | F12-R23, Q-022 |
| ENT-04 | **Date de mise à jour** toujours affichée en tête ; une semaine dont les ventes sont « à jour au » avant son dimanche soir est marquée **incomplète** | F12-R23 |
| ENT-05 | **Ventes prévues** de la semaine = moyenne des ventes des N semaines précédentes (réglage `entrees.semaines_moyenne`, 3 au départ), arrondie au colis le plus proche ; une semaine sans ventes saisies compte pour 0 si au moins une des N semaines en a ; aucune des N : « ventes non saisies », aucun calcul | maquette v25 |
| ENT-06 | **Offres** : lignes non refusées des offres **envoyées ou validées** des fermes pour les dates de vente de la semaine (jour de livraison des clients), converties (ENT-02) ; les brouillons ne comptent pas | F12-R19, F05 |
| ENT-07 | **Stock** : niveau des lots de **courte durée** et d'**achat-revente** au moment de la lecture, converti ; la **longue conservation** est montrée à part (« + 30 colis en longue conservation »), pas comptée ; dépôt-vente et transit exclus | F12-R07, F12-R12 |
| ENT-08 | **Commandé** : lignes des commandes de stock **envoyées** (non annulées) à livrer dans la semaine : le promis quand la ferme a répondu « Je livrerai une partie » ou « Je ne peux pas » (0), sinon le demandé. **Besoin** = ventes prévues − offres − stock − commandé, jamais sous 0 | F12-R07, F12-R25 |
| ENT-09 | **Planifié de la semaine**, par ferme : la planification calculée (PLA-09) répartie jour par jour (quantité du mois ÷ nombre de jours du mois), convertie et arrondie au colis le plus proche. Une ferme **sans disponibilité** sur ce produit (aléa « moins, 100 % » de la campagne, PLA-11) est grisée et ne reçoit aucune proposition | F12-R21, F04-R14 |
| ENT-10 | **Proposition** : reste de chaque ferme = planifié − offert − commandé (jamais sous 0 ; 0 si la ferme a déjà baissé ou refusé une commande de stock de la semaine sur ce produit) ; à faire entrer = le plus petit du besoin et de la somme des restes, partagé **au prorata des restes**, en colis entiers, le reliquat au plus grand reste fractionnaire (à égalité, par nom de ferme) ; jamais plus que le reste d'une ferme. **Manque** = besoin − somme des restes, s'il est positif : « risque de rupture ». La coordination change toute quantité (« modifié », la valeur proposée reste affichée) ; « Remettre la proposition » | F12-R22, F12-R08, E-43 |
| ENT-11 | **Signaux** : par produit, « à faire entrer », « risque de rupture » ou « couvert » ; par ferme et produit, « planifiée, aucune offre » et « offre sous le planifié » ; compteurs en tête : produits à faire entrer, risques de rupture, fermes planifiées sans aucune offre dans la semaine, fermes sous leur minimum ; « ma journée » de la coordination reprend les deux premiers | F12-R19, F12-R21 ; maquette v25 |
| ENT-12 | **Minimum de livraison** par ferme, en colis, sur la fiche de la ferme (vide : aucun), réglé par la coordination (réponse recommandée de Q-058, à confirmer) : une ferme dont le total à faire entrer de la semaine est au-dessus de 0 et sous son minimum est signalée « sous son minimum » | F12-R20, Q-058 |
| ENT-13 | **Préparer la commande de stock** (coordination, niveau 2) : jour de livraison (CST-02) et quantités choisies ; chaque ferme gardée sous son minimum exige un **motif** ; crée un **brouillon** de commande de stock (lot 8) avec, pour chaque produit planifiable, son **produit de référence** (produit actif au conditionnement de référence, sans débouché de préférence) ; rien ne part avant l'envoi par la coordination (CST-04) | F12-R22, F12-T11, F12-T12 |
| ENT-14 | **Par ferme** dans le détail d'un produit : planifié, offert, écart, commandé (demandé et promis), **entré** (lots entrés dans la semaine, convertis), minimum, à faire entrer, signaux | F12-R21, CST-13 |
| ENT-15 | **Droits et traces** : coordination pour tout ; bureau en lecture ; aucune ferme. Ventes, minimum, préparation (lignes, motifs) au journal (qui, quand, avant, après). **Pas dans ce lot** : dernier disponible réel connu et indicateurs vendu ÷ planifié, vendu ÷ disponible réel (F12-R26 : lot 10, avec « Planifié, offert, vendu ») ; palox à l'entrepôt (F12-R27, Q-023) ; lecture des ventes dans l'outil de vente (F21) ; minimum par produit (Q-058) | F24, D-124 |

### 15.2 Objets
| Objet | Champs | Contraintes |
|---|---|---|
| Ventes de la semaine | produit planifiable, semaine (lundi), colis, à jour au, saisies le et par, version | unique (produit planifiable, semaine) ; colis de 0 à 100 000 ; le produit planifiable a un conditionnement de référence |
| Ferme (complément) | minimum de livraison (colis, facultatif) | de 1 à 10 000 ; 0 dans l'API l'efface (aucun minimum) |

### 15.3 Catalogue des actions du lot 10 bis
Lecture : niveau 1 ; ventes, préparation : niveau 2 ; minimum : par la fiche de la ferme (`fermes.modifier`, niveau 3, comme le reste de la fiche). Toute écriture accepte la simulation et la clé de demande (M-10).

| Action | Effet | Lot |
|---|---|---|
| entrees.lire | coordination et bureau : la semaine demandée, produit par produit et ferme par ferme (ENT-04 à ENT-14) | 10 bis.2 |
| entrees.ventes | enregistre les ventes d'une ou plusieurs semaines (lignes : produit planifiable, semaine, colis), avec leur « à jour au » ; refuse tout si une ligne est fautive | 10 bis.2 |
| entrees.preparer | crée le brouillon de commande de stock (jour de livraison, lignes ferme × produit planifiable × colis, motifs des fermes gardées sous leur minimum) | 10 bis.2 |
| fermes.modifier (complément) | minimum de livraison (0 : aucun) | 10 bis.2 |
| journee.resume (complément) | coordination : produits à faire entrer et risques de rupture de la semaine | 10 bis.2 |

## 16. Lot 9 : relevé d'inventaire du bâtiment (D-119, D-125)
Statut : **version 1, figée pour le lot 9** (17/12/2026, Opus 5.5 · Élevé, D-125). Elle complète le relevé du stock des lots 2 et 3 (§ 4 et § 5) d'après la maquette principale validée (v25, D-119) : « Relever le stock » et l'accueil du bâtiment. Elle met en œuvre F13-R01, F13-R02, F13-R03, F13-R16 et F13-R17 ; le reste de F13 attend la procédure d'inventaire vérifiée (D-125). Exemples : [scénarios du lot 9](scenarios/lot-09.md), entièrement fictifs.

### 16.1 Règles propres au lot 9
| N° | Règle | Source |
|---|---|---|
| INV-01 | **Jours de relevé** : réglage `stock.releve.jours` (jours de la semaine, 1 = lundi … 7 = dimanche), mardi et vendredi au départ. Un relevé reste possible tous les jours | D-080 (Q-012) ; maquette v25 |
| INV-02 | **Zones à relever** chaque jour de relevé : réglage `stock.releve.zones_par_jour` (pour chaque jour, la liste des zones) ; vide ou jour absent : toutes les zones. Ne comptent que les zones **actives** qui ont au moins un lot non vide, dans leur ordre de relevé | maquette v25 (question « lesquelles ? ») ; F13-R02 |
| INV-03 | **Dernier relevé d'une zone** : la requête de relevé de cette zone la plus récente, par son instant de saisie sur le téléphone (CTRL-05), envoyée et non annulée (en contrôle, validée, validée en partie ou renvoyée) ; un brouillon ou une requête annulée ne compte pas | CTRL-05 ; § 4 |
| INV-04 | **Relevé à faire** : un jour de relevé, une zone à relever qui n'a pas de relevé saisi ce jour-là (heure de Paris) ; « relevée aujourd'hui à 7 h 30 » sinon. Un autre jour : le prochain jour de relevé est annoncé | maquette v25 (accueil du bâtiment) |
| INV-05 | **Zone en retard** : une zone (INV-02, toutes zones confondues) dont le dernier relevé date de plus de `stock.releve.alerte_jours` jours (21 au départ), ou qui n'a jamais été relevée ; signalée à la coordination et au bureau dans « ma journée » | F13-R02 ; Q-012 |
| INV-06 | **Comptage à l'aveugle** : le bâtiment ne voit jamais la quantité attendue d'un lot ; il voit le numéro, le produit, le conditionnement et la ferme | F13-R03 (déjà au code, lot 3.3) |
| INV-07 | **Scanner** : le code-barres de l'étiquette porte le **numéro du lot** (E-23). Lu par l'appareil photo quand le téléphone sait le lire, ou tapé (numéro entier, ou ses derniers chiffres s'ils désignent un seul lot). Lot de la zone : sa case vient en vue ; lot attendu dans une autre zone : « attendu en chambre chaude » ; lot inconnu ou vide dans le stock (le téléphone ne garde que les lots non vides) : un seul message, « Aucun lot en stock ne porte ce numéro : s'il est là, ajoutez-le comme lot non prévu » | F13-R16 ; maquette v25 |
| INV-08 | **Saisie** : boutons − et + autour du nombre de colis (vide au départ, + donne 1, jamais sous 0), « Non trouvé » ; compteur « X sur Y lots comptés » ; un lot non prévu se choisit en tapant au moins trois lettres du produit | maquette v25 ; E-25 |
| INV-09 | **Relevés envoyés** : le bâtiment voit ses relevés des 14 derniers jours avec leur état (en attente d'envoi sur le téléphone, en contrôle, validé, validé en partie, renvoyé avec le commentaire) | maquette v25 ; CTRL-T03 |
| INV-10 | **Droits** : jours et zones lus par le bâtiment, la coordination et le bureau ; réglages changés par la coordination (`reglages.modifier`, tracé) ; aucune ferme | F02 ; F03-R11 |

### 16.2 Objets
Aucun nouvel objet : le lot 9 lit les requêtes de relevé (§ 4), les zones et les lots (§ 5), et trois réglages (§ 2).

| Réglage | Valeur de départ | Contraintes |
|---|---|---|
| `stock.releve.jours` | [2, 5] (mardi, vendredi) | de 1 à 7, au moins un jour |
| `stock.releve.zones_par_jour` | {} (toutes les zones chaque jour de relevé) | clé : jour de 1 à 7 ; valeur : identifiants de zones |
| `stock.releve.alerte_jours` | 21 | de 1 à 365 |

### 16.3 Catalogue des actions du lot 9
| Action | Effet | Lot |
|---|---|---|
| stock.releves.calendrier | bâtiment, coordination et bureau, niveau 1 : le jour, s'il est un jour de relevé, le prochain jour de relevé, et pour chaque zone son dernier relevé (quand, par qui, état), « à relever aujourd'hui », « relevée aujourd'hui », jours depuis le dernier relevé, « en retard » (INV-01 à INV-05) | 9.2 |
| journee.resume (complément) | bâtiment : relevé à faire aujourd'hui et zones à relever, ou prochain jour de relevé ; coordination et bureau : zones en retard | 9.2 |
| requetes.lister_miennes (déjà là) | relevés envoyés du bâtiment et leur état (INV-09) | 2 |

## 17. Lot 10 : rapports (D-119, D-128)
Statut : **version 1, figée pour le lot 10** (17/12/2026, Opus 5.5 · Élevé, D-128). Elle met en œuvre F22-R01, F22-R14 (CSV seulement), F04-R02, F04-R06 (par produit) et F04-R15. Exemples : [scénarios du lot 10](scenarios/lot-10.md), entièrement fictifs. Écran : maquette principale validée (v25, D-119), « Rapports » de la coordination.

### 17.1 Règles propres au lot 10
| N° | Règle | Source |
|---|---|---|
| RAP-01 | **Écran « Rapports »** (coordination et bureau) : les cinq raccourcis de Zandoly et l'écran du Cageot qui remplace chacun : consultation des offres → « Offres reçues », vue par produit ; mercuriale → « Mercuriale » ; rapport planification → « Planification en cours » ; rapport répartition → « Planifié, offert, vendu » ; stocks longue conservation → « Stock », longue conservation | maquette v25 |
| RAP-02 | **Période** du rapport « Planifié, offert, vendu » : un mois de la campagne, une semaine (du lundi au dimanche) ou la campagne entière (de mai à avril) ; au plus 400 jours. Par défaut : le mois en cours | F22 § 6 ; F04-R02 |
| RAP-03 | **Unité** : l'unité du produit planifiable (kg ou pièces) ; à côté, l'équivalent approximatif en colis du conditionnement de référence (quantité ÷ poids net ou nombre de pièces de ce colis, arrondi, « environ ») quand il existe ; un produit planifiable compté en colis reste en colis | F04-R15, D-110 |
| RAP-04 | **Planifié** : planification calculée de chaque ferme (PLA-09), débouchés additionnés, répartie **jour par jour** (quantité du mois ÷ nombre de jours du mois), additionnée sur les jours de la période. Une ferme **sans disponibilité** sur le produit (PLA-11) est grisée et marquée | F04-R02, F04-R14 ; ENT-09 |
| RAP-05 | **Offert** : lignes non refusées des offres envoyées ou validées des fermes pour les dates de vente de la période (jour de livraison des clients), converties dans l'unité du produit planifiable par le poids net ou le nombre de pièces de leur conditionnement (un colis si le produit planifiable se compte en colis et que le conditionnement est celui de référence) ; une ligne qui ne se convertit pas n'est pas comptée et le rapport en donne le nombre | F05 ; ENT-06 |
| RAP-06 | **Vendu** : ventes de la semaine saisies ou importées (lot 10 bis, ENT-03), en colis de référence, converties dans l'unité, réparties **jour par jour** (÷ 7), additionnées sur les jours de la période ; par produit planifiable seulement. La date « à jour au » des ventes est affichée ; une période qui finit après cette date est marquée **incomplète** | ENT-03, ENT-04 ; Q-022 |
| RAP-07 | **Indicateurs** : par produit, **taux de réalisation** = vendu ÷ planifié et **taux d'offre** = offert ÷ planifié ; par ferme, taux d'offre seulement ; en pour cent arrondis, rien si le planifié est nul | F04-R06 ; F22-R01 |
| RAP-08 | **Lignes** : les produits planifiables qui ont du planifié, de l'offert ou du vendu dans la période, par nom ; sous chacun, les fermes qui ont du planifié ou de l'offert, par nom ; quantités arrondies à l'unité à l'affichage, calculées sans arrondi | F22-R01 |
| RAP-09 | **Export CSV** (`rapports.exporter`) : offres reçues d'une livraison (une ligne par ferme et produit), planification en cours d'une campagne (une ligne par ferme, produit planifiable et débouché, douze mois), « planifié, offert, vendu » d'une période (une ligne par produit et par ferme, plus une ligne « Total » par produit), stock (une ligne par lot non vide : numéro, produit, ferme, type, zone, colis, entré le, âge en jours, DLC) ; séparateur point-virgule, virgule décimale, UTF-8 avec marque d'ordre des octets, première ligne = noms des colonnes ; nom de fichier avec le tableau et la date | F22-R14 ; maquette v25 |
| RAP-10 | **Droits et traces** : coordination et bureau seulement, en lecture ; aucune ferme, ni le bâtiment. Chaque export est inscrit au **journal des accès** (qui, quand, tableau, nombre de lignes) | F22 § 7, E3.5 ; F24 |

### 17.2 Objets
Aucun nouvel objet : le lot 10 lit la planification (§ 14), les offres (§ 10), les ventes de la semaine (§ 15), le stock (§ 5) et écrit seulement au journal des accès (§ 1).

### 17.3 Catalogue des actions du lot 10
Lecture : niveau 1 ; export : niveau 2 (il sort des chiffres de plusieurs fermes de l'outil).

| Action | Effet | Lot |
|---|---|---|
| rapports.planifie_offert_vendu | coordination et bureau : période (du, au), produit par produit et ferme par ferme (RAP-02 à RAP-08) | 10.2 |
| rapports.exporter | coordination et bureau : le tableau demandé (`offres`, `planification`, `planifie_offert_vendu`, `stock`) en CSV, avec son nom de fichier ; inscrit au journal des accès (RAP-09, RAP-10) | 10.2 |

## 18. Lot 11 : étiquette de lot (D-119, D-130)
Statut : **version 1, figée pour le lot 11** (17/12/2026, Opus 5.5 · Élevé, D-130). Elle met en œuvre E-23, F11-R06 et la partie « étiquette de lot » de F11-R15. Exemples : [scénarios du lot 11](scenarios/lot-11.md), entièrement fictifs. Écran : maquette principale validée (v25, D-119), « Stock » de la coordination (fiche d'un lot et liste des lots).

### 18.1 Règles propres au lot 11
| N° | Règle | Source |
|---|---|---|
| ETQ-01 | **Contenu de l'étiquette** (10 × 6 cm) : libellé du produit en gros ; numéro du lot en haut à droite ; conditionnement et caisse (« caisse PH », « caisse à préciser », rien pour un produit sans caisse) ; nom de la ferme et date d'entrée ; **DLC ou DDM en gras** quand elle est connue ; zone et type de stock ; code-barres du numéro ; numéro en clair sous le code-barres | E-23 ; F11-R06 ; maquette v25 |
| ETQ-02 | Un lot à zéro colis garde son étiquette quand on la demande pour lui seul (réimpression) | F12-R04 |
| ETQ-03 | **Code-barres** : norme **Code 128** (jeu B), du numéro du lot tel qu'il est écrit (« L-26-00123 ») ; caractère de contrôle = somme pondérée modulo 103 ; marge blanche de 10 modules de chaque côté. Il se lit avec l'appareil photo à l'écran « Relever le stock » (INV-07) quand le téléphone sait lire un code-barres, et avec toute douchette | INV-07 ; F11-R15 |
| ETQ-04 | **Plusieurs étiquettes** : depuis la liste du stock, les lots **affichés et non vides** (type choisi compris), rangés par numéro ; au plus **200** étiquettes à la fois ; un numéro inconnu est refusé et nommé | maquette v25 |
| ETQ-05 | **Après l'entrée d'un lot**, sa fiche s'ouvre avec « Imprimer l'étiquette » : l'étiquette se colle sur la pile ou la palette à la réception | E-23 ; maquette v25 |
| ETQ-06 | **Impression par le navigateur** : la page n'imprime que les étiquettes. Deux formats, réglage `stock.etiquettes.format` : `a4` (au départ : feuille A4, 8 étiquettes de 10 × 6 cm par page, 2 colonnes et 4 rangées, à découper ou sur planche adhésive) ou `rouleau` (une étiquette par page de 100 × 60 mm, imprimante d'étiquettes). Le format se change pour une impression sur la page ; « Garder ce format » change le réglage (historique). L'imprimante se choisit dans la fenêtre d'impression | grille de la séance d'essais (imprimante et format à confirmer) |
| ETQ-07 | **Droits** : coordination et bureau, en lecture ; aucune ferme, ni le bâtiment | E-23 |

### 18.2 Objets
Aucun nouvel objet ni migration : le lot 11 lit le stock (§ 5) et les référentiels (§ 2) ; seul s'ajoute le réglage `stock.etiquettes.format`.

### 18.3 Catalogue des actions du lot 11
| Action | Effet | Lot |
|---|---|---|
| stock.lots.etiquettes | coordination et bureau, niveau 1 : pour des numéros de lot donnés, ou pour tous les lots non vides d'un type, le contenu de chaque étiquette (ETQ-01) et les barres de son code-barres (ETQ-03), avec le format en vigueur (ETQ-06) | 11.2 |

## 19. Lot 13 : reprise de Zandoly, répétition générale (D-132, D-133)
Statut : **version 1, figée pour la répétition générale** (17/12/2026, Opus 5.5 · Élevé, D-133). Elle précise le [plan de reprise](plan-reprise-zandoly.md) (§ 3 et § 5) pour le code ; la bascule elle-même (dernière extraction, inventaire du jour, travail en parallèle, arrêt de Zandoly) reste au lot 13, sur accord du bureau. Exemples : [scénarios du lot 13](scenarios/lot-13.md), entièrement fictifs. Aucune donnée réelle ici, ni dans le code, ni dans les tests.

### 19.1 Règles propres au lot 13
| N° | Règle | Source |
|---|---|---|
| REP-01 | **Liste fermée** : la reprise ne lit que les tables et colonnes du § 19.2 ; un fichier d'entrée qui porte une colonne hors de cette liste fait **refuser toute la reprise** (pas seulement la colonne), avec le nom du fichier et de la colonne ; une colonne obligatoire absente aussi ; un fichier inconnu dans le dossier est refusé | plan § 1 principe 7, § 5 |
| REP-02 | **Fichiers d'entrée** : un CSV par table, nommé `<table>.csv` (ex. `supplier.csv`, `offre--ligne-produit.csv`), séparateur « ; », UTF-8, ligne d'en-tête, mêmes noms de colonnes que l'extraction du 3/12/2026 ; un seul format, que les fichiers viennent de la copie ou d'une extraction | plan § 2.1 |
| REP-03 | **Extraction de la copie** : une commande lit le fichier de sauvegarde (`…-database.sql.gz`) sans le remonter, ne retient que les tables et colonnes de la liste fermée et écrit les CSV du REP-02 ; elle vérifie d'abord l'empreinte SHA-256 donnée par la personne qui la lance et s'arrête si elle diffère ; elle n'ouvre aucun autre fichier de l'archive (ni configuration du serveur, ni pièces jointes) et ignore toutes les autres tables, dont celles des mots de passe, sessions, jetons et comptes | plan § 2.1, principe 7 |
| REP-04 | **Simulation d'abord** : la simulation lit tout, ne change rien dans Le Cageot, et rend le rapport (REP-11) avec une **empreinte** du dossier (fichiers d'entrée et fichier de décisions) ; l'écriture exige cette empreinte : un fichier changé entre-temps fait refuser l'écriture | plan § 5 ; F25-R25 |
| REP-05 | **Base d'essai seulement** pour la répétition : l'écriture est refusée si le nom de la base ne contient pas « essai » ou « reprise » ; la reprise dans la vraie base se décidera à la bascule (accord du bureau, Q-057) | plan § 6 ; F23-R07 |
| REP-06 | **Cas à trancher** : une ligne qui ne peut pas être reprise sans choix humain n'est pas reprise et entre dans la liste des cas, avec son motif : produit rattaché à plusieurs produits planifiables ou à aucun (F01-R02), fournisseur qui n'est pas du groupe « Producteur », offre sans débouché, stock de longue conservation dont la quantité initiale moins les sorties ne donne pas la quantité restante, produit qui reprendrait la même combinaison (produit planifiable, conditionnement, débouché réservé, libellé) qu'un autre, ligne qui renvoie à une fiche absente ; une planification, une offre ou un stock d'un fournisseur encore à trancher **attend** la décision sur ce fournisseur (et suit cette décision : ignoré avec lui, ou repris), sans ligne à elle dans les décisions proposées | plan § 4 ; F23-T02 |
| REP-07 | **Fichier de décisions** (`decisions.csv`, colonnes `objet;ref_zandoly;decision;valeur;note`), tenu hors dépôt par la coordination : il tranche chaque cas (« rattacher » à un produit planifiable, « ignorer », débouché d'une offre, « expliqué » avec le motif d'un écart de stock) et peut changer une proposition (nom court, caisse, zone, débouché réservé d'un produit, valeur vide = tous les débouchés) ; la simulation écrit à côté un `decisions-proposees.csv` qui reprend chaque cas et chaque proposition, prêt à relire et à recopier | plan § 4 |
| REP-08 | **Propositions** appliquées sans décision, listées au rapport pour relecture : nom court d'une ferme tiré de son nom (20 caractères au plus, unique) ; débouché retrouvé par son nom, sinon créé ; entrepôt (hors groupe) → site de même nom, zone « Entrepôt » ; famille = groupe de produits qui n'est pas un groupe parent ; caisse « à préciser » sauf décision (norme des caisses, plan ligne 6) ; débouché réservé d'un produit proposé d'après le mot RHD (débouché dont le nom contient « restauration ») ou TRANSFO (« transformation ») de son libellé, s'il existe un seul débouché qui convient (Q-005, D-134) ; types de caisse PB, PH, GB, GH créés s'ils manquent | plan § 3 ; E-05, E-06, E-29 |
| REP-09 | **Ordre et correspondance** (plan § 3) : familles, débouchés, sites et zones, fermes, produits planifiables (unité K → kg, U → pièce ; désactivé → inactif), conditionnements (lus dans l'unité de vente de l'article et son facteur : « Colis 10 kg » × 10 → poids 10 000 g pour un article au kilo, unités par colis pour un article à la pièce), produits (libellé, produit planifiable, conditionnement, unité de stock, poids par colis ; article désactivé → produit inactif ; débouché réservé selon REP-08 ou la décision), campagnes (année de départ), puis les copies en lecture du § 19.3 | plan § 3 ; F01-R06 |
| REP-10 | **Relance sans doublon** : chaque objet est retrouvé par sa référence Zandoly (fermes, produits planifiables, produits, copies du § 19.3), son nom (familles, conditionnements, zones), son code (débouchés) ou son année (campagnes) ; relancée, la reprise ne crée rien de plus ; une valeur changée dans la source depuis la reprise précédente est **signalée** au rapport comme différence, jamais écrasée | plan § 5 ; F23-R05 |
| REP-11 | **Rapport** (Markdown et JSON, écrits dans le dossier de la reprise, hors dépôt) : pour chaque objet, lignes lues, reprises, ignorées sur décision, cas à trancher, et, après écriture, nombre relu dans Le Cageot ; totaux de contrôle (planifications : quantité totale par campagne et par débouché, somme des périodes ; offres : nombre par état, quantité par date de livraison ; stocks de longue conservation : quantités initiales, sorties, restantes ; ventes : lignes, quantité, poids et montant par mois) attendus (source) et obtenus (relus) ; verdict « **écart nul ou expliqué** » seulement si chaque nombre et chaque total concordent, une fois retirés les cas tranchés par décision, et s'il ne reste aucun cas sans décision. La console n'affiche que des nombres | F23-R07 ; plan § 6 |
| REP-12 | **Qui écrit** : la reprise est une commande lancée sur le serveur par une personne habilitée ; elle écrit par les mêmes fonctions que les actions de l'API (mêmes refus, même historique), au nom du « système » (voie « système ») ; les copies en lecture du § 19.3 sont écrites en bloc, avec une ligne d'historique par lancement ; une action de l'API en lecture rend les lancements et leurs bilans | F25-R01 ; M-04 |
| REP-13 | **Pas repris** dans la répétition : comptes et contacts (liste des personnes à inviter, faite à la bascule sans lire d'adresse électronique), historique des fiches, commentaires, mercuriale et consultation des offres de chaque date, paramétrage, prix des lignes d'offre et des articles : tout cela reste dans l'archive (plan lignes 12 à 16) ; le stock de départ vient de l'inventaire du jour de bascule, pas de la reprise | plan principes 2, 4, 5 |

### 19.2 Liste fermée des tables et colonnes lues
| Fichier (`<table>.csv`) | Table de la copie | Colonnes lues (obligatoires en gras) |
|---|---|---|
| item-group | tabItem Group | **name**, **is_group**, parent_item_group |
| warehouse | tabWarehouse | **name**, **is_group**, warehouse_name, parent_warehouse, disabled |
| supplier-group | tabSupplier Group | **name**, parent_supplier_group, is_group |
| supplier | tabSupplier | **name**, **supplier_name**, **supplier_group**, disabled, code |
| produit-planifiable | tabProduit Planifiable | **name**, **label**, **famille**, **unite**, type_selection, disabled |
| produit-planifiable--multiselect-produit | tabMultiSelect Produit (parent de type « Produit Planifiable ») | **name**, **produit**, **parent**, parenttype |
| item | tabItem | **name**, **item_name**, **item_group**, **stock_uom**, **disabled**, **unite**, **facteur_conversion**, old_item_code |
| production-campaign | tabProduction Campaign | **name**, **start_year**, end_year |
| planification | tabPlanification | **name**, **campagne**, **producteur**, **produit**, **quantite_totale**, **unite**, type_selection, debouche |
| planification--quantites-planifiees | tabQuantites Planifiees | **name**, **parent**, **periode**, **quantite**, date, parenttype |
| offre | tabOffre | **name**, **date_livraison**, **producteur**, **docstatus**, debouche, amended_from |
| offre--ligne-produit | tabLigne Produit (parent de type « Offre ») | **name**, **parent**, **produit**, **quantite**, unite, facteur, parenttype |
| longue-conservation | tabLongue Conservation | **name**, **producteur**, **produit**, **quantite**, **quantite_restante**, campagne, date, entrepot |
| longue-conservation--commande-stock-long | tabCommande Stock Long | **name**, **parent**, **poids**, date, parenttype |
| commande | tabCommande | **name**, **date**, **fournisseur**, **code_produit**, quantite, poids, montant, type_livraison |
Aucune colonne d'adresse électronique, de téléphone, d'adresse postale, de mot de passe ou de clé n'y figure ; la table des comptes n'y est pas.

### 19.3 Objets (migration du lot 13.3)
| Objet | Champs | Remarque |
|---|---|---|
| Lancement de reprise | début, fin, mode (écriture ; « simulation » réservé), empreinte, verdict, bilan (nombres et totaux, liste des cas, différences) | un par écriture, jamais effacé ; la simulation n'en laisse aucun |
| Planification reprise | référence Zandoly (unique), campagne (année), ferme, produit planifiable, débouché (peut rester vide), unité (kg, pièce), saisie (mois ou semaine), quantité totale | en lecture : la nouvelle planification se fait par lots (E-09, lot 6) |
| Période de planification reprise | planification reprise, période (libellé lu), date, quantité | somme des périodes = quantité totale, contrôlée |
| Offre reprise | référence Zandoly (unique), ferme, date de livraison, débouché, état (brouillon, envoyée, annulée), référence de l'offre qu'elle amende | en lecture ; les offres à venir deviendront des offres actives à la bascule |
| Ligne d'offre reprise | offre reprise, produit (peut rester vide si le produit est un cas à trancher), référence Zandoly du produit, quantité, unité lue, facteur | sans prix (archive) |
| Stock de longue conservation repris | référence Zandoly (unique), ferme, produit (référence lue), campagne, date, zone, quantité initiale, total des sorties, quantité restante lue, écart | historique seulement ; le niveau de départ vient de l'inventaire du jour de bascule |
| Ventes reprises par mois | ferme, produit (ou sa référence Zandoly s'il n'est pas repris), mois, type de livraison, nombre de lignes, quantité, poids (kg), montant (centimes) | totaux seulement (F23-R06) ; le détail reste dans l'archive |

### 19.4 Commandes et actions du lot 13
| Commande ou action | Effet | Lot |
|---|---|---|
| `npm run reprise:extraire -- <sauvegarde.sql.gz> <empreinte> <dossier>` | REP-03 : écrit les CSV de la liste fermée dans le dossier | 13.2 |
| `npm run reprise -- simuler <dossier>` | REP-04 : lit et contrôle les fichiers, applique les décisions, écrit le rapport et les décisions proposées, ne change rien ; avec `DATABASE_URL_REPRISE`, tient compte de ce que la base d'essai contient déjà | 13.2, 13.3 |
| `npm run reprise -- ecrire <dossier> <empreinte>` | REP-05, REP-10, REP-11 : base `DATABASE_URL_REPRISE` (nom contenant « essai » ou « reprise »), migrations appliquées, tout écrit dans une seule transaction, relu et comparé, rapport écrit ; une création refusée par Le Cageot devient un cas | 13.3 |
| reprise.lancements | administration et coordination, niveau 1 : les lancements de reprise, du plus récent au plus ancien, avec leur verdict et leur bilan | 13.3 |
