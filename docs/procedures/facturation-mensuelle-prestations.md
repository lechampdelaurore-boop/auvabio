# Facturation mensuelle : prestations de service aux producteurs

> **À vérifier sur le vrai site** : reconstituée d'après l'enregistrement d'une démonstration par le fournisseur de Socleo (septembre 2025) sur un site de démonstration, recoupée le 23/11/2026 puis le 2/12/2026 avec l'aide en ligne et les manuels de Socleo.
> **Décisions de François du 2/12/2026 (D-031)** : la TVA de la prestation est bien de **20 %** ; ce mode de facturation est **déjà validé par l'expert-comptable**. Ces deux points ne sont plus ouverts.
> Le 2/12/2026, le vrai site a été ouvert en lecture seule avec un compte à droits limités (menu : Commandes, Stock, Tournées, Produits, Activités, Demandes, Membres ; ni Comptabilité ni Paramétrage ; seule action en lot proposée dans Commandes : « Modifier le suivi logistique »). Les écrans de facturation n'y sont pas accessibles : les chemins de menus ci-dessous viennent de la documentation, **pas d'un essai sur auvabio.fr**. Il faut un compte avec droits de comptabilité pour les relever. Aucune capture dans cette version (les captures, qui montrent des données réelles, resteront sur le PC de François, D-008). Dernière vérification sur le vrai site : aucune.

> **Précision de François du 17/12/2026 (D-139)** : le client reçoit **une seule facture** par quinzaine (ou par mois), avec la **ferme d'origine sur chaque ligne** ; chaque ferme reçoit **une fois par mois sa facture d'apport** (ce qu'elle a vendu par l'association), sur laquelle l'association prélève une **commission**, facturée avec une **TVA à 20 %** (la prestation de cette procédure, D-031) ; le taux de la commission elle-même n'est pas consigné. Le mot « achat-revente » vient de la vidéo de démonstration : c'est le nom d'un réglage de Socleo. **Depuis le 1/1/2027, la forme de la vente est tranchée par François** : l'association vend pour le compte des fermes, elle n'achète pas pour revendre (F20-R09, D-224).

## Objectif
Facturer chaque mois la prestation de service de l'association aux producteurs (en remplacement d'une commission), tout en gardant une facture client unique, en passant par le mode « achat-revente » de Socleo.

## Qui la fait, quand
- Qui : la personne chargée de la facturation. Validation : à confirmer.
- Quand : en fin de mois, après les ventes du mois et l'inventaire du stock.
- Durée annoncée : environ une heure par mois, plus une vingtaine de minutes pour saisir à la main les versements (un versement par producteur).

## Principe
Dans ce mode, l'association « achète » les produits aux producteurs au même prix qu'elle les « vend » aux clients. Elle facture ensuite au producteur une prestation de service à 20 % de TVA, qui vient en déduction de ce qu'elle lui doit. Dans le vocabulaire de l'association : « prestation » quand c'est à 20 %, « commission » quand le taux suit celui du produit.

## Pré-requis
- Un produit « prestation de service » créé dans Socleo, avec la catégorie technique « prestations » (à faire une fois).
- Ventes du mois closes, inventaire fait.

## Avoirs du mois précédent (1/1/2027, D-239)
Quand un avoir fait à un client est à la charge d'une ferme, sa facture d'apport du mois suivant porte une ligne en moins, et la commission se calcule sur le montant corrigé (François). Avant l'étape 1, reprendre la liste des corrections notées : [facturation des clients](facturation-des-clients.md), partie D. Le geste à l'écran est **à vérifier**. Un client qui ne paie pas ne change rien ici : en général, la perte est pour l'association (D-238).

## Étapes
Légende des sources : **[manuel]** = manuel Socleo (guide « vente aux professionnels » ou accès comptable), nom de bouton relevé tel quel ; **[aide]** = aide en ligne ; **[vidéo]** = démonstration du fournisseur seule, nom exact à relever sur le vrai site.

