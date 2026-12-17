# Scénarios du lot 13 : reprise de Zandoly, répétition générale (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-133. Tout est **inventé** : fermes, produits, quantités, montants. Ces fichiers ont la **structure** de la copie de Zandoly (mêmes noms de fichiers et de colonnes, liste fermée du [modèle des données](../modele-des-donnees.md) § 19.2), jamais son contenu. Chaque scénario porte un identifiant S13-xx ; les tests du lot 13 les rejouent sur une base d'essai vide (migrations seulement).

## 1. Jeu « R » (F23-T01), engendré par le code des essais
| Fichier | Contenu fictif |
|---|---|
| item-group | 2 groupes parents (« Légumes », « Fruits ») et 6 familles (« Racines R », « Feuilles R », « Courges R », « Choux R », « Fruits R », « Alliacées R ») |
| warehouse | 1 groupe (« Tous les entrepôts R ») et 2 entrepôts (« Plateforme R », « Ferme R ») |
| supplier-group | « Producteur » |
| supplier | 30 fermes « Ferme d'essai 01 » à « Ferme d'essai 30 » (références FERMER01 à FERMER30), toutes du groupe « Producteur » |
| produit-planifiable | 100 produits planifiables « Légume R001 » à « Légume R100 » : 80 au kilo (K), 20 à la pièce (U) ; 10 désactivés |
| item, multiselect | 900 articles « Article R0001 » à « Article R0900 » ; 140 désactivés ; unités de vente prises dans 18 libellés, 9 au kilo (« Colis 1 kg » à « Colis 10 kg ») et 9 à la pièce (« Botte (x6) », « Pièce (x8) »…), une différente pour chacun des 9 articles d'un même produit planifiable ; chaque article rattaché à un seul produit planifiable, **sauf** R0101, R0102, R0103 (deux chacun) et R0201 à R0205 (aucun) ; jamais deux articles sur la même combinaison |
| production-campaign | 2024-2025, 2025-2026, 2026-2027 |
| planification, quantités | 2 000 planifications (1 400 au mois, 600 à la semaine), chacune avec ses périodes, dont la somme vaut la quantité totale |
| offre, lignes | 300 offres (240 envoyées, 30 brouillons, 30 annulées) dont 2 sans débouché (OFR-0007 et OFR-0150) ; 1 500 lignes |
| longue-conservation, sorties | 10 stocks, 40 sorties ; pour LC-R04 : initiale 900, sorties 0, restante 1 200 (écart) |
| commande | 3 000 ventes de mai à octobre 2026, types « en transit », « en direct », « expédition stock » |

## 2. Fichiers et liste fermée
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S13-01 | Le dossier contient un `supplier.csv` avec une colonne `email_id` | refus de toute la reprise : « supplier.csv : colonne hors de la liste fermée : email_id » ; rien n'est lu au-delà | REP-01 |
| S13-02 | `offre.csv` sans la colonne `docstatus` | refus : « offre.csv : colonne obligatoire absente : docstatus » | REP-01 |
| S13-03 | Un fichier `user.csv` en plus dans le dossier | refus : « fichier inconnu : user.csv » | REP-01 |
| S13-04 | Une petite sauvegarde fictive (`.sql.gz`) avec les tables de la liste, plus une table de mots de passe et une colonne `email_id` dans `tabSupplier` ; empreinte juste | les 15 CSV sont écrits, sans `email_id` ; la table des mots de passe n'est pas lue ; les valeurs avec apostrophe, retour à la ligne, `NULL` et nombres sont rendues telles quelles | REP-03 |
| S13-05 | La même sauvegarde, avec une empreinte fausse | refus : « empreinte différente : fichier changé ou mauvais fichier » ; aucun CSV écrit | REP-03 |

