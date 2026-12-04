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

## 3. Connexion et création de compte
### 3.1 Inscription et accès immédiat — décision du 04/12/2026
Inscription en deux étapes : nom et prénom, pseudo, pays, téléphone international (sélecteur de tous les indicatifs, sans restriction géographique), e-mail, ville, code de parrainage facultatif, puis mot de passe et confirmation. Connexion et récupération du mot de passe disponibles. Le compte est créé et le tableau de bord accessible immédiatement, sans vérification préalable des contacts. Le délai de vérification du téléphone et de l'e-mail est de 10 jours à compter de la création du compte, calculé côté serveur. Si l'e-mail n'est pas renseigné à l'inscription, permettre son ajout avant l'échéance. Le tableau de bord affiche les statuts séparés, le délai restant et les actions de vérification ou de report. Le traitement des comptes non vérifiés après échéance reste à arbitrer ; ne pas supprimer automatiquement les comptes.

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

## 15. Refonte de l’accueil, de la boutique et des parcours client — 04/12/2026

| Espace | Exigence fonctionnelle | Critère de recette |
|---|---|---|
| Accueil | Présenter dans cet ordre la recherche par mot-clé ou lien, la mise en avant, les services, les raccourcis, les collections, la sélection boutique et l’accès à l’aide. Le back-office pilote les contenus éditoriaux, leur ordre, leur période de diffusion et leur destination. | La recherche par lien ouvre le formulaire de commande. Un mot-clé ouvre la liste avec ce filtre. Les liens de service ouvrent leurs écrans respectifs. |
| Boutique | Grille sur deux colonnes sur téléphone, catégories, recherche, photos et devis. Inclure des données de test en mode, chaussures, électronique, informatique, réseau, jeux, maison, accessoires et véhicules. Les véhicules suivent le parcours devis. | Un véhicule se trouve depuis la catégorie et depuis sa fiche. Les visuels et les montants de démonstration sont identifiés comme tels. Le back-office peut publier, désactiver et modifier les fiches. |
| Menu et compte | Tiroir avec trois sections, Mon espace, Achats et colis, Préférences et assistance. Connexion et inscription, langue, devise, suivi, FAQ et chat. L’espace connecté regroupe portefeuille, commandes, entrepôt, suivi et remboursements. | Le tiroir se ferme au clavier et rend le focus au bouton. Les préférences s’appliquent aux autres écrans. L’inscription respecte les décisions existantes de vérification des contacts. |
| Panier | Sélection par article ou fournisseur, quantités, note à l’agent, récapitulatif des lignes sélectionnées et accès au devis de transport. | Chaque modification actualise le récapitulatif. Le devis et la confirmation utilisent les articles sélectionnés. |
| Centre de notifications | Onglets Toutes, Commandes, Logistique et Compte. Filtres pour incidents et informations de suivi, indication lu/non lu, action de lecture et état vide explicite. L’événement ouvre l’objet concerné et respecte les droits du compte. | Le client peut filtrer et retrouver une notification de commande ou de transport, puis consulter son détail. Un filtre sans résultats affiche un état vide. |
| Aide | FAQ en accordéon, liens directs vers les formulaires et accès visible au chat. | Les réponses s’ouvrent au clavier. Le chat est accessible depuis l’accueil et le tiroir. |
| Formats | Téléphone avec navigation inférieure et rangées défilantes, tablette avec raccourcis et grille élargie, ordinateur avec navigation de site et colonnes. Les aperçus site et application utilisent les cadres téléphone, tablette et ordinateur. | Sur chaque format, le contenu reste consultable et les boutons principaux restent utilisables. |

