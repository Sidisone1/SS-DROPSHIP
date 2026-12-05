# SS DROPSHIP — Cahier des charges fonctionnel consolidé

**Version : 4 décembre 2026 · Statut : document de référence reconstitué à partir des échanges.**
L'ancien nom de projet **Suppliers Market** a été remplacé par **SS DROPSHIP**.

## 1. Vision et marchés
Plateforme d'agent d'achat internationale : le client trouve ou soumet un produit, SS DROPSHIP prend en charge le sourcing et/ou l'achat, suit la réception en entrepôt, gère le paiement, le contrôle autorisé, l'expédition et la livraison. Sources : Chine, Turquie, Dubaï, Europe. Marchés cibles prioritaires : Côte d'Ivoire, Ghana, Guinée, avec extension ultérieure. **Mise à jour du 23/11/2026 (D-021)** : lancement au **Mali**, puis Côte d'Ivoire, Guinée, Ghana.

Produits : électronique, informatique, jeux vidéo, téléphones, équipements réseau et autres catégories administrables. L'application doit permettre de proposer des fournisseurs locaux et internationaux.

## 2. Plateformes et rôles
- Application mobile Client et site web synchronisés, avec comptes et données partagés.
- Back-office Admin : fournisseurs, demandes, commandes, tarifs, paiements, transitaires, entrepôts, support, contenus, rapports, paramètres.
- Profils opérationnels séparés selon nécessité : agent d'achat, agent entrepôt, fournisseur, transitaire, comptable, support.
- Permissions par rôle (RBAC), historique des actions sensibles et identifiants uniques.
- L’administrateur principal peut attribuer ou retirer des rôles délégués depuis le back-office. Le rôle Comptable
  ouvre uniquement la consultation des mouvements du wallet dans le back-office, dont les dépôts et les retraits
  comptabilisés. Les autorisations sont vérifiées par l’API et les changements de rôle sont audités.


### 2.1 Console de pilotage et analyse des parcours (05/12/2026)
La console Administration est distincte des interfaces client. Elle met en avant les raccourcis
métier selon les droits et un module d’analyse agrégée, réservé à l’Administration (MFA).
Le lot de recette couvre la commande par lien, la Boutique et les demandes de fret par canal
(web/application) sur 7 ou 30 jours fictifs. La collecte réelle est désactivée ; ni replay,
ni autocapture ni envoi tiers. Voir le [détail et les critères de recette](../recette/ANALYSE_PARCOURS_ADMIN.md).

## 3. Connexion et création de compte
### 3.1 Inscription et accès immédiat — décision du 04/12/2026
Inscription en deux étapes : nom et prénom, pseudo, pays, téléphone international (sélecteur de tous les indicatifs, sans restriction géographique), e-mail, ville, code de parrainage facultatif, puis mot de passe et confirmation. Connexion par pseudo et mot de passe. Récupération du mot de passe prévue. Le compte est créé et le tableau de bord accessible immédiatement, sans vérification préalable des contacts. Le délai de vérification du téléphone et de l'e-mail est de 10 jours à compter de la création du compte, calculé côté serveur. Si l'e-mail n'est pas renseigné à l'inscription, permettre son ajout avant l'échéance. Le tableau de bord affiche les statuts séparés, le délai restant et les actions de vérification ou de report. Le traitement des comptes non vérifiés après échéance reste à arbitrer ; ne pas supprimer automatiquement les comptes.

