# F05 — Offres hebdomadaires des fermes

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Chaque semaine, pour chaque date de vente et chaque débouché, chaque ferme dit ce qu'elle peut livrer (produit, quantité, prix demandé). L'association valide, corrige au besoin, et ces offres forment la mercuriale (F06).

## 2. Utilisateurs
Fermes (saisissent) ; coordination et production (valident, corrigent, relancent) ; commercial (lit).

## 3. Ce qui se fait aujourd'hui
- Zandoly : « Saisir une offre » ; champs date de livraison et débouché obligatoires, producteur rempli d'office ; le tableau des lignes (produit, prix, quantité, unité, total) n'apparaît **qu'après un premier enregistrement** ; statut Brouillon ou Soumis ; une offre soumise **n'est plus modifiable** ; bouton « Dupliquer cette offre » ; commentaires ; un administrateur valide et corrige parfois le prix (exemple vu : quelques centimes) [C] carte Zandoly.
- Identifiant d'offre « AAAAMMJJ-FERME » [C].
- Heures limites : avant 10 h ou 13 h 30 selon la tournée [C] pense-bête.
- Erreurs connues : faute de frappe sur une quantité (un « 28 » saisi « 8 »), repérée seulement à la pré-répartition de 9 h [C] vidéo.
- Socleo sait faire saisir les disponibilités par chaque fournisseur (droit « gestion des disponibilités ») ; activé chez nous ? [D] ; Q-021.

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F05-R01 | Une offre = ferme × date de vente × débouché ; elle a des lignes produit, quantité (en colis ou en kg selon le produit), prix demandé | [C] Zandoly |
| F05-R02 | Les lignes se saisissent **dès l'ouverture** de l'offre (pas d'enregistrement préalable) | [C] défaut de Zandoly ; [S] |
| F05-R03 | États : brouillon → envoyée → validée (ou corrigée) → close (date passée). La ferme modifie librement jusqu'à l'heure limite, **même après l'envoi** ; après l'heure limite, seule la coordination modifie, avec motif | [C] offre figée de Zandoly (défaut) ; [S] ; Q-003 |
| F05-R04 | **Validation** par la coordination ou la production : elle peut accepter, refuser une ligne avec motif, ou corriger le prix ; la ferme est prévenue de toute correction et voit l'ancien et le nouveau prix | [C] correction de prix dans Zandoly ; [S] pour la prévenance ; Q-003, Q-004 |
| F05-R05 | Règle de prix d'une offre : prix libre de la ferme, ou prix fixé par l'association par produit et débouché (la ferme ne saisit alors que la quantité) : à décider | Q-004 |
| F05-R06 | Bouton **« Reprendre ma dernière offre »** pour le même débouché et la même tournée, avec les quantités à revoir | [C] « Dupliquer cette offre » de Zandoly |
| F05-R07 | Contrôle de vraisemblance à la saisie : quantité très différente de la moyenne de la ferme pour ce produit (moins d'un tiers ou plus du triple) → « Êtes-vous sûr ? 8 colis, d'habitude 28 » | [C] erreur « 28 / 8 » ; [S] seuils |
| F05-R08 | Une offre peut viser **plusieurs débouchés** avec la même quantité partagée ? Ou une quantité par débouché ? (Zandoly : une offre par débouché) | [C] ; Q-037 |
| F05-R09 | La ferme ne peut offrir que des produits actifs et permis pour le débouché | [S] |
| F05-R10 | Une ferme suspendue ou indisponible pour la date ne peut pas offrir | F01-R08, F03-R07 |
| F05-R11 | Commentaire libre de la ferme (« livraison à 15 h », « calibre petit cette semaine »), visible par la coordination en tête de la consultation | [C] commentaire affiché dans Zandoly |
| F05-R12 | **Reste** d'une ligne = quantité offerte − quantité attribuée (F09), mis à jour en direct | [D] quantité restante de Socleo ; [S] |
| F05-R13 | Une offre en transit (produit livré pour une date mais pas vendu) peut basculer en **stock** si l'association le décide : la ferme est prévenue et une entrée en stock est créée (F12) | [C] procédure Répartition du soir, étape 3 |
| F05-R14 | Relance automatique des fermes sans offre (F03-R10) ; liste « fermes sans offre » pour la coordination | [C] tâche probable ; [S] |
| F05-R16 | Saisie **en tableau au clavier** (Entrée = ligne suivante) et **copier-coller depuis un tableur** ; les lignes collées sont contrôlées (produit reconnu, quantité vraisemblable) avant l'enregistrement (VITE-M4) | D-016 |
| F05-R17 | **Validation groupée** : toutes les offres sans alerte se valident en un clic (VITE-M5) | D-016 |
| F05-R15 | Stock de courte durée : une ferme peut proposer un dépôt en stock (appel du lundi ou du jeudi) ; la demande est saisie comme une offre de type « stock » | [C] pense-bête ; [S] pour la saisie |

## 5. Données
Crée et modifie : *Offre*, *Ligne d'offre*. Lit : *Date de vente*, *Produit*, *Débouché*, *Ferme*, *Attribution*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Mes offres** (ferme) : par date de vente à venir, état et heure limite ; bouton « Préparer mon offre ».
2. **Saisie d'offre** : liste des produits que la ferme offre d'habitude, déjà affichée ; une case quantité et (si R05) une case prix par ligne ; ajout d'un produit par recherche ; bouton « Envoyer » ; total en colis et en kg.
3. **Offres reçues** (coordination) : par date et débouché, une ligne par ferme : état, nombre de lignes, alertes (quantités inhabituelles, prix hors fourchette) ; validation en un clic ou ligne par ligne ; liste des fermes sans offre.
4. **Consultation par produit** : pour une date, par produit planifiable, qui offre quoi, à quel prix, et le reste.

## 7. Cas d'erreur et garde-fous
- Quantité inhabituelle : demande de confirmation (R07).
- Envoi après l'heure limite : refus, bouton « Demander une exception ».
- Correction de prix par la coordination : motif obligatoire, ferme prévenue.
- Deux personnes de la même ferme modifient la même offre : la seconde voit un avertissement et la version la plus récente (pas d'écrasement silencieux, E2.1).
- Offre d'un produit désactivé : refus.

## 8. Critères de recette (données fictives)
- F05-T01 : la ferme A ouvre une offre pour la date D, débouché « magasin » : ses produits habituels sont déjà listés ; elle saisit 10 colis de P et envoie : état « envoyée ».
- F05-T02 : la ferme A change 10 en 12 avant l'heure limite : accepté ; après l'heure limite : refusé.
- F05-T03 : la ferme A saisit 8 colis alors que sa moyenne est 28 : demande de confirmation.
- F05-T04 : la coordination corrige le prix d'une ligne : la ferme A voit l'ancien et le nouveau prix et le motif.
- F05-T05 : 6 colis de la ligne de 12 sont attribués (F09) : le reste affiche 6.
- F05-T06 : « Reprendre ma dernière offre » remplit les lignes de la semaine précédente, quantités modifiables.
- F05-T07 : la ferme C, suspendue, ne peut pas ouvrir d'offre.

## 9. Questions ouvertes
Q-003 (validation), Q-004 (règle de prix), Q-021 (disponibilités dans Socleo), Q-037 (débouchés multiples), Q-027 (relances).

## 10. Ce qui est mieux qu'aujourd'hui
Offre modifiable jusqu'à l'heure limite, saisie immédiate des lignes, contrôle des fautes de frappe à la saisie (au lieu de 9 h le lendemain), reste calculé en direct, et plus aucune recopie vers l'outil de vente.
