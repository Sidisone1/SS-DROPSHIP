# Déploiement Staging SS DROPSHIP — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rendre apps/web et apps/admin accessibles en ligne via Vercel, avec l'API NestJS sur Railway et PostgreSQL sur Supabase.

**Architecture:** Trois projets indépendants — Supabase (PostgreSQL managé), Railway (serveur NestJS persistant), deux projets Vercel (Next.js). Les apps web passent leurs requêtes API côté serveur via la variable `API_URL`. Aucun code ne change : seule la configuration des plateformes est créée.

**Tech Stack:** Vercel MCP, Supabase MCP, Railway CLI ou web UI, Prisma CLI, pnpm + Turborepo

**Spec:** `docs/superpowers/specs/2026-12-02-deploiement-staging-design.md`

## Global Constraints

- Node ≥ 22.18, pnpm 10 (fixés dans `.nvmrc` et `package.json`)
- `NOTIFICATIONS=sandbox_journal` — jamais de vraie passerelle SMS en staging
- `APP_SECRET` ≥ 32 caractères aléatoires — généré, jamais commité dans Git
- Aucun fichier `.env` commité
- Build Vercel depuis la **racine du monorepo** (pas depuis `apps/web`) pour accéder à `design/icons/`
- Commande build web : `pnpm turbo run build --filter=@ss-dropship/web`
- Commande build admin : `pnpm turbo run build --filter=@ss-dropship/admin`
- `DATABASE_URL` : connexion directe Supabase (pas le pooler PgBouncer — Prisma Migrate en a besoin)

## Review Focus

- Connexion croisée web→API : si `API_URL` pointe vers le mauvais endpoint, l'inscription échoue silencieusement côté serveur. Vérifier : le formulaire d'inscription renvoie une vraie erreur ou redirige vers `/verification`.
- Variable `URL_WEB` sur Railway : manquante ou incorrecte, l'API refuse de démarrer (validation Zod). Vérifier : logs Railway au démarrage.
- Prisma Migrate vs pooler : si `DATABASE_URL` pointe vers le pooler (port 6543), `migrate deploy` échoue. Vérifier : utiliser le port 5432 (connexion directe).
- Build icons manquant : si `design/icons/bogolan/png/` est vide ou absent dans le contexte Vercel, le build réussit mais les icônes manquent. Vérifier : vérifier la présence des fichiers dans ce dossier avant de lancer le build.
- PORT Railway : NestJS écoute sur `config.PORT` (variable `PORT` injectée par Railway). Si Railway ne l'injecte pas, l'app écoute sur 3000 mais Railway expose un autre port. Vérifier : URL Railway retourne HTTP 200.

---

### Task 1 : Générer APP_SECRET et vérifier les icons

**Files:**
- Aucun fichier créé ou modifié — collecte de valeurs et vérification uniquement.

**Interfaces:**
- Produit : valeur `APP_SECRET` (32+ caractères base64), utilisée dans Task 4.
- Produit : confirmation que `design/icons/bogolan/png/` contient des fichiers PNG.

- [ ] **Étape 1 : Générer APP_SECRET**

```bash
openssl rand -base64 32
```
Copier la valeur produite. Elle sera utilisée dans Task 4 (Railway env vars). Ne jamais la commiter.

- [ ] **Étape 2 : Vérifier la présence des icônes**

```bash
ls /home/user/SS-DROPSHIP/design/icons/bogolan/png/ | head -5
```
Résultat attendu : liste de fichiers `.png`. Si vide → les icônes sont absentes, le build web produira des images manquantes (non bloquant pour le staging fonctionnel).

- [ ] **Étape 3 : Commit de vérification (aucun changement de code)**

Aucun commit à faire — cette tâche ne modifie rien.

---

### Task 2 : Créer le projet Supabase et obtenir DATABASE_URL

**Files:**
- Aucun fichier modifié. La valeur DATABASE_URL est notée pour Task 3 et Task 4.

**Interfaces:**
- Produit : `DATABASE_URL` (format `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres` — connexion directe port 5432)

- [ ] **Étape 1 : Créer le projet Supabase via MCP**

Appeler `mcp__Supabase__create_project` avec :
- `name` : `ss-dropship-staging`
- `region` : `eu-west-2` (Paris) ou `us-east-1`
- `plan` : `free`

Attendre que le projet soit en état `ACTIVE_HEALTHY` (peut prendre 1–2 min — vérifier avec `mcp__Supabase__get_project`).

- [ ] **Étape 2 : Récupérer l'URL de connexion directe**

Appeler `mcp__Supabase__get_project` pour récupérer le `id` du projet.

La `DATABASE_URL` directe (port 5432) est :
```
postgresql://postgres.[PROJECT_ID]:[DB_PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
```
Le mot de passe a été défini à la création. Si inconnu, le régénérer dans le dashboard Supabase → Settings → Database → Reset database password.

