# Cadre commun à toutes les fonctions

Statut : **brouillon à valider**. Rédigé le 28/11/2026. Sources : cartes des outils (docs/outils/), procédures reconstituées (docs/procedures/), lecture intégrale de l'aide de Socleo et de la documentation d'OTF, pense-bête des fermes (version de février 2025, privé, hors dépôt). Marques de source : voir le [README](README.md), § 1.2.

## 1. But du module
Le module est l'outil commun de l'association pour tout ce qui se joue **entre plusieurs fermes** : prévoir ensemble (planification), proposer chaque semaine (offres), publier ce qui est disponible (mercuriale), répartir les commandes entre les fermes, tenir le stock du bâtiment, préparer et livrer, suivre les caisses, calculer ce qui revient à chaque ferme. OTF garde ce qu'il fait déjà bien : clients, ventes, factures aux clients, encaissements, comptabilité (voir § 4).

Trois reproches à corriger (comparatif, § 6) :
1. procédures complexes où l'erreur est facile ;
2. trop de clics pour la moindre action ;
3. deux outils qui ne se parlent pas, d'où une recopie à la main trois fois par semaine.

## 2. Acteurs et rôles
Un rôle n'est pas une personne : une même personne peut tenir plusieurs rôles (aujourd'hui, un seul salarié reprend une grande partie des tâches des deux anciens postes). Les droits précis sont dans [F02](F02-comptes-roles-espace-adherent.md).

| Rôle | Qui (fonction, jamais de nom) | Ce qu'il fait dans le module | Source |
|---|---|---|---|
| **Ferme** | chaque ferme adhérente (une ou plusieurs personnes par ferme) | saisit sa planification et ses offres, lit ses bons de commande, ses ventes, ses relevés, ses caisses ; signale un problème | [C] pense-bête, carte Zandoly |
| **Coordination** | salarié chargé de la mercuriale, de la répartition, du stock et des bons de commande | publie la mercuriale, répartit, envoie les bons de commande, tient le stock et l'inventaire | [C] vidéos (procédures) |
| **Production** | personne chargée du développement de la production | suit la planification, relance les fermes, organise le stock de courte durée, envoie les bons de commande (pense-bête) | [C] pense-bête ; Q-027 |
| **Préparation et livraison** | préparateur de commandes, livreur, chauffeur ; il fait aussi l'agréage | reçoit les livraisons des fermes, agrée, range, prépare, charge, livre, compte les caisses, compte l'inventaire | [C] pense-bête, procédure d'inventaire |
| **Commercial** | personne chargée des clients | suit les clients, les appels d'offres, les remises et les « bons plans », prévient les clients importants | [C] vidéos |
| **Bureau** | membres du bureau et du conseil d'administration | fixe les règles (répartition, marge, pertes), valide, a accès à tout en lecture, gère les droits | [C] contexte du projet |
| **Comptabilité** | comptable ou expert-comptable | lit les relevés, factures, paiements, exports | [D] accès comptable de Socleo ; [S] pour le module |
| **Administration technique** | au moins deux membres du bureau (E5.1) | comptes, sauvegardes, restauration, accès d'urgence | fiche principale, E5 |
| **Livreur extérieur** | prestataire ou renfort ponctuel | voit seulement sa tournée du jour (livraison, signature, caisses) | [D] droits « chargement » et « livraison » de Socleo ; Q-015 |
| **Client** | magasin, restauration collective, transformateur, grande surface, autre maraîcher | commande (dans OTF ou dans le module, voir F07), reçoit, signe, rend les caisses | [C] carte Socleo ; Q-018 |
| **Lecture seule** | contrôle, relecture, audit | voit sans modifier | fiche principale, E3.2 |

## 3. Semaine type
### 3.1 Calendrier des fermes (pense-bête de février 2025) [C], à reconfirmer pour 2026 : Q-001
Trois tournées. Les jours sont ceux du côté des fermes (saisie des disponibilités, bon de commande, livraison à la plateforme). Les jours de livraison aux clients ne figurent pas dans le pense-bête : Q-002.