### 3.2 Vérification OTP par SMS et e-mail
- SS DROPSHIP déclenche depuis son backend l'envoi d'un code au numéro international ou à l'adresse e-mail choisis par le titulaire, via des prestataires configurables. Le back-office autorisé peut déclencher un nouvel envoi, sans accéder au code. Les expéditeurs et la disponibilité réelle des prestataires par pays restent à valider.
- Chaque émission génère un nouveau code aléatoire cryptographiquement sûr, distinct du code précédent et des codes actifs des autres utilisateurs ; gérer les collisions par régénération. Lier le challenge au compte, au canal, à la destination et à la finalité. Un code SMS ne valide jamais un e-mail ni le compte d'un autre utilisateur.
- Rejeter tout code incorrect, expiré, consommé, remplacé ou associé à une autre destination. Afficher un message explicite et permettre un nouvel envoi selon les limites. Un code correct valide uniquement le contact correspondant, de façon atomique et à usage unique. Un changement de contact annule son statut vérifié et ses challenges.
- Paramètres techniques proposés à valider : six chiffres, expiration de cinq minutes, cinq essais maximum par challenge, temporisation de renvoi et quotas par compte, destination et IP. Stocker uniquement une empreinte protégée par secret serveur, jamais le code en clair dans les journaux. Auditer les envois et résultats sans exposer les secrets ; ne jamais confondre livraison du message et validation du contact.
- Critères d'acceptation : accès immédiat après inscription ; compteur de 10 jours persistant ; deux utilisateurs reçoivent des codes actifs distincts ; renvoi invalide l'ancien code ; rejet des codes incorrects, expirés, réutilisés ou croisés ; validation indépendante SMS/e-mail ; tests des échecs prestataires et des limites anti-abus. Aucun envoi réel ni fournisseur ne doit être déclaré opérationnel sans test.

Le code et le programme de parrainage restent accessibles dans le compte connecté, avec indicateur de récompenses et historique.
**Règle commerciale évoquée** : 5 % des frais d'abonnement du filleul pour le parrain, à préciser selon le modèle de monétisation final; ne pas activer une règle non définitivement validée sans paramétrage Admin.

## 4. Navigation de base
Cinq onglets prioritaires avec sous-onglets :
1. **Accueil** : recherche par nom, lien, photo/vidéo, QR si disponible, catégories, offres, actualités, favoris, promotions.
2. **Commandes / Achats** : demandes, devis, paniers, commandes, paiement, reçus, suivi, avis et litiges.
3. **Entrepôt / Logistique** : colis attendus, reçus, en traitement, prêts, expédiés; poids, dimensions, volume, stockage, fret, suivi.
4. **Recharge / Wallet** : solde, recharger, payer, opérations, retraits/remboursements selon règles, devises.
5. **Compte / Services** : profil, parrainage, adresses, notifications, sécurité, préférences, factures, support et chat.
La distribution exacte des cinq onglets et des services reste configurable dans la maquette finale. L'utilisateur peut organiser des sous-onglets ou réunir plusieurs éléments dans un groupe; conserver un chat flottant facile d'accès.

## 5. Commandes et sourcing
**Trois modes confirmés** :
- Commande directe : client connaît le produit ou transmet un lien.
- Recherche de produit : client décrit ce qu'il cherche, avec photos/vidéos si nécessaire.
- Recherche avec négociation : agent contacte les fournisseurs et propose une ou plusieurs offres.

**Commande directe pour un tiers** : l’acheteur indique le produit, la quantité et les coordonnées de livraison du
client final. Il conserve le suivi, le devis et les obligations de paiement dans son propre compte. Les agents
autorisés voient le destinataire de la commande. Le premier incrément enregistre la commande et la rend visible
dans la file de devis. L’exécution dépend des modules de devis, paiement et livraison.

Pour chaque demande : identifiant, liens et médias, références, quantité, variante, prix, devise, durée de validité de devis, frais de service, commentaire, options, statut et historique. Offres comparables par fournisseur, prix, délai, qualité des informations disponibles. Panier et liste de souhaits distincts. Notifications de changement d'état. Prévoir le téléchargement de factures et reçus.

## 6. Fournisseurs et catalogue
Annuaire fournisseur client (local et international) filtrable par type, marché, zone, délais, prix et catégorie; fiches fournisseurs validées par l'Admin. Produits mis en avant, plus achetés et promotions pilotés depuis le back-office. Éviter les fausses évaluations et les prix simulés non signalés.

