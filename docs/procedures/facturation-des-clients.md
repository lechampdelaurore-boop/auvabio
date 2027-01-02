# Facturation des clients à la quinzaine

> **À vérifier.** Écrite le 20/12/2026, complétée le 1/1/2027 pour les avoirs et les impayés (D-239), sans vidéo des anciens cadres sur ce sujet. Sources : les réponses de l'employé de la coordination au questionnaire du 8/12/2026 (D-080, partie 7) ; le manuel « vente aux professionnels » de Socleo (§ 6, « Gérer la facturation ») et l'aide en ligne, rubrique Comptabilité, lus en entier le 14/11/2026 ; les procédures de répartition et d'inventaire ; les précisions de François sur le circuit de facturation (17/12/2026, D-139), sur les impayés (D-238) et sur les avoirs (1/1/2027, D-239) ; le règlement intérieur de l'association, version du 10/7/2026 (refus par un client). **Les écrans de comptabilité de Socleo n'ont jamais été vus chez nous** : le compte ouvert en lecture seule n'y a pas accès. Jamais faite sur le vrai outil en suivant ce texte. Aucune capture dans cette version.
> Dernière vérification : aucune.

## Objectif
Deux fois par mois, transformer en factures les commandes livrées de la quinzaine, avec les bonnes quantités et les bonnes lignes, les envoyer aux clients, puis suivre les règlements, relancer les impayés et corriger par un avoir ce qui doit l'être.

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
- Les réserves et les litiges des clients de la quinzaine sont traités : tant que la commande n'est pas facturée, on corrige la commande ; après, il faut un avoir (partie D).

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
   - **Un même produit fourni par deux fermes fait deux lignes**, une par ferme, au même prix. C'est un choix de l'association, à garder (D-239) : ne pas les regrouper.
   - **Compte facturé**, **intitulé** (la période, par défaut), **description** (texte libre imprimé sur la facture).
   - **Date de l'opération** : elle doit respecter l'ordre des factures ; une facture ne peut pas être datée avant la précédente.
   - **Date d'échéance** : par défaut dans le paramétrage de la comptabilité, ou propre au client sur sa fiche.
   - **Remise** : celle du client, ou une remise saisie.
   - **« Générer le versement »** : **ne pas cocher** si les clients n'ont pas encore payé.
8. **« Clôturer »** génère les factures. **Cela ne se défait pas** : les commandes ne se modifient plus, le numéro de facture remplace l'icône de modification au bout de la ligne. Corriger ensuite demande un avoir (partie D).

### C. Envoyer et suivre
9. **Envoyer les factures.** Socleo › Comptabilité, onglet Factures : cocher les factures, « Sélectionnez une action », **« Envoyer les factures par mail »** ; sujet et texte, avec un modèle de message enregistré si on en a un (manuel, § 6.4). États suivis : « À envoyer », « Éditée », « Envoyée », « Téléchargée » (aide).
10. **Clients publics** (restauration collective) : leurs factures passent par Chorus Pro. D'après l'aide, l'envoi se fait depuis Socleo et les états se mettent à jour à la main ; le réglage chez nous n'est pas établi (un groupe de clients « Chorus » existe dans les filtres de Socleo). Le dépôt à la main sur le site de Chorus Pro est permis aussi, jusqu'au 1er septembre 2027 (D-240) : au moment du dépôt, y saisir le code service et le numéro d'engagement si le client les exige, même s'ils sont déjà écrits sur la facture.
11. **Saisir les règlements** reçus : Comptabilité, onglet Versements, icône au bout de la ligne d'une facture, ou cocher plusieurs factures payées de la même façon et « Saisir un versement » (manuel, § 6.5). Un paiement en ligne crée son versement tout seul : ne pas le saisir une seconde fois (aide).
12. **Relancer les impayés** : 15 jours après l'échéance, au moment de la facturation de la quinzaine suivante (questionnaire, 7.10). Même envoi que l'étape 9, case **« Relance »** cochée (première, puis deuxième relance, d'après l'aide). Si le client ne paie toujours pas : partie E.

### D. Corriger une facture déjà faite : l'avoir
La règle, en général, d'après François (1/1/2027, D-239) : **avoir au client tout de suite, puis correction sur la facture d'apport de la ferme le mois suivant.** Les gestes à l'écran n'ont pas été vus chez nous.

13. **Décider qui prend la perte**, avant de faire l'avoir :
    - colis refusé, ou remise demandée, parce que les règles d'agréage n'ont pas été respectées, photo à l'appui : **la ferme** (règlement intérieur). Lui envoyer le refus avec la photo ;
    - casse en préparation ou en livraison : **l'association** (D-071) ;
    - autre cas, ou doute : qui décide est à confirmer (question 4).
14. **Faire l'avoir au client tout de suite**, sans attendre la quinzaine suivante. Trois façons d'après l'aide ; celle qui sert chez nous est à confirmer (question 1) :
    - une commande à quantités négatives, puis facturée ;
    - une « Nouvelle facture » avec la case « Avoir » ;
    - l'annulation de la facture, qui crée l'avoir et rend les lignes de nouveau modifiables. Une facture ne se supprime vraiment que si c'est la dernière et qu'elle n'a jamais été téléchargée, envoyée ni exportée.
