# 🇹🇳 TunisiaClaim

**Plateforme web publique tunisienne de réclamations** — restaurants (hygiène, nourriture avariée,
service lent, prix abusifs…) et produits achetés en ligne (arnaques e-commerce/pages Facebook/Instagram/
TikTok/WhatsApp, produits non reçus, contrefaçons…).

> **Principe clé : tout est public.** Sans compte, on peut tout consulter (réclamations, photos preuves,
> notes, commentaires, classements, recherches). Un compte gratuit est requis pour déposer, commenter,
> confirmer (« moi aussi »), signaler et suivre. Toute réclamation est **modérée avant publication**.

Stack : **Angular 17 (SSR, Material + Tailwind, standalone + Signals)** · **Spring Boot 3.2 / Java 17**
(architecture hexagonale, JWT access + refresh httpOnly, Flyway) · **PostgreSQL 16** · **MinIO** · **Docker/Nginx**.

---

## 🚀 Lancement rapide (Docker, recommandé)

Prérequis : Docker Desktop (ou Docker Engine + compose v2).

```bash
cp .env.example .env      # puis changer JWT_SECRET, POSTGRES_PASSWORD, MINIO_SECRET_KEY
docker compose up --build
```

| Service | URL |
|---|---|
| Application (Nginx → front SSR + `/api`) | http://localhost:8080 |
| Front SSR direct (dev) | http://localhost:4000 |
| Backend direct · Swagger UI | http://localhost:8081/swagger-ui.html |
| PostgreSQL | localhost:5432 |
| MinIO console | http://localhost:9001 |
| MailHog (dev) | `docker compose --profile dev up --build` → http://localhost:8025 |

**Comptes de démonstration** (profil `seed`, données fictives — jamais en production) :

```bash
docker compose run --rm -e SPRING_PROFILES_ACTIVE=seed backend
```

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Admin | admin@tunisiaclaim.tn | `admin12345` (ou `SEED_ADMIN_PASSWORD`) |
| Client démo | client@demo.tn | `demo12345` |
| Vendeur démo | vendeur@demo.tn | `demo12345` |

Le seed crée aussi 4 restaurants et 3 vendeurs fictifs (dont 2 fiches possédées par le vendeur démo).
Les réclamations passent par la file de modération (`/admin`) avant d'être publiques.

## 🛠️ Lancement sans Docker (développement local)

