# TunisiaClaim — Étape 1 : Architecture globale

> Statut : **proposition à valider** — aucun code métier écrit avant validation.
> Décisions actées (24/12/2026) : MVP complet 2 modules · Angular Material · Docker partout ·
> pas de clé Google Maps (placeholder + lien externe) · photos démo web libres · seed tunisien fictif réaliste.
> Machine actuelle : Node 22/npm OK, Git OK — **Java/Maven/Docker absents** → code + `docker-compose` livrés,
> lancement local après installation de Docker Desktop (JDK 17+ seulement nécessaire hors Docker).

---

## 1. Vue d'ensemble

```
┌────────────────────────────────────────────────────────────────────────┐
│  NAVIGATEUR (mobile-first, AR RTL / FR / EN, light/dark)               │
│  Angular 17+ standalone · Signals · Tailwind · Angular Material        │
│  ngx-translate · JWT interceptor · guards · lazy routes · SSR (étape 8)│
└───────────────────────────────┬────────────────────────────────────────┘
                                │ HTTPS / REST JSON (/api/v1)
                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│  NGINX (prod) — reverse proxy, gzip, en-têtes sécu, sert le front      │
└───────────────────────────────┬────────────────────────────────────────┘
                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│  SPRING BOOT 3.2+ / Java 17+ — architecture hexagonale                 │
│  adapters/web (REST controllers) → application (services)              │
│                     → domain (entités, règles) ← ports                 │
│                     → infrastructure (JPA, MinIO, mail, sécurité)      │
└───────┬──────────────────┬──────────────────┬──────────────────────────┘
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│ PostgreSQL 16│  │ MinIO (S3)   │  │ SMTP (mail notif.)│
│ Flyway       │  │ photos preuves│ │ (MailHog en dev)  │
└──────────────┘  └──────────────┘  └──────────────────┘
```

Principe produit central : **tout est public en lecture** (sans compte) ; l'écriture
(dépôt, commentaire, confirmation 👍, signalement, suivi) exige un compte gratuit.
Toute réclamation démarre en `EN_ATTENTE` → modération admin → `PUBLIEE`.

---

## 2. Backend Spring Boot — modules & packages

Package racine : `tn.tunisiaclaim` (Maven `groupId: tn.tunisiaclaim`, `artifactId: tunisia-claim`).

Architecture **hexagonale par module fonctionnel** (controller → service → repository → entity,
MapStruct entre DTO et entités). Chaque module métier est autonome :

```
backend/src/main/java/tn/tunisiaclaim/
├── TunisiaClaimApplication.java
├── config/                  # CORS, OpenAPI/SpringDoc, Async, horloge
├── security/                # JWT (access + refresh httpOnly), filtres, rôles, Bucket4j
├── common/                  # exceptions (@ControllerAdvice), PageResponse, enums partagés,
│                            #   validation, logs structurés
├── storage/                 # port MinIO : upload/validation/suppression photos (max 5 / réclamation)
├── user/                    # inscription, profil, avatar, badges, suivi (favoris)
├── restaurant/              # fiches restaurants (24 gouvernorats), note moyenne, classements
├── vendor/                  # fiches vendeurs en ligne (plateforme, URL, badge Vérifié)
├── complaint/               # cœur : dépôts RESTAURANT + PRODUIT, catégories, statut, photos,
│                            #   confirmations, commentaires, réponses officielles, signalements
├── notification/            # in-app + e-mail (réponse à ma réclamation, commentaire, vendeur suivi)
├── admin/                   # modération, badges, bannissements, stats globales, exports CSV
└── seed/                    # données démo fictives réalistes (profil `seed` uniquement)
```

Entités JPA : `User, Restaurant, OnlineVendor, Complaint, ComplaintPhoto, ComplaintComment,
ComplaintConfirmation, OfficialResponse, AbuseReport, Notification, Favorite, Category`
(+ `RefreshToken` — ajout justifié : révoquer les refresh tokens à la déconnexion/bannissement).

### 2.1 Dépendances Maven (`pom.xml`)

