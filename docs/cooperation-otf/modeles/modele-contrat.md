# Modèle : contrat d'échange AUVABIO – OTF

Statut : **modèle** ; à copier sous le nom `contrat-echange.md` quand l'étape 3 démarre. Version : v0.0 (vide).
Marques : **[décidé]** confirmé par écrit (référence obligatoire) · **[à faire]** décidé, pas encore réalisé · **[à trancher]** ouvert (avec la question qui le porte).

## 1. Objet et périmètre
Ce que ce contrat couvre et ne couvre pas. Rappel : OTF garde sa plateforme ; le module garde ses données propres (E2.3).

## 2. Glossaire commun
Un mot = un sens (ferme, structure, produit, offre, disponibilité, vente…). Conventions : unités, fuseau horaire, valeur « inconnue » jamais remplacée par zéro.

## 3. Accès et sécurité
Identifiant d'application, un jeton par structure, expiration, droits par domaine (paramètres, production, vente, gestion), lecture ou écriture. Aucun secret ici.

## 4. Accord de rôles
Qui fait quoi. Ce qui reste à chacun. Qui répond en cas de panne.

## 5. Échanges, un tableau
| Objet | Sens | Fréquence | Droit requis | Clé unique | Appels estimés par jour | Marque | Référence de l'écrit d'OTF |
|---|---|---|---|---|---|---|---|

## 6. Quotas et budget
Par seconde, par minute, par jour ; part réservée à chaque échange ; seuil d'arrêt et d'alerte.

## 7. Erreurs et reprise
Nouvel essai, attente croissante, arrêt propre, bascule en fichier d'import contrôlé par un humain.

## 8. Cas d'essai
Chaque cas : numéro, scénario fictif, résultat attendu chiffré, tolérance, état « exécuté » ou « écrit à la main », date.

## 9. Changements d'API et préavis
Comment on est prévenu, comment on détecte un écart, qui décide de s'adapter.

## 10. Sortie
Export complet, copie locale, délai de retour à une exploitation sans OTF.

## 11. Journal des versions
| Version | Date | Changement | Décision (CO-xx) | PR |
|---|---|---|---|---|