1. **Ajouter les prestations.** Commandes (liste des ventes du mois, filtrer par dates) : cocher les lignes concernées, puis dans la liste « Sélectionnez une action » chercher l'action d'ajout de produit ou de prestation sur des commandes **[aide]** (intitulé exact **à relever** : non cité par les manuels). Dans la fenêtre : fournisseur concerné, date (le dernier jour du mois), produit « prestation » (catégorie technique « Prestation »). Montant : au prix du produit ou en pourcentage des commandes client ou fournisseur **[aide]** ; la prestation s'affiche en pied de facture. Ignorer ce qui concerne le compte de régulation de l'association **[vidéo]**.
2. **Générer les factures producteurs de prestation** : la facturation classique produit les factures de prestation envers les producteurs **[vidéo]**. Le geste de la facturation classique, lui, est décrit par le manuel : Commandes › cocher › « Sélectionnez une action » › **Générer les factures clients** › fenêtre **Clôturer les commandes** (mode de facturation, intitulé, date de l'opération, date d'échéance) › **Clôturer** **[manuel]**. Les commandes facturées ne sont plus modifiables : ajuster d'abord les quantités réellement livrées. Ne pas cocher « Générer le versement » si le payeur n'a pas encore réglé. Si les factures de prestation sortent par ce même geste ou par un autre, **à relever** sur le vrai site.
3. **Générer les factures fournisseurs** du mois **sans commission** (le prix fournisseur n'est pas utilisé, on s'appuie sur le prix de vente) **[vidéo, aide]**. Chemin et nom du bouton **à relever** sur le vrai site ; d'après l'aide, la facturation fournisseur propose « une facture globale ou une facture par client » et trois modes de saisie.
4. **Vérifier côté comptabilité** : Comptabilité, onglets **Factures** et **Versements** (mois en cours par défaut ; le sélecteur de dates correspond à la date de facturation) **[manuel]** ; contrôler les factures fournisseurs (montant sans commission) et les factures clients avec leurs versements. Pour retrouver une facture fournisseur, l'onglet « Fournisseurs » n'est visible que si la facturation fournisseur est active **[manuel]**.
5. **Saisir les versements côté fournisseur** (étape manuelle fastidieuse) : pour chaque producteur, saisir en versement le montant de la prestation, afin que sa facture fournisseur soit réglée partiellement. Marquer ces prestations réglées « avec un autre mode ». Gestes : icône en bout de ligne de la facture, ou cocher plusieurs factures › **Saisir un versement** › fenêtre **Détails des versements** (date du versement, intitulé de l'opération, mode de versement : choisir « Autre mode de versement ») **[manuel, aide]**. Bouton **Nouveau versement** en haut de l'onglet pour un versement manuel **[manuel]**. Le pointage entre facture client et facture fournisseur est décrit dans l'aide (**à relever** sur le vrai site).
6. **Générer le règlement par virement** : sélectionner les factures fournisseurs, demander la génération du règlement ; filtrer sur le virement pour retrouver ce qui reste à payer ; produire le fichier de virement SEPA (format ISO 20022) **[vidéo, aide]**. Intitulé exact de l'action **à relever**. Seul le montant restant dû (après déduction de la prestation) doit sortir : à contrôler avant d'envoyer le fichier à la banque.

**Boutons à ne pas toucher pour une simple consultation** : Clôturer, Saisir un versement, Nouveau versement, Nouvelle facture, Pointage automatique, Archiver (irréversible). Tous écrivent dans Socleo.

## Erreurs fréquentes
- Générer les factures fournisseurs avec la commission.
- Oublier de saisir un versement : le producteur est alors payé en trop.
- Oublier la correction d'un avoir du mois précédent : même effet.
- Mauvaise date (le dernier jour du mois, pas le premier du suivant). Une facture ne peut pas être datée avant la facture précédente (aide Socleo).

## Points ouverts
- ~~Valider avec le bureau et l'expert-comptable que ce mode de facturation est conforme~~ : **levé le 2/12/2026**, déjà validé par l'expert-comptable (François, D-031). Date et forme de la validation à consigner si l'expert-comptable la confirme par écrit.
- ~~Confirmer le taux de TVA de la prestation~~ : **levé le 2/12/2026**, 20 % (François, D-031).
- Relever sur le vrai site les chemins et noms exacts des boutons marqués « à relever » (étapes 1, 3, 5, 6), avec captures gardées hors dépôt. Le 2/12, le compte utilisé n'avait pas accès à Comptabilité ; à refaire en lecture seule avec un compte disposant de ces droits, François connecté.
- Les « factures d'apport » ne sont **pas** l'étape 3 (factures fournisseurs) de cette procédure, d'après François (2/12). Leur sens exact reste à préciser par François ; à ajouter alors à la procédure si elles en font partie. **Constat du 1/1/2027 (D-225)** : la facture d'apport reçue par une ferme s'intitule « Facture fournisseur », avec les apports du mois au prix de vente et sans commission. C'est donc bien le document de l'étape 3 ; ses écrans restent à relever.
- Facturation électronique : d'après l'aide de Socleo, la réception est obligatoire depuis le 01/09/2026 et l'émission le 01/09/2027 pour les PME et micro-entreprises (à confirmer pour l'association avec l'expert-comptable) ; Socleo la propose avec la plateforme agréée SUPER PDP, pour les ventes aux professionnels.
- **Attention (aide Socleo)** : la facturation « pour le compte des producteurs » est un choix de départ ; elle est incompatible avec Chorus Pro et avec les exports comptables. Avant de changer de mode, demander au support de Socleo ce que le changement implique pour les factures déjà émises et l'export comptable.
- Le mode « achat-revente » décrit dans l'aide concerne la gestion du stock (facture fournisseur à la réception) : son effet sur la facturation est à faire confirmer par le support.

## Recoupement avec la documentation (23/11/2026, complété le 2/12/2026)
Légende : **Confirmé** = la documentation décrit la même chose ; **À corriger** = elle dit autre chose ; **Non établi** = aucune source. Une étape recoupée avec la documentation reste « à vérifier » tant qu'elle n'a pas été essayée sur le vrai outil.

| Étape | Source | Verdict |
|---|---|---|
| Produit « prestation », catégorie technique | Aide Socleo, Livraisons et Commandes : produit de catégorie technique « Prestation », montant positif ou négatif | Confirmé |
| 1. Ajouter une prestation sur des commandes | Aide Socleo, Commandes : ajout de produit ou de prestation ; montant au prix du produit ou en pourcentage des commandes client ou fournisseur ; affichée en pied de facture | Confirmé |
| Prestation à 20 % de TVA, justificatif | Aide Socleo, Comptabilité : facturation pour compte = justificatif avec prestation à 20 % | Confirmé (principe) |
| 2-3. Factures fournisseurs sans commission | Aide Socleo, Comptabilité : en propre = facture avec commission ; pour compte = justificatif avec prestation | Cohérent |
| 5. Versements « avec un autre mode » | Aide Socleo : versement « Autre mode de versement » déduit du virement à la ferme (cas de l'adhésion), pointage facture client / facture fournisseur | Confirmé (même mécanisme) |
| 6. Règlement par virement, fichier SEPA | Aide Socleo, Comptabilité : virements SEPA fournisseurs, fichier ISO 20022 | Confirmé |
| Date de la facture | Aide Socleo : la facture suivante ne peut pas être antérieure à la précédente | Confirmé |
| Conformité du mode et TVA à 20 % | Déclaration de François, 2/12/2026 (validation de l'expert-comptable) | Levé (D-031) |
| Boutons Générer les factures clients, Clôturer, Saisir un versement, Détails des versements | Guide Socleo « vente aux professionnels » §6.3 et §6.5 ; manuel accès comptable | Confirmé (noms relevés tels quels) |
| Durée (environ une heure par mois) | Annonce du vendeur dans la vidéo | Non établi |
