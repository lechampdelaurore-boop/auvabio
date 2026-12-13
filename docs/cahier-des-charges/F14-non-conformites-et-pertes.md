# F14 — Non-conformités, pertes et réclamations

Statut : **brouillon à valider**. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Enregistrer tout problème de qualité ou de quantité (à la réception, en stock, à la préparation, à la livraison, ou signalé par un client), décider qui le prend en charge selon des règles écrites, et en tirer le coût exact pour chaque ferme et pour l'association.

## 2. Utilisateurs
Préparation et livraison, chauffeur-livreur et livreur extérieur (signalent un colis non conforme depuis leur téléphone, en requête), coordination, commercial (signalent) ; coordination et bureau (décident) ; fermes (voient et contestent les leurs) ; comptabilité (lit).

## 3. Ce qui se fait aujourd'hui
- Socleo : module « Demandes » présent dans le menu mais vide sur la période (types réception, préparation, inventaire, livraison, demande client, demande fournisseur ; motifs, gravité, préjudice, commentaires, clôture) ; « Saisir une perte » vers un compte technique des pertes, au tarif fournisseur, non facturable ; réserves à la livraison [C] [D].
- Pratique : écart non expliqué passé au « compte de régulation » ; produit non conforme sorti du stock ; si apporté sans commande, à la charge de la ferme [C] procédure d'inventaire.
- Règle du stock de courte durée : abîmé avant 15 jours, à la charge de la ferme (7 jours pour récupérer) ; après 15 jours, à la charge de l'association [C] pense-bête.
- Ferme : photos sur le groupe de messagerie ou appel en cas de doute ; signaler tout problème à l'équipe [C] pense-bête.
- Un colis non conforme repéré par un livreur est signalé à la coordination, qui le saisit ensuite elle-même ; demain, le livreur le saisit directement au bon endroit et la coordination n'a plus qu'à vérifier et valider [C] d'après François (29/11/2026), pratique exacte à confirmer (Q-049).

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F14-R01 | Une non-conformité a : un **moment** (réception, stock, préparation, livraison, après livraison), un **type** (qualité, quantité, étiquetage, DLC, température, casse, erreur de produit), une gravité, le produit et le lot, la ferme, le client s'il y a lieu, des photos, une décision, un coût et **qui le porte** | [D] Demandes de Socleo ; [S] |
| F14-R02 | Décisions possibles : accepté en l'état ; accepté avec réduction de prix (ferme prévenue) ; refusé et retourné à la ferme ; détruit (perte) ; avoir au client (fait dans OTF) | [S] ; Q-011 |
| F14-R03 | **Qui porte le coût**, règles de départ (la part « courte durée » est confirmée par D-081, proposée par le logiciel puis confirmée par la coordination ; D-071 pour la casse et les écarts) : défaut à la réception → la ferme ; produit apporté sans commande et non conforme → la ferme ; abîmé en courte durée avant 15 jours → la ferme, à récupérer sous 7 jours (sinon détruit) ; après 15 jours → l'association ; casse en préparation ou en livraison → l'association ; écart d'inventaire non expliqué à la date de facturation → l'association | [C] pense-bête, procédure d'inventaire ; Q-011 |
| F14-R04 | Une perte crée un **mouvement de stock** « perte » valorisé au prix ferme, et, si elle est à la charge d'une ferme, une **retenue** ou une non-rémunération dans son relevé (F20) | [D] perte au tarif fournisseur ; [S] |
| F14-R05 | La ferme est **prévenue** de toute non-conformité qui la touche, avec photos, et peut répondre ou contester sous 48 h ; le bureau tranche les contestations | [S] |
| F14-R06 | Réclamation d'un client après livraison : saisie par le commercial ou la coordination ; si un avoir est décidé, il est préparé pour OTF (le module ne fait pas la facture) | [S] ; F21 |
| F14-R07 | Réserves à la livraison (F17) : créent automatiquement une non-conformité « livraison » | [D] réserves de Socleo ; [S] |
| F14-R08 | Rapport mensuel des non-conformités par ferme, par produit et par cause, pour le bureau et la production (amélioration, fiches d'agréage) | [S] |
| F14-R09 | **Réclamation du client avec photo** (ambition AMB-13) : le client signale un colis abîmé depuis son espace ou le portail (F07-R15), avec photo ; une non-conformité « réclamation client » est créée, la ferme concernée est prévenue (F14-R05), et l'**avoir est préparé** automatiquement selon la règle du bureau, pour OTF ; il n'est émis qu'après confirmation humaine (P13, F25-R13) | D-019 ; Q-011 |
| F14-R10 | **Suivi de la qualité** par ferme et par produit : taux de non-conformités et de réclamations sur 4 semaines et sur la campagne, causes principales ; visible du bureau et de la production, et de chaque ferme pour ses propres chiffres | D-019 ; F14-R08 |
| F14-R11 | **Signalement d'un colis non conforme par un livreur, en requête** : le chauffeur-livreur (ou un autre livreur, sur sa seule tournée, ou la préparation) signale le colis sur son téléphone ; en lisant le code-barres du colis ou du lot, le signalement se range **tout seul au bon endroit** : lot, produit, ferme, réception ou livraison, client et commande concernés. Il ajoute la quantité, le motif (types de F14-R01), une ou plusieurs photos et un commentaire, puis l'**envoie en contrôle** à la coordination (circuit des requêtes, cadre commun § 12) | François (29/11/2026) ; D-021 |
| F14-R12 | **En attente de contrôle** : les colis signalés sont mis à part et **bloqués à titre provisoire** pour la vente (précaution alimentaire) ; rien d'autre ne change (ni stock officiel, ni relevé, ni message) tant que la coordination n'a pas validé ; règle de blocage à confirmer | [S] ; Q-049 |
| F14-R13 | **Contrôle par la coordination** : elle voit le signalement, les photos et le lot, corrige si besoin, puis **valide** (la non-conformité devient officielle) ou **renvoie** avec un commentaire, ou **lève** le blocage si le colis est conforme. Personne ne valide son propre signalement (CTRL-06) | D-021 ; cadre commun § 12 |
| F14-R14 | **Suites préparées à la validation**, selon les règles du bureau (F14-R02, F14-R03) : la ferme est prévenue avec les photos (F14-R05) ; le stock est mis à jour (perte, retour à la ferme, déclassement) ; une réduction de prix ou un **avoir** au client est préparé pour OTF s'il est touché (F14-R09) ; une retenue est préparée au relevé de la ferme si elle porte le coût (F20). Chaque suite est proposée, puis confirmée par la personne qui en a le droit ; rien ne part vers une ferme, un client ou OTF sans cette confirmation | D-021 ; D-019 (AMB-13) ; Q-011, Q-049 |
| F14-R15 | Moments où un livreur peut signaler : à la collecte chez une ferme (F11-R14), à la réception (F11), au chargement (F16-R03), pendant la tournée ou à la livraison, quand le client émet une réserve (F17-R03) | D-021 ; Q-049 |
| F14-R16 | **Colis manquant à la livraison : suite en un geste** (T-16, proposition de l'employé de la coordination, **validée** par François le 13/12/2026, D-112) : sur une réserve « produit manquant » (F17-R16), la suite proposée est de **facturer le client en moins** (correction du bon de livraison et de la facture dans l'outil de vente, préparée pour OTF, émise seulement après confirmation humaine, D-093) **sans mouvement de stock** ; **sauf** quand le colis manquant est un produit du stock **oublié à la préparation** : la suite proposée ajoute alors **sa remise en stock** (annulation de la sortie du lot). La coordination choisit le cas, puis valide d'un geste (F14-R14) | [C] employé de la coordination (13/12/2026) ; F14-R14 ; D-093 |

## 5. Données
Crée : *Non-conformité*, *Mouvement de stock* (perte, retour). Lit : *Lot*, *Réception*, *Livraison*, *Client*, *Ferme*.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Signaler un problème** (téléphone) : depuis une réception, un lot, une livraison, ou à part ; lecture du code-barres qui remplit lot, ferme, client et commande ; trois questions, une photo ; « Envoyer en contrôle ».
5. **Signalements à contrôler** (coordination) : photos, lot, ferme, client ; « Valider », « Renvoyer avec un commentaire », « Lever le blocage » ; puis les suites proposées, à confirmer une par une.
2. **Non-conformités ouvertes** : liste, gravité, âge, décision à prendre.
3. **Fiche** : historique, réponse de la ferme, décision, coût.
4. Côté ferme : « Mes non-conformités », bouton « Répondre ».

## 7. Cas d'erreur et garde-fous
- Perte sans motif : refusée.
- Coût imputé à une ferme sans qu'elle ait été prévenue : refusé.
- Lot récupérable par la ferme non repris à J+7 : alerte et proposition de destruction.

## 8. Critères de recette (données fictives)
- F14-T01 : à la réception, 2 colis de P de la ferme A sont abîmés : non-conformité « réception », photo, coût à la charge de la ferme A, la ferme A prévenue.
- F14-T02 : lot de courte durée de la ferme B abîmé au 10e jour : à la charge de B, 7 jours pour récupérer ; non repris au 17e jour : proposition de destruction.
- F14-T03 : même cas au 16e jour : à la charge de l'association.
- F14-T04 : réserve « 1 colis écrasé » à la livraison du client C : non-conformité « livraison » créée, coût à l'association, avoir préparé pour OTF.
- F14-T05 : la ferme A conteste sous 48 h : la décision passe au bureau.
- F14-T06 : le client fictif C envoie une photo d'un colis abîmé de P : non-conformité créée, ferme A prévenue, avoir préparé pour 1 colis, rien n'est émis dans OTF avant confirmation ; le taux de réclamations de A sur P augmente.
- F14-T07 : pendant la collecte, le chauffeur-livreur lit le code-barres d'un colis de P de la ferme A et le signale « écrasé », avec photo : le signalement est rattaché au lot, à la ferme A et à la réception du jour ; le colis est bloqué à la vente ; la coordination est prévenue ; ni le stock officiel ni le relevé de A ne changent.
- F14-T08 : la coordination valide : la non-conformité devient officielle, la ferme A est prévenue avec la photo, la perte d'un colis et la retenue au relevé de A sont préparées, puis appliquées après confirmation.
- F14-T09 : la coordination juge le colis conforme et lève le blocage : le colis redevient vendable, rien n'est imputé à la ferme.
- F14-T10 : un livreur extérieur tente de signaler un colis d'une autre tournée que la sienne : refus.

## 9. Questions ouvertes
Q-011 (règles de prise en charge), Q-013 (agréage), Q-049 (signalement par les livreurs, blocage, suites).

## 10. Ce qui est mieux qu'aujourd'hui
Les problèmes sont tracés avec photos et décisions, les règles de prise en charge sont écrites et appliquées toutes seules, et le relevé de chaque ferme est juste.