| Tournée | Saisie des disponibilités par la ferme | Bon de commande reçu par la ferme | Livraison par la ferme |
|---|---|---|---|
| Puy-de-Dôme 1 | vendredi (semaine S), **avant 10 h**, pour le lundi | lundi (S+1) à 8 h | lundi, à la plateforme principale, entre 14 h et 17 h |
| Allier | lundi, **avant 13 h 30**, pour le mercredi | mardi entre 13 h et 13 h 30 | fermes du Puy-de-Dôme, de Haute-Loire et du sud de l'Allier : mercredi avant 14 h à la plateforme principale (commande « magasin » et une commande particulière) ; fermes du nord de l'Allier : jeudi avant 8 h à la plateforme secondaire de l'Allier (commandes « Allier », « Puy-de-Dôme » et « transformation ») |
| Puy-de-Dôme 2 | lundi avant 13 h 30 pour le débouché « transformation » du jeudi ; mardi avant 13 h 30 pour le jeudi | mercredi entre 17 h et 17 h 30 | jeudi : fermes du sud de l'Allier au point de rendez-vous avec le livreur de l'Allier (entre 10 h et 13 h) ou à la plateforme principale (14 h-17 h) ; fermes du Puy-de-Dôme et de Haute-Loire à la plateforme principale (14 h-17 h), commandes « magasin » et « transformation » |

