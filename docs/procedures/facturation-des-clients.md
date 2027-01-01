# Facturation des clients à la quinzaine

> **À vérifier.** Écrite le 20/12/2026, sans vidéo des anciens cadres sur ce sujet. Sources : les réponses de l'employé de la coordination au questionnaire du 8/12/2026 (D-080, partie 7) ; le manuel « vente aux professionnels » de Socleo (§ 6, « Gérer la facturation ») et l'aide en ligne, rubrique Comptabilité, lus en entier le 14/11/2026 ; les procédures de répartition et d'inventaire ; la précision de François du 17/12/2026 sur le circuit de facturation (D-139). **Les écrans de comptabilité de Socleo n'ont jamais été vus chez nous** : le compte ouvert en lecture seule n'y a pas accès. Jamais faite sur le vrai outil en suivant ce texte. Aucune capture dans cette version.
> Dernière vérification : aucune.

## Objectif
Deux fois par mois, transformer en factures les commandes livrées de la quinzaine, avec les bonnes quantités et les bonnes lignes, les envoyer aux clients, puis suivre les règlements et relancer les impayés.

Ce n'est pas la facturation mensuelle des prestations aux fermes, qui a sa procédure : [facturation-mensuelle-prestations.md](facturation-mensuelle-prestations.md).

## Qui la fait, quand
- **Qui** : l'employé de la coordination (questionnaire, 7.7 et 7.9), avec un compte qui a les droits de comptabilité dans Socleo.
- **Quand** : deux fois par mois, par quinzaine, le 15 et le 31 (questionnaire, 7.7). Toujours **après l'inventaire du stock** (procédure [Inventaire hebdomadaire du stock](inventaire-hebdomadaire-du-stock.md)).
- **Durée** : 1 à 3 heures par semaine d'après l'employé de la coordination ; environ 1 % du temps mesuré, une seule quinzaine facturée pendant les deux semaines du tableau (D-111).
- **Qui valide** : à confirmer.
- **Demain** : la facturation se fera dans OTF (D-093, D-139). Cette procédure vaut tant que la vente reste dans Socleo.

## Règle importante
**Ne pas facturer avant l'inventaire.** Une commande facturée est clôturée : on ne peut plus la modifier, ni corriger les lots qui lui sont attachés (manuel de Socleo, § 6.3 ; procédure d'inventaire). Une facturation faite trop tôt est la cause de la plupart des écarts de stock irréparables.

## Pré-requis
- L'inventaire de la quinzaine est fait et les écarts sont réglés.
- Toutes les livraisons de la quinzaine sont validées (commandes « Livré »).
- Les réserves et les litiges des clients de la quinzaine sont traités (avoir ou correction de la commande).

## Étapes

