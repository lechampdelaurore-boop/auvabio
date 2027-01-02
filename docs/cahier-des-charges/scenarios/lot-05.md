# Scénarios du lot 5 : offres des fermes (données fictives)

Statut : rédigé le 16/12/2026 (Opus 5.5 · Élevé), décision D-120. Tout est **inventé** : fermes, produits, quantités, heures. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, personnes, produits P1 à P6, calendrier fictif du § 1.4). Chaque scénario porte un identifiant (S05-01…) repris tel quel par le test automatique ; la colonne « Couvre » renvoie aux critères de recette des fiches. Modèle : [modèle des données § 11](../modele-des-donnees.md#11-lot-5--offres-des-fermes-d-119-d-120). « Refus » veut dire : rien ne change, un message clair s'affiche, une ligne est écrite au journal. Sauf mention « suite de S05-xx », chaque scénario part du jeu de départ (§ 1), complété de ce qu'il décrit.

## 1. Jeu du lot 5

### 1.1 Dates de vente utilisées (calendrier fictif du jeu de base)
| Date de vente | Tournée | Débouché | Limite des offres | Bon de commande | Livraison des fermes |
|---|---|---|---|---|---|
| D1 | T-LUN, lundi 14/12/2026 | magasin | vendredi 11/12, 10 h | vendredi 11/12, 16 h | Nord et Est : lundi 14/12, 7 h à 9 h |
| D2 | T-MER, mercredi 16/12/2026 | magasin | lundi 14/12, 12 h | lundi 14/12, 18 h | Nord et Est : mercredi 16/12, 7 h à 9 h ; Sud : mardi 15/12, 14 h à 17 h |
| D3 | T-MER, mercredi 16/12/2026 | restauration collective | lundi 14/12, 12 h | lundi 14/12, 18 h | idem D2 |
| D0 | T-LUN, lundi 7/12/2026 | magasin | vendredi 4/12, 10 h | vendredi 4/12, 16 h | Nord et Est : lundi 7/12 |

Le lieu de livraison est toujours la plateforme principale.

### 1.2 Offres passées (pour la vraisemblance et la reprise)
| Ferme | Date de vente | État | Lignes |
|---|---|---|---|
| Alouettes | T-LUN magasin, lundis 9/11, 16/11, 23/11 et 30/11 | validées | P1 : 28, 30, 26 et 28 colis (moyenne 28) |
| Alouettes | D0 (lundi 7/12) | validée | P1 28 colis, P3 6 colis, P6 4 colis |
| Dolmen | T-LUN magasin, lundi 30/11 | validée | P4 20 colis |

### 1.3 Autres données
- Ferme du Bouleau : indisponible du 12/12 au 20/12/2026 (motif « congés »).
- P7 « Carotte colis 10 kg restauration » : produit réservé au débouché restauration collective (fictif, ajouté pour S05-08).
- Réglages : `offres.vraisemblance` = 8 offres regardées, 3 au moins pour juger, seuils 1/3 et 3, 5 colis d'écart au moins, produit nouveau à partir de 10 colis, validation automatique (D-210) ; `offres.changement.jusqua` = « bon_commande ».

## 2. Scénarios

### 2.1 Saisie par la ferme (lot 5.2, écrans 5.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S05-01 | Jeudi 10/12, 15 h : Anne (Alouettes, secteur Nord) choisit « lundi 14/12 » comme jour de livraison à la plateforme, puis le débouché magasin (D1) | rappel : « vous livrez la plateforme principale lundi 14/12, 7 h à 9 h ; limite des offres vendredi 11/12, 10 h ; bon de commande vendredi 11/12, 16 h » ; aucun produit n'est listé (D-252) ; « Ajouter un produit » propose d'abord ses produits habituels P1, P3, P6 | F05-T01, E-21, E-22, E-38, OFF-02, OFF-12 |
| S05-02 | Anne saisit 12 colis de P1 et 6 de P3, écrit « livraison vers 8 h 30 » et envoie | aucune alerte, offre « validée » sans personne ; total 18 colis, 150 kg, caisses 12 PH et 6 GB ; le champ du mot est visible sans aucun clic | F05-T01, F05-T12, OFF-03, OFF-11 |
| S05-03 | Chloé (Combe, secteur Sud) choisit « mardi 15/12 » | deux débouchés proposés pour ce jour : magasin (D2) et restauration collective (D3) ; elle choisit D3 ; une seconde offre pour D2 est une offre à part | E-38, D-082, OFF-01 |
| S05-04 | (suite de S05-02) Vendredi 11/12, 9 h 40 : Anne passe P1 de 12 à 14 colis | accepté ; l'offre reste « validée » | F05-T02, OFF-04 |
| S05-05 | (suite de S05-04) Vendredi 11/12, 10 h 01 : Anne veut passer P1 de 14 à 15 | refus : « l'heure limite est passée ; utilisez Changer ma disponibilité » | F05-T02, OFF-04 |
| S05-06 | Paul (Alouettes) a ouvert l'offre en version 2 ; Anne enregistre (version 3) ; Paul enregistre ensuite | Paul reçoit un conflit qui montre la version d'Anne ; rien n'est écrasé | E2.1, M-02, OFF-08 |
| S05-07 | Anne saisit 8 colis de P1 (moyenne 28) et envoie | l'envoi demande confirmation : « 8 colis, d'habitude 28 » ; confirmée, l'offre est « envoyée » et l'alerte reste visible à la coordination ; Dolmen, avec une seule offre passée de P4, confirme ses 20 colis : « Produit nouveau » | F05-T03, OFF-07 |
| S05-08 | Anne ajoute P7 (réservé à la restauration collective) à son offre magasin D1 | refus : « ce produit n'est pas proposé pour le débouché magasin » | F05-R09, OFF-08 |
| S05-09 | Gaëlle (Genêt) ouvre D1 et clique « Reprendre ma dernière offre » alors qu'elle n'en a aucune | message « aucune offre précédente pour cette tournée et ce débouché » ; rien n'est créé | F05-R06 |
| S05-10 | Anne, sur D1 vide, clique « Reprendre ma dernière offre » ; P6 a été désactivé entre-temps | brouillon avec P1 28 et P3 6, quantités modifiables ; P6 signalé « n'est plus proposé » ; rien n'est envoyé | F05-T06, OFF-12 |
| S05-11 | Houx (suspendue), Iris (sortie), Bouleau (indisponible du 12 au 20/12) ouvrent D1 | refus pour les trois, avec la raison | F05-T07, F03-R07, OFF-08 |
| S05-12 | Anne envoie une offre sans aucune ligne | refus : « ajoutez au moins un produit » | OFF-08 |
| S05-13 | Claire annule D1 avec le motif « route coupée » ; Anne ouvre D1 | l'offre se lit, ne se modifie plus ; le motif de l'annulation est affiché | F03, OFF-08 |

### 2.2 Coordination (lot 5.2, écrans 5.4)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S05-14 | Vendredi 11/12, 10 h 05 : Claire ouvre « Offres reçues » pour D1. Alouettes : envoyée avec l'alerte de S05-07 et un mot ; Dolmen : envoyée, P4 20 colis, alerte « Produit nouveau » ; Écureuils : brouillon jamais envoyé ; Combe et Genêt : rien | une ligne par ferme ayant envoyé (état, nombre de lignes, alertes, mot) ; « fermes sans offre » : Combe, Écureuils (brouillon non envoyé), Genêt ; Bouleau affiché « indisponible » ; Houx et Iris absents | F05 § 6 écran 3, F05-R14 |
| S05-15 | (variante de S05-14, jeudi 10/12, 17 h, avant l'heure limite ; Alouettes et Dolmen ont envoyé) Écureuils envoie 6 colis de P2, jamais offert ; puis Claire coupe la validation automatique, et Genêt envoie la même chose ; Claire clique « Valider les offres sans alerte » | Écureuils validée sans personne ; Genêt reste « envoyée » jusqu'au clic, puis validée ; Alouettes et Dolmen restent à valider (alerte) ; la réponse dit « 1 validée, 2 laissées (alerte) » | F05-R17, OFF-06 |
| S05-16 | Claire refuse la ligne P4 de Dolmen avec le motif « calibre hors cahier des charges », puis la rétablit | refus : la ligne est marquée refusée, Denis voit le motif et reçoit une alerte ; rétablie : la ligne compte de nouveau ; un refus sans motif est refusé | F05-R04, OFF-06 |
| S05-17 | Jeudi 10/12, 18 h : Claire valide l'offre de Dolmen ; vendredi 8 h, Denis passe P4 de 20 à 18 | 18 colis d'un produit nouveau demandent confirmation ; l'offre repasse « envoyée » (à valider) et réapparaît dans « à valider » chez Claire | E-44, OFF-04 |
| S05-18 | (suite de S05-07) Vendredi 11/12, 11 h : Claire passe P1 d'Alouettes de 8 à 10 colis avec le motif « appel de la ferme » ; elle essaie aussi sans motif | avec motif : accepté, tracé avec le motif, Anne prévenue ; sans motif : refus | F05-R03, OFF-05 |
| S05-19 | Claire ouvre « ma journée » le vendredi | le mot d'Alouettes y figure avec le nom court « Alouettes » ; l'offre de Dolmen, sans mot, n'ajoute rien | F05-T12, OFF-11 |
| S05-20 | Anne demande l'offre de Dolmen ; l'assistant A (coordination, niveau 1) lit « Offres reçues » puis essaie de valider | Anne : refus ; assistant A : lecture permise, validation refusée (niveau) | F02-R02, F25-R10 |

### 2.3 Changement de disponibilité (lot 5.5)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S05-21 | (suite de S05-18) Vendredi 11/12, 11 h 30 (après la limite, avant le bon de commande) : Anne demande P1 10 → 6 colis, motif « récolte plus faible » | requête envoyée en contrôle ; l'offre reste à 10 ; elle voit « baisse de 4 colis ; commandes prises : pas encore lues dans l'outil de vente » ; Claire est prévenue en tête de « ma journée » | F05-T08, OFF-09, OFF-10 |
| S05-22 | (suite de S05-21) Claire valide la requête de S05-21 | la ligne P1 passe à 6 colis, tracée « changement de disponibilité » ; mention « À reporter dans l'outil de vente » ; Anne voit la nouvelle quantité | F05-T09 (partie Cageot), OFF-09, OFF-10 |
| S05-23 | (suite de S05-22) Anne demande P1 6 → 9 (« récolte plus forte ») | jamais validée seule ; Claire la valide en un geste ; la ligne passe à 9 | F05-T10 (partie Cageot), Q-050 |
| S05-24 | Claire refuse une requête avec le motif « commandes déjà préparées » | rien ne change ; Anne voit le refus et son motif | F05-T11 |
| S05-25 | Vendredi 11/12, 16 h 30 (après le bon de commande) : Anne demande un changement | refus : « le bon de commande est parti ; appelez la coordination » (réglage « bon_commande ») | OFF-09, Q-050 |
| S05-26 | Paul (Alouettes) essaie de valider la requête d'Anne ; Anne essaie de valider la sienne | refus pour les deux : seule la coordination contrôle, et personne ne valide sa propre saisie | CTRL-06 |
| S05-27 | Vendredi 11/12, 9 h (avant la limite) : Anne ouvre « Changer ma disponibilité » | renvoi vers « Mon offre » : avant l'heure limite, elle modifie l'offre elle-même | OFF-04 |

## 3. Ce que ces scénarios ne couvrent pas encore
- F05-T05 (reste d'une ligne d'après les attributions) et la partie « site marchand, nouvelle répartition, bons de commande » de F05-T09 : ces données sont dans l'outil de vente (D-077) ; elles se liront par l'API d'OTF (D-092).
- Prix et total en euros : lot 7.
- Relance automatique des fermes sans offre (F05-R14, F03-R10, Q-027) : la liste existe ; la relance viendra avec les messages.
