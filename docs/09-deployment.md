# TunisiaClaim — Étape 9 : Docker, CI/CD, déploiement

> État : **livré (fichiers) ; non exécuté ici** — Docker absent de la machine de développement.
> Le `docker compose build` local/CI sera la **première compilation réelle du backend**
> (risques résiduels : docs/03 §6, docs/07 §4). Frontend déjà vérifié par `npm run build` (SSR inclus).

## 1. Ce qui est livré

| Élément | Détail |
|---|---|
| `docker-compose.yml` | postgres:16 (healthcheck), minio + minio-init (bucket public), backend, frontend SSR, nginx, mailhog (profil `dev`) ; volumes `pgdata`/`miniodata` ; `JWT_SECRET` obligatoire via `.env` |
| `backend/Dockerfile` | multi-stage Maven → JRE 17, utilisateur non-root |
| `frontend/Dockerfile` | build Node 20 (`npm ci` + build SSR, `SSR_API_URL` injectée par sed dans `environment.prod.ts`) → runtime Node 20 deps prod, `dist/frontend/server/server.mjs`, port 4000 |
| `nginx/nginx.conf` | `/api/` + Swagger → backend:8080 ; `/` → frontend:4000 ; gzip ; `client_max_body_size 30m` (uploads) ; headers forwarding |
| `.github/workflows/ci.yml` | 3 jobs : `mvn test` (Java 17), `npm ci && npm run build` (Node 20), `docker compose build` |
| `.env.example` | aligné compose : secrets, ports, `MINIO_PUBLIC_URL`, `COOKIE_SECURE`, `SSR_API_URL`, MailHog ; section hors Docker en commentaire |
| `README.md` | lancement Docker/local, seed, structure, API, sécurité, limites connues |

Ports hôte par défaut : Nginx **8080** (entrée unique), backend direct **8081** (debug),
SSR direct **4000** (dev), PostgreSQL 5432, MinIO 9000/9001, MailHog 1025/8025 (profil dev).

## 2. Première mise en route (poste avec Docker)

```bash
cp .env.example .env
# → renseigner JWT_SECRET (32+ caractères aléatoires), POSTGRES_PASSWORD, MINIO_SECRET_KEY
docker compose up --build
docker compose run --rm -e SPRING_PROFILES_ACTIVE=seed backend   # comptes + fiches démo (une fois)
```

Vérifier : http://localhost:8080 (app), http://localhost:8081/swagger-ui.html (API),
premier build backend = compiler les ~110 classes (corriger les éventuelles erreurs restantes
docs/03 §6 / docs/07 §4), Flyway V1→V5 sur PostgreSQL vide, bucket MinIO créé par `minio-init`.

## 3. Checklist production

- [ ] Secrets forts et uniques dans `.env` (jamais commité) : `JWT_SECRET`, `POSTGRES_PASSWORD`, `MINIO_SECRET_KEY`.
- [ ] HTTPS devant Nginx (terminaison TLS ou reverse-proxy amont) puis `COOKIE_SECURE=true`.
- [ ] Domaine réel : adapter `frontend/src/sitemap.xml` (+ `robots.txt` Sitemap:) et rebuild,
      `MINIO_PUBLIC_URL=https://…`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` au domaine final.
- [ ] Ne **jamais** activer le profil `seed` en production (comptes démo aux mots de passe connus).
- [ ] Restreindre les ports directs en prod (backend 8081 / SSR 4000 / PostgreSQL / MinIO console
      non exposés publiquement ; seul Nginx 80/443 publié).
- [ ] Sauvegardes régulières : volume `pgdata` (pg_dump) + `miniodata` (photos preuves).
- [ ] Rotation du secret JWT = déconnexion globale (les refresh tokens restent révoquables par utilisateur en base).
- [ ] i18n : terminer l'extraction des libellés FR restants avant lancement public multilingue (docs/08 §4).

## 4. CI/CD

GitHub Actions se déclenche sur push/PR vers `main` : tests backend, build frontend SSR,
puis build des images Docker (échoue la PR si le backend ne compile pas — c'est le filet du §2).
Le déploiement automatique (push d'images/SSH VPS) est volontairement hors périmètre v1 :
`docker compose pull && docker compose up -d` suffit sur le VPS cible.

## 5. Hors périmètre v1 (rappel documenté)

Sitemap dynamique des fiches, plein-texte `tsvector`, temps réel notifications,
extraction i18n complète, délégation OAuth/Google, application mobile.