### A. Préparer les commandes de la quinzaine
1. **Afficher la quinzaine.** Socleo › Commandes, type de date « livraison client », période **Libre** du 1er au 15 ou du 16 à la fin du mois. Les commandes déjà facturées sont à exclure (filtre d'état : facturées client). Le réglage exact du filtre : à vérifier.
2. **Ajuster les quantités livrées.** Le manuel recommande de facturer après la livraison, une fois les quantités réellement livrées saisies (poids réels compris, pour les produits vendus au kilo), pour que les montants soient justes.
3. **Supprimer les lignes à 0 des manques** (« aléa ») : elles servent à prévenir les clients le jour de la répartition, puis se suppriment avant la facturation (procédure [Répartition du matin](repartition-du-matin.md), étape 8). Le filtre « commande invalide » permet de les revoir.
4. **Vérifier les lignes ajoutées à la main**, source d'erreurs d'après l'employé de la coordination (questionnaire, 7.5 et 8.5) :
   - la ligne **« Transport »** : un montant fixe à chaque livraison, sauf pour un gros client et pour les clients qui enlèvent sur place ;
   - les **frais d'emballage** d'un client grossiste ;
   - les remises **« bons plans »**, faites aujourd'hui ligne par ligne.
   Les montants et les clients concernés sont tenus hors dépôt (note privée du 9/12/2026).
5. **Caisses consignées** : elles apparaissent sur les commandes, avec des quantités négatives au retour (carte de Socleo). Le calcul automatique des emballages (Commandes › Autres) se refait à chaque clic : ne pas cliquer deux fois (aide de Socleo).

### B. Générer les factures
6. **Cocher les commandes** à facturer, puis, dans « Sélectionnez une action », **« Générer les factures clients »** (manuel, § 6.3).
7. Dans la fenêtre **« Clôturer les commandes »** :
   - **Mode de facturation** : une facture globale (une seule facture par client pour toutes ses commandes de la période), une facture par bon de livraison, ou une facture par bon de commande. D'après François, le client reçoit **une seule facture par quinzaine**, avec la ferme d'origine sur chaque ligne (D-139) : c'est la facture globale. Constaté sur une vraie facture (1/1/2027, hors dépôt, D-225) : elle est au nom de l'association, regroupe plusieurs bons de livraison et nomme la ferme sur chaque ligne ; le réglage à l'écran reste à vérifier.
   - **Compte facturé**, **intitulé** (la période, par défaut), **description** (texte libre imprimé sur la facture).
   - **Date de l'opération** : elle doit respecter l'ordre des factures ; une facture ne peut pas être datée avant la précédente.
   - **Date d'échéance** : par défaut dans le paramétrage de la comptabilité, ou propre au client sur sa fiche.
   - **Remise** : celle du client, ou une remise saisie.
   - **« Générer le versement »** : **ne pas cocher** si les clients n'ont pas encore payé.
8. **« Clôturer »** génère les factures. **Cela ne se défait pas** : les commandes ne se modifient plus, le numéro de facture remplace l'icône de modification au bout de la ligne. Corriger ensuite demande un avoir (partie D).

### C. Envoyer et suivre
9. **Envoyer les factures.** Socleo › Comptabilité, onglet Factures : cocher les factures, « Sélectionnez une action », **« Envoyer les factures par mail »** ; sujet et texte, avec un modèle de message enregistré si on en a un (manuel, § 6.4). États suivis : « À envoyer », « Éditée », « Envoyée », « Téléchargée » (aide).
10. **Clients publics** (restauration collective) : leurs factures passent par Chorus Pro. D'après l'aide, l'envoi se fait depuis Socleo et les états se mettent à jour à la main ; le réglage chez nous n'est pas établi (un groupe de clients « Chorus » existe dans les filtres de Socleo).
11. **Saisir les règlements** reçus : Comptabilité, onglet Versements, icône au bout de la ligne d'une facture, ou cocher plusieurs factures payées de la même façon et « Saisir un versement » (manuel, § 6.5). Un paiement en ligne crée son versement tout seul : ne pas le saisir une seconde fois (aide).
12. **Relancer les impayés** : 15 jours après l'échéance, au moment de la facturation de la quinzaine suivante (questionnaire, 7.10). Même envoi que l'étape 9, case **« Relance »** cochée (première, puis deuxième relance, d'après l'aide).

### D. Corriger une facture déjà faite
13. **Avoir**, de trois façons d'après l'aide : une commande à quantités négatives, puis facturée ; une « Nouvelle facture » avec la case « Avoir » ; ou l'annulation de la facture, qui crée l'avoir et rend les lignes de nouveau modifiables. Une facture ne se supprime vraiment que si c'est la dernière et qu'elle n'a jamais été téléchargée, envoyée ni exportée. Laquelle de ces façons sert chez nous : à confirmer.

## Erreurs fréquentes
- Facturer avant l'inventaire : lots verrouillés, écarts irréparables.
- Facturer avant d'avoir saisi les quantités et les poids livrés : montants faux, avoir à faire.
- Oublier ou doubler la ligne « Transport », ou l'ajouter à un client qui enlève sur place.
- Laisser des lignes à 0 de manques dans les commandes facturées.
- Cocher « Générer le versement » alors que le client n'a pas payé.
- Saisir à la main un paiement en ligne déjà enregistré : versement en double.
- Dater une facture avant la précédente : refusé par Socleo.

## Points ouverts
- Écrans de comptabilité jamais vus chez nous : tous les noms de boutons viennent du manuel et de l'aide.
- Mode de facturation réglé chez nous (facture globale ou par bon de livraison).
- Filtre exact pour afficher les commandes de la quinzaine non facturées.
- Façon de faire un avoir ; traitement des factures des clients publics par Chorus Pro.
- Facture électronique : l'aide de Socleo la décrit (format Factur-X, plateforme agréée, phase pilote) ; si elle est activée chez nous : non établi.
- Qui valide les factures avant l'envoi.

## Recoupement des sources (20/12/2026)
Légende : **Dit** = dit par François ou par l'employé de la coordination ; **Doc** = manuel ou aide de Socleo seulement ; **Vu** = au relevé de la carte de Socleo ; **Non établi** = aucune source. Tout reste « à vérifier » tant que la procédure n'a pas été faite sur le vrai outil.

| Étape | Source | Verdict |
|---|---|---|
| Qui, le 15 et le 31, durée | Questionnaire du 8/12/2026 (7.7, 7.12) ; tableau des temps (D-111) | Dit ; part du temps mesurée |
| Pas de facture avant l'inventaire | Procédure d'inventaire ; manuel, § 6.3 | Dit et Doc |
| 1. Commandes de la quinzaine | Carte de Socleo (types de date, période Libre, filtre d'état) | Vu ; réglage exact à vérifier |
| 2. Quantités livrées d'abord | Manuel, § 6.3 | Doc |
| 3. Lignes à 0 des manques | Procédure de répartition du matin (étape 8) | Dit (vidéo des anciens cadres) |
| 4. Transport, emballages, bons plans | Questionnaire (7.5, 8.5) ; carte de Socleo | Dit et Vu |
| 5. Caisses, calcul des emballages | Carte de Socleo ; aide, Tournées | Vu et Doc |
| 6 à 8. Générer, « Clôturer les commandes », champs | Manuel, § 6.3 | Doc |
| 7. Une facture par quinzaine, ferme par ligne | François (D-139) | Dit ; réglage à vérifier |
| 9. Envoi par courriel, états | Manuel, § 6.4 ; aide | Doc |
| 10. Chorus Pro | Aide ; manuel Chorus Pro ; groupe « Chorus » vu dans les filtres | Doc ; usage non établi |
| 11. Versements | Manuel, § 6.5 ; aide | Doc |
| 12. Relance à 15 jours | Questionnaire (7.10) ; aide (case « Relance ») | Dit et Doc |
| 13. Avoirs | Aide, Comptabilité | Doc ; usage non établi |