| Besoin | Dépendance |
|---|---|
| Web REST | `spring-boot-starter-web` |
| Sécurité JWT | `spring-boot-starter-security` + `jjwt-api/impl/jackson` (0.12.x) |
| Persistance | `spring-boot-starter-data-jpa`, `hibernate-core`, driver `postgresql` |
| Migrations | `flyway-core` + `flyway-database-postgresql` |
| Validation | `spring-boot-starter-validation` (Jakarta Validation) |
| Mapping DTO | `mapstruct` (+ `mapstruct-processor`) |
| Réduction boilerplate | `lombok` |
| API doc | `springdoc-openapi-starter-webmvc-ui` (Swagger UI `/swagger-ui`) |
| Stockage | `io.minio:minio` |
| E-mail | `spring-boot-starter-mail` |
| Rate limiting | `bucket4j-core` (+ `bucket4j-jcache` si besoin) |
| Mots de passe | BCrypt (via Spring Security) |
| Tests | `spring-boot-starter-test` (JUnit 5, Mockito), `testcontainers` (PostgreSQL, MinIO) |

Java **17** (baseline spec ; Dockerfile `eclipse-temurin:17-jre` — montée en 21 possible sans toucher au code).

### 2.2 Sécurité (rappel appliqué)

- Access token JWT **15 min** (header `Authorization`) + refresh token **7 j en cookie httpOnly**
  (`Secure`, `SameSite=Lax`, rotation à chaque usage, table `refresh_tokens` révocable).
- Rôles `CLIENT | VENDEUR | ADMIN` — règles d'accès par endpoint (public lecture, authentifié écriture,
  `VENDEUR` réponse officielle sur ses fiches seulement, `ADMIN` modération).
- Bucket4j : dépôt réclamation, commentaires, recherches, inscription (par IP + par utilisateur).
- Validation stricte DTO, requêtes paramétrées JPA (anti-SQLi), échappement Angular (anti-XSS),
  CORS restreint aux domaines front configurés, en-têtes Nginx (`nosniff`, `X-Frame-Options`, CSP adaptée).

---

## 3. Frontend Angular — structure & routes

```
frontend/src/app/
├── core/          # interceptors (JWT, erreurs), guards (auth, role), services
│                  #   (auth, storage, notification, i18n/RTL), models, constantes (gouvernorats, catégories)
├── shared/        # composants standalone réutilisables : étoiles, badge statut, badge Vérifié,
│                  #   carte restaurant/vendeur, carte réclamation, pagination, filtres, partage social,
│                  #   upload photos, squelettes de chargement, confirm-dialog
├── layout/        # header (langues AR/FR/EN, thème), footer, menu mobile
├── pages/
│   ├── home/              # hero + recherche universelle + stats + tops + dernières réclamations
│   ├── restaurants/       # liste filtrée + détail (fiche, avis, réclamations, réponse officielle)
│   ├── vendors/           # liste filtrée + détail (fiche, plateforme, réclamations)
│   ├── complaints/        # liste publique paginée (les 2 types) + détail (photos, commentaires,
│   │                      #   confirmations 👍, signaler, partager FB/WhatsApp/X)
│   ├── rankings/          # top/flop restaurants et vendeurs
│   ├── search/            # recherche universelle (restaurants ET vendeurs ET réclamations)
│   ├── auth/              # login / register
│   ├── account/           # profil, mes réclamations, mes favoris, notifications
│   ├── complaint-create/  # dépôt (2 formulaires selon type, Reactive Forms, upload ≤ 5 photos)
│   ├── vendor-dashboard/  # (VENDEUR) fiche, stats, réponses officielles, demande badge Vérifié
│   └── admin/             # (ADMIN) modération, signalements, utilisateurs, stats, exports
└── app.routes.ts          # lazy loading sur toutes les pages ; guards auth/role
```

- **Standalone components + Signals** pour l'état local, **RxJS** pour HTTP/effets asynchrones.
- **Reactive Forms** avec validation miroir des DTO backend ; messages i18n.
- **Angular Material** (formulaires, dialogues, tables admin, tooltips, snackbar) **+ Tailwind**
  (layout, spacing, responsive) — les deux cohabitent via tokens CSS partagés, sans classes Material en dur partout.
- Design tokens : `--tc-red:#E70013`, `--tc-beige:#F5E6D3`, surfaces blanc, mode sombre via attribut `data-theme`.
- **Google Maps** : `@angular/google-maps` intégré mais **clé optionnelle via `environment`** ;
  sans clé → carte placeholder stylisée + bouton « Ouvrir dans Google Maps » (lien `maps.google.com/?q=`) sur lat/lng.
