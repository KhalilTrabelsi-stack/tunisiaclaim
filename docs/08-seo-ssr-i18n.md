# TunisiaClaim — Étape 8 : i18n/RTL, SEO, SSR

> État : **généré et vérifié (build SSR + smoke-test HTTP)**, en attente de validation.
> Dette i18n résiduelle assumée et documentée en §4 — pas de fausse promesse de 100 % traduit.

## 1. SSR Angular (le point dur de l'étape)

- Migration officielle : `ng add @angular/ssr@17.3.17` appliquée par le schematic
  (`server.ts` Express, `src/main.server.ts`, `app.config.server.ts`, `provideClientHydration()`,
  script `serve:ssr:frontend`, dépendances `express`/`@angular/platform-server`).
- **SSR-safe** : `PreferencesService` ne touche plus `localStorage`/`document` côté serveur
  (`isPlatformBrowser` + `DOCUMENT`), sinon crash au rendu.
- **URLs API serveur** : `authInterceptor` réécrit les URLs relatives `/api/v1…` vers
  `environment.serverApiUrl` quand `!isPlatformBrowser` (fetch Node exige des URLs absolues ;
  dans Docker ce sera l'URL interne du service backend, cf. Étape 9).
- **Traductions serveur** : le loader HTTP échoue côté serveur (URL relative) → fallback sur les
  JSON **bundlés** (`resolveJsonModule` activé, imports statiques fr/en/ar dans `app.config.ts`).
- Build : `npm run build` ✅ EXIT=0, **15 routes pré-rendues**, aucune erreur (les appels API
  échouent proprement sans backend — les composants ont leurs états d'erreur).
- Smoke-test runtime ✅ : `node dist/frontend/server/server.mjs` →
  accueil HTTP 200 avec `<title>` TunisiaClaim, balises OG présentes, **aucune clé i18n brute**,
  `/robots.txt` 200, `/sitemap.xml` 200. Serveur arrêté après test.

## 2. SEO

- `SeoService` (title/meta/OG/Twitter/canonical via `DOCUMENT`, SSR-safe) branché sur :
  accueil, listes (restaurants/vendeurs/réclamations/classements/recherche),
  fiches restaurant/vendeur et détail réclamation (titre + description + image dynamiques).
- `index.html` : meta par défaut (description, theme-color `#E70013`, OG, Twitter card).
- `src/robots.txt` + `src/sitemap.xml` servis à la racine (assets Angular ajoutés en sortie `./`) ;
  robots exclut `/account`, `/admin`, `/vendor-dashboard`, `/auth/`.
- `src/assets/og-default.svg` : image OG par défaut (rouge/beige). Évolution : déclinaison PNG 1200×630
  pour les réseaux qui ignorent le SVG en og:image.
- Sitemap : **statique** (8 URLs) avec domaine fictif `tunisiaclaim.tn` **à adapter au déploiement** ;
  les fiches dynamiques relèveront d'un endpoint sitemap généré côté backend (v2 documentée).

## 3. i18n & RTL — ce qui est fait

- Fichiers `fr.json` / `en.json` / `ar.json` alignés sur les mêmes clés
  (nav complète, hero + stats + sections accueil, titres/sous-titres des listes principales,
  états « backend injoignable »).
- Pages principales migrées vers ces clés : header/footer/nav, accueil intégral,
  titres des listes restaurants/vendeurs/réclamations/classements/recherche.
- RTL : `dir="rtl"` + `lang="ar"` posés sur `<html>` pour l'arabe (persisté `tc_lang`),
  classes logiques (`ms-*`/`me-*`) là où le header les utilise déjà ; Tailwind gère le reste en LTR propre.

## 4. Dette i18n résiduelle (assumée, à résorber en v2)

Les libellés secondaires restent en français en dur dans : formulaires (dépôt, auth, vendeur),
détail réclamation (commentaires, réponse officielle, signalement), compte, dashboards admin/pro,
filtres des listes. Traduire l'UI en EN/AR affichera donc ces zones en français pour l'instant.
Extraction complète = remplacer ces chaînes par des clés (même mécanisme, ~150 chaînes) — chantier
mécanique reporté après le déploiement Docker (Étape 9), priorisé avant tout lancement public réel.
De même : inversion des icônes directionnelles en RTL et chiffres arabes optionnels non traités.

## 5. Mode sombre

`PreferencesService` + thème Material dark (`all-component-colors`) + `color-scheme: dark`
(inputs natifs lisibles) + transitions de fond ; les surfaces `.tc-card`/header suivent les tokens.
Audit de contraste fin = pendant l'extraction i18n v2.

## 6. Warning restant

Bundle initial 695 Ko > budget *warning* 500 Ko (erreur seulement > 1 Mo) : optimisation
(scission Material, budgets revus) à traiter avec le déploiement Étape 9.
