# F03 — Calendrier des ventes et heures limites

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2. Semaine type : [cadre commun](00-cadre-commun.md) § 3.

## 1. Objectif
Décrire une fois pour toutes les **dates de vente** de la semaine (une par tournée et par jour de livraison) avec leurs heures limites, pour que tout le reste en découle tout seul : quand la ferme doit offrir, quand les clients peuvent commander, quand la répartition se fait, quand le bon de commande part, quand la ferme livre.

## 2. Utilisateurs
Coordination et production (tiennent le calendrier) ; bureau (valide les changements de règle) ; fermes et clients (lisent).

## 3. Ce qui se fait aujourd'hui
- Calendrier écrit sur le pense-bête papier des fermes (février 2025) [C].
- Délai de commande de 2 jours vu sur les produits de Socleo ; fermeture du site de commande à 17 h d'après les vidéos ; brouillons de commande rétractés à 22 h 15 [C] carte Socleo, vidéos ; [D].
- Socleo sait gérer un calendrier de livraisons (ouverture et fermeture des commandes, fermes disponibles par date, duplication de semaines types), mais ce module n'apparaît pas dans le menu consulté [D] ; Q-021.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F03-R01 | Une **tournée type** porte : jours de livraison aux clients (du lundi au vendredi, jamais le samedi ni le dimanche), **début et fin des offres, début et fin des commandes des clients**, chacun avec son jour et son heure, jour et heure d'envoi des bons de commande, jour, heure et lieu de livraison des fermes (par groupe de fermes) | [C] pense-bête ; Q-001, Q-002 ; D-247 |
| F03-R02 | Les **dates de vente** sont générées automatiquement à partir des tournées types, quatre semaines à l'avance, puis ajustées à la main (jour férié, vacances) : le jour, les quatre moments, le bon de commande et le jour où les fermes livrent se changent pour une semaine à part | [S] ; [D] duplication de semaines types de Socleo |
| F03-R03 | **Heure limite des offres** : passé l'heure, la ferme ne peut plus envoyer d'offre pour cette date sans accord de la coordination (bouton « Demander une exception ») | [C] pense-bête (« avant 10 h », « avant 13 h 30 ») ; [S] pour l'exception |
| F03-R04 | **Ouverture des commandes** : les clients peuvent commander une date dès la publication de sa mercuriale (F06), ou à partir du début choisi par la coordination si la mercuriale est déjà publiée | [S] ; Q-019 ; D-247 |
| F03-R05 | **Fermeture des commandes**, par tournée (réponse de l'employé de la coordination du 8/12/2026, Q-019) : Allier le mardi à 13 h, Puy-de-Dôme 2 le mercredi à 17 h, Puy-de-Dôme 1 le samedi à 20 h ; une commande tardive est saisie à la main s'il reste des disponibilités. Les commandes sont côté outil de vente (D-077). Avant la fermeture, la répartition définitive est interdite (F09) | [C] vidéos ; Q-019 |
| F03-R06 | Pour la livraison du lundi, la pré-répartition commence le vendredi vers 11 h | [C] procédure Répartition du soir |
| F03-R07 | Une ferme peut se déclarer **indisponible** pour une date (vacances) : elle ne reçoit ni rappel ni attribution. Complété le 18/12/2026 (demande du conseil d'administration, D-146) : modification à tout moment, **jour sans livraison qui revient chaque semaine** (« je ne livre jamais le lundi ») et autres contraintes logistiques : fiche [F26](F26-absences-contraintes-ruptures.md) | [D] fermes disponibles par date dans Socleo ; [S] ; F26 |
| F03-R08 | **Jour férié** : le Cageot propose pour chaque livraison touchée ce que dit la routine de l'association (F03-R12) ; la coordination garde, change ou annule, livraison par livraison, à l'avance. Sans routine, elle choisit. Les fermes et les clients sont prévenus 7 jours avant au moins | D-247 ; délai [S] |
| F03-R09 | Le **stock de courte durée** a son propre rythme : appel le lundi pour le lundi suivant, ou le jeudi pour le jeudi suivant | [C] pense-bête |
| F03-R10 | Rappel automatique à la ferme qui n'a pas envoyé d'offre : par courriel, la veille de l'heure limite à 18 h, puis le jour même à 8 h ; jamais un dimanche, un jour férié ni la nuit. Heures réglables, par défaut, pour une semaine à part ou pour une seule heure limite. Aucun rappel à une ferme qui a répondu « Rien à offrir » ou qui ne livre pas cette date | D-213 (remplace H−3 et H−1) ; Q-027 |
| F03-R11 | Un changement du calendrier type est daté, historisé et ne touche pas les dates déjà ouvertes, sauf choix exprès | [S] |
| F03-R12 | **Routines des jours fériés** : par tournée et par jour de la semaine férié, la livraison est maintenue, déplacée ou annulée, avec ses heures et le jour où les fermes livrent. Valeurs de départ pour un lundi, un mardi, un jeudi et un vendredi : tableau de D-247. Aucune pour un mercredi, un samedi, Noël, le jour de l'an et deux jours fériés à moins d'une semaine l'un de l'autre. Un choix de la coordination peut devenir une routine | D-247 |
| F03-R13 | Une livraison **décidée à la main** ne change plus seule. Un jour férié ajouté, changé ou retiré la signale de nouveau, sans la déplacer | D-247 |

## 5. Données
*Tournée type*, *Date de vente*, *Ferme* (disponibilités), sites et points de rendez-vous.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Semaine** : une colonne par jour, une ligne par tournée, avec les étapes (offres, commandes, bons de commande, livraisons des fermes, tournée) et leur état (à venir, en cours, faite, en retard).
2. **Tournée type** : formulaire des jours et heures.
3. **Dates de vente** : liste des quatre semaines à venir ; boutons « Décaler », « Fermer », « Ouvrir ».
4. **Jours fériés** : la liste, avec le nombre de livraisons à décider ; pour chacun, ses livraisons et trois gestes, « Garder », « Changer », « Annuler la livraison » ; les routines.
5. Côté ferme : « Ma semaine » (ce que je dois faire, avant quand).

## 7. Cas d'erreur et garde-fous
- Deux dates de vente identiques pour la même tournée : refus.
- Heure limite des offres postérieure à l'envoi des bons de commande : refus.
- Décalage d'une date qui a déjà des commandes : avertissement, liste des clients à prévenir, message préparé (F10), pas d'envoi sans validation.

## 8. Critères de recette (données fictives)
- F03-T01 : avec une tournée type « T1 » (offres le vendredi avant 10 h pour le lundi), la date de vente du lundi suivant apparaît avec son heure limite.
- F03-T02 : la ferme A tente d'envoyer une offre pour T1 le vendredi à 10 h 05 : refus avec le bouton « Demander une exception ».
- F03-T03 : la coordination ferme une date de vente un jour férié : les fermes qui avaient une offre en brouillon et les clients qui avaient commandé apparaissent dans la liste à prévenir.
- F03-T04 : la ferme B se déclare indisponible la semaine 2 : elle ne reçoit aucun rappel pour cette semaine.
- F03-T05 : à 16 h 59 la veille, un client commande ; à 17 h 01, une commande est refusée ou passe en « hors délai » selon la règle choisie (Q-019).
- F03-T06 : heure limite le mercredi à 10 h, mardi férié : la première relance part le lundi à 18 h, la dernière le mercredi à 8 h (F03-R10).
- F03-T07 : la coordination règle à part la semaine de Noël : les relances des autres semaines ne changent pas (F03-R10).
- F03-T08 : une règle ou un jour férié ne donne jamais une livraison le samedi, et la coordination ne peut pas en choisir une.
- F03-T09 : jeudi férié, tournée du jeudi : le Cageot propose le vendredi, avec les offres avant le lundi 13 h 30 ; « Garder » inscrit la livraison au calendrier, même trois mois avant.
- F03-T10 : mercredi férié : aucune routine, la livraison attend un choix de la coordination.

## 9. Questions ouvertes
Q-001 (calendrier 2026, jours fériés sans routine), Q-002 (jours de livraison clients), Q-019 (heures de fermeture), Q-027 (canal des rappels).

## 10. Ce qui est mieux qu'aujourd'hui
Le calendrier n'est plus sur papier : il pilote les rappels, les heures limites et l'ordre des tâches, et chacun voit ce qu'il doit faire et avant quand.