- [ ] **Étape 3 : Vérifier la connexion**

```bash
DATABASE_URL="postgresql://..." pnpm --filter @ss-dropship/api exec prisma db execute --stdin <<< "SELECT 1;"
```
Résultat attendu : succès sans erreur.

---

### Task 3 : Appliquer les migrations Prisma sur Supabase

**Files:**
- Aucun fichier modifié. Les migrations dans `services/api/prisma/migrations/` sont appliquées sur la base distante.

**Interfaces:**
- Consomme : `DATABASE_URL` depuis Task 2.
- Produit : schéma complet en base (toutes les tables SS DROPSHIP créées).

- [ ] **Étape 1 : Générer le client Prisma**

```bash
cd /home/user/SS-DROPSHIP
DATABASE_URL="postgresql://..." pnpm --filter @ss-dropship/api exec prisma generate
```
Résultat attendu : `Generated Prisma Client`.

- [ ] **Étape 2 : Lancer les migrations**

```bash
DATABASE_URL="postgresql://..." pnpm --filter @ss-dropship/api exec prisma migrate deploy
```
Résultat attendu : `All migrations have been successfully applied.`

- [ ] **Étape 3 : Vérifier les tables dans Supabase**

Appeler `mcp__Supabase__list_tables` avec le `project_id` obtenu en Task 2.
Résultat attendu : tables `Utilisateur`, `Session`, `Parrainage`, `LedgerEntry`, `AuditEntry`, etc.

- [ ] **Étape 4 : Vérifier la protection du ledger**

```bash
DATABASE_URL="postgresql://..." pnpm --filter @ss-dropship/api exec prisma db execute --stdin <<< \
  "DELETE FROM \"LedgerEntry\" LIMIT 1;"
```
Résultat attendu : erreur `permission denied` (protections ADR-002 actives).

---

### Task 4 : Déployer apps/web sur Vercel

**Files:**
- Aucun fichier de code modifié.
- Le projet Vercel est configuré via MCP (settings stockés chez Vercel).

**Interfaces:**
- Consomme : `API_URL` = URL Railway de Task 5 (si Task 5 faite avant) **ou** placeholder temporaire.
- Produit : URL publique `https://ss-dropship-web-[hash].vercel.app`

- [ ] **Étape 1 : Vérifier la connexion Vercel**

Appeler `mcp__Vercel__list_projects` — doit répondre sans erreur.

- [ ] **Étape 2 : Créer le projet Vercel pour apps/web**

Charger le schéma : `ToolSearch("select:mcp__Vercel__create_git_project")`

Appeler `mcp__Vercel__create_git_project` avec :
- `name` : `ss-dropship-web`
- `gitRepository` : `{ type: "github", repo: "Sidisone1/SS-DROPSHIP" }`
- `framework` : `nextjs`
- `buildCommand` : `pnpm turbo run build --filter=@ss-dropship/web`
- `outputDirectory` : `apps/web/.next`
- `installCommand` : `pnpm install --frozen-lockfile`
- `rootDirectory` : `""` (racine du monorepo)
- `nodeVersion` : `22.x`

- [ ] **Étape 3 : Ajouter la variable API_URL**

Charger : `ToolSearch("select:mcp__Vercel__create_project_env")`

Appeler `mcp__Vercel__create_project_env` :
- `projectId` : ID du projet créé à l'étape 2
- `key` : `API_URL`
- `value` : URL Railway de Task 5 (ex : `https://ss-dropship-api.up.railway.app/v1`) — ou placeholder `http://localhost:3000/v1` si Task 5 n'est pas encore faite
- `target` : `["production", "preview"]`
- `type` : `plain`

- [ ] **Étape 4 : Déclencher un premier déploiement**

Charger : `ToolSearch("select:mcp__Vercel__create_deployment")`

Appeler `mcp__Vercel__create_deployment` avec `gitSource` pointant vers la branche `main` ou `claude/zealous-johnson-97po6b`.

- [ ] **Étape 5 : Vérifier le déploiement**

Charger : `ToolSearch("select:mcp__Vercel__get_deployment")`

Surveiller avec `mcp__Vercel__get_deployment` jusqu'à `state: "READY"`.

Résultat attendu : URL accessible, page d'accueil SS DROPSHIP visible.

---

### Task 5 : Déployer apps/admin sur Vercel

**Files:**
- Même logique que Task 4, projet séparé.

**Interfaces:**
- Produit : URL publique `https://ss-dropship-admin-[hash].vercel.app`

- [ ] **Étape 1 : Créer le projet Vercel pour apps/admin**

Même appel que Task 4 Étape 2 avec :
- `name` : `ss-dropship-admin`
- `buildCommand` : `pnpm turbo run build --filter=@ss-dropship/admin`
- `outputDirectory` : `apps/admin/.next`