- Graphiques dashboard : **Chart.js** (`ng2-charts`) — tendances 30 j, répartition catégories/plateformes/statuts.
- i18n : `ngx-translate` (`fr.json`, `en.json`, `ar.json`) ; bascule `dir=rtl` + `lang` sur `<html>`,
  icônes flèches inversées en RTL, chiffres optionnels en chiffres latins (usage tunisien courant).
- SEO/SSR : étape 8 (Angular SSR, meta dynamiques par fiche, `sitemap.xml`, `robots.txt`, OG).
  ⚠️ Point d'attention : le SSR **stabilisé** démarre à Angular 18 (`@angular/ssr`) ; on partira
  sur la dernière 17.x/18.x stable au moment de l'Étape 4 — décision signalée à la validation de l'Étape 4.

### 3.1 Dépendances npm (`package.json`)

`@angular/{core,common,forms,router,platform-browser,animations}` · `@angular/material` + `@angular/cdk` ·
`tailwindcss` (+ PostCSS/autoprefixer) · `@ngx-translate/core` + `@ngx-translate/http-loader` ·
`@angular/google-maps` · `chart.js` + `ng2-charts` · `jwt-decode` (lecture exp. uniquement) ·
dev : `@angular/cli`, builders, `jasmine-core`/`karma` (tests), `typescript`.

---

## 4. API REST — groupes d'endpoints (détail OpenAPI à l'Étape 3/5)

Base `/api/v1`. Lecture publique sauf mention contraire.

| Groupe | Exemples | Accès |
|---|---|---|
| Public stats | `GET /public/stats`, `GET /public/rankings?...` | public |
| Restaurants | `GET /restaurants?ville=&cuisine=&note=&q=&page=`, `GET /restaurants/{id}` | public |
| Vendeurs | `GET /vendors?plateforme=&ville=&q=...`, `GET /vendors/{id}` | public |
| Réclamations | `GET /complaints?type=&categorie=&statut=PUBLIEE...`, `GET /complaints/{id}` | public |
| Dépôt | `POST /complaints` (+ upload photos), `PUT/DELETE /complaints/{id}` (les miennes) | CLIENT/VENDEUR |
| Engagement | `POST /complaints/{id}/confirm`, `.../comments`, `.../report-abuse` | connecté |
| Réponse officielle | `POST /complaints/{id}/official-response` | VENDEUR propriétaire |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | mixte |
| Compte | favoris (suivre/retirer), `/users/me/notifications`, `/users/me/complaints` | connecté |
| Vendeur pro | `POST /vendors`, `GET /vendors/me/stats`, `POST /vendors/me/verify-request` | VENDEUR |
| Admin | `POST /admin/complaints/{id}/moderate`, signalements, badges, ban, exports | ADMIN |

Recherche full-text : MVP = `ILIKE` indexé + tri pertinence ; évolution PostgreSQL `tsvector` notée en dette assumée.
Pagination `page/size` partout ; réponses enveloppées `{ data, meta }` de façon uniforme.

---

## 5. Base de données (rappel — schéma Flyway détaillé à l'Étape 2)

Tables de la spec + `refresh_tokens`. `complaints` = table unique polymorphe
(`restaurant_id` XOR `vendor_id`, catégories nullable selon type) avec contrainte CHECK —
plus simple à modérer/paginer/rechercher que deux tables séparées, au prix de colonnes nullables assumées.
Enums PostgreSQL natifs pour plateformes/statuts/catégories/modes de paiement (cohérents avec le Java).
Notes moyennes et compteurs dénormalisés (`note_moyenne`, `nombre_reclamations`) recalculés
transactionnellement à la modération/résolution.

## 6. Infrastructure (Étape 9, mais prévue dès le départ)

`docker-compose.yml` : services `postgres:16`, `minio`, `backend`, `frontend`, `nginx` (+ `mailhog` profil dev).
`.env.example` à la racine : secrets DB/JWT/MinIO/SMTP, URL front/back, clé Maps optionnelle (vide = placeholder).
CI GitHub Actions : build front + back, tests, build images Docker.

## 7. Ordre de travail & arbitrages MVP

Étapes 1→9 inchangées. Arbitrages du MVP complet :
dashboards admin/vendeur **fonctionnels mais sobres** à l'Étape 7 (enrichissement ensuite),
recherche `ILIKE` (pas `tsvector` en v1), pas de temps réel (notifications DB + e-mail seulement),
photos démo = URLs libres en seed, uploads réels = MinIO.
