# Cadre commun à toutes les fonctions

Statut : **brouillon à valider**. Rédigé le 28/11/2026. Sources : cartes des outils (docs/outils/), procédures reconstituées (docs/procedures/), lecture intégrale de l'aide de Socleo et de la documentation d'OTF, pense-bête des fermes (version de février 2025, privé, hors dépôt). Marques de source : voir le [README](README.md), § 1.2.

## 1. But du module
Le module est l'outil commun de l'association pour tout ce qui se joue **entre plusieurs fermes** : prévoir ensemble (planification), proposer chaque semaine (offres), publier ce qui est disponible (mercuriale), répartir les commandes entre les fermes, tenir le stock du bâtiment, préparer et livrer, suivre les caisses, calculer ce qui revient à chaque ferme. OTF garde ce qu'il fait déjà bien : clients, ventes, factures aux clients, encaissements, comptabilité (voir § 4).

Trois objectifs (notes de travail dans l'espace privé, D-234) :
1. des procédures simples, où l'erreur est difficile ;
2. peu de clics pour les tâches courantes ;
3. une seule source de données, à la place de deux outils non reliés et d'une recopie à la main trois fois par semaine.

## 2. Acteurs et rôles
Un rôle n'est pas une personne : une même personne peut tenir plusieurs rôles (aujourd'hui, un seul salarié reprend une grande partie des tâches des deux anciens postes). Les droits précis sont dans [F02](F02-comptes-roles-espace-adherent.md).