- [ ] **Étape 2 : Ajouter la variable API_URL**

Même appel que Task 4 Étape 3 avec le `projectId` de l'admin.

- [ ] **Étape 3 : Déclencher et vérifier le déploiement**

Même vérification que Task 4 Étape 4–5.
Résultat attendu : page de connexion back-office visible.

---

### Task 6 : Déployer l'API NestJS sur Railway

**Files:**
- Aucun fichier de code modifié.
- Railway détecte automatiquement Node.js + pnpm via `pnpm-workspace.yaml`.

**Interfaces:**
- Consomme : `DATABASE_URL` (Task 2), `APP_SECRET` (Task 1), URL web Vercel (Task 4).
- Produit : URL publique Railway (ex : `https://ss-dropship-api.up.railway.app`)

> Railway CLI n'est pas installé dans ce conteneur. Les étapes suivantes se font via le dashboard Railway (railway.app) ou via CLI installé localement par le propriétaire.

- [ ] **Étape 1 : Créer un compte Railway et un projet**

Aller sur [railway.app](https://railway.app) → New Project → Deploy from GitHub repo → `Sidisone1/SS-DROPSHIP`.

- [ ] **Étape 2 : Configurer le service API**

Dans les settings du service Railway :
- **Root Directory** : `services/api`
- **Build Command** : `pnpm install --frozen-lockfile && pnpm build`
- **Start Command** : `pnpm start` (= `node dist/main.js`)
- **Watch Paths** : `services/api/**`

- [ ] **Étape 3 : Ajouter les variables d'environnement Railway**

Dans Railway → Variables → ajouter :

| Clé | Valeur |
|-----|--------|
| `DATABASE_URL` | Connexion directe Supabase (Task 2) |
| `APP_SECRET` | Valeur générée en Task 1 |
| `URL_WEB` | URL Vercel apps/web (Task 4) |
| `NOTIFICATIONS` | `sandbox_journal` |
| `NODE_ENV` | `production` |

- [ ] **Étape 4 : Déclencher le déploiement et vérifier**

Railway démarre automatiquement après ajout des variables.

Vérifier dans les logs Railway :
```
API SS DROPSHIP v... à l'écoute sur le port [PORT]
```
Résultat attendu : log de démarrage présent, aucune erreur Zod (validation config).

- [ ] **Étape 5 : Tester l'endpoint de santé**

```bash
curl https://[URL-RAILWAY]/v1/sante
```
Résultat attendu : réponse HTTP 200 (ou 404 si la route n'existe pas — l'important est que le serveur réponde).

---

### Task 7 : Finaliser les URLs croisées et tester le parcours complet

**Files:**
- Aucun fichier de code modifié.

**Interfaces:**
- Consomme : URL Railway (Task 6), URL Vercel web (Task 4).

- [ ] **Étape 1 : Mettre à jour API_URL sur Vercel si placeholder**

Si `API_URL` a été mis en placeholder en Task 4, le mettre à jour avec l'URL Railway réelle via `mcp__Vercel__edit_project_env`.

Redéployer : `mcp__Vercel__create_deployment`.

- [ ] **Étape 2 : Mettre à jour URL_WEB sur Railway si nécessaire**

Si `URL_WEB` n'était pas encore connue à Task 6, l'ajouter maintenant dans Railway → Variables.
Railway redémarrera automatiquement.

- [ ] **Étape 3 : Tester le parcours inscription**

Ouvrir l'URL Vercel apps/web → page d'inscription → remplir le formulaire.
Résultat attendu : redirection vers `/verification?u=...&canal=...`

- [ ] **Étape 4 : Récupérer le code de vérification dans les logs Railway**

Dans Railway → Logs, chercher une ligne du type :
```
[sandbox_journal] Code de vérification pour [telephone/email] : 123456
```
Saisir ce code sur `/verification`.
Résultat attendu : redirection vers `/connexion?verifie=1`.

- [ ] **Étape 5 : Tester la connexion et le compte**

Se connecter avec les identifiants créés → accéder à `/compte`.
Résultat attendu : page compte visible avec le nom de l'utilisateur.

- [ ] **Étape 6 : Tester le back-office**

Créer un admin via le script :
```bash
# En local avec DATABASE_URL Supabase
DATABASE_URL="..." ADMIN_EMAIL="admin@test.com" ADMIN_MOT_DE_PASSE="Admin1234!" \
  node services/api/dist/scripts/creer-admin.js
```
Se connecter sur l'URL Vercel apps/admin.
Résultat attendu : tableau de bord back-office visible.

- [ ] **Étape 7 : Commit final**

```bash
git add -A
git commit -m "chore: déploiement staging — Vercel + Supabase + Railway"
git push origin claude/zealous-johnson-97po6b
```
