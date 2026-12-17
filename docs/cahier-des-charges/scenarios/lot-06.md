# Scénarios du lot 6 : planification par lots (données fictives)

Statut : rédigé le 17/12/2026 (Opus 5.5 · Élevé), décision D-123. Tout est **inventé** : fermes, produits, quantités, dates. Données de départ : le [jeu de base](README.md#1-jeu-de-données-de-base) (fermes, personnes, produits P1 à P6). Chaque scénario porte un identifiant (S06-01…) repris tel quel par le test automatique. Modèle : [modèle des données § 14](../modele-des-donnees.md#14-lot-6--planification-par-lots-d-119-d-123). « Refus » veut dire : rien ne change, un message clair s'affiche, une ligne est écrite au journal. Les scénarios se suivent : chacun part de l'état laissé par les précédents.

Mois de la campagne : mai (1), juin (2), juillet (3), août (4), septembre (5), octobre (6), novembre (7), décembre (8), janvier (9), février (10), mars (11), avril (12).

## 1. Jeu du lot 6

### 1.1 Unités et conditionnements de référence
| Produit planifiable | Unité | Conditionnement de référence | 1 colis ≈ |
|---|---|---|---|
| Carotte | kg | colis 10 kg | 10 kg |
| Poireau | kg | colis 5 kg | 5 kg |
| Courge butternut | kg | aucun | — |
| Pomme de terre | kg | sac 25 kg | 25 kg |
| Laitue | pièces | colis de 12 pièces | 12 pièces |

### 1.2 Campagnes
- **2026-2027** (mai 2026 à avril 2027) : déjà créée, sans aucun lot (les planifications de Zandoly seront reprises au lot 13).
- **2027-2028** : créée par Claire (coordination) le lundi 7/9/2026 à 8 h (S06-01).

### 1.3 Ventes estimées 2027-2028 (tapées par Claire)
| Produit planifiable | Mois et quantités |
|---|---|
| Carotte | 1 000 kg par mois d'août à mars ; 0 les autres mois |
| Poireau | 400 kg par mois d'octobre à février |
| Laitue | 600 pièces par mois de mai à octobre |

### 1.4 Lots fixés par le conseil d'administration (tapés par Claire le 7/9/2026)
| Lot | Produit planifiable | Débouché | Par mois | Période |
|---|---|---|---|---|
| 1 | Carotte | magasin | 600 kg | août à mars |
| 2 | Carotte | magasin | 600 kg | août à mars |
| 3 | Poireau | tous débouchés | 300 kg | octobre à février |
| 4 | Laitue | restauration collective | 480 pièces | mai à octobre |

### 1.5 Réunion plénière (lundi 21/9/2026)
| Lot | Parts décidées |
|---|---|
| 1 | Alouettes ½, Combe ½ |
| 2 | Dolmen 1 (sans demande) |
| 3 | Écureuils ½, Genêt ½ |
| 4 | aucune |
| 5 (copie du lot 2) | supprimé en réunion |

## 2. Scénarios

### 2.1 Campagne, unités, ventes estimées
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-01 | Claire crée la campagne 2027-2028, puis essaie de la créer une seconde fois | la campagne va de mai 2027 à avril 2028, positionnement fermé ; le second essai est refusé : « la campagne 2027-2028 existe déjà » | PLA-01 |
| S06-02 | Le 7/9/2026, Anne (Alouettes) ouvre « Ma planification » | campagne en cours : 2026-2027, « Rien de planifié » ; campagne à venir : 2027-2028, rien encore pour elle ; aucune valeur ne se modifie | PLA-01, PLA-09, E-08 |
| S06-03 | Claire tape les ventes estimées du § 1.3 ; puis une quantité de −5 ; puis passe la carotte d'octobre de 1 000 à 1 100 kg en donnant une version périmée, puis la bonne | les ventes estimées sont gardées ; −5 est refusé ; la version périmée est refusée (« les ventes estimées ont changé entre-temps ») ; la bonne passe et le journal garde avant et après | PLA-03, E2.1 |
| S06-04 | Claire donne les conditionnements de référence du § 1.1 ; puis essaie « colis 10 kg » comme référence de la laitue (en pièces) | carotte 600 kg/mois affichée « 600 kg (environ 60 colis) » ; laitue 480 pièces « environ 40 colis » ; butternut en kg seulement ; la référence de la laitue est refusée : « ce conditionnement ne dit pas combien de pièces il contient » | PLA-02, F04-T07 |

### 2.2 Lots
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-05 | Claire crée les lots du § 1.4 | lots numérotés 1 à 4 ; pour la carotte, d'août à mars : lots 1 200 kg, ventes estimées 1 000 kg (1 100 en octobre) : ces mois sont **surlignés** | PLA-04, PLA-12 |
| S06-06 | Claire essaie un lot de 0 kg, un lot de mars à août (fin avant début), un lot de pomme de terre après avoir désactivé ce produit planifiable | refus dans chaque cas, avec le motif | PLA-04 |
| S06-07 | Claire duplique le lot 2, supprime la copie, puis « Annuler » | la copie est le lot 5 (mêmes valeurs) ; supprimée, elle disparaît des vues ; « Annuler » la remet, active ; le journal garde les trois gestes | PLA-04, E-13 |
| S06-08 | Claire passe le lot 3 de 300 à 400 kg/mois avec une version périmée, puis avec la bonne | la première est refusée (« le lot a changé entre-temps ») ; la seconde passe | PLA-04, E2.1 |

### 2.3 Positionnement des fermes
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-09 | Positionnement encore fermé : Anne ouvre « Planification collective » et essaie de demander le lot 1 | aucun lot montré, « Le positionnement n'est pas ouvert » ; la demande est refusée avec ce motif | PLA-05, PLA-06 |
| S06-10 | Claire ouvre le positionnement le 7/9 à 9 h ; Anne revient | Anne voit les lots 1 à 5, avec quantité par mois, période, débouché, total sur la période et équivalent en colis, et les ventes estimées du produit ; « ma journée » d'Anne dit que le positionnement est ouvert | PLA-05, PLA-02 |
| S06-11 | Le 8/9, Anne demande le lot 1 entier, puis le redemande | demande « en attente » ; Claire voit le repère « demandé » sur le lot 1 pour Alouettes ; la seconde est refusée : « vous avez déjà demandé ce lot » | PLA-06 |
| S06-12 | Combe demande le lot 1 entier, Écureuils le lot 3 en demi-lot, Bouleau le lot 4 entier, Genêt le lot 5 entier | quatre demandes en attente ; Anne voit sur le lot 1 « 1 autre demande », jamais le nom de Combe | PLA-06, PLA-13 |
| S06-13 | Écureuils demande aussi le lot 4 en demi-lot, puis le retire, puis essaie de le retirer encore | la demande passe « retirée » ; le second retrait est refusé : « cette demande n'est plus en attente » | PLA-06 |
| S06-14 | Dolmen essaie de demander un quart du lot 2 | refus : « demandez un lot entier ou un demi-lot » | PLA-06 |

### 2.4 Réunion plénière
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-15 | Le 21/9, Claire donne les parts du § 1.5 (lots 1 à 3) et supprime le lot 5 | chaque part est gardée tout de suite ; la version du lot augmente à chaque geste ; carotte attribuée : 1 200 kg par mois d'août à mars | PLA-07, PLA-12 |
| S06-16 | Claire donne ¾ du lot 1 à Bouleau, puis « Annuler » | le lot 1 est signalé « 175 % : plus que le lot », sans blocage ; « Annuler » retire la part de Bouleau, le lot revient à 100 % | PLA-07 |
| S06-17 | Claire et Ugo (coordination) changent le lot 3 en même temps, depuis la même version | le premier geste passe ; le second est refusé (« le lot a changé entre-temps ») | PLA-07, E2.1 |
| S06-18 | Claire essaie une part pour Houx (suspendue), puis une part de 120 % | refus dans les deux cas, avec le motif | PLA-07 |
| S06-19 | Claire clique « Répondre aux 5 demandes d’après la répartition », puis recommence | Alouettes et Combe : acceptées, ½ du lot 1 ; Écureuils : acceptée, ½ du lot 3 ; Bouleau : refusée, « Non retenu en réunion plénière. » ; Genêt (lot 5) : refusée, « Lot supprimé en réunion plénière. » ; le second geste : « aucune demande en attente » | PLA-08 |
| S06-20 | Anne et Bruno (Bouleau) ouvrent « Planification collective » ; Anne essaie de redemander le lot 1 | Anne voit « Mes lots : lot 1, carotte, ½ » ; Bruno voit « Lot 4 : non retenu. Non retenu en réunion plénière. » ; la nouvelle demande d'Anne est refusée : « vous avez déjà une part de ce lot » | PLA-06, PLA-08 |

### 2.5 Planification calculée
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-21 | Anne ouvre « Ma planification », campagne à venir 2027-2028 | Carotte, magasin : 300 kg par mois d'août à mars, environ 30 colis par mois, 2 400 kg sur la campagne ; rien d'autre ; aucune valeur ne se modifie | PLA-09, E-10 |
| S06-22 | Émile (Écureuils) ouvre la sienne ; puis Claire passe la part de Genêt sur le lot 3 de ½ à ¼ | Écureuils : Poireau, tous débouchés, 200 kg par mois d'octobre à février (environ 40 colis), 1 000 kg ; après le geste de Claire, Genêt a 100 kg par mois et Écureuils ne change pas | PLA-09 |

### 2.6 Aléas de planification
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-23 | Le 2/11/2026, Anne signale : Carotte, 2027-2028, magasin, moins que planifié, environ 25 %, à partir de novembre, « maladie ou ravageur », mot « mouche de la carotte » | sa planification ne change pas ; Claire voit aussitôt, dans « ma journée », « Alouettes : Carotte, moins que planifié, environ 25 % à partir de novembre (maladie ou ravageur) » ; Anne voit « Envoyé, pas encore lu » | PLA-10, F04-R13 |
| S06-24 | Anne essaie un aléa sans motif, puis « moins 150 % », puis sur un produit planifiable désactivé | refus dans chaque cas, avec le motif | PLA-10 |
| S06-25 | Claire marque l'aléa d'Anne « pris en compte », puis essaie de le marquer encore ; Combe signale Carotte, moins 100 %, « mauvaises conditions climatiques », mot « grêle » | Anne voit « Pris en compte » ; le second geste est refusé ; pour la carotte, Combe est grisée et rangée en bas dans les vues de la coordination, et disparaît avec le filtre « masquer les fermes sans disponibilité » ; sa planification reste 300 kg par mois | PLA-10, PLA-11 |

### 2.7 Droits et traces
| N° | Situation | Résultat attendu | Couvre |
|---|---|---|---|
| S06-26 | Anne essaie de créer un lot, de changer une part, de lire la planification de Combe, de répondre aux demandes, de marquer un aléa ; Béatrice (bureau) essaie de changer une part, puis lit la campagne | refus (droits) pour chaque essai d'Anne et pour la part de Béatrice ; Béatrice lit lots, parts, demandes et aléas ; le journal garde chaque geste réussi des scénarios précédents (qui, quand, avant, après) | PLA-13, PLA-14 |