Prérequis : JDK 17+, Maven 3.9+, Node 20+, PostgreSQL 16 et MinIO accessibles
(ou démarrer seulement l'infra : `docker compose up -d postgres minio`).

```bash
# Backend (depuis backend/ — ajuster les variables selon .env.example, section hors Docker)
mvn spring-boot:run                      # http://localhost:8080 (Swagger : /swagger-ui.html)
mvn spring-boot:run -Dspring-boot.run.profiles=seed   # + comptes/restaurants/vendeurs démo

# Frontend (depuis frontend/)
npm install
npm start          # dev CSR : http://localhost:4200
npm run build && npm run serve:ssr:frontend   # build SSR + serveur Node : http://localhost:4000
```

Flyway applique automatiquement les migrations `backend/src/main/resources/db/migration/V1…V5`
au démarrage. Les photos uploadées partent dans le bucket MinIO `complaint-photos` (lecture publique).

## 🗂️ Structure du projet

```
TunisiaClaim/
├── backend/                 # Spring Boot 3.2 (Java 17) — hexagonale par module
│   └── src/main/java/tn/tunisiaclaim/
│       ├── user/            # comptes, JWT refresh, favoris, profil
│       ├── restaurant/      # fiches restaurants, recherche, classements
│       ├── vendor/          # fiches vendeurs en ligne, badge Vérifié
│       ├── complaint/       # réclamations (2 modules), photos, commentaires,
│       │                    # confirmations, réponses officielles, signalements, modération
│       ├── notification/    # notifications in-app + e-mail
│       ├── dashboard/       # aperçus admin + vendeur
│       ├── stats/           # GET /public/stats
│       ├── admin/           # signalements, utilisateurs, catégories, exports CSV
│       ├── storage/         # MinIO (photos preuves ≤ 5/réclamation)
│       ├── security/        # JWT 15 min + refresh httpOnly 7 j, Bucket4j
│       ├── seed/            # données démo fictives (profil seed uniquement)
│       └── common/, config/
├── frontend/                # Angular 17 standalone + SSR
│   ├── server.ts            # Express SSR
│   └── src/app/
│       ├── core/            # services, interceptor JWT, guards, modèles, constantes TN
│       ├── shared/          # étoiles, badges, cartes, partage social
│       └── pages/           # home, restaurants, vendors, complaints, rankings,
│                            # search, auth, account, admin, vendor-dashboard
├── nginx/nginx.conf         # reverse proxy (/api → backend, / → front SSR)
├── docker-compose.yml
├── .github/workflows/ci.yml # backend tests + build front + build Docker
└── docs/                    # 01-architecture … 08-seo-ssr-i18n, 09-deployment
```

Documentation détaillée par étape : `docs/01-architecture.md` (vue d'ensemble), `02-database.md`
(schéma), `03-backend-module1.md`, `04-frontend-module1.md`, `05-backend-module2.md`,
`06-frontend-module2.md`, `07-dashboards.md`, `08-seo-ssr-i18n.md`, `09-deployment.md`.

## 🔌 API principale (`/api/v1`, OpenAPI sur `/swagger-ui.html`)

Lecture **publique** : `GET /restaurants`, `/vendors`, `/complaints` (publiées, paginées, filtrées),
tops/classements, `GET /public/stats`, recherche `?q=` (ILIKE + trigrammes).
Écriture authentifiée : `POST /complaints` et `POST /complaints/product` (multipart, ≤ 5 photos),
commentaires, confirmations, réponses officielles (VENDEUR propriétaire), favoris, notifications.
Admin : modération, signalements, utilisateurs (ban), catégories, badge Vérifié, export CSV.
Auth : `POST /auth/register|login|refresh|logout` — access token Bearer 15 min en mémoire côté front,
refresh token **httpOnly** (rotation + révocation en base, hash SHA-256).

## 🔐 Sécurité & règles métier

- BCrypt (12), rôles CLIENT/VENDEUR/ADMIN, CORS restreint + credentials, validation Jakarta/Reactives Forms.
- Rate limiting Bucket4j (dépôt 5/h, commentaires 20/min), upload validé (type/taille, trigger BDD ≤ 5 photos).
- Modération obligatoire (`EN_ATTENTE` → publiée/rejetée avec motif, auteur notifié par in-app + e-mail).
- Notes moyennes et compteurs recalculés à chaque modération ; suppression = lignes + objets MinIO.

## 🌍 i18n / thème / SEO

- FR/EN/AR via ngx-translate, **RTL complet pour l'arabe** (`dir=rtl`), persisté en localStorage.
- Thème clair/sombre persistant ; palette : rouge tunisien `#E70013` + beige `#F5E6D3` (Material + Tailwind).
- SEO : SSR + prerender (15 routes), meta/OG dynamiques par fiche (`SeoService`),
  `robots.txt`/`sitemap.xml` à la racine (domaine `tunisiaclaim.tn` fictif — **à adapter au déploiement**).

## ✅ Tests & CI

```bash
cd backend  && mvn test        # JUnit 5 : JwtService, VendorMapper (Testcontainers : voir docs/03)
cd frontend && npm run build   # build SSR vérifié à chaque étape
```

GitHub Actions (`.github/workflows/ci.yml`) : tests backend, build frontend SSR, build Docker des images.

## 🚢 Déploiement

Voir `docs/09-deployment.md` (checklist production : secrets, HTTPS, domaine sitemap/OG,
`MINIO_PUBLIC_URL`, `COOKIE_SECURE=true`, sauvegardes PostgreSQL/MinIO, seed désactivé).

## ⚠️ Limites connues (assumées, documentées dans docs/)

- Backend **jamais compilé** sur la machine de développement d'origine (ni Java ni Docker) :
  la première compilation réelle aura lieu au `docker compose build` / dans la CI — voir les
  risques résiduels listés dans `docs/03` §6 et `docs/07` §4.
- i18n : chrome + accueil + titres de listes traduits ; des libellés secondaires restent en FR en dur
  (extraction complète reportée — `docs/08` §4). Idem audit RTL/icônes.
- Bundle initial ~695 Ko (warning budget 500 Ko, erreur > 1 Mo) ; sitemap statique (dynamique = v2).
- Recherche : `ILIKE` + trigrammes (plein-texte `tsvector` FR/AR = v2) ; notifications sans temps réel.

## 🎭 Mode démo intégré (prévisualisation sans backend)

Le build actuel intègre un **mode démo** (données tunisiennes 100 % fictives servies par le frontend,
bandeau ambre + bouton « Démo » dans l'en-tête) : toutes les pages/fonctionnalités sont explorables
sans backend — listes, fiches, dépôt, connexion (`client@demo.tn` / `vendeur@demo.tn` / `admin@demo.tn`,
mot de passe libre), espace pro et dashboard admin garnis. Détails : `docs/10-demo-mode.md`.
Le désactiver (bouton Démo ou `demoFallback: false` dans `environment.prod.ts`) avant tout déploiement réel.

## 📄 Licence

Projet de démonstration — données de seed fictives, aucune entreprise réelle n'est référencée.