15. **Relire et envoyer l'avoir** : bon client, bon produit, bonne ferme, bonne quantité, numéro de la facture corrigée. L'envoi se fait sans doute comme pour une facture (étape 9) : à vérifier.
16. **Noter la correction à faire pour la ferme**, si la perte est pour elle : ferme, produit, quantité, montant, numéro de l'avoir. La correction se fait le mois suivant : sans note, elle s'oublie. L'endroit où la noter est à confirmer (question 2).
17. **Le mois suivant, corriger la facture d'apport de la ferme** : une ligne en moins, du montant de l'avoir. **La commission suit** (la « prestation » dans Socleo) : elle se calcule sur le montant corrigé. Cela se fait pendant la [facturation mensuelle des prestations](facturation-mensuelle-prestations.md) ; le geste à l'écran est à confirmer (questions 2 et 3). Si la perte est pour l'association, la facture d'apport ne change pas.

Prévu dans le futur logiciel : l'avoir à la ferme et la correction de la commission se feront tout de suite.

### E. Quand un client ne paie pas
18. **Le client paie une partie** : saisir un versement du montant reçu (étape 11). D'après le manuel, la facture passe à l'état « Partiellement réglée ». Relancer pour le reste (étape 12).
19. **Le client ne paie toujours pas après les relances** : ce qui se fait ensuite, et qui le décide, n'est pas établi (question 5).
20. **La somme est perdue** : en général, **la perte est pour l'association, et la ferme touche toute sa part** (François, 1/1/2027, D-238).
    - Ne rien retirer de la facture d'apport de la ferme, ni de sa commission.
    - Ne pas faire d'avoir pour un impayé : un avoir corrige une vente, il ne constate pas une perte.
    - La façon de solder la facture dans Socleo est à confirmer (question 6) ; l'aide parle d'un « versement compensatoire ».

## Erreurs fréquentes
- Facturer avant l'inventaire : lots verrouillés, écarts irréparables.
- Facturer avant d'avoir saisi les quantités et les poids livrés : montants faux, avoir à faire.
- Oublier ou doubler la ligne « Transport », ou l'ajouter à un client qui enlève sur place.
- Laisser des lignes à 0 de manques dans les commandes facturées.
- Cocher « Générer le versement » alors que le client n'a pas payé.
- Saisir à la main un paiement en ligne déjà enregistré : versement en double.
- Dater une facture avant la précédente : refusé par Socleo.
- Faire l'avoir au client et oublier la correction sur la facture d'apport de la ferme le mois suivant : la ferme est alors payée en trop.
- Corriger la facture d'apport sans corriger la commission.
- Retirer un impayé de ce qui est dû à la ferme, ou faire un avoir pour un impayé.
- Regrouper sur une seule ligne le même produit fourni par deux fermes.

## Points ouverts
- Écrans de comptabilité jamais vus chez nous : tous les noms de boutons viennent du manuel et de l'aide.
- Mode de facturation réglé chez nous (facture globale ou par bon de livraison).
- Filtre exact pour afficher les commandes de la quinzaine non facturées.
- Avoirs et impayés : les gestes à l'écran (questions ci-dessous). L'export des commandes de novembre 2026 ne montre aucun avoir à un client : il ne dit pas quelle façon sert.
- Traitement des factures des clients publics par Chorus Pro.
- Facture électronique : l'aide de Socleo la décrit (format Factur-X, plateforme agréée, phase pilote) ; si elle est activée chez nous : non établi.
- Qui valide les factures avant l'envoi.

## Questions courtes à poser à l'occasion
Pour l'employé de la coordination, à poser par François, sans relance écrite.
1. Pour faire un avoir à un client, que faites-vous dans Socleo : une commande en négatif, une « Nouvelle facture » avec la case « Avoir », ou l'annulation de la facture ?
2. Pour la ferme, où notez-vous la correction, et comment la mettez-vous sur sa facture d'apport ? Si la facture du mois n'est pas encore faite, la corrigez-vous tout de suite ?
3. La commission se recalcule-t-elle toute seule après cette correction, ou la corrigez-vous à la main ?
4. Qui décide d'un avoir et de son montant, et qui tranche quand on ne sait pas si c'est à la ferme ou à l'association de payer ?
5. Après la deuxième relance, que faites-vous si le client ne paie pas, et qui décide d'arrêter ?
6. Quand une somme est perdue, comment soldez-vous la facture dans Socleo ?

## Recoupement des sources (20/12/2026, complété le 1/1/2027)
Légende : **Dit** = dit par François ou par l'employé de la coordination ; **Règlement** = règlement intérieur de l'association ; **Déduit** = conséquence tirée par Claude de ce qui est dit ; **Doc** = manuel ou aide de Socleo seulement ; **Vu** = au relevé de la carte de Socleo ; **Non établi** = aucune source. Tout reste « à vérifier » tant que la procédure n'a pas été faite sur le vrai outil.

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
| 7. Deux fermes, deux lignes | François (1/1/2027, D-239) ; vraie facture et export de commandes, hors dépôt (D-225) | Dit ; constaté sur pièces |
| 13. Qui prend la perte | Règlement intérieur (refus par un client) ; François (D-071) | Règlement et Dit ; autres cas non établis |
| 14. Avoir au client tout de suite | François (D-239) ; aide, Comptabilité, pour les trois façons | Dit ; façon utilisée non établie |
| 15. Relire et envoyer l'avoir | Aucune | Déduit |
| 16. Noter la correction | Aucune | Déduit ; usage non établi |
| 17. Facture d'apport corrigée le mois suivant, commission sur le montant corrigé | François (D-239) | Dit, en général ; geste non établi |
| 18. Paiement partiel | Manuel de l'accès comptable (état « Partiellement réglée ») | Doc |
| 19. Après les relances | Aucune | Non établi |
| 20. Perte pour l'association | François (D-238) ; aide (« versement compensatoire ») | Dit, en général ; pas d'avoir : Déduit ; geste non établi |