### 6.1 Boutique SS DROPSHIP — décision du 04/12/2026
Module Boutique accessible aux clients depuis la navigation. Afficher les produits publiés par SS DROPSHIP, leurs aperçus et fiches, prix, disponibilité et actions d'achat. Le back-office permet aux agents autorisés d'ajouter, modifier, publier, masquer et retirer les produits, avec contrôle des permissions et audit.
Fonctions proposées à détailler : catégories, recherche et filtres, photos/vidéos, variantes, stocks, favoris, panier, promotions et suivi des commandes. Réutiliser les modules de commande, paiement et logistique existants ; vérifier les prix et disponibilités côté serveur. Interfaces responsives téléphone, tablette et ordinateur, charte et icônes Bogolan.
Une comparaison avec l'application de référence que le propriétaire transmettra permettra de sélectionner les fonctionnalités complémentaires pertinentes, sans copier ses actifs propriétaires. Référence et extensions à confirmer après inspection.

## 7. Entrepôt : MVP et options ultérieures
Lors de la réception, le personnel enregistre : identifiant de colis, client, commande, transporteur, tracking, date, photos **du colis extérieur** si nécessaires, poids, dimensions, volume, état extérieur, emplacement et anomalies.

**Règle MVP validée** : le carton d'origine est expédié **sans être ouvert**. Les options ci-dessous peuvent figurer dans la documentation/maquette mais doivent être **désactivées au lancement** tant que le service n'est pas disponible :
- ouverture/contrôle qualité interne (QC);
- photo ou vidéo du contenu produit;
- inspection vidéo avancée;
- regroupement et consolidation de plusieurs colis;
- reconditionnement.
Le client voit explicitement ce qui est disponible et les tarifs avant tout paiement.

## 8. Transport et livraison
Le client peut choisir son transitaire personnel, un partenaire SS DROPSHIP ou un transporteur express adapté à sa destination (DHL, FedEx, UPS, Aramex si intégrations/contrats disponibles). Répertoire interne complet des transitaires réservé à l'Admin. Prévoir aérien, maritime LCL/FCL en phase ultérieure, transport local et suivi de bout en bout. Pour l'option transporteur libre, formulaire d'information et approbation.
AnKaTa peut être un partenaire de dernière étape; intégration API reportée, ne pas en faire une dépendance du MVP.
États traçables : devis, paiement, achat en cours, expédié fournisseur, reçu entrepôt, préparation, remis transporteur, en transit, douane, arrivé au pays, livré, incident.

## 9. Wallet et paiements
Méthodes envisagées : Mobile Money (selon pays), Ligdicash, MoneyFusion, PayPal, Visa/Mastercard, Stripe, Apple Pay, Google Pay, Alipay, WeChat Pay, virement, USDT TRON là où légalement et opérationnellement admis. **Ce sont des intégrations cibles, non des connexions prouvées.**
Confirmer le paiement via API/webhook sécurisé **avant crédit du wallet**. Ledger comptable à entrées traçables; idempotence, remboursements, frais, taux de change/commissions configurables et rapprochement quotidien. Éviter de stocker des données de carte. Les modalités et moyens disponibles changent selon les pays.

## 10. Autres fonctionnalités
Parrainage, favoris, notifications, actualités et promotions, support humain et chat, FAQ, langues FR/EN/TR/ES/ZH, devises et pays, statistiques utilisateur, services premium par photo/vidéo, options de confidentialité, thème clair/sombre si validé. La monétisation (abonnement SaaS, frais de service, publicité) doit rester paramétrable et être définitivement arbitrée.

## 11. Sécurité et conformité
Contrôle d'accès, authentification forte pour les administrateurs, vérification de téléphone/email, chiffrement, consentement de collecte, suppression/export des données selon exigences applicables, journal d'audit, protection anti-fraude, sauvegardes, supervision, limitation de tentatives, validation des webhooks, cloisonnement prestataires. Prévoir procédures de litiges, refus, retours et indemnisations approuvées par conseil juridique local.

