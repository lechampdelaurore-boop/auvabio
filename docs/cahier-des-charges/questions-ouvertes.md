# Questions ouvertes du cahier des charges

Statut : **liste vivante**, créée le 28/11/2026. Aucune réponse n'est inventée : tant qu'une question n'a pas de réponse, les règles qui en dépendent restent « à confirmer » et le module suit la **recommandation provisoire**, qui n'est qu'une hypothèse de travail.

Destinataires : **R** = Romain (pratique au quotidien), **B** = bureau ou conseil d'administration (règles, budget), **EC** = expert-comptable, **O** = développeur d'OTF, **S** = support de Socleo, **F** = François.

Règles de la liste :
- les réponses s'inscrivent dans la colonne « Réponse », avec la date et la personne (fonction, pas de nom dans le dépôt) ;
- une réponse qui contient une donnée réelle (prix, volume, nom de client) se note **hors dépôt**, dans l'espace privé, et ici seulement « répondu, voir note privée du … » ;
- une réponse qui tranche une règle est consignée dans DECISIONS.md ;
- les questions à François lui sont posées une à une, seulement si elles sont métier, budget ou contact extérieur (règle 4 des instructions du projet).

## 1. Calendrier et organisation de la semaine
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-001 | Le calendrier du pense-bête de février 2025 (trois tournées, heures limites des offres, heures des bons de commande, livraisons des fermes) est-il celui de 2026 ? Qu'est-ce qui a changé ? Que fait-on les jours fériés ? | R, B | F03, F10, cadre § 3 | garder le pense-bête tel quel ; jour férié : avancer d'un jour | |
| Q-002 | Quels jours et à quelles heures livre-t-on les clients de chaque tournée ? | R | F03, F15 | tournée Puy-de-Dôme 1 le mardi, Allier le jeudi, Puy-de-Dôme 2 le vendredi (d'après les noms des plans de tournée de Socleo) : **hypothèse à vérifier** | |
| Q-019 | Heure de fermeture des commandes des clients (17 h la veille ?) ; délai de commande par débouché (2 jours vus sur les produits) ; que fait-on d'une commande arrivée trop tard ? | R | F03, F07 | 17 h la veille pour tous ; au-delà, la coordination accepte avec motif | |

## 2. Fermes, offres, planification
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-003 | Qui valide les offres et quand ? Qui peut corriger un prix ? La planification a-t-elle une date de clôture ? | R, B | F04, F05 | la coordination valide ; la production arbitre la planification ; clôture au 30 avril pour la campagne suivante | |
| Q-004 | Comment se fixent les prix : la ferme propose-t-elle son prix, ou l'association fixe-t-elle un prix par produit et par débouché ? Quel prix publie-t-on quand plusieurs fermes proposent des prix différents ? Quelles règles de marge par débouché ? | B | F05, F06, F19 | prix proposé par la ferme, corrigeable ; prix client unique = règle du débouché appliquée au prix le plus élevé retenu | |
| Q-006 | La règle de répartition au prorata de la planification est-elle écrite quelque part et validée par le bureau ? Faut-il déduire ce que la ferme a déjà reçu dans la semaine ? Quelle place pour une ferme qui offre sans avoir planifié ? Quels écarts sont permis, et qui les décide ? | B, R | F04, F09 | règle de F09 § 4.2 ; ferme sans planification servie en dernier ; écarts permis avec motif, listés chaque mois | |
| Q-021 | Le service « disponibilités par fournisseur » de Socleo est-il activé chez nous ? Pourquoi deux outils (Zandoly et Socleo) aujourd'hui ? | B, R | F05, F06 | sans effet sur le module (qui fait les deux) ; utile pour la transition | |
| Q-022 | D'où viennent les « ventes » du rapport répartition de Zandoly, et qui les met à jour ? | R | F04, F23 | saisie manuelle ponctuelle ; le module les calcule tout seul | |
| Q-027 | Comment les fermes reçoivent-elles aujourd'hui leurs bons de commande et les rappels (courriel, SMS, messagerie de groupe) ? Lisent-elles leurs bons dans Socleo ? | R | F03, F10, F24 | courriel + message court renvoyant à l'espace adhérent | |
| Q-034 | Qu'est-ce qu'une ferme a le droit de voir des autres : la mercuriale complète, les prix des autres, la planification totale par produit, des totaux anonymes ? | B | F02, F06, F19, F22 | totaux anonymes seulement ; ni nom ni prix des autres fermes | |
| Q-037 | Que recouvre le débouché « maraîchers » (ventes entre fermes adhérentes ?) ; une offre doit-elle être faite par débouché ou une fois pour tous ? | B, R | F01, F05 | une offre par débouché, comme dans Zandoly | |

## 3. Produits, stock, qualité
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-005 | Que signifient les variantes de produit (RHD, TRANSFO, HL, PALOX, « avec étiquette EAN », « Conversion », botte, calibre) ? Existe-t-il une table de correspondance entre références Zandoly et Socleo ? | R | F01, F23 | RHD = restauration hors domicile, TRANSFO = transformation, HL = Haute-Loire (désactivé), Conversion = produit en conversion bio : **hypothèses** | |
| Q-008 | À quoi servent exactement les comptes techniques de Socleo (« compte régulation », comptes de stock et de sortie de stock) ? | R | F09, F12, F13 | régulation = lignes en attente et écarts ; remplacés par des états et des types de mouvement | |
| Q-011 | La règle du stock de courte durée (abîmé avant 15 jours : à la charge de la ferme, 7 jours pour récupérer ; après 15 jours : à la charge de l'association) est-elle toujours en vigueur ? Qui porte un écart d'inventaire non expliqué après la facturation ? Qui porte la casse en préparation ou en livraison ? | B | F06, F12, F13, F14 | règle du pense-bête ; écarts et casse à la charge de l'association | |
| Q-012 | Inventaire : toujours le mardi, avec l'alternance chambre froide / chambre chaude et entrepôt ? Convention des numéros de lot (lettre du mois + jour) ? Faut-il bloquer la facturation tant que l'inventaire n'est pas validé ? | R, B | F11, F13 | oui aux trois | |
| Q-013 | Comment se fait l'agréage à la réception ? Que contiennent les fiches d'agréage (critères, pas de données réelles dans le dépôt) ? | R | F11, F14 | liste de contrôle par produit planifiable tirée des fiches | |
| Q-023 | Stock de longue conservation : où est-il (chez les fermes, à l'entrepôt), qui le tient, comment est-il vendu et payé ? | R, B | F06, F12 | déclaré par la ferme en début de campagne, puisé par la mercuriale | |
| Q-035 | La plateforme secondaire de l'Allier tient-elle du stock, ou seulement du transit le jour de la tournée ? | R | F01, F11, F12 | transit seulement | |
| Q-036 | Produits transformés en stock à l'entrepôt : achetés à qui, revendus comment, en achat-revente ? | R, B | F12 | achat-revente | |

## 4. Clients, commandes, tournées
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-007 | Quels clients sont prioritaires en cas de manque (conventionnés, appels d'offres) et selon quelle règle ? Quel seuil pour refuser entièrement une ligne plutôt que livrer une petite part ? Que faire en cas de rupture à la commande (bloquer, accepter et prévenir) ? | B | F07, F09 | priorité aux conventionnés et appels d'offres ; seuil d'un quart ; accepter et prévenir | |
| Q-014 | Caisses consignées : que veulent dire GH, GB, PH, PB ? Quelle valeur de consigne ? Facture-t-on les caisses non rendues ? Suit-on les caisses prêtées aux fermes ? | R, B | F01, F18 | suivi par client et par ferme ; pas de facturation sans décision du bureau | |
| Q-015 | Qui construit les tournées, quand, avec quel outil ? Combien de véhicules, de quelle capacité ? Qui conduit ? Recours à des prestataires ? | R | F02, F15 | une tournée type par plan de Socleo ; capacité à saisir par véhicule | |
| Q-016 | Collecte : quels points de rendez-vous, qui ramasse chez qui, à quelle heure ? | R | F01, F11, F15 | points de rendez-vous comme arrêts de tournée | |
| Q-017 | Les écrans « Chargement » et « Livraisons » de Socleo (signature, justificatif) sont-ils utilisés aujourd'hui ? | R | F16, F17 | non utilisés (écrans vides au relevé) | |
| Q-018 | Où et comment commandent les clients aujourd'hui (boutique en ligne, courriel, téléphone, appels d'offres) ? Dans quelles proportions (ordre de grandeur, noté hors dépôt) ? | R, B | F06, F07 | boutique en ligne en majorité ; saisie par la coordination pour le reste | |
| Q-020 | Quels clients ont une commande type ou récurrente ? Accepteraient-ils une confirmation automatique ? | R | F08 | brouillons à confirmer | |
| Q-024 | « Bons plans » et remises : qui décide, sur quelle règle, comment sont-ils répartis entre fermes, et qui en supporte le coût (ferme ou association) ? | B | F06, F09, F19 | supporté par la ferme qui a le surplus | |
| Q-025 | La ligne « transport » ajoutée à chaque livraison : montant, règle, franco par client ? | R, B | F07, F19 | règle par groupe de clients | |
| Q-028 | Qui prévient les clients en cas de manque ? Qui décide, la veille, de l'aide extérieure pour une tournée trop chargée ? | B | F10, F15 | la coordination prévient, le commercial pour les appels d'offres ; le bureau désigne qui décide de l'aide | |
| Q-033 | Quels documents sont indispensables : bon de livraison, bon de préparation, feuille de route, synthèse transporteur, étiquettes de colis ou de répartition ? | R | F10, F15, F16 | les cinq, dans le plan papier | |
| Q-038 | Quels appareils au bâtiment et dans les camions (ordinateur, tablette, téléphone) ? Réseau dans les chambres froides ? Combien d'utilisateurs en même temps ? | R | F11, F16, F17, F24 | un téléphone par personne de la plateforme, une tablette au bâtiment ; mode hors ligne obligatoire | |

## 5. Facturation, paiements, comptabilité
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-009 | Mode de facturation entre l'association et les fermes : achat-revente (la ferme facture, ou autofacturation avec mandat), ou vente pour le compte des fermes ? Prestation (TVA à 20 %) ou commission ? Assiette et taux ? Que fait-on d'un relevé négatif ? | B, EC | F12, F20 | aucune : **décision juridique**, le module saura produire les deux | |
| Q-010 | Facturation électronique : quelles obligations pour l'association et pour les fermes (réception depuis le 01/09/2026, émission au 01/09/2027) ? Qui émet les factures des fermes à l'association ? Format des exports comptables ? Durée d'archivage ? | EC | F19, F20 | passer par la plateforme agréée commune à OTF ; archivage 10 ans | |
| Q-026 | Adhésion des fermes : montant annuel, retenue sur le relevé ou facture à part ? Que sont les « commandes groupées » que les fermes paient (pense-bête) ? | B, R | F02, F20, cadre § 4.3 | retenue sur le premier relevé de l'année ; commandes groupées hors module en attendant la réponse | |
| Q-030 | Statut juridique et régime de TVA de l'association (déjà noté « à compléter » dans ETAT_DU_PROJET) | B, EC | F19, F20 | association assujettie à la TVA : **hypothèse** | |
| Q-031 | Rythme de facturation des clients (mensuel vers le 15 ?) et de paiement des fermes (mensuel ? à quelle date ?) | R, B | F20 | clients le 15 pour le mois précédent ; fermes à la fin du mois suivant la vente | |
| Q-032 | Relances et impayés des clients : qui, quand ? | R | F20 | relances dans OTF | |

## 6. OTF, Socleo, transition
| N° | Question | À qui | Fonctions | Recommandation provisoire | Réponse |
|---|---|---|---|---|---|
| Q-029 | En plus des dix questions de la section 2.5 de la fiche principale : l'écriture par l'API peut-elle couvrir les disponibilités, les prix, les ventes et les mouvements de stock ? L'accès OAuth2 pour une application multi-structures nous est-il ouvert ? L'association a-t-elle une seule structure OTF, et les fermes la leur ? Le budget de 100 appels par jour de l'offre Gestion suffit-il ? Existe-t-il une structure de test ? | O | F06, F07, F19, F20, F21 | lecture seule et fichiers d'import contrôlés jusqu'à l'accord écrit | |
| Q-040 | Pour comparer avec aujourd'hui, faut-il chronométrer une fois les tâches actuelles de Romain dans Zandoly et Socleo (ce qui reviendrait sur D-006), ou se contenter des durées des vidéos, des estimations et de ce que Romain dit de son temps ? | F | cadre commun § 10.3 | se contenter des durées connues et de l'avis de Romain ; chronométrer seulement les maquettes et le nouveau module | 29/11/2026 : recommandation retenue, D-006 maintenue (pas de chronométrage dans Zandoly et Socleo) |
| Q-041 | Quelles actions un assistant IA pourra-t-il un jour exécuter seul, sans confirmation action par action (seulement des actions réversibles et à faible enjeu, avec compte rendu quotidien) ? Quel niveau d'autorisation donner au départ à l'assistant de Romain ? | B | F25-R14, F25-R27 | au départ, aucune action seule : niveau 1 (lire), puis niveau 2 (préparer des brouillons) après un mois d'essai au bac à sable ; les actions de niveau 4 jamais seules | |
| Q-042 | Veille des prix intégrée : quelles sources de prix du marché (relevés du volet A, autres) ? OTF publie-t-il des prix de marché ou des relevés qu'on peut lire ? À quelle fréquence ? | O, B | F19-R14, cadre commun § 11 | relevés du volet A seulement au départ ; affichage, jamais de prix changé automatiquement | |
| Q-043 | Quels messages partent seuls, sans relecture (confirmation de commande au client, alerte de retard, rappel aux fermes en retard) et lesquels sont toujours relus (manques, changements de date) ? | B | F07-R16, F10, F17-R11 | partent seuls : confirmations et alertes de retard ; toujours relus : manques et changements de date ; bons de commande après validation de la répartition | |
| Q-044 | Rappel de produit et contrôle bio : qui décide d'un rappel, dans quel délai, avec quelles pièces à fournir à l'organisme certificateur ? | B | F12-R17 | rappel décidé par le bureau ou la coordination ; dossier exportable en moins d'une minute | |
| Q-045 | Voulons-nous un jour partager le module avec d'autres groupements de producteurs utilisant OTF ? Sous quelle licence (aujourd'hui PolyForm Shield) et à quelles conditions ? | B | cadre commun § 11.3 | le concevoir partageable dès le départ, décider du partage après la bascule | |
| Q-046 | Étiquettes de colis : quelles mentions bio sont obligatoires (logo, code de l'organisme certificateur, origine) et qui a le droit d'apposer le logo (l'association ou chaque ferme) ? | B | F16-R10 | mentions du certificat de la ferme d'origine, à vérifier avec l'organisme certificateur | |
| Q-047 | Appels d'offres de la restauration collective : quels indicateurs les acheteurs demandent-ils (part bio, produits sous signe de qualité, provenance, au titre d'EGalim) et sous quel format ? | B | F22-R19 | reprendre la grille du dernier appel d'offres reçu (hors dépôt) | |
| Q-048 | Requêtes de saisie à contrôler : qui contrôle (la coordination ?), quelles saisies passent en contrôle (stock, inventaire, réceptions de collecte), à partir de quel écart, et dans quel délai la saisie doit-elle être contrôlée ? | B, F | cadre commun § 12, F02-R13, F11-R16, F12-R18, F13-R17 | toute saisie de stock faite hors de la coordination passe en contrôle à la coordination ; contrôle sous 24 h | 29/11/2026 (François) : la personne qui saisit est le **chauffeur-livreur**, qui relève aujourd'hui les stocks sur papier ; restent le contrôle, les saisies concernées, l'écart et le délai |
| Q-049 | Agréage et colis non conformes : à quels moments l'agréage se fait-il (collecte, réception, chargement, livraison) ? Qui peut signaler (chauffeur-livreur, livreurs extérieurs, préparation) ? Comment cela se passe-t-il aujourd'hui ? Faut-il bloquer le colis à la vente en attendant le contrôle ? Qui décide des suites (retour, destruction, déclassement, avoir, retenue) et dans quel délai ? | R, B | F11-R17, F14-R11 à R15, F17-R13 | tout livreur signale ; colis bloqué en attendant ; la coordination valide sous 24 h ; suites selon F14-R03, contestation tranchée par le bureau | |
| Q-039 | Date de bascule souhaitée et durée du travail en parallèle avec Zandoly et Socleo ; date de fin des abonnements actuels | B | F23 | hors pleine saison, 4 semaines en parallèle | |
