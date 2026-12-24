# TunisiaClaim — Déploiement cloud 100 % sans PC (Supabase + Railway + Vercel)

> Principe : le site reste en ligne **PC éteint**. Base + photos chez **Supabase** (gratuit),
> backend **Railway**, frontend **Vercel**. Le code est préparé ; seuls les **comptes gratuits**
> et les clés (à ne pas partager dans le code) appartiennent à l'utilisateur.

## 0. Ce qui est déjà préparé dans le code

| Élément | Fait |
|---|---|
| Backend | `SupabaseStorageService` (actif si `STORAGE_PROVIDER=supabase` ; MinIO reste le défaut local). `ComplaintService` dépend de l'interface `StorageService`. Port via `${PORT}` (Railway). Dockerfile existant (`backend/Dockerfile`). |
| Frontend prod | `environment.prod.ts` : `demoFallback: false` (vraies données), `apiUrl: '/api/v1'` (relatif → proxy Vercel ci-dessous). |
| Vercel | `frontend/vercel.json` : build Angular → `dist/frontend/browser`, **rewrite `/api/*` → domaine Railway** (remplacer `VOTRE-SERVICE.up.railway.app`), fallback SPA. |
| Variables | `.env.cloud.example` (à traduire en variables Railway — jamais commiter les valeurs). |
| Git | `.gitignore` racine (`.env`, `node_modules`, `dist`, `target` exclus). |

> Note SSR : sur Vercel le front est servi en **statique** (routes pré-rendues au build + hydratation/CSR ensuite).
> Le rendu SSR par requête (Express) reste disponible via le Dockerfile front (local/Railway), non utilisé sur Vercel.
> Les appels API passent par le rewrite Vercel → Railway, donc les cookies refresh httpOnly fonctionnent sur le même domaine front.

## 1. Supabase (base de données + photos) — à faire par l'utilisateur (~10 min)

1. https://supabase.com → **Start your project** → connexion GitHub/Google/e-mail.
2. **New project** : nom `tunisiaclaim`, mot de passe DB fort (**le sauvegarder**), région la plus proche
   (ex. `eu-west-3 Paris` ou `eu-central-1 Frankfurt`), **Create project** → attendre le statut *Active*.
3. **Récupérer la connexion JDBC** : *Project Settings → Database → Connection string (URI)*, mode **Session / direct**
   (port **5432**, pas le pooler 6543 — Flyway a besoin d'une connexion directe pour ses DDL).
   Convertir l'URI `postgresql://...` en JDBC :
   `jdbc:postgresql://db.<PROJECT_REF>.supabase.co:5432/postgres?sslmode=require`
   (utilisateur : `postgres`).
4. **Créer le bucket photos** : *Storage → New bucket* → nom `complaint-photos` → **Public** activé → Create.
   (Le backend peut aussi tenter de le créer via l'API avec la clé service_role.)
5. **Récupérer les clés** : *Project Settings → API* :
   - **Project URL** (`https://<ref>.supabase.co`) → `SUPABASE_URL`
   - **service_role secret** → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ **ultra secrète** : serveur uniquement, jamais dans le front ni dans Git.

## 2. GitHub (dépôt du code) — requis par Railway/Vercel

```bash
cd C:\Users\trabe\OneDrive\Bureau\PROJECTS\TunisiaClaim
git init
git add -A            # .env est ignoré grâce au .gitignore — vérifier : git status
git commit -m "TunisiaClaim — plateforme complète (Angular SSR + Spring Boot)"
```
Puis sur github.com : **New repository** `tunisiaclaim` → suivre les commandes `git remote add origin ...` + `git push`.
⚠️ Vérifier qu'aucun `.env` n'est dans les fichiers commités avant de pousser.

## 3. Railway (backend) — à faire par l'utilisateur (~10 min)

1. https://railway.com → **Login with GitHub**.
2. **New Project → Empty Project** (ou *Deploy from GitHub repo* directement).
3. Dans le projet : **service backend** → *Settings → Source* : lien vers le dépôt GitHub,
   **Root Directory** = `/backend` (le Dockerfile y est détecté automatiquement).
4. **Variables** (*Settings → Variables*) — copier `.env.cloud.example` en remplaçant les valeurs :
   `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (32+ caractères aléatoires), `COOKIE_SECURE=true`,
   `STORAGE_PROVIDER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=complaint-photos`…
   (Ne pas définir `PORT` : Railway le fournit.)
5. **Networking → Generate Domain** : noter l'URL publique, ex. `https://tunisiaclaim-production.up.railway.app`.
6. Premier déploiement : suivre les logs — Flyway applique V1→V5 sur Supabase, puis `Started TunisiaClaimApplication`.
   C'est aussi la **première compilation réelle** du backend (voir risques docs/03 §6, docs/07 §4) : en cas d'erreur, copier les logs ici.

## 4. Vercel (frontend) — à faire par l'utilisateur (~10 min)

1. https://vercel.com → **Login with GitHub** → **Add New → Project** → importer le même dépôt.
2. **Root Directory** = `frontend` (le `vercel.json` y définit build/output/rewrites automatiquement).
3. Avant le premier déploiement (ou juste après via commit), remplacer dans **`frontend/vercel.json`**
   `VOTRE-SERVICE.up.railway.app` par le **domaine Railway** réel, puis committer/pousser (redéploiement auto).
4. **Deploy** → URL finale du type `https://tunisiaclaim.vercel.app`.
5. Retour Railway : `CORS_ALLOWED_ORIGINS=https://<domaine-vercel>` et `FRONTEND_URL=https://<domaine-vercel>` → redéployer le backend.

## 5. Premier compte admin (important)

Au premier déploiement la base est vide : personne n'est admin (l'inscription publique ne crée que CLIENT/VENDEUR).

1. Sur le site déployé, **crée un compte** normalement (page Inscription).
2. Supabase → **SQL Editor** → exécuter :
   ```sql
   update users set role = 'ADMIN' where email = 'ton@email.com';
   ```
3. Déconnecte-toi/reconnecte-toi : le menu **Administration** + **Modération** apparaissent.
   Tu pourras ensuite créer des fiches, modérer les réclamations, etc. (Ne pas utiliser le profil `seed` en cloud.)

## 6. Vérification bout-en-bout

- [ ] Accueil : stats Supabase réelles (0 au départ, puis compteurs après dépôts).
- [ ] Inscription → connexion → dépôt réclamation restaurant (avec photo → visible depuis l'URL publique Supabase Storage).
- [ ] Compte promu ADMIN → modération : la réclamation passe de *en attente* à *publiée* sur le site public.
- [ ] Dépôt produit (vendeur créé via « Ajouter ma boutique ») + réponse officielle du vendeur.
- [ ] Export CSV dashboard admin téléchargeable.
- [ ] PC éteint : le site reste joignable (preuve du 100 % cloud).

## 7. Limites des offres gratuites (à connaître)

- **Supabase gratuit** : projet mis en pause après une période d'inactivité (réactivable en 1 clic, données conservées) ;
  500 Mo de base / 1 Go de stockage inclus.
- **Railway** : crédit d'essai limité, ensuite plan Hobby (~5 $/mois) — sinon basculer le backend sur Render (gratuit, mais endormi au repos, réveil ~30 s).
- **Vercel gratuit** : suffisant pour ce trafic ; le front statique + rewrite API ne consomme pas de fonctions serveur.
- E-mail : sans SMTP configuré (variables `MAIL_*`), les notifications e-mail échouent en silence (log warn) — les notifications in-app fonctionnent toujours.
