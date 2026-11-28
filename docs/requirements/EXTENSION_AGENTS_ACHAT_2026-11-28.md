# Extension fonctionnelle SS DROPSHIP — 28 novembre 2026

Statut : exigences à implémenter, non livrées. Complément au cahier consolidé. Références de comparaison à vérifier : Hoobuy, Pandabuy (historique), CSSBuy, Sugargoo, CNFans, Superbuy et autres agents. Les fonctionnalités déjà présentes sont enrichies, non dupliquées.

| ID | Extension | Critère de validation | Phase |
|---|---|---|---|
| EXT-01 | Recherche vocale Bambara/français et recherche visuelle | Une demande peut être dictée, relue et confirmée avant envoi | P1 |
| EXT-02 | Import de liens Taobao, 1688, Weidian, Tmall, Alibaba | URL validée, variantes et prix confirmés par agent si API indisponible | P1 |
| EXT-03 | Comparaison fournisseurs | Prix, MOQ, délai et frais comparables avec date et devise | P1 |
| EXT-04 | Simulateur coût rendu | Total article, service, transport, taxes estimées, change et marge séparés | P1 |
| EXT-05 | Entrepôts multiples et adresse de réception | Colis rattaché à un client et entrepôt, historique de transfert | P1 |
| EXT-06 | Stockage et alertes | Durée, échéance et frais affichés avant facturation | P1 |
| EXT-07 | QC HD, vidéo, mesures et acceptation | Consentement préalable, preuve et décision client enregistrés | P2 |
| EXT-08 | Consolidation, séparation, emballage neutre et pesée préparatoire | Devis et poids final confirmés avant expédition | P2 |
| EXT-09 | Comparateur transport | Prix, délai estimé, restrictions, poids réel/volumétrique et assurance | P1 |
| EXT-10 | Douane et restrictions | Déclaration exacte, estimation non garantie, blocage des articles interdits | P1 |
| EXT-11 | Retours et litiges | Demande horodatée, preuve, décision, remboursement traçable | P1 |
| EXT-12 | Assurance et sinistres | Couverture et exclusions affichées avant souscription | P2 |
| EXT-13 | Achats groupés et échantillons B2B | MOQ, participants, échéance et annulation explicites | P2 |
| EXT-14 | Dropshipping direct | Adresse destinataire, emballage neutre si disponible, suivi par commande | P2 |
| EXT-15 | Espace commerçant | Coût de revient, marge, export factures et commandes | P2 |
| EXT-16 | Assistant IA | Recommandations sourcées, confirmation humaine avant achat | P2 |
| EXT-17 | Coupons et fidélité | Règles administrables, anti-abus et historique | P2 |
| EXT-18 | Back-office opérations | Permissions par rôle, journal, files de traitement, activation par pays | P1 |

## Compatibilité avec décisions existantes
MVP Mali : carton d'origine sans ouverture. QC interne, consolidation et reconditionnement restent désactivés par défaut jusqu'à validation opérationnelle. Paiements via prestataires habilités, webhook vérifié, ledger idempotent. Aucun connecteur externe présumé actif. PWA responsive, bleu #0077C8, rouge #F21A16, blanc, bleu nuit, sans jaune, icônes Bogolan. Mode vocal avec alternative visuelle et confirmation avant paiement.

## Écrans à compléter ou adapter
Recherche multimodale, comparaison, simulateur coût rendu, entrepôts et échéances, inspection, préparation colis, comparateur fret, douane, assurance, litiges, achats groupés, espace pro, assistant vocal, administration. Réutiliser les 46 écrans et 64 icônes existants avant création. Vérifier les états vide, erreur, chargement, indisponible et accessibilité mobile/desktop.

## Ordre de livraison
Auditer code et backlog existants; mapper EXT aux stories existantes; compléter contrats et migrations; implémenter P1 puis P2 derrière feature flags; tests unitaires, intégration, E2E et contrôle des droits; synchroniser designs Canva/Figma et GitHub avec preuve. Ne pas déclarer une fonctionnalité livrée sans test et commit vérifiés.