## 3. Simulation
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S13-06 | Simulation du jeu R sans fichier de décisions | rien n'est écrit (la base reste vide) ; **11 cas à trancher** exactement : 3 articles rattachés à deux produits planifiables, 5 rattachés à aucun, 2 offres sans débouché, 1 stock de longue conservation en écart ; propositions listées : 30 noms courts, 3 débouchés créés, 2 zones, 6 familles, caisse « à préciser » pour les 900 articles ; `decisions-proposees.csv` écrit ; verdict « cas sans décision » | REP-04, REP-06, REP-07, REP-08, F23-T02 |
| S13-07 | Totaux attendus de la simulation | ce sont ceux des fichiers : 30 fermes, 900 produits, 2 000 planifications et leurs périodes, offres par état, stocks et sorties, ventes par mois | REP-11 |
| S13-08 | Simulation du jeu R avec les décisions : R0101 à R0103 rattachés à leur premier produit planifiable, R0201 à R0205 rattachés chacun à son produit planifiable d'origine (« Légume R001 » à « Légume R005 »), OFR-0007 et OFR-0150 au débouché « Magasin », LC-R04 « expliqué : sortie non saisie » | 0 cas sans décision ; une empreinte | REP-07 |
| S13-09 | Fournisseur « Groupe R » du groupe « Groupe de producteurs », avec une offre OFR-G | cas à trancher « fournisseur qui n'est pas une ferme » ; l'offre OFR-G **attend la décision sur ce fournisseur** (elle n'est pas un cas de plus dans les décisions proposées) ; avec la décision « ignorer », le fournisseur et son offre ne sont pas repris et le rapport les compte dans les lignes ignorées | REP-06 |
| S13-10 | Deux articles R0301 et R0302 sur la même combinaison (même produit planifiable, même unité de vente, même libellé) | le second est un cas à trancher « même combinaison que R0301 » | REP-06 |
| S13-10 bis | Même chose, mais avec un libellé différent (« … gros calibre ») ; deux autres articles dont le libellé finit par RHD et TRANSFO | la variante est reprise sans cas ; RHD → débouché réservé « Restauration collective », TRANSFO → « Transformation », listés en propositions ; une décision `debouche` vide retire la réserve, une autre la change, un débouché inconnu fait un cas | REP-06, REP-08, D-134 |
| S13-11 | Une planification dont la somme des périodes ne vaut pas la quantité totale | elle est reprise telle quelle ; le rapport la nomme dans l'écart de contrôle « somme des périodes » | REP-11 |

## 4. Écriture dans la base d'essai
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S13-12 | Écriture sans empreinte, ou avec celle d'une autre simulation, ou après un changement de `decisions.csv` | refus : « faites d'abord la simulation de ce dossier » | REP-04 |
| S13-13 | Écriture dans une base nommée `cageot` | refus : « base d'essai seulement : le nom doit contenir essai ou reprise » | REP-05 |
| S13-14 | Écriture du jeu R avec les décisions de S13-08 | 30 fermes, 100 produits planifiables (10 inactifs), 900 produits (140 inactifs), 3 campagnes, 2 000 planifications reprises et leurs périodes, 300 offres reprises et 1 500 lignes, 10 stocks repris, les ventes en totaux par mois ; chaque nombre et chaque total relu dans Le Cageot égale l'attendu ; verdict « **écart nul ou expliqué** » (l'écart de LC-R04 est expliqué par sa décision) | REP-09, REP-11, F23-T01 |
| S13-15 | « Ferme d'essai 07 » dans Le Cageot | nom court proposé « Ferme d'essai 07 », référence Zandoly FERMER07, état active ; une ligne d'historique au nom du système | REP-08, REP-12 |
| S13-16 | Article R0010, « Colis 10 kg », facteur 10, au kilo | produit au conditionnement « Colis 10 kg » (poids 10 000 g), unité kg, caisse à préciser, référence Zandoly R0010 ; un article à la pièce « Botte (x6) » donne un conditionnement de 6 unités | REP-09 |
| S13-17 | Relance de l'écriture sur le même dossier | 0 création, 0 doublon ; même verdict | REP-10 |
| S13-18 | Relance après avoir changé le nom de « Ferme d'essai 12 » dans `supplier.csv` (nouvelle simulation, nouvelle empreinte) | la ferme n'est pas renommée ; le rapport signale « différence : nom » pour FERMER12 | REP-10 |
| S13-19 | Ventes de juin 2026 | lignes, quantité, poids et montant relus identiques à ceux de `commande.csv` pour ce mois, par type de livraison | REP-11, F23-R06 |
| S13-20 | `reprise.lancements` par Adam (administration), puis par Anne (ferme), après S13-14, S13-17 et S13-18 | les trois lancements d'écriture, du plus récent au plus ancien, avec leur verdict et le résumé des créations (la simulation n'écrit rien, pas même son lancement) ; Anne : refus | REP-12 |
