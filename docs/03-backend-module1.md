# TunisiaClaim — Étape 3 : Backend Spring Boot (Module 1)

> État : **généré, en attente de validation** — non compilé sur cette machine (ni Java ni Maven installés).
> Première compilation réelle : sous Docker (`Étape 9`) ou après installation JDK 17 + Maven.
> Relecture statique effectuée (imports, signatures, JPQL) ; les points à risque résiduel
> sont listés en §6 — ils seront confirmés/corigés au premier build.

## 1. Ce qui est livré

Squelette complet + Module 1 fonctionnel au niveau code :

- **Build** : `backend/pom.xml` (Spring Boot 3.2.5, Java 17, MapStruct, Lombok, JJWT 0.12.6,
  MinIO 8.5.13, Bucket4j 8.7.0, SpringDoc 2.5.0, Flyway, Testcontainers), `backend/Dockerfile`,
  `backend/src/main/resources/application.yml`, `.env.example` (racine).
- **Sécurité** : `SecurityConfig` (stateless, CORS credentials, lecture publique),
  `JwtService` (access 15 min signé, refresh opaque hashé SHA-256 en base, rotation),
  `JwtAuthFilter`, `SecurityUtils`, `RateLimiterService` (Bucket4j),
  cookies refresh `httpOnly` (`tc_refresh`, `SameSite=Lax`, `Secure` via env).
- **Erreurs** : `GlobalExceptionHandler` → `ApiError` uniforme (validation champ par champ).
- **Modules** : `user` (auth, profil, favoris, entité `Favorite`), `restaurant` (CRUD + recherche
  filtrée + top-best/top-worst), `complaint` (dépôt restaurant multipart + ≤5 photos MinIO,
  lecture publique `PUBLIEE/RESOLUE`, commentaires, confirmations toggle, signalements,
  réponses officielles, modération admin de base, recalcul note moyenne/compteurs),
  `notification` (in-app ; e-mail à l'Étape 7), `storage` (MinIO, bucket public en lecture,
  validation type/taille, compensation en cas d'échec d'upload),
  `vendor` (entité + repository de base — endpoints complets à l'Étape 5),
  `seed` (profil `seed` : admin/client/vendeur démo + 4 restaurants fictifs).

## 2. Endpoints Module 1 (`/api/v1`, Swagger UI sur `/swagger-ui.html`)

| Méthode & chemin | Accès | Rôle |
|---|---|---|
| `POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` | public / cookie | pose/lu le cookie refresh |
| `GET /restaurants?ville=&cuisine=&minNote=&q=` · `GET /restaurants/{id}` · `/top-best` · `/top-worst` | public | pagination `page/size` |
| `POST /restaurants` · `PUT /restaurants/{id}` | VENDEUR (propriétaire) / ADMIN | |
| `DELETE /restaurants/{id}` | ADMIN | |
| `POST /complaints` (multipart `complaint`+`files`) | connecté | statut initial `EN_ATTENTE`, rate-limit 5/h |
| `GET /complaints?type=&restaurantId=&categorieResto=&q=` · `GET /complaints/{id}` | public | `EN_ATTENTE/REJETEE` invisibles hors auteur/admin/propriétaire |
| `POST /complaints/{id}/comments` · `GET .../comments` | connecté / public | rate-limit 20/min |
| `POST /complaints/{id}/confirmations` | connecté | toggle 👍 |
| `POST /complaints/{id}/report-abuse` | connecté | |
| `POST/GET /complaints/{id}/official-responses` | VENDEUR propriétaire / public | |
| `POST /complaints/{id}/resolve-mine` · `DELETE /complaints/{id}` | auteur | |
| `GET /admin/complaints/pending` · `PATCH /admin/complaints/{id}/moderate` | ADMIN | publier/résoudre/rejeter (+motif) |
| `GET/PUT /users/me` · `GET /users/me/complaints` · favoris · notifications | connecté | |

## 3. Règles métier implémentées

- Modération obligatoire : dépôt → `EN_ATTENTE` → admin `PUBLIEE/RESOLUE/REJETEE` (+ notification auteur).
- Note moyenne et `nombreReclamations` recalculés à chaque modération/résolution/suppression
  (statuts `PUBLIEE/RESOLUE` uniquement).
- Photos : max 5 (service + trigger BDD), JPG/PNG/WEBP ≤ 5 Mo, bucket MinIO en lecture publique,
  suppression compensatoire si un upload échoue.
- Propriété : seule le VENDEUR `owner_id` de la fiche peut répondre officiellement / modifier la fiche.
- Pagination uniforme Spring (`content`, `totalElements`…) — le front s'y adapte à l'Étape 4.

## 4. Lancer (quand Docker ou JDK+Maven seront disponibles)

```bash
# Docker (cible Étape 9) : postgres + minio puis backend
# Local (JDK 17 + Maven + PostgreSQL/MinIO démarrés) :
cd backend
cp ../.env.example .env   # ajuster JWT_SECRET avant tout lancement réel
mvn spring-boot:run --spring.profiles.active=seed   # seed démo optionnel
# Swagger : http://localhost:8080/swagger-ui.html
```

## 5. Tests livrés

`JwtServiceTest` (génération/parse, token invalide, hash refresh) — unitaires, sans BDD.
Tests d'intégration Testcontainers (PostgreSQL/MinIO) : à ajouter à l'Étape 7/9 avec le build réel.
**Aucun test n'a pu être exécuté ici.**

## 6. Risques résiduels (à confirmer au premier build)

1. Mapping enum natif PostgreSQL (`@JdbcTypeCode(SqlTypes.NAMED_ENUM)`) et JSONB
   (`SqlTypes.JSON`) — syntaxe Hibernate 6.4 standard, mais non compilée ici.
2. API Bucket4j 8.7 (`Bandwidth.classic`, `Refill.intervally`) — dépréciée dans les versions
   majeures suivantes ; figée ici par `pom.xml`.
3. Validation `@Valid` sur `@RequestPart` multipart — comportement Spring standard à confirmer.
4. JPQL de recherche (paramètres nullable) — relu statiquement.
5. `springdoc 2.5.0` avec Boot 3.2.5 — compatibilité documentée par l'éditeur.

## 7. Hors périmètre Étape 3 (étapes suivantes)

Module 2 vendeurs + dépôt produit (Étape 5) · dashboard admin/vendeur complet, e-mail,
badges calculés (Étape 7) · `GET /public/stats` et recherche universelle (Étape 6/7 —
les repositories le permettent déjà).
