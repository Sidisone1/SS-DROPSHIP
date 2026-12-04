# SS DROPSHIP — deux références actives
- [Canva modifiable : maquette maîtresse](https://www.canva.com/d/cGemEMQD33_ikWc) : document de 86 pages, dont les 50 pages de la version historique (IDs identiques), vues web sur téléphone/tablette/ordinateur (55–57) et bloc boutique (62–74). La suite d’alignement du Canva est en brouillon ; les pages ne doivent pas être supposées identiques à l’Artefact.
- [Artefact web interactif](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/references/mobile.html#01) : 61 écrans, navigation directe et un sélecteur de formats. Source du prototype sur Sites ; la copie des sources dans GitHub n’est pas incluse dans cette PR. Publication Sites v7, SHA source Sites `9ce8ca0fc992d3c1d1944a40530fe6f4adb8e67b`.

## Traçabilité
| Source | Intégration |
|---|---|
| 50 écrans interactifs, dont 02–04 | Conservés, ancres inchangées |
| Canva 54–61 (multi-formats et icônes) | Mise en page web adaptative, trois formats et icônes Bogolan reprises |
| Canva 62–74 (boutique / fret / colis / administration) | Écrans 51–59 ; réclamation et paiement renvoient aux parcours existants, notifications SMS non activées |
| PR #17/#18 | Contrat catalogue, fiche, filtre par recherche, publication et favoris ; illustration non connectée |
| PR #20 et studio existant | Commande pour un tiers et sauvegarde JSON, écrans 60–61 ; formulaire fret du studio repris |
| Ancien Canva 50 pages et anciens exports | Historiques, pas de troisième référence active, aucune suppression irréversible |

La maquette web ne crée pas de commande, ne notifie aucun transporteur, ne traite aucun paiement. Les données de catalogue réel viennent exclusivement du back-office. Distinguer prix indicatif article et offre de transport. Aucun changement d’API dans cette branche.

Quatre tests du prototype ont passé dans la source Sites. Contrôle visuel des trois dimensions sur appareils distincts non revendiqué.
