# Scénarios du lot 8 : commandes de stock aux fermes (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-122. Tout est **inventé** : fermes, produits, quantités, heures. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, personnes, produits P1 à P6). Chaque scénario porte un identifiant (S08-01…) repris tel quel par le test automatique. Modèle : [modèle des données § 13](../modele-des-donnees.md#13-lot-8--commandes-de-stock-aux-fermes-d-119-d-122). « Refus » veut dire : rien ne change, un message clair s'affiche, une ligne est écrite au journal. Sauf mention « suite de S08-xx », chaque scénario part du jeu du § 1.

Les heures limites et les horaires de livraison viennent de **réglages** : les valeurs de départ ci-dessous sont celles retenues pour l'instant (horaires du pense-bête, retenus par François le 4/12/2026 ; heure limite proposée par Q-059, encore à confirmer avec l'employé de la coordination).

## 1. Jeu du lot 8

### 1.1 Réglages de départ
| Réglage | Valeur de départ |
|---|---|
| `stock.commande.jours_livraison` | lundi et jeudi |
| `stock.commande.horaires` | « Livraison du stock à la plateforme principale : le lundi ou le jeudi, entre 14 h et 17 h. » |
| `stock.commande.heure_limite` | 18 h, le jour de l'envoi (le lendemain si la commande part après 18 h) |

### 1.2 Commande CS-1 (préparée par Claire, coordination, le jeudi 10/12/2026 à 8 h 30)
Livraison : **lundi 14/12/2026**.

| Ferme | Lignes (colis) |
|---|---|
| Alouettes | P1 4, P3 2 |
| Combe | P3 2 |
| Dolmen | P4 4 |
| Genêt | P5 2 |

Envoyée par Claire le jeudi 10/12 à 9 h : heure limite de réponse **jeudi 10/12 à 18 h**.

## 2. Scénarios

### 2.1 Préparer et envoyer (lot 8.2, écran 8.3)
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S08-01 | Claire prépare CS-1 (§ 1.2) sans l'envoyer | commande « brouillon », numéro 1 ; aucune ferme ne la voit ; Claire peut encore changer les lignes et le jour | CST-01, CST-03 |
| S08-02 | Claire choisit le mercredi 16/12 comme jour de livraison | refus : « le stock se livre le lundi ou le jeudi (réglage) » | CST-02 |
| S08-03 | Claire met deux fois P1 pour Alouettes, ou 0 colis, ou un produit retiré, ou une ferme qui n'est plus active | refus, ligne par ligne, avec le motif | CST-03 |
| S08-04 | Claire envoie CS-1 le jeudi 10/12 à 9 h | état « envoyée » ; heure limite jeudi 10/12 à 18 h ; le texte des horaires est copié sur la commande ; les lignes ne se changent plus | CST-04, CST-05 |
| S08-05 | Claire envoie la même commande le jeudi 10/12 à 19 h | heure limite vendredi 11/12 à 18 h | CST-04 |
| S08-06 | Le dimanche 13/12 à 19 h, Claire envoie une commande à livrer le lundi 14/12 | refus : « l'heure limite tomberait le jour de la livraison : choisissez une heure limite plus tôt » ; avec une heure limite donnée à la main, dimanche 13/12 à 21 h, l'envoi passe | CST-04 |
| S08-07 | Après S08-04, on change le réglage des horaires | CS-1 garde le texte d'origine ; seules les commandes envoyées ensuite prennent le nouveau | CST-05 |
| S08-08 | Claire et Ugo (coordination) envoient CS-1 en même temps depuis la même version | la première passe ; la seconde est refusée (« la commande a changé entre-temps ») | CST-04, E2.1 |

### 2.2 Réponses des fermes (lot 8.2, écran 8.3)
Suite de S08-04.

| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S08-09 | Anne (Alouettes) ouvre « Mes commandes » | elle voit CS-1 à part, étiquetée « Commande de stock », avec **ses** lignes seulement (P1 4, P3 2), le jour de livraison, l'heure limite et le rappel des horaires ; pas les lignes des autres fermes | CST-06, E-18, E-19 |
| S08-10 | Anne répond « Je livrerai » à 10 h | réponse gardée (qui, quand) ; une seconde réponse est refusée : « vous avez déjà répondu : appelez la coordination » | CST-07 |
| S08-11 | Combe répond « Je livrerai une partie » : P3 2 → 1, motif « récolte plus faible », mot « grêle mardi » | réponse acquise sans validation ; Claire voit aussitôt, dans « ma journée », « Combe livrera une partie : P3 2 → 1 (récolte plus faible) » ; manque 1 colis de P3 | CST-08, CST-10, F12-T13 |
| S08-12 | Combe essaie, au lieu de S08-11 : P3 2 → 3 ; ou ajoute P1 ; ou ne baisse aucune ligne ; ou oublie le motif ; ou met P3 à 0 (toutes ses lignes à 0) | refus dans chaque cas ; pour le dernier : « rien à livrer : répondez « Je ne peux pas » » | CST-08 |
| S08-13 | Dolmen répond « Je ne peux pas » sans motif, puis avec le motif « camion en panne » | le premier essai est refusé (motif obligatoire) ; le second passe ; Claire le voit dans « ma journée » ; manque 4 colis de P4 | CST-09, CST-10 |
| S08-14 | À 18 h 01, Genêt essaie de répondre | refus : « l'heure limite est passée : appelez la coordination » ; Claire voit « Genêt : pas de réponse » dans « ma journée » | CST-07, CST-10 |
| S08-15 | Claire ouvre le suivi de CS-1 après S08-10 à S08-14 | par ferme : demandé, promis, manque, réponse, motif, mot, heure ; manque total par produit : P3 1, P4 4 ; P5 : pas de réponse (2 colis non confirmés) | CST-10 |

### 2.3 Annuler, droits, traces
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S08-16 | Après S08-10, Claire annule CS-1 avec le motif « stock suffisant finalement » | état « annulée » ; Anne voit « Commande annulée » et le motif ; toute réponse est refusée ensuite | CST-11 |
| S08-17 | Claire annule sans motif | refus (motif obligatoire) | CST-11 |
| S08-18 | Anne essaie de préparer une commande de stock, de lire celle d'une autre ferme ou de répondre pour Combe ; Béatrice (bureau) essaie d'envoyer CS-1 | refus (droits) ; Béatrice peut lire le suivi | CST-12 |
| S08-19 | Après S08-04 à S08-16 | chaque préparation, envoi, réponse et annulation est au journal (qui, quand, avant, après) ; une réponse ne se change ni ne s'efface | CST-07, CST-13 |
