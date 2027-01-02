# F23 — Reprise des données de Zandoly et de Socleo

Pour Zandoly et Le Cageot (premier chantier, D-033), le plan détaillé est dans [plan-reprise-zandoly.md](plan-reprise-zandoly.md) (D-044). Pour Socleo, il est dans [plan-reprise-socleo.md](plan-reprise-socleo.md) (D-250).

Statut : **brouillon à valider**. Cette fiche tient lieu de section 6 de la fiche principale. Elle applique la décision D-005 (extraire toutes les données avant la bascule, en lecture seule, hors dépôt) et prépare la ROADMAP étape 10 bis. Marques de source : [README](README.md) § 1.2.

## 1. Objectif
Ne **rien perdre** en quittant Zandoly et Socleo : extraire toutes les données, les garder en archive, reprendre dans le module et dans OTF ce qui sert encore, vérifier par des totaux que rien ne manque, puis basculer à une date choisie, avec une période de travail en parallèle.

## 2. Utilisateurs
Administration technique et coordination (font) ; bureau (valide la date de bascule et l'arrêt des abonnements) ; expert-comptable (valide les archives comptables).

## 3. Ce que l'on sait des sources
- **Socleo** [D] : archives comptables (Comptabilité › Archives : ZIP de PDF et CSV : bons de commande, bons de livraison, factures clients et fournisseurs, commandes, commandes invalides, versements, inventaire au jour de clôture, soldes) ; l'archivage est **irréversible** et fige la période ; à exporter à part : membres, produits (tous), offres et remises, modes et lieux de livraison (premiers exports par la coordination : docs/fiches/export-socleo.html, D-205) ; une facture exportée ou téléchargée ne se modifie plus ; le contenu du site n'est pas extractible ; données gardées 10 ans chez Socleo ; API « Circuit ouvert » gratuite sur demande, en maintenance seulement (lecture des produits, commandes, lignes, livraisons, inventaires, clients).
- **Zandoly** [C] : application de la famille ERPNext / Frappe ; listes exportables depuis le navigateur (la liste des produits et conditionnements a déjà été exportée, fichier privé) ; aucune API documentée pour les abonnés, mais les données se lisent depuis le navigateur une fois connecté (méthode de l'extraction du 3/12/2026) ; à extraire : produits, produits planifiables, familles, planifications, offres et leurs lignes, stocks longue conservation, comptes (sans les adresses dans le dépôt). **Fait** : extraction du 3/12/2026 (compte de ferme, puis compte coordinateur), puis **copie complète de la base** fournie par l'éditeur, reçue et vérifiée le 6/12/2026 (D-075) ; l'usage de cette copie est décrit au § 2.1 du [plan de reprise](plan-reprise-zandoly.md).
- Comptes utilisés lors des relevés : non administrateurs ; une extraction complète demandera sans doute un compte administrateur (décision de François).

## 4. Règles métier
| N° | Règle | Source |
|---|---|---|
| F23-R01 | Extraction en **lecture seule** ; la personne se connecte elle-même ; fichiers rangés **hors dépôt** (espace privé de l'association) avec date et liste de contrôle | D-005 ; règle 5 du projet |
| F23-R02 | Liste exhaustive des objets à extraire, outil par outil, avec pour chacun : comment (export, archive, API), qui, quand, contrôle (nombre de lignes, totaux) | D-005 ; [S] |
| F23-R03 | **Archive figée** de tout l'historique, consultable en lecture (PDF et CSV), même pour ce qui n'est pas repris | [S] |
| F23-R04 | Reprise dans le module : fermes, produits planifiables, produits et conditionnements avec **table de correspondance** des références (F01-R06), débouchés, tournées types, clients (pour la correspondance avec OTF), planification de la campagne en cours, stock et lots présents au jour de la bascule (par un inventaire complet ce jour-là), soldes de caisses consignées, règles de prix | [S] |
| F23-R05 | Reprise dans OTF (par ses imports CSV, contrôlés par un humain) : clients, produits vendus, prix ; jamais par une réimportation qui écraserait des valeurs | [D] ; F21 |
| F23-R06 | L'historique des ventes n'est repris que sous forme de totaux (par ferme, produit, mois) pour les comparaisons et la répartition au prorata ; le détail reste dans l'archive | [S] |
| F23-R07 | **Répétition générale** : reprise complète dans un environnement de test, comparaison des totaux (nombre de fermes, de produits, de planifications ; stock par produit ; soldes de caisses) avec les sources ; écart nul exigé ou expliqué | [S] |
| F23-R08 | **Date de bascule** choisie par le bureau, hors pleine saison si possible, un jour sans tournée ; inventaire complet le jour même ; archivage comptable de Socleo fait **après** la dernière facture et **avant** l'arrêt de l'abonnement | [S] ; [D] archivage irréversible |
| F23-R09 | **Travail en parallèle** pendant 2 à 4 semaines (à décider) : les deux systèmes tournent, la coordination compare chaque jour mercuriale, répartition et relevés ; retour en arrière possible pendant cette période | [S] |
| F23-R10 | Les abonnements de Zandoly et de Socleo ne sont arrêtés qu'après la fin du travail en parallèle, la vérification des archives par l'expert-comptable et l'accord écrit du bureau | [S] ; règle 12 du projet |
| F23-R11 | Aucune donnée réelle dans le dépôt : les scripts de reprise (plus tard, étape 11) ne contiennent ni nom ni chiffre ; ils s'essaient sur des données fictives | règle 5 du projet |

## 5. Données
Toutes. Fichiers d'extraction et archives hors dépôt.

API : toutes les actions de cette fiche existent aussi dans l'API et dans le connecteur pour assistant IA, chacune avec son niveau d'autorisation ([F25](F25-api-et-assistant-ia.md), D-017).

## 6. Écrans
1. **Reprise** (administration) : liste de contrôle des extractions, état, totaux attendus et obtenus.
2. **Comparaison** pendant le travail en parallèle : écarts du jour entre l'ancien système et le module.

## 7. Cas d'erreur et garde-fous
- Écart de totaux à la répétition générale : la bascule est bloquée tant que l'écart n'est pas expliqué.
- Archive comptable de Socleo faite trop tôt : interdit par la liste de contrôle (dernière facture d'abord).
- Fichier d'extraction déposé par erreur dans le dépôt : vérification automatique avant chaque PR (recherche de noms, d'adresses, de prix).

## 8. Critères de recette (données fictives)
- F23-T01 : jeu fictif de 30 fermes, 900 produits, 2 000 planifications : après reprise de test, les trois nombres sont identiques.
- F23-T02 : deux produits Socleo différents pointant vers le même produit Zandoly : signalés à la correspondance, pas fusionnés d'office.
- F23-T03 : stock repris au jour de bascule = inventaire complet du jour, lot par lot.
- F23-T04 : la liste de contrôle refuse de marquer « archivage Socleo fait » avant « dernière facture faite ».

## 9. Questions ouvertes
Q-005 (variantes et correspondances), Q-039 (date de bascule et durée du travail en parallèle). Le compte administrateur pour l'extraction de Zandoly n'est plus une question : extraction faite avec le compte coordinateur le 3/12/2026, puis copie complète de la base reçue le 6/12/2026 (D-075).

## 10. Ce qui est mieux qu'aujourd'hui
Une sortie ordonnée et vérifiée, au lieu de la perte d'informations vécue lors de la passation.