### 3.2 Rythme de la coordination [C] (vidéos), à reconfirmer : Q-001, Q-019
| Moment | Tâche | Fonction |
|---|---|---|
| Chaque jour de vente, vers 9 h | pré-répartition : contrôle des disponibilités, sorties de stock, premiers messages aux clients | F09, F10 |
| Vers midi | précommandes aux fermes dont les commandes ne bougeront plus | F10 |
| Jusqu'à 17 h | site de commande ouvert : ne rien répartir définitivement | F03, F07 |
| À partir de 17 h | répartition du soir, bons de commande aux fermes, messages d'aléa, organisation de la livraison du lendemain | F09, F10, F15 |
| Vendredi vers 11 h | pré-répartition de la livraison du lundi | F09 |
| Lundi et jeudi matin (en période de stock) | commandes de stock aux fermes | F12 |
| Mardi, après le retour de tournée | inventaire (chambre froide une semaine sur deux, en alternance avec la chambre chaude et l'entrepôt) | F13 |
| Vers le 15 du mois | facturation des clients (jamais avant l'inventaire) | F20 |
| Fin de mois | prestations aux fermes, relevés, paiements | F20 |

### 3.3 Stock de courte durée [C] (pense-bête), à reconfirmer : Q-011
- Valable pour les fruits et légumes de conservation.
- La ferme appelle le lundi pour une livraison le lundi suivant, ou le jeudi pour une livraison le jeudi suivant.
- Si les produits s'abîment **avant 15 jours** : à la charge de la ferme, qui a **7 jours** pour les récupérer. **Après 15 jours** : à la charge de l'association.
- Zones de stockage à la plateforme principale : chambre chaude (courges, patates douces), entrepôt (ail, oignons, échalotes, produits transformés), chambre froide (tous les autres produits).

### 3.4 Les huit règles d'une livraison réussie, côté ferme [C] (pense-bête)
Respecter les fiches d'agréage (en cas de doute, photos ou appel) ; étiquetage **exactement** conforme au bon de commande ; livrer à l'heure ce qui a été commandé ; palette de taille adaptée, une pile = un produit ; ranger et nettoyer, signaler tout problème ; emprunter le minimum de caisses plastiques et rapporter les surplus ; fermer les portes des chambres ; remplir les carnets de stock le cas échéant. Le module reprend ces règles dans F10 (bon de commande), F11 (réception) et F18 (caisses).

## 4. Périmètre : OTF, le module, et ce qui est écarté
### 4.1 Ce qu'OTF fait déjà et que le module ne refait pas [D]
Fiches clients et groupes de clients, prix par client ou par groupe, ventes, boutiques en ligne, factures aux clients, avoirs, acomptes, relances de factures, paiement en ligne, facturation électronique, banque et rapprochement, comptabilité complète, site internet, e-mailing, caisse. Source : docs/outils/otf-vente.md et comparatif.md.

### 4.2 Ce que fait le module (parce qu'OTF ne le fait pas ou pas assez) [D]
Planification commune (F04), offres des fermes (F05), mercuriale et disponibilités (F06), duplication et récurrence (F08), répartition entre fermes (F09), bons de commande aux fermes (F10), réception et agréage (F11), stock par lot avec DLC et transit (F12, F13), non-conformités et pertes (F14), tournées, préparation, chargement, livraison (F15 à F17), caisses consignées (F18), marge et vente pour le compte des fermes (F19), relevés et paiement des fermes (F20), lien avec OTF (F21), rapports collectifs (F22), reprise des données (F23).

### 4.3 Écarté ou reporté (à confirmer par le bureau)
| Fonction | Pourquoi | Source |
|---|---|---|
| Agenda de relation client, relances commerciales périodiques | peu utilisés sur la période du relevé ; OTF relance les factures | [C] carte Socleo (Activités vides) |
| Caisse, AMAP, site internet, e-mailing | déjà dans OTF | [D] |
| Fabrication (ordres de fabrication) | peu pertinent sauf produits transformés ; non vu chez nous | [D] |
| Ordres de transport électroniques, casiers de distribution | non vus chez nous | [D] |
| Lecture automatique des bons de commande reçus par e-mail | service payant de Socleo non vu chez nous ; OTF annonce un import de ventes par document | [D] ; à revoir en version 2 |
| Copie de produits entre sites Socleo | non pertinent | [D] |
| Veille des prix | volet A (ROADMAP étape 7), pas le module | ROADMAP |
| « Commandes groupées » que les fermes paient (pense-bête) | sens inconnu : achats groupés d'intrants ? | [C] pense-bête ; Q-026 |

### 4.4 Qui tient quelle donnée (répartition provisoire, D-014)
Valable dans les deux voies de la section 2 de la fiche principale, à revoir après les réponses d'OTF (Q-029).
| Donnée | Tenue par | Copie dans l'autre | Source |
|---|---|---|---|
| Clients, groupes de clients, coordonnées | OTF | module : copie en lecture (F21) | [S] |
| Produits vendus (catalogue de vente, prix client) | OTF | module : référentiel commun avec correspondance (F01, F19) | [S] |
| Ventes facturées, factures clients, encaissements, comptabilité | OTF | module : lecture des ventes (F21) | [S] |
| Fermes, planification, offres, mercuriale, répartition, bons de commande aux fermes | module | OTF : rien, ou la ferme comme « tiers » fournisseur | [S] |
| Stock, lots, DLC, inventaires, pertes | module | OTF : mouvements de stock si l'écriture est autorisée (Q-029) | [S] |
| Tournées, préparation, livraison, caisses consignées | module | — | [S] |
| Marge, relevés et paiements des fermes | module | OTF : écritures comptables par import ou saisie, selon l'expert-comptable (Q-009, Q-010) | [S] |
Tant qu'OTF n'a pas autorisé l'écriture par écrit, le module **lit** OTF et **prépare** des fichiers d'import qu'un humain vérifie et importe (règle 5 des instructions du projet).

## 5. Modèle des données commun (première version, à figer à l'étape 9.5)
Chaque objet a un identifiant interne, une date de création, l'auteur, et un historique non effaçable des modifications (E1.6). Aucune suppression définitive : suppression « douce » de 90 jours au moins.

| Objet | Ce que c'est | Champs principaux | Liens |
|---|---|---|---|
| *Ferme* | une ferme adhérente | nom, statut (active, suspendue, sortie), département, contacts (jamais dans le dépôt), certificat bio et date de fin, adhésion de l'année, mode de règlement, coordonnées bancaires (chiffrées), correspondance OTF, ancienne référence Socleo et Zandoly | *Utilisateur*, *Planification*, *Offre*, *Lot*, *Relevé* |
| *Utilisateur* | une personne qui se connecte | nom, rôle(s), ferme rattachée s'il y a lieu, double authentification, date du dernier accès | *Ferme*, *Rôle* |
| *Rôle* | ensemble de droits | voir F02 | *Utilisateur* |
| *Famille* | groupe de produits (ratatouille, choux, alliacées…) | nom, ordre d'affichage | *Produit planifiable* |
| *Produit planifiable* | le « type de produit » sur lequel on planifie et on répartit (carotte, pomme de terre ferme…) | nom, famille, unité (kg ou pièce), actif, période de saisie | *Produit*, *Planification* |
| *Produit* | ce qui se vend : un produit planifiable dans un conditionnement donné | nom, produit planifiable, conditionnement, poids par colis, unité de vente, unité de stock, débouchés permis, étiquette (bio, conversion, sans étiquette EAN…), zone de stockage par défaut, DLC ou DDM type, gestion par lot oui/non, ferme principale, actif, correspondances OTF / Socleo / Zandoly | *Produit planifiable*, *Conditionnement*, *Ligne d'offre*, *Ligne de commande*, *Lot* |
| *Conditionnement* | colis de 10 kg, botte de 6, pièce par 8, sac de 20 kg, palox… | nom, nombre d'unités, poids net, emballage consigné associé | *Produit*, *Emballage* |
| *Débouché* | magasin, restauration collective, transformation, maraîchers (liste de Zandoly) | nom, groupes de clients rattachés, règle de prix | *Offre*, *Planification*, *Client* |
| *Campagne* | année de culture, de mai à avril | dates, état (ouverte, close) | *Planification* |
| *Planification* | ce qu'une ferme prévoit de produire pour un produit planifiable et un débouché, mois par mois | ferme, campagne, produit planifiable, débouché, quantités par mois, unité, prix moyen indicatif, état | *Ferme*, *Produit planifiable* |
| *Date de vente* | une date de livraison ouverte à la vente | date, tournée, heure limite des offres, heure d'ouverture et de fermeture des commandes, fermes disponibles, état | *Tournée type*, *Offre*, *Commande* |
| *Offre* | ce qu'une ferme propose pour une date de vente et un débouché | ferme, date de vente, débouché, état (brouillon, envoyée, validée, corrigée, close), commentaire | *Ligne d'offre* |
| *Ligne d'offre* | un produit proposé | produit, quantité, prix demandé, prix retenu, quantité déjà attribuée, reste | *Offre*, *Attribution* |
| *Mercuriale* | la liste publiée de ce qui est disponible pour une date et un débouché | date de vente, débouché, version, date de publication, lignes (produit, quantité disponible, prix client) | *Offre*, *Lot*, *Produit* |
| *Client* | copie d'un client d'OTF | nom, groupe(s), débouché, tournée, créneau, adresse de livraison, consignes de livraison, priorité (conventionné, appel d'offres), solde de caisses | *Commande*, *Arrêt de tournée* |
| *Commande* | une commande d'un client pour une date | client, date de livraison, origine (OTF, module, saisie, récurrence), numéro de bon client, état | *Ligne de commande* |
| *Ligne de commande* | un produit commandé | produit, quantité commandée, quantité attribuée, quantité livrée, poids réel, prix client, origine du prix, motif d'écart (aléa, commandé en avance…) | *Commande*, *Attribution* |
| *Attribution* | la part d'une ligne de commande confiée à une ferme ou servie par un lot de stock | ligne de commande, ferme ou lot, quantité, circuit (direct, transit, sortie de stock), règle appliquée (prorata, ferme principale, choix manuel avec motif) | *Ligne de commande*, *Ferme*, *Lot* |
| *Bon de commande ferme* | ce que la ferme doit livrer, à quelle heure, où | ferme, date et lieu de livraison, lignes, version, date d'envoi, accusé de lecture | *Attribution* |
| *Réception* | arrivée de marchandise d'une ferme à la plateforme | ferme, date et heure, bon de commande, lignes reçues, agréage, écarts, réceptionnaire | *Lot*, *Non-conformité* |
| *Lot* | une quantité d'un produit entrée le même jour depuis la même ferme | numéro, produit, ferme, date d'entrée, DLC ou DDM, zone, quantité initiale et restante, type (courte durée, longue conservation, achat-revente) | *Mouvement de stock* |
| *Mouvement de stock* | entrée, sortie, transfert de zone, inventaire, perte, retour à la ferme | lot, type, quantité, date, motif, auteur | *Lot* |
| *Inventaire* | un comptage daté | date, zones, lignes comptées, écarts, état (en cours, validé) | *Lot*, *Mouvement de stock* |
| *Non-conformité* | un problème signalé (réception, stock, livraison, réclamation client) | type, gravité, produit, lot, ferme, client, photos, décision, coût et qui le porte, état | *Réception*, *Lot*, *Livraison* |
| *Tournée type* | un circuit habituel (par secteur et par jour) | nom, jours, véhicule, ordre habituel des arrêts, horaires | *Tournée du jour* |
| *Tournée du jour* | une tournée réelle à une date | date, tournée type, chauffeur, véhicule, arrêts ordonnés, poids total, état (nouvelle, en cours, en pause, terminée) | *Arrêt de tournée* |
| *Arrêt de tournée* | un client à livrer ou un point de collecte | client ou point, ordre, créneau, colis, caisses prévues, état, signature, réserves | *Tournée du jour*, *Livraison* |
| *Emballage* | type de caisse consignée ou réemployable | nom, contenance, valeur de consigne | *Mouvement d'emballage* |
| *Mouvement d'emballage* | caisses déposées, reprises, prêtées à une ferme, rendues | emballage, client ou ferme, quantité (+ ou −), date, origine (livraison, réception, inventaire) | *Emballage* |
| *Règle de prix* | comment on passe du prix de la ferme au prix du client | débouché, produit ou famille, coefficient ou marge, frais fixes, dates de validité | *Ligne d'offre*, *Ligne de commande* |
| *Remise* | « bon plan », remise d'appel d'offres, promotion datée | type, conditions (à partir de N colis…), clients visés, produits, dates | *Ligne de commande* |
| *Relevé de ferme* | ce que l'association doit à une ferme pour une période | ferme, période, lignes livrées et vendues, montant, retenues (prestation, adhésion, pertes à sa charge), net à payer, état | *Attribution*, *Paiement* |
| *Paiement* | virement à une ferme | relevé, montant, date, fichier de virement, état | *Relevé de ferme* |
| *Message* | courriel, SMS ou notification envoyé par le module | destinataire, modèle, contenu, date, état ; **toujours conservé** (Socleo ne garde pas ses courriels) | tous |
| *Synchronisation OTF* | un échange avec OTF | sens, objet, date, résultat, nombre d'appels, erreurs | F21 |

## 6. Principes communs d'ergonomie et de garde-fous
| N° | Principe | Source |
|---|---|---|
| P01 | **Un écran par tâche**, dans l'ordre de la journée (« Ce matin », « Ce soir », « Réception », « Tournée »), au lieu d'un écran unique à cinq vues et vingt filtres | [C] défauts de Socleo (comparatif § 4) |
| P02 | Les filtres utiles sont déjà réglés à l'ouverture (date du jour, débouché, tournée) ; on peut les changer, jamais besoin de « tout régler avant de lire » | [C] |
| P03 | **Aucune option destructrice** : pas de « supprimer les produits absents du fichier », pas d'écrasement silencieux ; tout se corrige par une action inverse visible | [C] pièges de Socleo |
| P04 | **Vérification avant envoi** : doublon, variante de produit, facture déjà émise, heure limite passée, quantité anormale (par exemple dix fois la moyenne) | [C] comparatif § 6 |
| P05 | **Annuler la dernière action** pendant au moins 10 minutes, et historique consultable pour tout | [S] ; fiche principale E1.6 |
| P06 | Quantités affichées **en colis et en kg** (ou pièces), avec le conditionnement en clair, jamais seulement une référence | [C] erreurs de colisage |
| P07 | Recherche de produit tolérante (sans accent, début de mot) ; variantes de conditionnement présentées ensemble, avec leur différence en clair | [C] variantes de Zandoly |
| P08 | Écrans de plateforme (réception, inventaire, chargement, livraison) utilisables sur téléphone ou tablette, gros boutons, **hors ligne** (E2.1) | [C] pas de version mobile pour l'inventaire |
| P09 | Messages en français simple, qui disent quoi faire (« Cette offre est envoyée. Pour la changer, appelez la coordination ou cliquez sur Demander une correction ») | [S] |
| P10 | Heures limites visibles partout, avec compte à rebours | [S] ; pense-bête |
| P11 | Chaque ferme ne voit que ses propres données, sauf ce que le bureau décide de partager (Q-034) | fiche principale E3.2 |
| P12 | Tout courriel ou message envoyé est conservé et consultable | [C] Socleo ne garde pas ses courriels |
| P13 | Aucune écriture dans OTF sans accord écrit d'OTF ; à défaut, fichier préparé et contrôlé par un humain | règle 5 du projet |
| P14 | Nombre de clics : pas de mesure avec Romain (D-006) ; les maquettes (étape 9.4) donnent une estimation par tâche, comparée aux estimations du comparatif (§ 5) | D-006 |

## 7. Exigences transverses (renvoi)
La section 1 de la fiche principale s'applique à toutes les fonctions : sauvegardes, historique, mode hors ligne, plan papier, autonomie si OTF ou l'hébergeur tombe, double authentification, droits par rôle, journal, alertes, export complet. Les fiches ne les répètent pas ; elles disent seulement ce qui est propre à la fonction.

## 8. Ordres de grandeur à prévoir (sans donnée réelle)
D'après les relevés déposés (docs/outils/) : quelques dizaines de fermes, quelques centaines de membres dans Socleo (clients, fournisseurs, coordinateurs), environ mille fiches produit dans Zandoly dont un cinquième désactivées, environ deux cents produits planifiables, environ deux mille fiches de planification par campagne, une vingtaine de plans de tournée, trois zones de stockage, trois dates de vente par semaine. Le module doit rester rapide à ce volume (un rapport en moins de 2 secondes, contre jusqu'à 10 secondes dans Zandoly) [S].
