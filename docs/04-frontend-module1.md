# TunisiaClaim — Étape 4 : Frontend Angular (Module 1)

> État : **généré et compilé (build OK)**, en attente de validation.
> `npm run build` passe (Angular 17.3, Material 17.3, Tailwind 3.4) — sortie dans `frontend/dist/frontend`.
> Non testé contre le backend (Spring Boot non démarré faute de Java/Docker sur cette machine).

## 1. Stack réellement installée

Scaffold officiel `@angular/cli@17.3.8` (`ng new` standalone, routing, SCSS, sans SSR — SSR à l'Étape 8),
puis : `@angular/material` + `@angular/cdk` 17.3.10 · `tailwindcss` 3.4.17 + postcss/autoprefixer ·
`@ngx-translate/core` 15.0.0 · `@angular/google-maps` 17.3.8 (intégré, clé vide → placeholder + lien).
Chart.js/`ng2-charts` : reportés aux dashboards de l'Étape 7 (inutile en Module 1).

## 2. Structure livrée

```
frontend/src/
├── environments/            # apiUrl dev http://localhost:8080/api/v1 ; prod /api/v1 (fileReplacement)
├── assets/i18n/             # fr.json complet (Module 1), en.json + ar.json de base — complétés Étape 8
└── app/
    ├── core/
    │   ├── models/models.ts          # types miroir des DTO backend Step 3
    │   ├── constants/tunisia.ts      # 24 gouvernorats, cuisines, catégories, paiements, plateformes
    │   ├── services/                 # auth (session refresh), token-store (mémoire), restaurants,
    │   │                             #   complaints, account, preferences (langue/RTL/thème)
    │   ├── interceptors/auth.interceptor.ts   # Bearer + withCredentials
    │   └── guards/auth.guard.ts      # authGuard (restoreSession) + roleGuard
    ├── shared/                       # stars, status-chip, restaurant-card, complaint-card, share-buttons
    ├── pages/
    │   ├── home/                     # hero + recherche + stats (depuis totaux API) + dernières réclamations + top restos
    │   ├── restaurants/              # liste filtrée/paginée, détail (+suivi, lien Maps externe), formulaire création (VENDEUR)
    │   ├── complaints/               # liste publique filtrée, détail (photos, 👍, commentaires, réponse officielle,
    │   │                             #   signalement, partage FB/WhatsApp/X, actions auteur), dépôt multipart ≤5 photos
    │   ├── vendors/                  # placeholder explicite (Module 2 = Étape 6)
    │   ├── rankings/ · search/       # top/flop restos ; recherche universelle restos + réclamations
    │   ├── auth/                     # login / register (rôle CLIENT|VENDEUR, ville gouvernorat)
    │   ├── account/                  # profil, mes réclamations, favoris, notifications, badges calculés
    │   └── admin/moderation          # file EN_ATTENTE : publier/résoudre/rejeter+motif (dashboard complet Étape 7)
    ├── app.component.(ts|html|scss)  # header (langues, thème, badge notifs), nav, footer
    ├── app.config.ts                 # router scroll-top, animations, HttpClient fetch + interceptor, Translate
    └── app.routes.ts                 # 14 routes lazy (+ titles), guards auth/role
```

## 3. Design system

`src/styles.scss` : thème Material M2 avec palette personnalisée rouge `#E70013` + accent brun,
tokens CSS `--tc-bg/--tc-surface/--tc-text/--tc-beige`, classe utilitaire `.tc-card`, mode sombre
(`[data-theme='dark']`, toggled par `PreferencesService`, persisté `tc_theme`). Tailwind :
couleurs `tc.*` (red/beige/ink/sand), `darkMode: ['class', '[data-theme="dark"]']`, ombre `card`.

## 4. i18n / RTL (base dès cette étape, complète à l'Étape 8)

`PreferencesService` : langues fr/en/ar, `document.dir = rtl` pour l'arabe, `lang` sur `<html>`,
persistance `tc_lang`. Les clés nav/hero sont traduites dans les 3 fichiers ; le reste des libellés
est encore majoritairement en français en dur (completant à l'Étape 8, avec SSR + SEO).

## 5. Vérification effectuée

- `npm run build` ✅ EXIT=0 (13 s) — corrections issues du build : expressions arrow interdites
  dans les templates (méthode `togglePassword()`), typage du merge de fichiers photos,
  import `signal` manquant, `@` d'e-mail dans un template (`&#64;`), typage `FormGroup` modération.
- Warning restant : bundle initial 681 Ko > budget warning 500 Ko (erreur seulement > 1 Mo).
  Optimisation (lazy Material, budgets) à traiter aux Étapes 7/8 — les pages sont déjà en lazy chunks.
- Smoke-test runtime : `ng serve` démarré puis arrêté — `GET http://127.0.0.1:4200/` → **HTTP 200**, titre TunisiaClaim présent.
- `npm audit` signale des vulnérabilités dans l'arbre Angular 17 (dépendances figées par la spec
  « 17+ ») — à réévaluer lors d'une montée de version (décision Étape 8 SSR).

## 6. Lancer

```bash
cd frontend
npm start        # http://localhost:4200 — backend injoignable = messages d'erreur explicites dans les pages
```

## 7. Hors périmètre Étape 4

Vendeurs + dépôt produit (Étape 6) · dashboards admin/vendeur complets + charts + e-mail (Étape 7) ·
traductions complètes, SSR/SEO/sitemap (Étape 8) · Docker/CI (Étape 9).