| Rôle | Qui (fonction, jamais de nom) | Ce qu'il fait dans le module | Source |
|---|---|---|---|
| **Ferme** | chaque ferme adhérente (une ou plusieurs personnes par ferme) | saisit sa planification et ses offres, demande un changement de disponibilité en cours de vente (requête, F05-R18), lit ses bons de commande, ses ventes, ses relevés, ses caisses ; signale un problème | [C] pense-bête, carte Zandoly |
| **Coordination** | salarié chargé de la mercuriale, de la répartition, du stock et des bons de commande | publie la mercuriale, répartit, envoie les bons de commande, tient le stock et l'inventaire | [C] vidéos (procédures) |
| **Production** | personne chargée du développement de la production | suit la planification, relance les fermes, organise le stock de courte durée, envoie les bons de commande (pense-bête) | [C] pense-bête ; Q-027 |
| **Préparation et livraison** | préparateur de commandes, livreur, chauffeur ; il fait aussi l'agréage | reçoit les livraisons des fermes, agrée, range, prépare, charge, livre, compte les caisses, compte l'inventaire | [C] pense-bête, procédure d'inventaire |
| **Chauffeur-livreur** | salarié qui conduit et livre les tournées (aujourd'hui, un chauffeur-livreur) | livre les tournées sur téléphone (F15, F17), compte les caisses (F18) ; **signale les colis non conformes** en requête (F14-R11) ; **relève le stock du bâtiment** et l'envoie en contrôle (F12-R18, § 12) ; aujourd'hui il note les stocks sur papier, ensuite ressaisis dans l'outil de stock | [C] François (29/11/2026) |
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
| Mardi et/ou vendredi (Q-012, 8/12/2026) | inventaire (alternance chambre froide, puis chambre chaude et entrepôt : non confirmée) | F13 |
| Le 15 et le 31 (Q-031, 8/12/2026) | facturation des clients, par quinzaine (jamais avant l'inventaire, à confirmer) | F20 |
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
Planification commune (F04), offres des fermes (F05), mercuriale et disponibilités (F06), duplication et récurrence (F08), répartition entre fermes (F09), bons de commande aux fermes (F10), réception et agréage (F11), stock par lot avec DLC et transit (F12, F13), non-conformités et pertes (F14), tournées, préparation, chargement, livraison (F15 à F17), caisses consignées (F18), marge et vente pour le compte des fermes (F19), relevés et paiement des fermes (F20), lien avec OTF (F21), rapports collectifs (F22), reprise des données (F23), API et connecteur pour assistant IA (F25).

### 4.3 Écarté ou reporté (à confirmer par le bureau)
| Fonction | Pourquoi | Source |
|---|---|---|
| Agenda de relation client, relances commerciales périodiques | peu utilisés sur la période du relevé ; OTF relance les factures | [C] carte Socleo (Activités vides) |
| Caisse, AMAP, site internet, e-mailing | déjà dans OTF | [D] |
| Fabrication (ordres de fabrication) | peu pertinent sauf produits transformés ; non vu chez nous | [D] |
| Ordres de transport électroniques, casiers de distribution | non vus chez nous | [D] |
| Lecture automatique des bons de commande reçus par e-mail | service payant de Socleo non vu chez nous ; OTF annonce un import de ventes par document | [D] ; à revoir en version 2 |
| Copie de produits entre sites Socleo | non pertinent | [D] |
| Veille des prix : collecte des relevés | reste au volet A (ROADMAP étape 7) ; le module **affiche** les relevés à côté de nos prix (ambition AMB-03, F19-R14, D-018) | ROADMAP ; D-018 |
| « Commandes groupées » que les fermes paient (pense-bête) | sens inconnu : achats groupés d'intrants ? | [C] pense-bête ; Q-026 |

### 4.4 Qui tient quelle donnée (répartition provisoire, D-014)
Valable dans toutes les voies de la section 2 de la fiche principale (numérotation de D-032), à revoir après les réponses d'OTF (Q-029). **18/12/2026 (D-142, D-149)** : l'outil étant intégré au code source d'OTF, il n'y aura plus deux outils ni de copie d'une donnée dans l'autre ; ce tableau sera refait par la table de correspondance de la sous-étape 13.0 (ROADMAP § 3.14).
| Donnée | Tenue par | Copie dans l'autre | Source |
|---|---|---|---|
| Clients, groupes de clients, coordonnées | OTF | module : copie en lecture (F21) | [S] |
| Produits vendus (catalogue de vente, prix client) | OTF | module : référentiel commun avec correspondance (F01, F19) | [S] |
| Ventes facturées, factures clients, encaissements, comptabilité | OTF | module : lecture des ventes (F21) | [S] |
| Fermes, planification, offres, mercuriale | module | OTF : rien, ou la ferme comme « tiers » fournisseur | [S] |
| Commandes des clients, répartition entre les fermes, bons de commande aux fermes (D-077) | outil de vente : Socleo aujourd'hui, OTF demain | module : lecture des attributions, si OTF les transmet ; OTF lit dans le module les offres, la planification et le stock | D-077 |
| Stock, lots, DLC, inventaires, pertes | module | OTF : mouvements de stock si l'écriture est autorisée (Q-029) | [S] |
| Tournées, préparation, livraison, caisses consignées | module | — | [S] |
| Marge, relevés et paiements des fermes | module | OTF : écritures comptables par import ou saisie, selon l'expert-comptable (Q-009, Q-010) | [S] |
Tant qu'OTF n'a pas autorisé l'écriture par écrit (accord oral du 29/11/2026, D-024, confirmation écrite à obtenir), le module **lit** OTF et **prépare** des fichiers d'import qu'un humain vérifie et importe (règle 5 des instructions du projet).

## 5. Modèle des données commun (première version, à figer à l'étape 9.5)
Pour le premier chantier (D-033), le modèle figé est dans [modele-des-donnees.md](modele-des-donnees.md) (D-043) ; il l'emporte sur ce tableau en cas d'écart.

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
| *Lot* | une quantité d'un produit entrée le même jour depuis la même ferme | numéro, produit, ferme, date d'entrée, DLC ou DDM, zone, quantité initiale et restante, type (F12-R02) | *Mouvement de stock* |
| *Mouvement de stock* | entrée, sortie, transfert de zone, inventaire, perte, retour à la ferme | lot, type, quantité, date, motif, auteur | *Lot* |
| *Inventaire* | un comptage daté | date, zones, lignes comptées, écarts, état (en cours, validé) | *Lot*, *Mouvement de stock* |
| *Non-conformité* | un problème signalé (réception, stock, livraison, réclamation client) | type, gravité, produit, lot, ferme, client, photos, décision, coût et qui le porte, état | *Réception*, *Lot*, *Livraison* |
| *Tournée type* | un circuit habituel (par secteur et par jour) ; dans le langage de l'association, « la tournée » et « le jour de livraison » sont la même chose (D-252) | nom, jours, véhicule, ordre habituel des arrêts, horaires | *Tournée du jour* |
| *Véhicule* | un camion ou une camionnette, de l'association ou d'un prestataire | nom, capacité en équivalent caisse GH, charge utile en kg, réserve du propriétaire, actif (F15-R17, D-086, D-089) | *Tournée type*, *Tournée du jour* |
| *Tournée du jour* | une tournée réelle à une date | date, tournée type, chauffeur, véhicule, arrêts ordonnés, poids total, volume en équivalent GH, transit et chargements en plus (F15-R21, F15-R22), jauge au départ (F15-R14), état (nouvelle, en cours, en pause, terminée) | *Arrêt de tournée* |
| *Arrêt de tournée* | un client à livrer ou un point de collecte | client ou point, ordre, créneau, colis, caisses prévues, état, signature, réserves | *Tournée du jour*, *Livraison* |
| *Emballage* | type de caisse consignée ou réemployable | nom, contenance, valeur de consigne, coefficient en équivalent GH, poids à vide (F01-R18) | *Mouvement d'emballage* |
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
| P00 | **Principe de premier rang : conçu pour travailler vite** ; chaque tâche répétée part du nombre de gestes, avec un objectif chiffré (§ 10) | D-016 |
| P01 | **Un écran par tâche**, dans l'ordre de la journée (« Ce matin », « Ce soir », « Réception », « Tournée ») | [C] notes de travail (espace privé, D-234) |
| P02 | Les filtres utiles sont déjà réglés à l'ouverture (date du jour, débouché, tournée) ; on peut les changer, jamais besoin de « tout régler avant de lire » | [C] |
| P03 | **Aucune option destructrice** : pas de « supprimer les produits absents du fichier », pas d'écrasement silencieux ; tout se corrige par une action inverse visible | [C] constats de relevé |
| P04 | **Vérification avant envoi** : doublon, variante de produit, facture déjà émise, heure limite passée, quantité anormale (par exemple dix fois la moyenne) | [C] comparatif § 6 |
| P05 | **Annuler la dernière action** pendant au moins 10 minutes, et historique consultable pour tout | [S] ; fiche principale E1.6 |
| P06 | Quantités affichées **en colis et en kg** (ou pièces), avec le conditionnement en clair, jamais seulement une référence | [C] erreurs de colisage |
| P07 | Recherche de produit tolérante (sans accent, début de mot) ; variantes de conditionnement présentées ensemble, avec leur différence en clair | [C] variantes de Zandoly |
| P08 | Écrans de plateforme (réception, inventaire, chargement, livraison) utilisables sur téléphone ou tablette, gros boutons, **hors ligne** (E2.1) | [C] pas de version mobile pour l'inventaire |
| P09 | Messages en français simple, qui disent quoi faire (« Cette offre est envoyée. Pour la changer, appelez la coordination ou cliquez sur Demander une correction ») | [S] |
| P10 | Heures limites visibles partout, avec compte à rebours | [S] ; pense-bête |
| P11 | Chaque ferme ne voit que ses propres données, sauf ce que le bureau décide de partager (Q-034) | fiche principale E3.2 |
| P12 | Tout courriel ou message envoyé est conservé et consultable | [C] Socleo ne garde pas ses courriels |
| P13 | Aucune écriture dans OTF sans accord écrit d'OTF ; à défaut, fichier préparé et contrôlé par un humain. Accord oral obtenu le 29/11/2026 : le module est conçu pour écrire, l'écriture réelle attend la confirmation écrite | règle 5 du projet ; D-024 |
| P14 | Nombre de clics : pas de mesure avec l'employé de la coordination (D-006) ; les maquettes (étape 9.4) donnent une estimation par tâche, comparée aux estimations des notes de travail (espace privé, D-234) | D-006 |
| P15 | **Rapidité** : objectifs de vitesse chiffrés et testés, voir § 9 | D-015 |
| P16 | **Principe de premier rang : API d'abord** ; toute action faite à l'écran existe dans l'API, et le module peut être entièrement piloté par un assistant IA, avec les niveaux d'autorisation, la confirmation humaine, le journal et le bac à sable de F25 | D-017 |
| P17 | **L'aide au bon endroit** : chaque écran ouvre la procédure de sa tâche ; mode « débutant » pas à pas (§ 11.2) | D-018 |
| P18 | **Sobre et simple à entretenir** : peu de pièces techniques, documentation à jour, tests automatiques, pour qu'un autre développeur ou une IA puisse le reprendre sans nous (§ 11.3) | D-018 |
| P20 | **Saisir, puis envoyer en contrôle** (« requêtes ») : une saisie sensible ne change les données officielles qu'après validation par une autre personne (§ 12) ; vaut pour le stock, les colis non conformes et les changements de disponibilité des fermes | D-020, D-021, D-022 |
| P21 | **La boutique affiche toujours la disponibilité du module** : tout changement validé met à jour d'abord ce que les clients peuvent commander (F06-R15) | D-023 |
| P19 | **Partageable** : rien de propre à l'association n'est écrit en dur dans le logiciel, pour qu'il puisse servir un jour à d'autres groupements de producteurs utilisant OTF (§ 11.3, Q-045) | D-018 |

## 7. Exigences transverses (renvoi)
**1/1/2027 (D-231)** : pour la cybersécurité et l'hébergement, on s'en remet à OTF ; ce qui reste est au § 1 de [tri-fiabilite-securite.md](tri-fiabilite-securite.md). Le texte qui suit est gardé pour mémoire.

La section 1 de la fiche principale s'applique à toutes les fonctions : sauvegardes, historique, mode hors ligne, plan papier, autonomie si OTF ou l'hébergeur tombe, double authentification, droits par rôle, journal, alertes, export complet, et conduite du service (E7 : préavis, créneaux protégés, tests avant et après, secours, page d'état). Les fiches ne les répètent pas ; elles disent seulement ce qui est propre à la fonction.

## 8. Ordres de grandeur à prévoir (sans donnée réelle)
D'après les relevés déposés (docs/outils/) : quelques dizaines de fermes, quelques centaines de membres dans Socleo (clients, fournisseurs, coordinateurs), environ mille fiches produit dans Zandoly dont un cinquième désactivées, environ deux cents produits planifiables, environ deux mille fiches de planification par campagne, une vingtaine de plans de tournée, trois zones de stockage, trois dates de vente par semaine. Le module doit rester rapide à ce volume : voir § 9.

## 9. Performance : un logiciel qui ne rame pas (D-015)
François demande (29/11/2026) « un logiciel performant, qui ne rame pas ». Repère d'aujourd'hui : certains rapports de Zandoly mettent jusqu'à 10 secondes à s'afficher [C]. Les seuils ci-dessous sont des **exigences** : un écran qui les dépasse n'est pas accepté à la recette. Les chiffres sont des propositions à confirmer par le bureau, comme ceux de la section 1.

### 9.1 Objectifs de vitesse
| N° | Exigence | Seuil | Conditions de mesure |
|---|---|---|---|
| PERF-01 | Ouverture de chaque écran | **moins de 1 seconde** | 95 % des ouvertures, connexion ordinaire du bâtiment |
| PERF-02 | Enregistrement d'une saisie (quantité, validation, pointage) | **moins de 0,5 seconde** | 95 % des enregistrements |
| PERF-03 | Mercuriale, rapports et tableaux de bord | **moins de 2 secondes** | avec **plusieurs années** de données (jeu de test : cinq campagnes aux volumes du § 8) |
| PERF-04 | Recherche d'un produit, d'une ferme ou d'un client | résultats affichés pendant la frappe, en moins de 0,3 seconde | même jeu de test |
| PERF-05 | Écrans de plateforme sur téléphone (réception, inventaire, préparation, livraison) | moins de 2 secondes en réseau mobile faible ; **immédiat hors ligne** | téléphone d'entrée de gamme |
| PERF-06 | Plusieurs personnes en même temps | aucun ralentissement mesurable jusqu'à 20 utilisateurs simultanés (coordination, fermes à l'heure limite des offres, plateforme) | test de charge |
| PERF-07 | Calculs longs (export complet, rapport sur toute l'histoire) | faits en arrière-plan, sans bloquer l'écran ; message quand c'est prêt | — |

### 9.2 Comment y arriver
| N° | Moyen | Où |
|---|---|---|
| PERF-M1 | **Préparer à l'avance plutôt que calculer à chaque clic** : la mercuriale, les disponibilités, les niveaux de stock, les restes d'offre, les cibles de répartition et les totaux des rapports sont recalculés dès qu'une offre, une commande ou un mouvement change ; à l'ouverture, il n'y a rien à attendre | F06, F09, F12, F22 |
| PERF-M2 | **Ne pas attendre OTF** : le module garde sa propre copie à jour des données d'OTF (clients, produits, ventes) ; aucun écran n'appelle OTF pour s'afficher ; la vitesse et le quota d'OTF (100 appels par jour avec Gestion) n'ont aucun effet sur l'usage | F21 |
| PERF-M3 | **Écrans légers** : chaque écran ne charge que ce qui est utile (la date, la tournée, le débouché du moment), le reste à la demande ; utilisable sur un vieux PC ou un téléphone, avec une connexion faible ; l'essentiel marche **hors ligne** (E2.1) | tous ; P08 |
| PERF-M4 | **Moins de clics** : reprise de l'offre de la semaine précédente (F05-R06), commandes types (F08), saisie entièrement au clavier (tabulation et Entrée pour passer à la ligne suivante), actions groupées (accepter une proposition pour tous les produits), filtres favoris enregistrés, valeurs par défaut (date du jour, débouché habituel). Objectif : les tâches des trois ventes de la semaine se font en quelques gestes ; estimation par tâche sur les maquettes (9.4), sans mesure avec l'employé de la coordination (D-006) | F05, F07, F08, F09 |
| PERF-M5 | Données rangées pour être lues vite (index sur les dates, les fermes, les produits) ; les historiques anciens restent consultables sans ralentir le travail du jour | modèle des données (9.5) |

### 9.3 Surveillance continue
- PERF-S1 : le temps de réponse de chaque écran et de chaque enregistrement est **mesuré en permanence**, sans donnée personnelle dans les mesures.
- PERF-S2 : **alerte** à l'administration technique si un écran dépasse son seuil pendant plus de 15 minutes, avant que quelqu'un s'en plaigne (F24) ; l'état « vitesse » figure au tableau de bord d'état (E4.3, F22-R12).
- PERF-S3 : rapport mensuel des temps de réponse ; toute dégradation durable est corrigée avant d'ajouter une fonction nouvelle.

### 9.4 Critères de recette
- PERF-T01 : sur le jeu de test de cinq campagnes, chaque écran du module s'ouvre en moins de 1 seconde dans 95 % des cas (mesure automatique sur 100 ouvertures par écran).
- PERF-T02 : 100 saisies de quantité dans une offre : 95 % enregistrées en moins de 0,5 seconde.
- PERF-T03 : mercuriale d'une date et rapport « planifié / offert / vendu » d'une campagne entière : moins de 2 secondes.
- PERF-T04 : OTF coupé ou quota épuisé : aucun écran ne ralentit.
- PERF-T05 : 20 utilisateurs simultanés (simulation, dont 15 fermes qui envoient leur offre dans la dernière minute avant l'heure limite) : les seuils PERF-01 et PERF-02 restent tenus.
- PERF-T06 : écran de réception sur un téléphone d'entrée de gamme, réseau mobile faible : moins de 2 secondes ; sans réseau : utilisable tout de suite.
- PERF-T07 : on ralentit exprès un écran au-delà de son seuil pendant 15 minutes : l'alerte arrive.
- PERF-T08 : saisie complète d'une offre de 20 lignes au clavier seul, sans souris.

## 10. Conçu dès le départ pour travailler vite et efficacement (D-016)
François demande (29/11/2026) « un logiciel conçu du départ pour travailler vite et efficacement ». C'est un **principe de premier rang** : il passe avant le confort de développement et s'applique à toutes les fiches. Le § 9 dit à quelle vitesse le logiciel répond ; ce § 10 dit combien de temps et de gestes il faut à une **personne** pour finir sa tâche.

### 10.1 Règles de conception
| N° | Règle | Ce que cela veut dire |
|---|---|---|
| VITE-01 | **Partir du nombre de gestes** | chaque tâche répétée est dessinée d'abord comme une suite de gestes (clic, touche, toucher d'écran) ; l'écran vient ensuite. Une maquette qui ajoute un geste sans raison est refaite |
| VITE-02 | **Objectif chiffré par tâche clé** | voir § 10.2 ; une tranche de code (étape 11) n'est pas acceptée si l'objectif de sa tâche n'est pas tenu |
| VITE-03 | **Valeurs par défaut intelligentes** | date, tournée, débouché, ferme, client et lot les plus probables déjà choisis ; reprise de la semaine précédente (offre, commande type) ; la personne ne fait que corriger |
| VITE-04 | **Saisie rapide au clavier et sur téléphone** | au clavier : tout se fait sans souris (tabulation, Entrée pour la ligne suivante, raccourcis affichés) ; sur téléphone : gros boutons, « tout conforme » en un toucher, pas de petit menu déroulant |
| VITE-05 | **Prévenir l'erreur plutôt que la corriger après** | contrôles automatiques au moment de la saisie (quantité inhabituelle, variante de produit, doublon, heure limite, lot à DLC proche, client sans tournée) ; une erreur évitée vaut mieux qu'une enquête le mardi |
| VITE-06 | **Une seule saisie par donnée** | ce qui est saisi une fois sert partout : l'offre devient la mercuriale, la commande devient l'attribution, l'attribution devient le bon de commande puis la réception préremplie, la réception devient le stock, la livraison devient la facture et le relevé. Plus aucune recopie entre outils ni ressaisie d'un papier |
| VITE-07 | **Actions groupées** | accepter une proposition pour tous les produits, valider toutes les offres sans alerte, envoyer tous les bons prêts, en un geste, avec un récapitulatif avant |
| VITE-08 | **Tests chronométrés** | voir § 10.3 |

### 10.2 Objectifs par tâche clé (propositions à valider avec l'employé de la coordination sur les maquettes)
Temps d'aujourd'hui : d'après les vidéos [C] ou les estimations du comparatif [S, non mesuré, D-006].
| Tâche | Qui | Aujourd'hui | Objectif (gestes et temps) |
|---|---|---|---|
| Saisir son offre de la semaine en reprenant la précédente | ferme | 6 gestes + 3 par ligne dans Zandoly (estimation) | 1 geste pour reprendre + 1 par ligne changée + 1 pour envoyer ; moins de 3 minutes pour 20 lignes |
| Valider les offres reçues | coordination | ligne par ligne, prix corrigés après coup | 1 geste pour toutes les offres sans alerte ; seules les alertes demandent un regard |
| Calculer et publier la mercuriale | coordination | lecture de Zandoly, somme à la main, saisie produit par produit dans Socleo : dizaines à centaines de gestes, trois fois par semaine | contrôle des seuls écarts + 1 geste pour publier ; moins de 5 minutes et moins de 10 clics |
| Saisir une commande reçue par téléphone ou e-mail | coordination, commercial | 8 gestes et plus hors quantités (estimation) | client choisi en 2 touches, quantités au clavier ligne après ligne ; moins de 2 minutes pour 20 lignes |
| Répartition du matin | coordination | cinq onglets, deux outils | moins de 10 minutes un jour ordinaire |
| Répartition du soir et bons de commande | coordination | environ une demi-heure, plus en été, avec une feuille de brouillon [C] | moins de 10 minutes un jour ordinaire ; 1 geste pour envoyer tous les bons prêts |
| Réceptionner une livraison conforme | plateforme | cahier puis saisie, contrôle le mardi suivant | 2 gestes (ouvrir la livraison, « tout conforme ») et l'étiquette de lot sort |
| Inventaire d'une zone | plateforme, coordination | d'un quart d'heure à plusieurs heures, cahier puis saisie [C] | 1 geste par lot conforme, sur place ; rapprochement fait tout seul |
| Relever le stock du bâtiment et l'envoyer en contrôle | chauffeur-livreur | relevé sur papier, puis ressaisi dans l'outil de stock par une autre personne [C] | 1 geste par lot (lecture du code-barres, puis le nombre) + 1 pour envoyer ; **aucune ressaisie** |
| Préparer une tournée | plateforme | vue produit et favoris de filtres | 1 geste par ligne préparée, dans l'ordre des zones |
| Livrer un arrêt sans incident | chauffeur | écran mobile non utilisé à notre connaissance | 3 gestes (tout conforme, caisses confirmées, signature) |
| Relevés et paiements des fermes du mois | facturation | environ une heure et vingt minutes de versements saisis un par un [C] | moins de 15 minutes, contrôle compris |

### 10.3 Comment on vérifie
- VITE-T01 : à la sous-étape 9.4, chaque tâche du § 10.2 est faite **par l'employé de la coordination sur la maquette, chronomètre en main**, et ses gestes sont comptés ; une tâche qui n'atteint pas son objectif est redessinée.
- VITE-T02 : à chaque tranche de l'étape 11, même essai chronométré sur le vrai module, en données fictives ; la tranche n'est acceptée que si l'objectif est tenu.
- VITE-T03 : la comparaison avec le temps passé aujourd'hui dans Zandoly et Socleo s'appuie sur les durées des vidéos, les estimations du comparatif et ce que l'employé de la coordination dit de son temps actuel ; on ne chronomètre pas les tâches actuelles dans Zandoly et Socleo : D-006 reste valable (Q-040, réglée le 29/11/2026).
- VITE-T04 : une ferme volontaire fait sa propre offre sur la maquette, chronométrée.

### 10.4 Les dix mesures validées par François (29/11/2026)
| N° | Mesure | Ce que cela donne | Fiches |
|---|---|---|---|
| VITE-M1 | **Tableau de bord « ma journée »** | à l'ouverture, chacun voit ce qu'il a à faire aujourd'hui (offres à valider, fermes en retard, tournées du jour, ruptures possibles, alertes), avec un bouton qui ouvre directement chaque tâche | F02 (accueils), F24 |
| VITE-M2 | **Préremplir plutôt que saisir** | l'offre de la semaine précédente et les prix habituels sont proposés d'office ; il n'y a qu'à corriger les écarts | F05, F07, F08, F11 |
| VITE-M3 | **Une seule saisie par donnée** | une offre validée devient directement disponible à la vente, sans recopie : les trois recopies par semaine disparaissent (VITE-06) | F05, F06, toutes |
| VITE-M4 | **Saisie en tableau, comme un tableur** | au clavier, Entrée passe à la ligne suivante ; **copier-coller depuis un tableur** accepté (avec contrôle des lignes avant enregistrement) | F04, F05, F07, F13 |
| VITE-M5 | **Actions groupées** | valider 20 offres, envoyer tous les bons de commande, préparer les relevés de toutes les fermes du mois en un clic, avec récapitulatif avant (VITE-07) | F05, F10, F20 |
| VITE-M6 | **Recherche instantanée** | trois lettres suffisent (« poi » donne poireau) pour un produit, une ferme ou un client ; sans accent ni majuscule (P07, PERF-04) | F01, F07, toutes |
| VITE-M7 | **Contrôles en direct** | alerte au moment de la saisie si un prix est anormal, une quantité incohérente ou un stock insuffisant (VITE-05) | F05, F06, F07, F09, F19 |
| VITE-M8 | **Téléphone au bâtiment** | écrans très simples pour la réception, la préparation, le chargement et l'inventaire, avec **lecture des codes-barres par l'appareil photo** (étiquettes de lot, colis) | F11, F13, F16, F17 |
| VITE-M9 | **Rappels automatiques aux fermes** | rappel avant l'heure limite à la ferme qui n'a pas saisi son offre, au lieu de relancer à la main (F03-R10) | F03, F05, F24 |
| VITE-M10 | **Un objectif chiffré par tâche** | § 10.2, par exemple la mercuriale en moins de 5 minutes et moins de 10 clics ; mesuré avec l'employé de la coordination sur les maquettes avant tout code (VITE-T01) ; objectifs à confirmer avec lui | toutes |

## 11. Ambitions : un bijou plutôt qu'un simple remplaçant (D-018)
François valide le 29/11/2026 douze ambitions (puis huit de plus, § 11.4) proposées par le coordinateur, en plus de la vitesse (§ 9 et 10), de la sécurité (fiche principale § 1) et de l'API pour l'IA (F25). **Quatre sont prioritaires**, parce qu'elles répondent à nos difficultés actuelles : 2, 5, 9 et 10. Les autres viennent **par étapes** (ROADMAP § 3.12). Une ambition n'invente aucune règle métier : ce qui n'est pas confirmé reste une question.

### 11.1 Les douze ambitions
| N° | Ambition | Priorité | Où c'est écrit | Questions |
|---|---|---|---|---|
| AMB-01 | **Prévisions** : manques et surplus annoncés plusieurs semaines à l'avance | par étapes | F04-R08, F04-R12 | Q-006 |
| AMB-02 | **Répartition équitable et transparente** : règle écrite, appliquée automatiquement, chaque ferme voit pourquoi elle a reçu sa part (**côté OTF, D-077** : exigence de l'association pour la partie OTF) | **prioritaire** | F09-R03 à R15, F09-R27, F09-R28 | Q-006, Q-034 |
| AMB-03 | **Veille des prix intégrée** : nos prix à côté des prix du marché | par étapes | F19-R14 ; collecte au volet A | Q-042 |
| AMB-04 | **Bilan de campagne par ferme**, en une page, prêt pour l'assemblée générale | par étapes | F22-R18 | Q-034 |
| AMB-05 | **Espace de chaque ferme sur téléphone** : offre en deux minutes, commandes à préparer, relevés, paiements | **prioritaire** | F02-R09, F02-R12, F05, F10, F20 | Q-038 |
| AMB-06 | **Portail pour les clients** : commande sur la mercuriale à jour, renouvellement d'un geste, suivi de livraison | par étapes | F07-R02, F07-R15, F08, F17-R11 | Q-018, Q-029 |
| AMB-07 | **Messages automatiques utiles** : bons de commande aux fermes, confirmation au client, alerte de retard | par étapes (les bons de commande dès la tranche T2) | F10-R06 à R11, F07-R16, F17-R06, F17-R11 | Q-028, Q-043 |
| AMB-08 | **Tournées optimisées** : ordre des arrêts proposé, chargement du camion, validation de chaque livraison sur téléphone | par étapes | F15-R07, F15-R08, F16-R01, F16-R05, F17-R01 à R05 | Q-017, Q-038 |
| AMB-09 | **L'aide dans chaque écran**, avec un mode « débutant » pour un nouvel employé | **prioritaire** | § 11.2 ; F25-R26 | — |
| AMB-10 | **Traçabilité complète**, de la ferme au client, lot par lot, pour un contrôle bio ou un rappel de produit | **prioritaire** | F11-R04, F12-R01, F12-R16, F12-R17 | Q-012, Q-044 |
| AMB-11 | **Sobre et simple à entretenir** | dès le départ | § 11.3 ; fiche principale § 2 | — |
| AMB-12 | **Partageable** avec d'autres groupements utilisant OTF | dès le départ pour la conception ; le partage lui-même plus tard | § 11.3 | Q-045 |

Les messages automatiques (AMB-07) restent soumis aux règles de F10 : un bon de commande ne part qu'après la validation humaine de la répartition (F10-R06) ; un message de manque est toujours relu (F10-R08) ; la liste des messages qui partent seuls est fixée par le bureau (Q-043). Les tournées optimisées (AMB-08) sont des **propositions**, jamais imposées (F15-R08).

### 11.2 L'aide dans chaque écran (AMB-09, prioritaire)
| N° | Règle | Source |
|---|---|---|
| AIDE-01 | Chaque écran a un bouton « Aide » qui ouvre la procédure écrite de sa tâche (docs/procedures/, notre documentation), à l'étape où l'on se trouve | D-018 |
| AIDE-02 | **Mode « débutant »**, activable par chaque personne : le module guide pas à pas (étape suivante mise en avant, explication courte, piège à éviter) ; on le quitte d'un geste ; il ne ralentit jamais une personne qui ne l'a pas choisi. Sur les écrans de la coordination, il est dans la première version (D-112) : à quoi sert l'écran, étapes numérotées avec « Montrer » (la zone concernée est mise en évidence) et « C'est fait », progression gardée, piège à éviter, mots de l'écran expliqués, guide repliable | D-018 ; VITE-01 ; D-112 |
| AIDE-03 | **Une seule source** : les mêmes procédures servent à l'aide des écrans, au plan papier (E2.2) et à l'assistant IA (F25-R26) ; une procédure encore « à vérifier » est signalée comme telle | D-018 ; règle « ne pas inventer » |
| AIDE-04 | Chaque tranche de code (étape 11) livre ses procédures à jour ; une tranche sans aide à jour n'est pas acceptée | D-018 |
| AIDE-T01 | Recette : une personne qui n'a jamais vu le module fait, en mode débutant et sans aide extérieure, la réception d'une livraison conforme et l'offre d'une ferme (données fictives) | D-018 |
| AIDE-T02 | Recette : contrôle automatique, chaque écran a un lien d'aide qui mène à une procédure existante | D-018 |

### 11.3 Un logiciel qui dure (AMB-11 et AMB-12)
| N° | Règle | Source |
|---|---|---|
| DURE-01 | **Peu de pièces techniques** : le moins de composants, de services extérieurs et de langages possible ; chaque ajout se justifie par écrit (DECISIONS.md) | D-018 ; fiche principale § 2 |
| DURE-02 | **Documentation à jour** : chaque PR met à jour la documentation qu'elle touche (registres, procédures, catalogue de l'API F25-R02) | D-018 ; AGENTS.md |
| DURE-03 | **Tests automatiques** : chaque critère de recette Fxx-Tnn devient un test automatique, lancé à chaque changement | D-018 |
| DURE-04 | **Guide de reprise** : un document dit comment installer, lancer, sauvegarder, restaurer et faire évoluer le module, pour qu'un autre développeur ou une IA le reprenne sans nous | D-018 |
| DURE-05 | **Rien de propre à l'association écrit en dur** : noms, plateformes, horaires, tournées, règle de répartition, seuils et modèles de messages sont des réglages | D-018 ; P19 |
| DURE-06 | Une installation sert **un** groupement (pas de mélange de plusieurs groupements dans la même base), ce qui reste simple ; un autre groupement aurait sa propre installation. Le partage, et sa licence (aujourd'hui PolyForm Shield), sont décidés par le bureau | D-018 ; Q-045 |

### 11.4 Huit ambitions de plus (D-019)
François demande le 29/11/2026 d'inscrire huit idées de plus **au même rang que les douze premières**, et non dans une liste « pour plus tard ». Chacune est construite avec la tranche de sa fiche (ROADMAP § 3.12).
| N° | Ambition | Où c'est écrit | Tranche | Questions |
|---|---|---|---|---|
| AMB-13 | **Qualité et litiges** : réclamation du client avec photo, avoir préparé automatiquement, ferme prévenue, suivi de la qualité par ferme et par produit | F14-R09, F14-R10 | T3 | Q-011 |
| AMB-14 | **Caisses consignées** : solde de chaque client et de chaque ferme, relance automatique des retours | F18-R05, F18-R08, F18-R09 | T4 | Q-014, Q-043 |
| AMB-15 | **Étiquettes et documents en un geste**, imprimés depuis le téléphone au bâtiment | F16-R07, F16-R10, F11-R06 | T4 | Q-033, Q-046 |
| AMB-16 | **Certificats bio à jour**, alerte avant l'expiration, dossier de contrôle | F01-R08, F01-R17, F12-R17 | T0 | Q-044 |
| AMB-17 | **Appels d'offres de la restauration collective** : volumes, prix, part bio et indicateurs EGalim en quelques minutes | F22-R19 | T6 | Q-047 |
| AMB-18 | **Tableau de bord du bureau** en une page, à jour tout seul | F22-R20 | T6 | — |
| AMB-19 | **Anti-gaspillage** : surplus et lots proches de leur date limite proposés en « bon plan » | F06-R13 | T3 | Q-024, Q-043 |
| AMB-20 | **Boîte à idées intégrée** dans chaque écran | F24-R09 | T0 | — |

Comme pour les douze premières, aucune règle métier n'est inventée : avoir, relance, bon plan et messages suivent les règles du bureau (Q-011, Q-024, Q-043), et tout ce qui part vers un client, une ferme ou OTF reste soumis aux garde-fous de F10 et F25.

## 12. Saisir, puis envoyer en contrôle : les « requêtes » (D-020)
François demande le 29/11/2026 « un système de requête » pour qu'une personne **renseigne les stocks et envoie sa saisie en contrôle** à une autre personne, qui la valide. Dans le dépôt, on écrit des rôles, jamais des noms.

**Aujourd'hui** [C] (François, 29/11/2026) : le **chauffeur-livreur** relève les stocks du bâtiment sur papier ; ils sont ensuite ressaisis dans l'outil de stock. **Demain** : il saisit directement sur son téléphone, dans un écran très simple, et envoie sa saisie en contrôle à la coordination, qui valide. La ressaisie disparaît. Le même circuit sert ensuite à d'autres saisies.

### 12.1 Le circuit
Brouillon → **envoyée en contrôle** → validée, ou **renvoyée** avec un commentaire → corrigée et renvoyée → validée. La saisie peut aussi être annulée par son auteur tant qu'elle n'est pas validée.

### 12.2 Règles
| N° | Règle | Source |
|---|---|---|
| CTRL-01 | Une **requête** regroupe une saisie (par exemple les niveaux de stock d'une zone, un comptage, une entrée, une sortie, une correction) et l'envoie en contrôle à une personne ou à un rôle. **Tant qu'elle n'est pas validée, le stock officiel ne change pas** ; la saisie se voit comme « en attente de contrôle » | François (29/11/2026) ; D-020 |
| CTRL-02 | La personne qui contrôle est **prévenue** aussitôt (tableau « ma journée », VITE-M1, et message court) ; sans traitement sous 24 h (proposition), rappel puis remontée au suppléant (F24-R01) | D-020 ; [S] pour le délai ; Q-048 |
| CTRL-03 | L'écran de contrôle montre, ligne par ligne, la saisie, le **stock théorique** au moment de la saisie et l'**écart**, en couleur (vert sans écart, orange petit écart, rouge gros écart), avec les photos et commentaires de la personne qui saisit | D-020 ; F13-R06 |
| CTRL-04 | Validation **en un geste** pour toutes les lignes sans écart (VITE-07) ; les lignes en écart se valident une par une, ou se **renvoient avec un commentaire** sur la ligne ; une validation partielle est possible (les lignes validées s'appliquent, les autres reviennent à la personne qui saisit) | D-020 ; VITE-07 |
| CTRL-05 | À la validation, les mouvements de stock sont créés **datés du moment de la saisie** (F13-R11), et le journal garde qui a saisi, qui a contrôlé, quand, l'avant et l'après (F24-R03) | D-020 ; E1.6 |
| CTRL-06 | **Personne ne contrôle sa propre saisie** ; si la personne qui contrôle est absente, son suppléant le fait | D-020 ; F25-R16 |
| CTRL-07 | Si le stock a bougé entre la saisie et le contrôle (sorties, réceptions), le module compare à l'heure de la saisie (F13-R12) ; une ligne devenue fausse est marquée « à refaire », jamais appliquée sur des données différentes de celles montrées | D-020 ; F25 § 7 |
| CTRL-08 | La saisie marche sur téléphone, **hors ligne**, avec lecture des codes-barres des lots (VITE-M8) ; l'envoi part au retour du réseau, une seule fois | D-020 ; E2.1 |
| CTRL-09 | **Réglable par le bureau** : quelles saisies passent en contrôle, pour quels rôles, qui contrôle, et à partir de quel écart. Départ : le **chauffeur-livreur** saisit le stock et l'envoie en contrôle à la coordination [C] ; plus largement, toute saisie de stock faite par une autre personne que la coordination passe en contrôle à la coordination (proposition) | D-020 ; Q-048 |
| CTRL-10 | **Un seul circuit** pour les humains et pour les assistants IA : la proposition d'action d'un assistant (F25-R12) est une requête comme une autre, contrôlée par une personne | D-020 ; F25 |
| CTRL-11 | Le même circuit sert au **signalement d'un colis non conforme par un livreur** (agréage, F14-R11 à R15, D-021) et au **changement de disponibilité demandé par une ferme en cours de vente** (F05-R18 à R22, D-022), et peut servir à d'autres saisies, si le bureau le décide : comptage d'inventaire (F13), réception faite par un livreur ou une plateforme secondaire (F11-R14), longue conservation déclarée par une ferme (F12-R12), corrections de relevés (F20) | D-020 |
| CTRL-13 | **Écran très simple pour le chauffeur-livreur** : il ouvre « Relever le stock » depuis la même application que sa tournée (F17-R12), choisit la zone, lit le code-barres du lot ou le touche dans la liste (rangée dans l'ordre des emplacements), tape le nombre de colis, et touche « Envoyer en contrôle » ; pas de prix, pas de calcul, pas de choix technique ; « lot inconnu » se signale avec une photo | François (29/11/2026) ; D-020 ; VITE-04, VITE-M8 |
| CTRL-12 | Toutes les requêtes et leurs décisions se retrouvent dans une liste « Mes requêtes » (pour la personne qui saisit) et « À contrôler » (pour la personne qui contrôle), avec filtres par état, zone et période ; chaque action existe aussi dans l'API (F25) | D-020 ; P16 |

### 12.3 Le signalement d'un colis non conforme (D-021)
François demande le 29/11/2026 la même chose pour l'agréage : si un colis n'est pas conforme, le chauffeur-livreur ou un autre livreur le signale lui-même, le signalement est saisi directement au bon endroit, et la coordination n'a plus qu'à vérifier et valider. Le détail est dans [F14](F14-non-conformites-et-pertes.md) (R11 à R15) : lecture du code-barres, photo, motif, quantité, envoi en contrôle, colis bloqué à titre provisoire, puis suites préparées à la validation (ferme prévenue, stock mis à jour, avoir ou déclassement, retenue au relevé), chacune confirmée par une personne. Les règles de l'agréage elles-mêmes (critères, moments, qui décide des suites) restent des questions (Q-013, Q-049).

### 12.4 Le changement de disponibilité côté ferme (D-022)
François demande le 29/11/2026 la même chose côté producteur, quand le stock d'une ferme change en cours de vente. Aujourd'hui, une offre soumise dans Zandoly n'est plus modifiable [C]. Demain, la ferme envoie depuis son espace une requête (produit, nouvelle quantité, motif) ; l'impact s'affiche aussitôt (commandes déjà prises, manque à couvrir, fermes qui peuvent compenser) ; la coordination vérifie et valide ; le **site marchand** est mis à jour en premier et aussitôt (P21, F06-R15, D-023), puis la mercuriale et les restes, la compensation est proposée, et les messages aux clients touchés sont préparés puis confirmés par une personne. Détail dans [F05](F05-offres-des-fermes.md) (R18 à R22). Heure limite, arbitrage d'un manque et validation d'une hausse : Q-050.

### 12.5 Critères de recette (données fictives)
- CTRL-T08 : le chauffeur-livreur relève 15 lots de la chambre froide sur téléphone et envoie : aucune ressaisie n'est nécessaire ; la coordination valide les lignes sans écart en un geste.
- CTRL-T01 : le chauffeur-livreur compte le lot L1 à 5 colis (attendu 6) et envoie : le stock officiel reste à 6, la coordination est prévenue, l'écart −1 est en rouge.
- CTRL-T02 : la coordination valide : le stock passe à 5, le mouvement est daté de l'heure de la saisie, le journal montre les deux personnes.
- CTRL-T03 : la coordination renvoie la ligne avec « recompte, le lot est derrière la palette » : le chauffeur-livreur voit le commentaire, corrige à 6 et renvoie ; après validation, aucun écart.
- CTRL-T04 : le chauffeur-livreur tente de valider sa propre requête : refus.
- CTRL-T05 : 20 lignes dont 18 sans écart : un geste valide les 18, les 2 autres restent à traiter.
- CTRL-T06 : saisie faite sans réseau dans la chambre froide : elle part une seule fois au retour du réseau.
- CTRL-T07 : une sortie de 2 colis de L1 a lieu entre la saisie et le contrôle : la comparaison se fait à l'heure de la saisie, sans faux écart.
