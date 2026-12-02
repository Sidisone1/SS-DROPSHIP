# Déploiement staging SS DROPSHIP — Document de design

**Date :** 2026-12-02  
**Auteur :** IA (approuvé par le propriétaire)

---

## Intention et pourquoi

Rendre le site client et le back-office SS DROPSHIP accessibles en ligne pour permettre au
propriétaire de tester le parcours utilisateur sans faire tourner de serveur en local.
Ce n'est pas un déploiement de production — pas de domaine personnalisé, pas de vrai SMS.

---

## Objectifs

- `apps/web` accessible à une URL Vercel publique
- `apps/admin` accessible à une URL Vercel publique
- `services/api` (NestJS) tournant sur Railway, connecté aux deux apps
- PostgreSQL sur Supabase avec le schéma Prisma appliqué (migrations)
- Mode `sandbox_journal` conservé (codes de vérification écrits dans les logs)

## Non-objectifs

- Domaine personnalisé (ssdropship.com)
- Fournisseur SMS réel (M-010 pas encore contracté)
- Application mobile (Expo)
- Observabilité / Sentry (US-SOC-07, bloqué hébergeur)
- Workers BullMQ (S6+)

## Anti-objectifs

- Aucun secret (clés, mots de passe) dans Git
- Aucun webhook de paiement simulé
- Aucune donnée utilisateur réelle exposée

---

## Contraintes

- Monorepo pnpm 10 + Turborepo 2 — les commandes de build doivent partir de la racine
- `apps/web` copie les icônes depuis `design/icons/bogolan/png/` avant le build — le checkout doit inclure ce dossier
- `API_URL` est une variable côté serveur (non exposée au navigateur) — elle doit pointer vers Railway
- Node ≥ 22.18 requis
- `APP_SECRET` doit être une chaîne aléatoire de ≥ 32 caractères (généré localement, jamais dans Git)

---

## Approches considérées

| | A — Vercel + Supabase + Railway | B — Tout Vercel | C — Next.js seul + API locale |
|---|---|---|---|
| Adapté à NestJS | ✅ serveur persistant | ❌ serverless = refactoring | ✅ local |
| Gratuit | ✅ | ⚠️ Vercel Postgres payant | ✅ |
| Partage possible | ✅ | ✅ | ❌ dépend de la machine |
| Complexité config | Moyenne | Élevée | Faible |

**Approche retenue : A** — choisie par le propriétaire.

---

## Ce qui se construit

### 1. Base de données — Supabase

- Créer un projet Supabase (région `eu-west-2` Paris ou `us-east-1`)
- Récupérer `DATABASE_URL` (connexion directe PostgreSQL, pas le pooler)
- Appliquer les migrations Prisma : `pnpm --filter @ss-dropship/api exec prisma migrate deploy`

### 2. API — Railway

- Projet Railway lié au dépôt GitHub `sidisone1/ss-dropship`
- Répertoire racine : `services/api`
- Build : `pnpm install --frozen-lockfile && pnpm build`
- Démarrage : `node dist/main.js`
- Variables d'environnement Railway :
  - `DATABASE_URL` ← depuis Supabase
  - `APP_SECRET` ← chaîne aléatoire 32+ car. (générée ici)
  - `URL_WEB` ← URL Vercel de apps/web (à renseigner après création)
  - `NOTIFICATIONS=sandbox_journal`
  - `PORT=3000` (Railway l'injecte automatiquement, mais à vérifier)

### 3. Site client — Vercel project #1

- Racine du monorepo (pas `apps/web`) pour que pnpm accède aux packages internes
- Commande de build : `pnpm turbo run build --filter=@ss-dropship/web`
- Répertoire de sortie : `apps/web/.next`
- Framework : Next.js (détection auto)
- Variable d'environnement Vercel :
  - `API_URL=https://<railway-url>/v1`

### 4. Back-office — Vercel project #2

- Même logique, filtre `@ss-dropship/admin`
- Répertoire de sortie : `apps/admin/.next`
- Variable d'environnement Vercel :
  - `API_URL=https://<railway-url>/v1`

---

## Ordre d'exécution

1. Créer le projet Supabase → obtenir `DATABASE_URL`
2. Lancer les migrations Prisma sur cette base
3. Créer le projet Railway → configurer les env vars (sauf `URL_WEB`)
4. Créer le projet Vercel #1 (web) → noter l'URL générée
5. Créer le projet Vercel #2 (admin) → noter l'URL générée
6. Mettre à jour `URL_WEB` sur Railway avec l'URL web Vercel

---

## Ce qui reste au builder

- Générer `APP_SECRET` (openssl rand -base64 32)
- Vérifier que Railway détecte pnpm et Node 22 correctement (sinon, ajouter un Dockerfile)
- Vérifier le comportement du `pnpm icones` lors du build Vercel (icons dans `design/`)
- Tester le parcours inscription → vérification → connexion sur l'URL staging
