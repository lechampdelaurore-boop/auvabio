# Jeu de données inventé du groupement, pour la copie d'OTF (sous-étape 13.0)

Statut : **première version, 19/12/2026**, demande de François (« fais tout », 19/12/2026), décision D-157. Tout est **inventé** (PC-08) : aucune ferme, aucune personne, aucun client, aucun prix ni volume de l'association. Il reprend le [jeu de base](../cahier-des-charges/scenarios/README.md#1-jeu-de-données-de-base) du cahier des charges et les clients fictifs du [lot 14](../cahier-des-charges/scenarios/lot-14.md), pour que les scénarios chiffrés déjà écrits se rejouent tels quels dans la copie d'OTF (PC-09).

## 1. À quoi il sert
- Montrer la preuve de concept, sur l'installation locale et sur le serveur d'essai (D-152), avec un groupement complet : fermes, personnes, produits, clients, calendrier, stock.
- Rejouer les scénarios chiffrés des lots, qui citent ces noms et ces nombres.
- Il s'ajoute à la **base de démonstration d'OTF**, qu'il ne modifie pas : les structures de démonstration d'OTF restent lisibles à côté, pour comparer.

## 2. Comment il se charge (choix de méthode [C], à revoir à l'étape 14)
- Par un script à nous, rangé dans nos dossiers de la copie (PC-05), qui passe par les fonctions de création d'OTF (les classes `Lib` de chaque module), jamais par du SQL écrit à la main : c'est la règle d'OTF pour toute écriture (CONTEXTE-IA.md § 5, « Façon de faire », lu comme une documentation, PC-03).
- **Pas dans le « décor des tests » d'OTF** (`base/structure/lib/Fixture.l.php`) : ce décor sert aux tests d'OTF, existe aussi en production et demande de libérer des identifiants en production (base/structure/CLAUDE.md) ; il n'est pas fait pour un jeu de démonstration à nous.
- Relançable sans doublon, comme la reprise de Zandoly (REP-11) : il n'écrit que ce qui manque.
- Écrit avec le lot 13.1 (socle), le 19/12/2026 (D-163) : une commande de la copie le charge, relançable sans doublon ; le script du serveur d'essai la relance à chaque mise à jour. Le jeu y porte aussi les caisses, les sites et zones, les débouchés et les produits planifiables.

## 3. Le groupement
| Objet | Valeur inventée | Chez OTF (lecture provisoire, point A-01 de la [table de correspondance](table-correspondance-otf.md)) |
|---|---|---|
| Groupement | « Groupement d'exemple » | une seule structure, qui vend ; son type se convient avec OTF (A-01) ; provisoirement le type ferme, le seul qui ait ventes, factures et stock sans boutique commune |
| Site | plateforme principale | à créer |
| Zones | chambre froide (ordre de relevé 1), chambre chaude (2), entrepôt (3) | à créer |
| Fonctions allumées | planification collective, stock collectif, logistique | une case par ensemble dans `Feature` (A-02) |

## 4. Les fermes
Les huit fermes du jeu de base. Trois ont en plus leur propre structure OTF inventée, pour essayer les deux cas de A-01 (fiche tenue par le groupement, **reliée ou non** au compte OTF de la ferme). Depuis le 2/1/2027, OTF a décidé que chaque ferme du groupement aura un compte (D-249) : le cas « non » reste dans le jeu, mais n'existera pas dans le logiciel définitif.

| Ferme | Nom court | État | Secteur | Structure OTF à elle |
|---|---|---|---|---|
| Ferme des Alouettes | Alouettes | active | Nord | oui |
| Ferme du Bouleau | Bouleau | active | Nord | non |
| Ferme de la Combe | Combe | active | Sud | oui |
| Ferme du Dolmen | Dolmen | active | Sud | non |
| Ferme des Écureuils | Écureuils | active | Est | oui |
| Ferme du Genêt | Genêt | active | Est | non |
| Ferme du Houx | Houx | suspendue | Nord | non |
| Ferme des Iris | Iris | sortie | Sud | non |

## 5. Les personnes
Mêmes personnes fictives que le jeu de base. **Adresses en `@example.org`**, domaine réservé aux exemples et convention d'OTF pour ses comptes de test ; aucun mot de passe écrit nulle part : la connexion se fait par lien à usage unique ([installation-locale-otf.md](installation-locale-otf.md) § 1).

| Personne (fictive) | Rôle chez nous | Chez OTF (lecture provisoire) |
|---|---|---|
| Anne Alouettes, Bruno Bouleau, Chloé Combe, Denis Dolmen, Émile Écureuils, Gaëlle Genêt | ferme (chacun la sienne) | membre du groupement avec un rôle « ferme » à créer, limité à sa ferme (table, § 3.1) |
| Paul Alouettes | ferme, deuxième utilisateur d'Alouettes (F02-R05) | idem |
| Claire Coordination, Ugo Coordination | coordination | rôle réglable d'OTF : administration, planification, vente |
| Bastien Bâtiment | bâtiment (chauffeur-livreur) | rôle à créer, limité au relevé, à la préparation et à la tournée |
| Béatrice Bureau | bureau, en lecture | rôle « analyses » d'OTF, en lecture, à compléter |
| Adam Admin | administration | administrateur de la structure |