## 12. Critères d'acceptation MVP
Un client peut s'inscrire avec code parrain, trouver ou demander un produit, obtenir une offre, payer, suivre une commande, recevoir un colis en entrepôt **non ouvert**, choisir un transporteur et obtenir une notification de livraison. Un administrateur peut piloter ces opérations avec trace d'audit, sans double paiement ni informations personnelles exposées.

## 13. Points ouverts
Monétisation exacte, frais et taux par pays, contrats fournisseurs/transitaires, disponibilité officielle des moyens de paiement, accès APIs logistiques, politique retours et couverture juridique multi-pays, niveau final de personnalisation navigation. Ne pas présenter ces choix comme finalisés.

## 14. Benchmark SD AIR CARGO / SD SUGU — 04/12/2026
Source publique : https://www.sd-aircargo.com/ . Extensions candidates à comparer au code existant avant implémentation : suivi public par numéro avec données minimales, recherche de colis sans nom et réclamation authentifiée avec preuve et validation agent, notifications SMS logistiques, calculateur kg/m³, adresses d'entrepôts copiables, restrictions par mode de transport, paiement anticipé ou au retrait, livraison à domicile. Réutiliser les modules existants et conserver la règle MVP du carton non ouvert. Boutique administrée par SS DROPSHIP confirmée ; revente par les clients inspirée de SD SUGU à arbitrer séparément (modération, commissions, litiges). Ne pas reprendre les tarifs, délais, marques ou actifs du concurrent comme données propres. Interfaces privées du concurrent non auditées ; implémentation et tests non réalisés dans cette mise à jour documentaire.

## 15. Registre des validations d’interface — 04/12/2026

### Règle de reprise
- Après chaque approbation de Sidi, inscrire ici la modification exacte, l’écran et le format concernés, la version ou le lien vérifiable et les contrôles effectués. Distinguer **approuvé**, **demandé / livré à vérifier** et **en attente**.
- Repartir de la dernière version approuvée. Ne pas rétablir un ancien visuel, déplacer un élément approuvé ni modifier les autres écrans ou formats sans nouvelle demande explicite. Inspecter le rendu et tester l’action modifiée ainsi que les éléments voisins avant d’envoyer l’aperçu final.

### Validation des trois formats par Sidi — 04/12/2026
- **Téléphone, tablette et ordinateur : visuels de l’ancien mode « Application » approuvés.** Référence de comparaison : Sites v84 (`73df0cd75c6a20cf3241b7bac53e4fc5c88b8715`). Cette validation remplace l’attente de validation tablette/ordinateur et la décision antérieure sur la disposition propre au mode Site.
- Conserver cette présentation sur les trois formats. Utiliser un seul aperçu SS DROPSHIP, sans bascule « Site web / Application » ni libellé « Application ». Un changement d’appareil doit garder l’écran en cours ; les anciens liens d’aperçu mènent au format et à l’écran correspondants.
- Cette approbation est visuelle ; elle ne valide ni un paiement réel ni une recette complète. Avant chaque publication, tester les trois formats et ne pas altérer un écran validé hors demande explicite.

### Iconographie C « Bogolan moderne » — validée le 04/12/2026
- **Sidi a retenu le style C pour l’ensemble de SS DROPSHIP.** Remplacer les pictogrammes 3D d’interface par des SVG : cartouche arrondi bleu marine, symbole blanc, aplat bleu en renfort et petit motif textile rose rouge. Les six dessins approuvés (Accueil, Wallet, Boutique, Panier, Expédition et Moi) sont la référence de la collection.
- Appliquer la collection aux 61 écrans de référence et aux parcours complémentaires de l’aperçu interactif, sur téléphone, tablette et ordinateur. Conserver les libellés, les destinations, la structure validée des trois formats, le logo officiel et les photos produit. Le bloc Assistance du pied de page reste sans pictogrammes. Les anciennes ressources 3D restent des archives, pas des références pour les futurs écrans.