Appliquer la palette de SS DROPSHIP et réutiliser les icônes de la [collection Bogolan](https://github.com/Sidisone1/ICONESBOGOLAN) pour les services, les catégories et les actions. Utiliser les modèles de navigation et d’interaction du [Toolkit](https://github.com/Sidisone1/Toolkit). Prévoir des photos produits et collections distinctes des icônes de navigation.

Les coupons, les points et les niveaux de fidélité vus dans les captures deviennent des options à arbitrer. Toute activation exige des règles validées d’attribution, d’éligibilité, d’expiration et d’audit. Les parcours d’achat et de logistique de la démonstration utilisent des données fictives. Les intégrations de production restent régies par les sections précédentes.

### 15.1. Parcours détaillés des nouvelles captures

- **Boutique** · Collections éditoriales, catégories horizontales sur mobile, recherche, tri et affichage progressif. Le tri par prix se base sur des prix publiés et comparables. Les articles sans prix restent identifiés « Sur devis ».
- **Panier** · Sélection globale et par groupe, quantité adaptée aux commandes par lot, variante et note persistantes, estimation et transmission des seules lignes sélectionnées au devis. En production, les groupes reposent sur l’identité vérifiée du fournisseur. La démo les regroupe par univers.
- **Expédition** · Parcours en quatre étapes avec adresse communiquée par l’équipe, déclaration du suivi local, réception en entrepôt et devis de réexpédition. Plusieurs références par dossier, justificatifs et historique client sont à raccorder au serveur. Le MVP conserve la règle du colis fermé.
- **Mes colis** · Filtres par statut, référence, pays, service de transport et dates. Fiche avec contenu déclaré, poids, volume, frais le cas échéant et informations de suivi. La réception est confirmable seulement pour un colis expédié. En production, les droits d’accès et la transition sont vérifiés côté serveur.
- **Espace Moi** · Commandes, colis, services et préférences. Coupons, niveaux, abonnements, revente et paiements automatiques restent soumis aux décisions métier et aux conditions commerciales du projet.
- **Application installable** · Installation web avec icône Bogolan et ouverture en mode autonome. Tester les parcours sur téléphone, tablette et ordinateur. Les commandes, paiements et événements transporteurs de la version de démonstration sont fictifs.

### 15.2. Références d’achat et d’expédition — 04/12/2026

Le [comparateur JadeShip](https://www.jadeship.com/agents/comparison), son [outil de recherche produit](https://www.jadeship.com/items) et son [annuaire affilié](https://www.jadeship.com/agents/links/sign-up) permettent de constituer le périmètre. Les fiches d’inscription relèvent de l’affiliation. Leur présence ne confirme ni la disponibilité du service ni sa prise en charge du Mali.

- **Périmètre du repérage** · LoveGoBuy, LitBuy, KakoBuy, HipoBuy, PonyBuy, Superbuy, Sugargoo, CSSBuy, BaseTao, EastMallBuy, HubbuyCN, OrientDig, OopBuy, JoyaGoo, LoongBuy, iTaoBuy, CNShopper, GTBuy, Fishgoo, LoloBuy, BuyCN, PandaBuy, WeGoBuy, HagoBuy, HegoBuy, JoyaBuy, EZBuyCN, SifuBuy, CNFans, KameyMall, Hoobuy, USFans, MuleBuy, AllChinaBuy, BlikBuy et ACBuy. Les pictogrammes sans nom lisible ne sont pas attribués individuellement sur la seule base des captures.
- **Avantages** · Les captures Sugargoo inspirent la comparaison mensuelle, trimestrielle et annuelle, les coupons classés par service, l’indication d’activation et de validité, et l’accès aux services de compte. Le prototype permet une activation locale de test par coupon, valable 30 jours. Prix, seuils, cumul, renouvellement, conditions de remboursement et attribution réelle demandent des décisions propres à SS DROPSHIP.
- **Devis et choix du transport** · S’inspirer du [calculateur CSSBuy](https://new.cssbuy.com/estimates) et de la [comparaison par destination de JadeShip](https://www.jadeship.com/agents/comparison). Le devis SS DROPSHIP doit distinguer achat, frais fournisseur, frais de service, transport et suppléments éventuels, avec devise, destination et durée de validité. Prioriser Mali, Côte d’Ivoire, Guinée et Ghana avec des lignes réellement confirmées.
- **Entrepôt et suivi** · Le [guide Superbuy](https://www.superbuy.com/en/page/guide/shoppingagent/), [CNFans](https://cnfans.com/pages/warehouse/shipping-calculator) et la [FAQ BaseTao](https://setmail.basetao.com/best-taobao-agent-service/how_make/basetao_faq.html) illustrent les étapes achat, contrôle et expédition. Pour le MVP SS DROPSHIP, afficher le contrôle extérieur, les mesures et les restrictions du transporteur. Les photos internes et autres services impliquant l’ouverture restent régis par les décisions du projet.
- **Recherche et sourcing** · Le [formulaire de recherche JadeShip](https://www.jadeship.com/items) inspire le traitement de plusieurs formats de référence. Les liens, captures et recherches manuelles restent attachés au dossier de sourcing. Un connecteur fournisseur, l’import d’historique de prix ou la comparaison de tarifs externes exigent des sources et des accès autorisés.

### 15.3. Visuels validés pour les pages Téléphone — 04/12/2026

- **Accueil** · Le modèle 02 sert de référence. En-tête blanc avec signature SS DROPSHIP et accès à Moi, panneau « Que cherchez-vous ? » avec champ de lien produit HTTPS, puis grille Bogolan à deux colonnes dans l’ordre Boutique, Recherche photo, Entrepôt et Fret. L’accès « Suivre un colis » reste visible avant la navigation inférieure.
- **Colis** · Le modèle 03 sert de référence à l’entrée de l’espace Colis. Afficher « Votre prochain colis », le statut d’exemple « Reçu à l’entrepôt » et les étapes Achat, Entrepôt, Livraison. « Voir le suivi » ouvre le détail de démonstration. Les actions « Nouvel achat », « Regrouper mes colis » et « Estimer le transport » ouvrent les parcours existants. La liste et les filtres restent accessibles par « Mes colis ».
- **Navigation et formats** · Appliquer ces références aux vues Téléphone du site et de l’application. Placer les onglets en bas et conserver les liens de pied de page. L’accueil présente Accueil, Services, Colis et Moi. L’espace Colis présente Accueil, Boutique, Colis et Moi. Les dispositions Tablette et Ordinateur gardent leur référence actuelle.
- **Validation** · Tester les liens, le transfert du lien produit vers le formulaire existant et la lisibilité à 320 et 390 px. Le colis affiché appartient à la démonstration. Toute modification ultérieure de ces références demande une validation.
- **Pied de page Téléphone** · Sur Accueil et Colis, conserver les quatre onglets dans une barre compacte et réunir les raccourcis secondaires, l’index, les liens de pied de page et le partage sous « Liens et services », fermé par défaut. Les zones tactiles des onglets et du volet mesurent au moins 44 px.

### 15.4. Première page Tablette et Ordinateur — 04/12/2026

- Reprendre la capture validée sur l’accueil du site et dans les deux cadres. Placer le sélecteur de langue au-dessus d’un en-tête horizontal avec le logo, Accueil, Wallet, Boutique, Sourcing, Expédition, Application, Assistance, Moi, Panier et le menu des raccourcis.
- Placer la recherche « Un produit, un lien… » sur toute la largeur au-dessus de la bannière. La bannière « Vos achats à l’international » associe le panneau bleu nuit à gauche et la photo originale du colis ouvert à droite. Conserver les accès par image et par lien.
- Vérifier le parcours de saisie d’un mot-clé et d’un lien HTTPS, ainsi que l’absence de débordement dans les cadres. Le modèle Accueil Téléphone déjà validé reste sa référence.
- **Ajustement de l’accueil grand écran** · Dans le bandeau supérieur, placer uniquement le symbole officiel SS DROPSHIP dans une zone blanche arrondie en haut à gauche, face au sélecteur de langue à droite. Les onglets occupent une rangée séparée juste en dessous. Sous la bannière, une carte carrée « Wallet » occupe la largeur des deux anciennes cartes. Ouvrir Wallet pour accéder à la recharge et au retrait.

### 15.5. Accueil et Services d’après les captures annotées — 04/12/2026

- Téléphone. Remplacer la grille de liens en tête de page par deux carrousels de bas de page, « Rubriques » et « Raccourcis ». Sur Plus de services, présenter la recherche avant les catégories repliables. Les cartes des catégories se parcourent par glissement ou avec les commandes du carrousel. Les pages Téléphone de référence conservent le volet Liens et services pour les accès secondaires.
- Tablette et ordinateur. Dans le bandeau du haut, afficher le symbole officiel suivi de « SS DROPSHIP ». Retirer les accès Moi et Assistance de la rangée principale et les rendre disponibles dans le menu. Remplacer le grand bloc Wallet sous la bannière par un carrousel de cartes de même gabarit. Wallet reste dans la navigation principale.
- **Pied de page** · Retirer le logo et le nom SS DROPSHIP du pied de page. Conserver les 15 liens dans quatre rubriques compactes, sur quatre colonnes dès le format tablette et deux sur téléphone. Aligner les liens et leurs petites icônes d’assistance. Afficher la mention de démonstration sur une ligne séparée sous les rubriques.
- **Alignement des catégories et des raccourcis** · Présenter les filtres de catégories dans une grille régulière, à deux colonnes sur téléphone, trois sur tablette et quatre sur ordinateur. Les intitulés longs se répartissent sur plusieurs lignes. Sur téléphone, Rubriques et Raccourcis utilisent les mêmes trois colonnes. Aligner Wallet au-dessus de Panier, Boutique au-dessus de Tous les écrans et Accueil au-dessus de Chat. Le carrousel Rubriques avance de trois cartes quand la place le permet.
- **Moi → Wallet** · Le bloc Wallet de la page Moi affiche uniquement « Recharger le Wallet » et « Historique du Wallet ». Retirer le raccourci « Moyens de paiement » de ce bloc.
- **En-tête Moi** · Afficher « Profil » et le pictogramme de profil par défaut. Retirer les raccourcis Chat et Réglages de l’en-tête. Le clic sur le pictogramme ouvre le sélecteur de photo JPG, PNG ou WebP de 10 Mo maximum. La photo est recadrée au centre en carré, affichée dans l’avatar et enregistrée localement sur l’appareil dans cette version.