## 6. Produits, débouchés, clients
- **Familles** : Racines, Poireaux et alliacées, Courges, Salades.
- **Produits** : P1 à P6 du jeu de base (carotte en colis de 10 et 5 kg, poireau, butternut, pomme de terre en sac de 25 kg, laitue par 12 pièces), avec leur caisse (PB, PH, GB, GH ou sans caisse) et leur zone par défaut. Chez OTF : `Product`, unité kilo ou pièce ; colis, caisse et produit planifiable à compléter (table, § 3.2).
- **Débouchés** : magasin, restauration collective, transformation. Chez OTF : un groupe de clients par débouché (A-05). Le magasin est relié à une boutique pro d'OTF inventée, « Le Cageot, magasins » (lot 13.3, D-166).
- **Prix communs** (lot 13.3, D-166) : les prix inventés du scénario du lot 7, dont un prix particulier de la carotte en colis de 5 kg pour la restauration collective ; la laitue se vend à la pièce (12 pièces par colis). Un stock d'OTF inventé pour P1, P3, P4 et P5.
- **Clients** : Alpha à Thêta, du lot 14, aux adresses `rue de l'Exemple, 00000 Fictiville` et téléphones `00 00 00 00 0x`. Chez OTF : `Customer`, professionnel ; Êta sans adresse (cas « mention manquante »), Thêta dans aucune tournée type.

## 7. Calendrier, stock, commandes
- **Tournées types** T-LUN, T-MER, T-JEU, avec leurs heures limites fictives (jeu de base, § 1.4) ; le secteur Sud livre la veille (E-22). Chargées avec le lot 13.2 (19/12/2026, D-164), avec leurs règles, les dates de vente des quatre semaines, une absence du Bouleau et quelques offres passées des Alouettes et du Dolmen, qui donnent les moyennes habituelles.
- **Planification** (lot 13.4, D-167) : les conditionnements de référence (carotte, poireau, pomme de terre, laitue) ; la campagne en cours, positionnement fermé, avec ses ventes estimées et trois lots répartis (carotte 2 480 kg par mois : Alouettes ½, Bouleau ¼, Combe ¼ ; poireau 1 550 kg à Combe ; pomme de terre 2 170 kg aux Écureuils) ; la campagne à venir, positionnement ouvert, avec les lots 1 à 4 du scénario du lot 6 et une demande des Alouettes ; un aléa des Alouettes non lu. Pour le vendu du rapport, un client professionnel inventé, « Magasin d'exemple », et trois ventes livrées dans OTF.
- **Stock de départ** : lots L-26-00001 à L-26-00007 du jeu de base, § 1.5. Chargés avec le lot 13.5 (20/12/2026, D-168), avec la sortie de L-26-00007 le 5/12 et deux relevés validés (chambre chaude le 20/11, chambre froide le 11/12) ; les minimums de livraison du lot 10 bis (Alouettes 4, Bouleau 3, Combe 15, Écureuils 8, Genêt 3) ; la commande de stock CS-1 du lot 8, envoyée le 10/12 à 9 h, avec les réponses des Alouettes, de la Combe et du Dolmen, le Genêt sans réponse.
- **Commandes** : les 8 commandes et 13 lignes du lot 14 (scénario S14-13), dont deux lignes en transit. Avec le lot 13.6 (20/12/2026, D-169) : deux clients d'exemple (une cantine, une épicerie), trois commandes pour la prochaine livraison de la tournée T-LUN au magasin, et les offres des Alouettes, du Bouleau et de la Combe pour ce jour.
- **Tournées** (lot 13.7, D-170) : deux camions fictifs (60 GH et 900 kg ; 80 GH et 1 200 kg, avec une réserve habituelle et une réserve d'été), les seuils de la jauge, la tournée type T-LUN avec son camion, ses heures et deux clients habituels, des adresses de livraison inventées, une observation, et des poids à vide fictifs des caisses tant que les vrais ne sont pas mesurés (Q-060). Aucune livraison ni aucun mouvement de caisse dans le jeu : les soldes partent de zéro.
- **Volume pour la vitesse** : le jeu de performance de cinq campagnes (README des scénarios, § 2) se charge à part, sur demande seulement : il est trop lourd pour le serveur d'essai.

## 8. Garde-fous
- Aucun nom de ce jeu ne doit se trouver dans la liste de noms réels tenue hors dépôt (F25-T11) : le contrôle se relance avant chaque chargement sur le serveur d'essai.
- Le jeu ne part jamais dans le décor ni dans la base de démonstration d'OTF ; il ne sort pas de la copie.
- Une donnée réelle ne s'y ajoute jamais, même « pour voir », même sur le serveur d'essai verrouillé (PC-08, § 5 bis de la [méthode](methode-preuve-de-concept.md)).

## 9. La semaine à problèmes (28/12/2026, D-214)
- **Un second groupement**, avec les mêmes fermes et clients fictifs et ses propres comptes en `@example.org`. Il ne touche pas à la semaine normale (§ 1 à 7).
- **Les cas** : 44 prêts, et 18 à provoquer. Leur liste vit dans l'écran « Les cas à essayer » et dans la note du dépôt privé, pas ici, pour ne pas tenir deux listes.
- **Le jeu suit la date** : chaque nuit, il ajoute ce qui manque aux semaines à venir. Il ne remet pas à neuf un cas déjà joué.
- **La page des cas se suffit** (D-220) : elle dit quoi essayer, ce que le Cageot doit faire et quoi noter.
- **Contrôle** : un test charge le jeu sur quatre semaines, vérifie que les 44 cas existent, et qu'un second passage n'écrit rien.