### Références approuvées à préserver
- **Modèle téléphone — design validé par Sidi le 04/12/2026.** Adopter le modèle téléphone présenté comme référence de mise en page pour SS DROPSHIP. Préserver la hiérarchie des contenus, la disposition des blocs et les icônes Bogolan du modèle validé. En mode site téléphone, laisser les rubriques et raccourcis sous le contenu, avec le logo et le bouton Menu dans l’en-tête. Référence de reprise : [aperçu téléphone](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/apercu-appareils.html?format=mobile&presentation=site#01), version Sites 78 (source `89c88e7a94c383a8fb6e8d5bd9795d4c7bbd1d40`).
- **Icônes — interactivité à implémenter ensuite.** Toute icône présentée comme commande doit être cliquable ou tactile et ouvrir l’écran ou déclencher l’action attendue ; aucun raccourci visible ne doit rester inactif. Vérifier chaque action sur téléphone sans modifier le visuel validé. Cette validation est graphique uniquement ; elle ne valide ni l’implémentation ni la recette fonctionnelle.
- **Tablette et ordinateur — approuvés le 04/12/2026.** Voir la validation des trois formats ci-dessus.

- **Accueil téléphone** : conserver la structure approuvée avec l’accès aux services et l’onglet « Moi », ainsi que les icônes fonctionnelles Bogolan. Dans la barre du bas, l’ordre demandé depuis est « Accueil », « Wallet », « Boutique », « Panier », « Expédition », « Moi » ; les six entrées doivent rester centrées et réparties sur toute la largeur.
- **Fiche produit, téléphone** : « Dans la même catégorie » utilise de petites vignettes non étirées, nom à côté, avec un lien vers la bonne fiche. Format des petites vignettes approuvé. Référence : [aperçu du sweat](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/apercu-appareils.html?format=mobile&presentation=app#52?article=sweat).

### Derniers choix demandés, à ne pas confondre avec une approbation de tout le rendu
- Identité officielle fournie par Sidi : bleu, rouge, blanc et noir ; intégrer le logo de marque sans remplacer les icônes fonctionnelles Bogolan. Survol, appui et focus doivent rester lisibles et ne pas déplacer les commandes.
- « Mes commandes » : ne pas afficher le titre dans la barre supérieure de l’écran montré ; préserver l’accès aux commandes, aux onglets et à la recherche.
- **En-tête Boutique — demandé et livré, aperçu à valider (04/12/2026, version 64).** Sur téléphone, tablette et ordinateur, retirer le bandeau principal et les trois raccourcis barrés (Chat, Panier, Tous les écrans) en haut de Boutique. Conserver le logo, le bouton Menu, les catégories, le chat flottant et les autres accès. Menu testé sur ordinateur ; affichage contrôlé dans les trois formats. [Aperçu Boutique](https://ss-dropship-suivi-20-50.sidisone1.chatgpt.site/apercu-appareils.html?format=mobile&presentation=site#51).

## 16. Incrément du 5 décembre 2026 — accueil responsive et connexion par pseudo

Cette section consigne les changements demandés pour l’accueil et les résultats du prototype. Les validations du 4 décembre restent l’historique de la maquette précédente. Le nouvel accueil et les cadres d’aperçu sont à valider visuellement.

### 16.1 Accueil et accès rapides

- Placer le bouton Menu à trois traits à gauche du symbole SS DROPSHIP. Afficher le nom de la marque et la signature « Your box at the door ». Utiliser dans le prototype le symbole détouré à partir du logo fourni, avec la palette bleu, rouge, blanc et bleu nuit et des icônes Bogolan.
- Depuis le menu, donner accès au tableau de bord, à la boutique, aux commandes, au suivi, à l’entrepôt, au Wallet et à l’aide. Sur téléphone, proposer aussi une barre de navigation basse.
- Proposer une recherche par produit ou référence et un accès au parcours de recherche par image. Dans le prototype, la recherche texte filtre le catalogue d’exemple par nom ou catégorie. Associer les références et brancher l’analyse d’images restent des travaux d’intégration.
- Présenter les catégories, la bannière d’achat international, les produits à découvrir, le suivi et le devis express. Une carte produit ouvre la fiche correspondante. L’ajout au panier reprend le produit et la quantité choisis. Les prix et les articles affichés servent à la démonstration.
- Sur ordinateur, placer les raccourcis d’expédition à côté de la bannière. Sur téléphone, présenter les catégories sur une rangée défilante et les produits en grille à deux colonnes. La tablette utilise la mise en page intermédiaire.

### 16.2 Aperçus et édition

- L’accueil est accessible depuis le site et l’application web. L’aperçu interactif propose un cadre d’ordinateur de 1 280 × 800 px et un cadre de téléphone de 390 × 844 px. Le changement de cadre conserve la page affichée. La capture tablette illustre le rendu responsive à 820 px.
- Le bouton « Modifier » permet d’éditer les textes encadrés et les couleurs du prototype. Les modifications sont conservées dans le navigateur. « Ouvrir sans cadre » ouvre la page en cours.
- Critères vérifiés dans le navigateur : ouverture et fermeture du menu, filtre par catégorie, recherche texte, ouverture de la fiche et ajout du produit au panier. L’aperçu conserve la navigation et l’édition lors du passage d’un cadre à l’autre.

### 16.3 Inscription et connexion

- À l’inscription, demander un nom d’utilisateur ou pseudo unique, un mot de passe et sa confirmation. Une inscription réussie ouvre immédiatement le tableau de bord.
- Pour se reconnecter, utiliser le pseudo et le mot de passe. La connexion accepte les variations de casse du pseudo et refuse un mot de passe incorrect. Vérification préalable par SMS ou e-mail non requise pour entrer. Le délai de dix jours et les règles relatives aux opérations sensibles restent des exigences de production.
- Le prototype conserve les comptes côté serveur dans SQLite, hache les mots de passe et utilise un cookie de session HttpOnly. L’inscription, la déconnexion, la reconnexion, le refus d’un mot de passe incorrect et la persistance de la session après actualisation ont été testés.
- Les paiements, le suivi par un transporteur, l’envoi de SMS et d’e-mails, la récupération du mot de passe et la vérification effective des contacts restent à connecter. Le panier et les brouillons du prototype sont stockés dans le navigateur.

### 16.4 Captures du nouvel accueil

[Téléphone](../../design/mockups/accueil-2026-12-05/accueil-telephone.jpg) · [Tablette](../../design/mockups/accueil-2026-12-05/accueil-tablette.jpg) · [Ordinateur](../../design/mockups/accueil-2026-12-05/accueil-ordinateur.jpg)

### 16.5 Champs obligatoires et aperçu d’un produit par lien

- Marquer les champs obligatoires par un astérisque, afficher une aide en français et bloquer la soumission d’un formulaire incomplet. La validation du navigateur signale le champ à corriger. Dans les parcours à étapes, afficher l’action suivante après la validation de l’étape en cours.
- Dans « Recherche par lien » et « Commande directe », afficher « Coller » à côté du champ URL. Si le navigateur refuse l’accès au presse-papiers, placer le focus dans le champ et indiquer comment coller manuellement. Un lien saisi dans la recherche d’accueil dirige vers le parcours d’import.
- « Rechercher » interroge Microlink via le serveur. Pour une fiche publique prise en charge, afficher le titre, l’image et la description disponibles, le prix lorsqu’il est détecté, et un lien vers la page marchande. L’écran de commande conserve l’URL recherchée. En cas d’échec de l’aperçu, proposer une demande manuelle. Les boutiques qui bloquent la récupération ou demandent une connexion peuvent ne fournir aucun aperçu.
- Accepter les liens publics HTTP et HTTPS. Le serveur vérifie l’adresse et contacte l’API Microlink. Les données restent indicatives et doivent être confirmées sur le site marchand. La connexion à Microlink ne déclenche aucun achat.

[Documentation Microlink](https://microlink.io/docs/api/getting-started/overview)
