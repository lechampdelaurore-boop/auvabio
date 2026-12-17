# Scénarios des lots 0 à 4 (données fictives)

Statut : rédigé le 5/12/2026, décision D-045. Données : le [jeu de base](README.md#1-jeu-de-données-de-base). Chaque scénario porte un identifiant (S0-01…) repris tel quel par le test automatique ; les renvois (Fxx-Tnn, CTRL-Tnn) disent quel critère de recette il couvre. « Refus » veut dire : rien ne change, un message clair s'affiche, une ligne est écrite au journal.

## Lot 0 — Socle
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S0-01 | Anne (Alouettes) demande par l'API la liste des lots de la ferme du Bouleau | refus ; Anne ne voit que L-26-00001 et L-26-00007 | F02-T01, F02-R02 |
| S0-02 | Paul, deuxième utilisateur d'Alouettes, demande les lots de sa ferme | mêmes 2 lots qu'Anne ; chacun a son propre compte | F02-R05 |
| S0-03 | Claire (coordination) tente de donner le rôle « bureau » à Ugo | refus | F02-T04, F02-R06 |
| S0-04 | Adam retire les accès de Bastien | Bastien ne peut plus se connecter ; trace au journal des accès | F02-T05 |
| S0-05 | Connexion de Claire avec le bon mot de passe mais sans le second facteur | refus | F02-R04 |
| S0-06 | Claire change la zone par défaut de P3 (chambre froide → entrepôt) | l'historique de P3 montre avant, après, Claire, « écran », l'heure ; une demande de suppression de cette ligne d'historique, même par Adam, est refusée | F24-T03, M-04 |
| S0-07 | La même demande « créer la Ferme du Frêne » arrive deux fois avec la même clé (double appui) | une seule ferme créée (9 fermes au total) ; la seconde réponse est identique à la première | F25-R06, M-10 |
| S0-08 | Claire demande « créer la Ferme du Saule » en simulation | la réponse décrit la fiche qui serait créée ; toujours 9 fermes | F25-R25 |
| S0-09 | L'assistant A (niveau 1) demande « modifier P3 » | refus, trace avec le nom de l'assistant et de sa personne responsable | F25-T13, F25-R10 |
| S0-10 | Claire et Ugo ouvrent P3 ; Claire enregistre, puis Ugo enregistre sa version | Ugo reçoit un conflit qui montre la modification de Claire ; rien n'est écrasé | M-02 |
| S0-11 | Béatrice (bureau) demande l'export complet ; Claire le demande aussi | Béatrice obtient toutes les données en formats ouverts (9 fermes, 6 produits, 7 lots…), l'export est tracé ; Claire : refus | F24-T04, F24-R08 |
| S0-12 | Sauvegarde, puis restauration dans une base vide | mêmes nombres d'objets, mêmes niveaux de lots, même historique ; le test échoue si un seul nombre diffère | E1, fiche principale § 1 |
| S0-13 | Chaque bouton des écrans existants est comparé au catalogue des actions | aucun bouton sans action ; aucune action sans niveau d'autorisation | F25-T01 |

## Lot 1 — Référentiels
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S1-01 | Claire crée « Carotte, colis 10 kg », sans débouché réservé | refus : P1 existe déjà, avec un lien vers P1 | F01-T01 |
| S1-02 | Claire crée « Carotte, colis 20 kg » | accepté, affiché sous le produit planifiable Carotte, à côté de P1 et P2 | F01-T02 |
| S1-03 | Affichage de 23 kg de P1 | « 2 colis + 3 kg » | F01-T04, M-05 |
| S1-04 | Claire désactive P6 | P6 disparaît des listes de saisie mais reste visible dans l'historique et sur le lot L-26-00006 ; réactivation possible | F01-R07 |
| S1-05 | Claire crée « Ferme des Alouettes du Haut » avec le nom court « Alouettes » | refus : nom court déjà pris | E-29, M-01 |
| S1-06 | Affichage du type de caisse | P1 : PH ; P2 : PB ; P4 : GH ; P5 : « sans caisse » ; P6 : « caisse à préciser » | E-05, E-06 |
| S1-07 | Gaëlle (Genêt, active) et un utilisateur de la Ferme des Iris (sortie) ouvrent leurs lots | Gaëlle voit L-26-00006 ; l'utilisateur d'Iris peut lire son historique mais toute création lui est refusée | F01-R08 |
| S1-08 | Claire importe un fichier fictif de 10 produits, dont un doublon de P1 et un produit sans produit planifiable, en simulation | la simulation annonce 8 créations et 2 cas à trancher ; rien n'est écrit ; après accord, 8 produits créés et les 2 cas listés | F01-T01 ; plan de reprise § 5 |
| S1-09 | Claire crée « Carotte, colis 10 kg, gros calibre » (même produit planifiable, conditionnement et débouché que P1), puis tente de lui donner le libellé de P1 | accepté ; puis refus avec le lien vers P1 | F01-T07, D-134 |

## Lot 2 — Circuit des requêtes
Type de requête utilisé : un « comptage d'essai » de trois lignes, de valeurs théoriques 6, 10 et 8 colis (le relevé de stock réel arrive au lot 3).

| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S2-01 | Bastien saisit 6, 9 et 8, puis envoie | la requête passe « envoyée » ; Claire et Ugo sont prévenus ; dans « À contrôler », la ligne 2 montre un écart de −1 en rouge ; aucune donnée officielle ne change | CTRL-01 à CTRL-03 |
| S2-02 | Claire valide « toutes les lignes sans écart » | lignes 1 et 3 validées en un geste ; la ligne 2 reste en attente ; requête « validée en partie » | CTRL-04, CTRL-T05 |
| S2-03 | Claire renvoie la ligne 2 avec « recompte » ; Bastien corrige à 10 et renvoie ; Claire valide | Bastien voit le commentaire sur la ligne ; requête « validée » ; l'historique garde 9, puis 10, et les deux décisions | CTRL-T03 |
| S2-04 | Bastien tente de valider sa propre requête | refus | CTRL-06, CTRL-T04 |
| S2-05 | Claire saisit elle-même une requête | elle ne peut pas la valider ; Ugo, suppléant, la valide | CTRL-06 |
| S2-06 | Une requête reste 24 h sans contrôle | alerte à Claire et à Ugo | CTRL-02 |
| S2-07 | Le bureau règle le seuil d'écart à 1 colis ; Bastien renvoie une saisie 6, 9, 8 | les trois lignes se valident en un geste | CTRL-09 |
| S2-08 | L'assistant A (niveau 1) tente de créer une requête ; passé au niveau 2, il en crée une puis tente de la valider | refus, puis création acceptée, puis refus de validation | F25-R27, F25-T09 |

## Lot 3 — Stock
Point de départ : stock du [jeu de base](README.md#15-stock-de-départ-lundi-7122026-8-h).

| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S3-01 | Niveaux du lundi 7/12 à 8 h | P1 : 16 colis (L-26-00001 : 6, L-26-00002 : 10), soit 160 kg ; P4 : 40 ; P5 : 30 | F12-R03, F12-R15 |
| S3-02 | Claire enregistre une sortie de 4 colis de L-26-00002, motif « expédition » | L-26-00002 : 6 ; le niveau au lundi 8 h reste 10 ; l'historique montre la sortie | F12-T01, F12-T06 |
| S3-03 | Liste du stock avec le filtre « masquer les vides » coché, puis décoché | L-26-00007 (0 colis) n'apparaît que filtre décoché | F12-T04 |
| S3-04 | Mardi 8/12, 7 h 30, chambre froide sans réseau : Bastien relève L-26-00001 : 6 ; L-26-00002 : 5 ; L-26-00003 : « non trouvé » ; L-26-00006 : 4 ; ajoute un lot non prévu de P3, ferme « à identifier », 3 colis, avec une photo | tout est gardé sur le téléphone ; compteur « 1 requête et 1 photo en attente d'envoi » ; rien n'est effacé | E-25, E-26, E-30, CTRL-08 |
| S3-05 | 7 h 50, le réseau revient ; le téléphone renvoie deux fois la même requête (coupure pendant la réponse) | une seule requête au serveur, saisie datée de 7 h 30 ; compteur à 0 | CTRL-T06, M-10 |
| S3-06 | 8 h 40, Claire enregistre une sortie de 1 colis de L-26-00001 ; 9 h, elle contrôle le relevé | la comparaison se fait à l'heure de la saisie : L-26-00001 sans écart (6 = 6) ; après validation, L-26-00001 = 5 | CTRL-T07, CTRL-05 |
| S3-07 | Claire valide en un geste les lignes sans écart, puis la ligne L-26-00002 (écart −1) | mouvement « recalage par relevé » de −1 daté de 7 h 30 ; L-26-00002 = 5 | D-035, CTRL-T02 |
| S3-08 | Claire renvoie la ligne « non trouvé » de L-26-00003 avec « derrière la palette ? » ; Bastien trouve 8 colis | ligne validée sans mouvement ; L-26-00003 = 8 | CTRL-T03 |
| S3-09 | Claire choisit la Ferme de la Combe pour le lot non prévu, puis « Valide l'entrée » | lot L-26-00008 créé : P3, Combe, 3 colis, origine « trouvé au relevé », photo dans son historique | E-25, E-27 |
| S3-10 | Mercredi, Bastien relève L-26-00006 à 2 colis au lieu de 4, photo « feuilles pourries » ; Claire valide en perte | mouvement « perte » de −2 ; L-26-00006 = 2 ; justificatif préparé en brouillon : lot L-26-00006, P6 Laitue, attendu 4, compté 2, perte 2 colis soit 9,6 kg, photo jointe | E-28, F14 |
| S3-11 | Claire relit le justificatif ; l'assistant A (niveau 3) tente de l'envoyer | rien ne part tant que Claire n'a pas appuyé sur « Envoyer » dans l'écran ; l'assistant : refus | F25-R13, F25-R27 (niveau 4) |
| S3-12 | Recherche « L-26-00008 » | réception « trouvé au relevé », requête, auteur, contrôleuse, photo, mouvements | F12-T07, F12-R16 |
| S3-13 | Claire transfère L-26-00004 de la chambre chaude à l'entrepôt | mouvement de transfert ; niveau inchangé (40) ; zone mise à jour | F12-R03 |
| S3-14 | Le 17/12, L-26-00001 a 16 jours | aucune alerte « 15 jours » dans la liste ; une perte ce jour-là ferait proposer « à la charge de l'association », à confirmer (D-081, D-085) | E-20 |
| S3-15 | Un deuxième téléphone relève aussi L-26-00002 hors ligne avant l'envoi du premier | les deux relevés arrivent ; un avertissement « deux relevés du même lot » s'affiche à Claire, qui choisit | E-30 |
| S3-16 | Le téléphone reste 24 h sans réseau avec une requête en attente | alerte sur le téléphone et chez la coordination ; la requête est toujours là | E-30 |
| S3-17 | Coupure simulée de 2 h pendant 20 saisies | les 20 saisies arrivent une seule fois chacune ; aucune perte | fiche principale § 1 (essais) |

## Lot 4 — Calendrier en réglages
Point de départ : calendrier du [jeu de base](README.md#14-calendrier-valeurs-fictives), le lundi 7/12/2026 ; dates engendrées pour les quatre semaines suivantes (du 8/12/2026 au 4/1/2027), jours fériés réglés sur « avancer ».

| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S4-01 | Génération des dates de vente | 20 dates : T-LUN 4 (magasin), T-MER 8 (4 × magasin et restauration collective), T-JEU 8 (4 × magasin et transformation) | F03-R02, F03-T01 |
| S4-02 | Calendrier affiché pour la date T-MER du mercredi 16/12 | limite des offres lundi 14/12 à 12 h ; bon de commande lundi 14/12 à 18 h ; Alouettes (Nord) livre le mercredi 16/12 de 7 h à 9 h ; Combe (Sud) livre la veille, mardi 15/12 de 14 h à 17 h | E-22 |
| S4-03 | Jours fériés du vendredi 25/12 et du vendredi 1/1 | la limite des offres des dates T-LUN du 28/12 et du 4/1 passe au jeudi 24/12 et au jeudi 31/12, 10 h | F03-R08, F03-T03 |
| S4-04 | Gaëlle déclare le Genêt indisponible du 21/12 au 3/1 | le Genêt n'apparaît pas parmi les fermes disponibles des dates de cette période ; aucun rappel ne lui est prévu | F03-R07, F03-T04 |
| S4-05 | Claire change, à partir du 1/1, la limite des offres de T-JEU au mardi 10 h | la date du jeudi 31/12 garde mardi 12 h ; la date du jeudi 7/1, engendrée ensuite, a mardi 10 h ; le changement est historisé | F03-R11 |
| S4-06 | Après la limite des offres de la date T-LUN du 14/12 (vendredi 11/12, 10 h 05) | la date passe « fermée aux offres » (l'écran d'offre lui-même vient au lot 5) | F03-R03 |
