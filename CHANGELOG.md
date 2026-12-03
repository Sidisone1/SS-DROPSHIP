# Historique des mises à jour

## 2026-12-03

- S2 (US-CAT-05) : annuaire des fournisseurs vérifiés sur le site, avec filtres par pays, catégorie et délai moyen.

## 2026-11-29 — Sprint S2 : catalogue sur le site client (US-CAT-01 à 04)
- Accueil : les catégories et les produits « à la une » viennent désormais du back-office (fin de la liste de catégories codée en dur) ; une catégorie sans produit visible n'apparaît pas ; API injoignable → rien d'inventé.
- `/recherche` : recherche par nom, filtres catégorie et prix (entiers, min ≤ max) ; un lien Alibaba, 1688 ou Trendyol collé est reconnu par la règle partagée `validerLienProduit` et annonce la commande directe à venir (S3), un autre site est refusé avec un message.
- `/produits/[id]` : prix indicatif en FCFA avec la mention « Prix indicatif, confirmé par devis » (absente quand il n'y a pas de prix : « Prix sur devis »), origine en clair, délai estimé ou « communiqué dans le devis », fournisseur validé, variantes.
- Favoris : cœur en formulaire serveur (fonctionne sans JavaScript), page `/favoris`, lien dans l'en-tête ; sans session, passage par la connexion puis **retour automatique sur le produit** (paramètre `suite` ajouté à la connexion, chemins internes uniquement).
- Visuel produit : image https si fournie, sinon l'icône Bogolan de la catégorie (aucune photo inventée). Bouton favori en texte bleu nuit (règle de contraste rouge/blanc de la charte). En-tête ajusté pour tenir sur un écran de 390 px.
- Tests : 9 nouveaux tests du site (règles pures et pages avec API simulée, y compris panne) ; test de l'accueil mis à jour. Parcours navigateur réel `tools/e2e/parcours-s2-site.cjs` (11 étapes, mobile) réussi après `parcours-s2-catalogue.cjs` (13 étapes) ; 9 captures dans `docs/captures/S2/`.


## 2026-11-29 — Sprint S2 : écrans du back-office pour le catalogue (US-CAT-06)
- Module « Catalogue » branché dans le menu du back-office (rôle admin) : onglets Produits, Fournisseurs, Catégories ; listes filtrables par état, recherche de produit, création, pages de modification, boutons Valider / Masquer / Renvoyer en validation limités aux transitions permises (`TRANSITIONS_VALIDATION`).
- Création de produit bloquée tant qu'il n'existe ni catégorie ni fournisseur ; refus « Validez d’abord le fournisseur » affiché ; coordonnées internes signalées comme jamais visibles du client.
- Nouveau cadre commun (`composants/CadreAdmin.tsx`) et contrôle d'accès par rôle (`lib/acces.ts`) ; textes dans `packages/i18n` (clés `admin.catalogue.*`, `validation.*`).
- API : lecture admin d'un produit et d'un fournisseur par identifiant (`GET /admin/catalogue/produits/{id}`, `…/fournisseurs/{id}`), documentées dans OpenAPI et testées.
- Tests : 10 nouveaux tests du back-office (conversion des formulaires, boutons d'état, contrôle du rôle sur chaque page). Un défaut corrigé grâce à eux : doublons de catégories non retirés selon la casse.
- Parcours navigateur réel `tools/e2e/parcours-s2-catalogue.cjs` (12 étapes, base PGlite + API + back-office) : réussi ; captures dans `docs/captures/S2/`.


## 2026-11-29 — Sprint S2 : gestion du catalogue par l'administrateur (US-CAT-06)
- API `admin/catalogue` (rôle admin, double authentification) : catégories (liste, création, modification), fournisseurs et produits (liste filtrable par état, création, modification partielle, changement d'état). Pas de suppression : on masque.
- Fournisseurs et produits sont **toujours créés « à valider »**, même si un autre état est envoyé. Un produit ne peut être validé que si son fournisseur l'est (`fournisseur_non_valide`). Transitions permises codées une seule fois dans `packages/types` (`TRANSITIONS_VALIDATION`, `produitValidable`) — D-028.
- Chaque création, modification et changement d'état est journalisé avec avant/après. Prix indicatif en entier et devise obligatoirement ensemble.
- Masquer un fournisseur retire immédiatement ses produits du site, des catégories et des favoris, sans rien supprimer.
- Premier test sur vraie base du catalogue (`services/api/test/catalogue.e2e.test.ts`, 10 cas) : il couvre aussi les routes client et favoris de la tranche précédente, jusque-là sans test API. Cohérence `EtatValidation` vérifiée entre TypeScript, Prisma et OpenAPI.
- OpenAPI : 10 routes admin et schémas `EtatValidation`, `CategorieAdmin`, `FournisseurAdmin`, `ProduitAdmin`. Restent à faire au S2 : écrans du back-office et du site (accueil, recherche, fiche, favoris).


## 2026-11-28 — Benchmark concurrentiel et API lecture catalogue
- Ajout de `docs/market-research/COMPETITORS_AND_PRODUCT_GAPS.md` : comparaison de Sugargoo, CSSBuy, HooBuy, Superbuy, OrientDig et AllChinaBuy; acteurs émergents signalés séparément; écarts MVP/V2 et priorités, sans reprendre leurs tarifs comme promesses locales.
- Mise à jour de `docs/REPRISE_IA.md` avec l'état de la PR, les dépendances réelles et la feuille de route pour faire évoluer SS DROPSHIP en plateforme complète.
- API NestJS : ajout des routes de lecture catégories, produits filtrés, fiche produit et fournisseurs validés; ajout de la liste des favoris avec stockage persistant et ajout/retrait idempotents.
- Les produits non publiés, les fournisseurs non validés et les prix indicatifs inconnus ne sont pas exposés comme offres achetables; chaque fiche affiche la mention de confirmation par devis.
- Alignement OpenAPI : filtre prix minimum et route de liste des favoris documentés. Les fonctions de commande, devis, paiements, retours, fret et entrepôt restent à implémenter ou à connecter aux partenaires réels.


## 2026-11-28 — Sprint S2 : noyau de règles catalogue
- Ajout de contrats et règles partagés pour la visibilité, les catégories non vides, la recherche insensible aux accents, les filtres de prix indicatif XOF, les liens produit autorisés et les favoris.
- Un produit n'est visible que s'il est publié, dans une catégorie active et associé à un fournisseur validé.
- Les produits sans prix indicatif sont exclus d'un filtre prix ; aucune valeur tarifaire n'est inventée. Le libellé « Prix indicatif, confirmé par devis » est fourni.
- Liens directs limités à HTTPS sur Alibaba, 1688 et Trendyol ; aucun appel réseau.
- Tests ciblés ajoutés. Ce changement ne livre pas encore le CRUD Admin, les endpoints API, les modèles Prisma ni la persistance synchronisée des favoris.


## 2026-11-17 — Initialisation et consolidation
- Dépôt SS-DROPSHIP initialement vide; accès GitHub lecture/écriture vérifié.
- Création du README, cahier des charges, architecture, décisions, roadmap et directives des agents.
- Documentation du système de design et inventaire des 50 étapes.
- Identification des originaux visuels HD non présents dans le dépôt.
- Ajout d'un prototype UI illustratif en HTML (pas l'application finalisée).
- Aucun original HD historique n'a été affirmé transféré sans vérification.

## 2026-11-17 — Maquettes des 33 écrans
- Ajout de `design/prototypes/ecrans.html` : 30 écrans de l'application client et 3 écrans du back-office Admin, dessinés à partir du cahier des charges (accès au compte, accueil, achats, entrepôt et livraison, wallet, compte et services).
- Respect des décisions D-003 (aucun jaune), D-005 (parrainage), D-006 (trois modes), D-008 (crédit après confirmation), D-010 (carton non ouvert, services avancés « Bientôt »), D-012, D-015.
- Proposition à valider : données d'exemple, récompenses de parrainage non chiffrées (M-002). Ne remplace pas les 50 visuels HD de présentation.

## 2026-11-17 — Génération des 50 visuels
- Ajout de 50 PNG 1080 × 1920 dans `design/mockups/exports/` (smartphone 3D central, titre, quatre cartes d'avantages, bandeau de processus ; ordinateur pour les étapes Admin).
- Ajout des sources de génération dans `design/mockups/source/` (modèle HTML et script Playwright).
- `INVENTAIRE_VISUELS.md` réécrit avec le statut réel de chaque visuel : titres 01, 02, 19 retrouvés ; 03–18 proposés ; 20–50 issus de la proposition non validée. Tous « à valider ».
- Ces visuels sont des versions régénérées : ils ne remplacent pas les originaux HD des anciennes conversations (consigne AGENTS n° 5).

## 2026-11-17 — Icônes 3D Bogolan
- Ajout de `design/icons/bogolan/` : 64 icônes 3D style « Collection Bogolan » aux couleurs SS DROPSHIP
  (56 pictogrammes du prototype + 8 icônes de parcours), en 4 planches sources et en PNG 256 × 256.
- Décision D-018 : bande bogolan brun terre autorisée sur les icônes, aucun jaune (D-003 maintenue).
- Scripts de génération et de découpage fournis. Source modifiable dans Figma.
- Statut : **à valider** ; le prototype HTML utilise toujours ses pictogrammes au trait. Aucun code modifié.

## 2026-11-17 — Écrans avec icônes Bogolan
- Ajout de `design/prototypes/ecrans-bogolan.html` : les 33 écrans avec les icônes 3D Bogolan (pastilles,
  barre d'onglets, bouton de discussion, vignettes produits, cartes de services) et une galerie des 64 icônes.
- Les icônes sont lues dans `design/icons/bogolan/png/`. `ecrans.html` (version au trait) est conservé tel quel.
- Version publiée aussi en page Artifact privée pour la visualisation. Statut : **à valider**. Aucun code d'app modifié.

## 2026-11-17 — Icône Devis en FCFA et catalogue d'icônes
- Icône « Devis » régénérée avec un badge FCFA (au lieu de « $ ») ; source `design/icons/bogolan/planches/ss-devis-fcfa.png`.
- Ajout de `packages/ui/icones.mjs` (catalogue sans dépendance : chemin et libellé de chaque icône) et de son test
  `packages/ui/icones.test.mjs` (4 tests, `node --test packages/ui/icones.test.mjs`).
- Icône « Wi-Fi » régénérée : la première version montrait une personne qui se connecte, d'où une erreur sur les fiches
  « Routeur Wi-Fi ». Libellé passé de « Connexion » à « Wi-Fi ». Script `scripts/recadrer_icone_seule.py` ajouté.
- Les apps (`apps/`) n'ont toujours pas de code : rien à brancher pour l'instant.

## 2026-11-17 — Moyens de recharge
- Écran 24 « Recharger » (`design/prototypes/ecrans-bogolan.html`) : Mobile Money, Google Pay, Apple Pay et carte bancaire
  via Stripe, à la demande du propriétaire (décision D-019). PayPal retiré de cet écran.
- Google Pay, Apple Pay et Stripe sont marqués « sous réserve d'intégration » : aucune intégration réelle n'existe.
- Les logos officiels de ces marques ne sont pas utilisés (icônes Bogolan génériques) ; à intégrer depuis leurs kits officiels si besoin.

## 2026-11-17 — Écran de bienvenue
- Écran 01 « Bienvenue » (`design/prototypes/ecrans-bogolan.html`) : les pastilles Chine, Turquie, Dubaï, Europe sont
  regroupées dans une carte « Nos pays d'achat », alignées sur une ligne avec un code pays (CN, TR, AE, EU) aux couleurs
  de la charte. Pas de drapeaux, pour ne pas introduire de jaune (D-003). Demande du propriétaire.

## 2026-11-17 — Visuels 1 à 50 avec les icônes 3D Bogolan
- Les 50 visuels de `design/mockups/exports/` sont régénérés avec les écrans de `ecrans-bogolan.html` et les icônes 3D Bogolan (D-018) dans les cartes d'avantages, la barre d'onglets et les écrans ; mêmes noms de fichiers.
- Visuels 39 et 40 alignés sur D-019 (Mobile Money, carte via Stripe, Google Pay, Apple Pay).
- Modèle `design/mockups/source/visuels-template.html` mis à jour (chemins vers `design/icons/bogolan/png/`). Toujours « à valider ».

## 2026-11-17 — Bogolan comme version de référence
- README et design system : les écrans `ecrans-bogolan.html`, les icônes 3D Bogolan et les visuels Bogolan deviennent la référence ; `ecrans.html` et `index.html` sont gardés comme archives.

## 2026-11-18 — Écrans des étapes 20 à 50 en version Bogolan
- `design/prototypes/ecrans-bogolan.html` passe de 33 à 46 écrans : ajout des écrans 34 à 46, les pages des étapes 20 à 50 qui n'existaient que dans les visuels (colis attendus, photos du colis, poids et volume, historique de l'entrepôt, douane, arrivée dans le pays, confirmation de livraison, fiche fournisseur, recherche internationale, négociation, favoris, moyens de paiement, analytics et traçabilité).
- Tableau de correspondance étape 20–50 → écran, et ancres `#e-1` à `#e-46` sur chaque écran.
- Statut : à valider (données d'exemple).

## 2026-11-18 — Frise bogolan sur les pages 28 à 50
- Écrans des étapes 28 à 50 (`ecrans-bogolan.html`, 22 écrans marqués `bgl`) : frise bogolan (zigzag, point, deux traits, blanc sur brun terre #6B3E26, D-018) sous les en-têtes, au-dessus de la barre d'onglets et de la zone de saisie, au bas des cartes foncées, sur le menu et le titre des écrans Admin ; filet brun sur les encadrés d'état.
- Visuels 28 à 50 régénérés avec ces écrans, une frise sous le titre et en haut du bandeau de processus ; mêmes noms de fichiers.
- Modèle `design/mockups/source/visuels-template.html` : la classe `bgl` s'applique aux visuels 28 à 50. Statut : à valider.

## 2026-11-18 — Frise bogolan sur toutes les pages et tous les visuels
- La frise bogolan s'applique désormais aux 46 écrans et aux 50 visuels (et non plus seulement aux étapes 28 à 50) ; espacement sous les en-têtes resserré.
- Nouveau dossier `design/mockups/ecrans/` : les 46 écrans exportés en PNG, avec un index.

## 2026-11-22 — Icônes Glass, site web et application sur 3 appareils
- Ajout de `design/icons/bogolan/glass/` : les 64 icônes Bogolan sur une tuile de verre givré rendue avec le composant
  Glass Icon d'OriginKit (motif bogolan bleu, brun, crème ; aucun jaune). Décision D-020. Scripts de rendu fournis.
- Ajout de `design/prototypes/site-et-application.html` : le site web et l'application, mis en page pour téléphone (390 px),
  tablette (820 px) et ordinateur (1280 px) par container queries, avec les icônes Glass. Données fictives.
- Canva : copie « SS DROPSHIP — 50 écrans mobiles Bogolan » complétée de 8 pages (site et application sur 3 appareils,
  planche des 64 icônes). L'original Canva n'est pas modifié ; les 50 écrans de la copie gardent les icônes précédentes.
- Statut : **à valider**. Aucun code applicatif modifié.

## 2026-11-22 — Maquettes entièrement interactives
- `design/prototypes/site-et-application.html` : couche d'interactions sur tous les éléments (470) — devis express qui
  recalcule le total en FCFA, menu replié, onglets de l'application, puces et choix de paiement sélectionnables,
  interrupteurs, retour à l'écran précédent, barre d'onglets qui mène à la bonne partie, icônes agrandies au clic,
  message de confirmation à chaque action, accessible au clavier. Demande du propriétaire (commentaire sur la page).
- Données fictives ; aucun paiement ni appel réseau simulé comme réel (AGENTS n° 8).

## 2026-11-23 — Procédure d'équipe et prompts par rôle
- Ajout de `docs/equipe/PROCEDURE_EQUIPE.md` : rôles transverses et métier (sourcing, entrepôt, logistique, paiements,
  comptable), équipe minimale, matrice RACI, phases et portes de validation, Definition of Ready / Done, rituels,
  plan de sprints S0–S12 du MVP, parcours critiques à tester, indicateurs, risques.
- Ajout de `docs/equipe/PROMPTS_EQUIPE.md` : bloc commun avec les règles non négociables, prompt chef d'orchestre,
  21 prompts de rôle et prompt de revue de conformité.
- Ajout de `docs/equipe/equipe.test.mjs` (6 tests, `node --test docs/equipe/equipe.test.mjs`) : palette, absence de jaune,
  parrainage, webhook, carton fermé, présence de chaque rôle et des sprints.
- Registre : nouveau point ouvert M-009 (stack technique proposée, non installée). README : liens ajoutés.
- Statut : **proposition à valider**. Aucun code applicatif modifié.

## 2026-11-23 — Phase 1 : arbitrages
- Ajout de `docs/decisions/ARBITRAGES_PHASE1.md` : options, avantages, inconvénients et recommandation pour M-001 à M-009
  et pour le pays de lancement ; vérification publique des prestataires (Stripe absent en direct en Côte d'Ivoire, au Ghana
  et en Guinée ; Paystack en Côte d'Ivoire et au Ghana ; CinetPay en zone BCEAO ; Orange Money Web Payment au Mali).
- Décisions du propriétaire enregistrées : D-021 (Mali en premier, puis Côte d'Ivoire, Guinée, Ghana), D-022 (modèle
  hybride), D-023 (parrainage : % des frais de service sur 12 mois), D-024 (stack TypeScript). M-001, M-002, M-009 levés.
- Cahier des charges § 1, procédure et prompts alignés sur le lancement au Mali. Tests : 7 dans `docs/equipe/equipe.test.mjs`.
- Aucune intégration de paiement n'est contractée ni testée ; impact sur D-019 à arbitrer (M-004).

## 2026-11-23 — Phase 2 : backlog du MVP
- Ajout de `docs/requirements/BACKLOG_MVP.md` : 82 user stories réparties en 12 épopées (socle, comptes et parrainage,
  catalogue, trois modes de demande, devis, commandes, wallet, entrepôt carton fermé, transport, communication,
  administration, qualité et lancement) et hors MVP ; priorités MoSCoW, sprints S0–S12, critères « Étant donné… quand…
  alors… » ; machines à états (commande, paiement, colis) ; dépendances externes par sprint. Adapté au lancement au Mali.
- Nouvelles hypothèses H-01 à H-05 tracées dans le backlog et le registre (à valider).
- Ajout de `docs/requirements/backlog.test.mjs` (9 tests) : structure, parrainage, webhook, carton fermé, options V2, Mali.
- Statut : **à valider**. Aucun code applicatif modifié.

## 2026-11-23 — Phase 4 : architecture
- D-025 : hypothèses H-01 à H-05 validées par le propriétaire ; backlog MVP passé au statut « validé ».
- `packages/types` : machines à états (commande, paiement, colis), calculs monétaires entiers (frais de service, conversion,
  poids taxable, fret), récompense de parrainage (D-023), options V2 verrouillées, interfaces des prestataires.
  22 tests (`node --test "packages/types/src/**/*.test.ts"`), dont la cohérence des états avec la base et l'API ; types vérifiés par `tsc` strict.
- `services/api/prisma` : schéma v1 (42 tables, validé par Prisma 7.10.1), migration initiale, migration de protections
  (ledger et audit en écriture seule, partie double, solde client non négatif, options V2 verrouillées, Mali seul pays ouvert),
  10 tests sur PostgreSQL embarqué (PGlite).
- `docs/architecture/openapi.yaml` : contrat d'API du MVP (comptes, parrainage, catalogue, demandes, commandes, wallet,
  webhooks, entrepôt, transport, support, back-office), validé par Redocly sans avertissement.
- ADR-001 à ADR-004 : stack, wallet et webhooks, prestataires, sécurité. `.gitignore` et `.env.example` ajoutés.
- Aucune intégration externe réelle ; aucun code NestJS, web ou mobile (sprint S0).

## 2026-11-23 — Sprint S0 (socle, sans hébergement)
- Monorepo pnpm + Turborepo, lint Biome, TypeScript 5.9 strict, CI GitHub Actions (lint, typecheck, tests, build ;
  aucun déploiement : hébergement reporté par le propriétaire). Dépendances figées sur des versions publiées depuis ≥ 2 semaines.
- `packages/config` (pays, Mali seul ouvert, drapeaux V2 désactivés), `packages/i18n` (FR/EN avec repli),
  `packages/ui/src/tokens.ts` (palette, rôles, contrastes WCAG testés ; blanc sur rouge limité au grand texte gras).
- `services/api` : NestJS 12 compilé par SWC, Prisma 7 (adaptateur pg), routes `/v1/sante` et `/v1/pays`, journal d'audit
  avec masquage des champs sensibles, filtre d'erreurs (transition interdite et option V2 → 409). Vérifié de bout en bout
  contre un serveur PostgreSQL migré (PGlite). 10 tests vitest + 10 tests de base.
- `apps/web` : Next.js 16, accueil (trois modes, catégories, chat flottant, frise bogolan, icônes 3D) et inscription en
  aperçu (code de parrainage facultatif, Mali par défaut ; envoi activé en S1). Build de production et 3 tests.
- Reprise : `docs/REPRISE_IA.md`, `CLAUDE.md`, `GEMINI.md`, ajout à `AGENTS.md` (règles 13 à 15, sans modifier les 12 premières).
- Restent en S0 : back-office et application mobile ; environnements et observabilité après choix de l'hébergeur.

## 2026-11-23 — Sprint S0 : back-office et application mobile
- `apps/admin` : Next.js 16, connexion avec champ de double authentification (aperçu, activée en S1), tableau de bord des
  modules par rôle sans chiffres inventés, `noindex`. Build et 5 tests.
- `apps/mobile` : Expo 57 / React Native 0.86 / Expo Router, 5 onglets (Accueil, Commandes, Entrepôt, Wallet, Compte),
  chat flottant, icônes Bogolan, prestations V2 « Bientôt disponible » non cliquables, parrainage dans le compte.
  Export web Metro réussi, 6 tests ; versions de reanimated, worklets et metro-config figées sur celles d'Expo 57.
- Typographie : espaces insécables avant « ? » dans les textes français.
- Vérification complète : lint Biome OK ; `turbo run typecheck test build` 21/21 sans cache.
- Captures du code réel : `docs/captures/S0/`. Reste en S0 : environnements et observabilité (hébergement à choisir).

## 2026-11-23 — Sprint S1 : première brique d'inscription (US-AUT-01)
- Ajout de `packages/types/src/inscription.ts` : validation réutilisable des champs d'inscription pour le Mali, normalisation du numéro +223 au format E.164, e-mail en minuscules, code de parrainage facultatif en majuscules, contrôle des mots de passe concordants et de l'acceptation des CGU.
- Export de `validerInscription` et `normaliserTelephoneMali` depuis `@ss-dropship/types` pour les futures applications et l'API.
- Ajout de `packages/types/src/inscription.test.ts` (9 cas automatisés) couvrant inscriptions valides, champs facultatifs et erreurs de validation.
- **Limite :** pas de création de compte, d'API d'inscription, de SMS, de stockage de mot de passe ou de contrôle d'unicité ; le formulaire web reste désactivé. La validation du code parrain, l'anti-auto-parrainage et le contrôle du compte existant seront faits côté serveur lors de l'implémentation de S1.
- Tests ajoutés au dépôt, mais **exécution CI non confirmée dans cette intervention**.

## 2026-11-23 — Sprint S1 : sécurité des mots de passe
- `services/api/src/auth/mots-de-passe.ts` : dérivation asynchrone scrypt avec sel aléatoire de 128 bits et paramètres bornés ; vérification avec `timingSafeEqual`, format d'empreinte versionné.
- `services/api/test/mots-de-passe.test.ts` : 4 tests couvrant empreinte non réversible, sel aléatoire, secret erroné, entrées invalides et rejet des paramètres scrypt non conformes.
- Aucune route publique n'a encore été ouverte ; l'inscription reste désactivée jusqu'à ce que la vérification de contact et les limites de tentatives soient intégrées.
- Tests ajoutés à la suite Vitest existante, **exécution de la CI non confirmée**.

## 2026-11-23 — Sprint S1 : comptes, vérification, sessions et parrainage

- API NestJS : `AuthModule`, `AuthController` et `AuthService` ajoutés ; persistance transactionnelle des comptes dans PostgreSQL/Prisma avec état `a_verifier`, mot de passe scrypt, code de parrainage propre à chaque compte et relation parrain-filleul atomique.
- OTP : codes à six chiffres, empreinte HMAC-SHA256 avec secret serveur obligatoire `SS_OTP_PEPPER`, expiration 10 min, 5 tentatives maximum ; renvoi avec délai 60 s et invalidation des anciens codes.
- Transport : `NotificationAuthService` relaie les SMS et e-mails via des passerelles HTTPS privées, paramétrées par environnement. Le service refuse explicitement l'activation sans secret ou sans prestataire ; aucun faux envoi.
- Sessions : jetons opaques aléatoires, seule leur empreinte SHA256 est stockée dans la table `Session` ; expiration à sept jours, authentification Bearer, récupération du profil et révocation. Les comptes non vérifiés ou administrateurs sans MFA ne peuvent pas se connecter.
- Parrainage : consultation du code et nombre de filleuls ; `ParrainageRecompenseService` prépare les récompenses éligibles à la livraison avec 5 % des frais de service et idempotence par commande, en état `en_revue`. AUCUN crédit wallet ni versement avant l'implémentation sécurisée du ledger.
- Tests ajoutés : `auth-s1.test.ts`, `notification-auth.test.ts`, `parrainage-recompense.test.ts`. Documentation API et `.env.example` mis à jour.
- Limites : fournisseur SMS/e-mail réel non configuré ; pas de MFA admin ni de limitation distribuée des connexions ; déclenchement automatique depuis le workflow commande S5 et règlement comptable S6 à intégrer ; alignement OpenAPI access/refresh restant à faire. **Compilation, lint et CI à confirmer**.
## 2026-11-24 — Sprint S1 : comptes et parrainage
- API : inscription avec code de parrainage facultatif (parrain actif uniquement), vérification par code (6 chiffres,
  10 min, 5 essais puis blocage 15 min), renvoi, connexion par téléphone ou email, sessions renouvelées par rotation
  avec détection de réutilisation, mot de passe oublié, profil, adresses, espace parrainage, export et suppression
  (anonymisation) des données, rôles et suspension, double authentification TOTP obligatoire pour le personnel.
  Garde globale qui refuse par défaut. Migration `20261124000000_comptes_s1`. Script `creer-admin`.
- Notifications : prestataire de test `sandbox_journal` (aucun SMS réel ; refusé en production). Point ouvert M-010.
- Site : inscription, vérification, connexion, mot de passe oublié, espace compte et parrainage (copie du code et du
  lien), jetons en cookies httpOnly, en-tête « Mon compte » une fois connecté. Les champs restent saisis après une erreur.
- Back-office : connexion avec code de double authentification, activation à la première connexion, tableau de bord
  protégé et filtré par rôle.
- Contrat OpenAPI complété ; nouveau test de cohérence routes ↔ contrat (il a révélé `/sante` et `/pays` non documentées).
- Tests : 73 tests API (dont 21 de bout en bout sur PostgreSQL embarqué et 18 de sécurité, vecteurs RFC 6238), 10 tests
  de base, parcours navigateur site et back-office (`tools/e2e/`). Décision D-026.

## 2026-11-24 — Réunion des deux versions du sprint S1 (D-027)
- Constat : une autre version du sprint S1 avait été publiée directement sur `main` en parallèle de la PR #14.
- Base conservée : version complète de la PR #14. Apports intégrés de la version de `main` : prestataire
  `PasserelleHttps` (SMS / email réels par passerelle HTTPS, aucun faux envoi, configuration refusée si invalide),
  règle « un seul contact à l'inscription », `ParrainageRecompenseService` (récompense « en revue » après livraison,
  sans crédit wallet), validation partagée `validerInscription` utilisée par le site.
- Retirés car redondants : hachage scrypt, ancien `auth.module` / `auth.service`, `notification-auth.service`
  (devenu `PasserelleHttps`), `SS_OTP_PEPPER` (remplacé par une clé dérivée d'`APP_SECRET`). Leurs cas de test ont été
  repris (`test/passerelle-https.test.ts`, `test/parrainage-recompense.test.ts`, `packages/types/src/inscription.test.ts`).
- Tests API : 82 (dont 21 de bout en bout sur PostgreSQL embarqué) + 10 tests de base.
