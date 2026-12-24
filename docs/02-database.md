# TunisiaClaim — Étape 2 : Schéma de base de données

> PostgreSQL 16 · migrations Flyway versionnées dans `backend/src/main/resources/db/migration/`
> État : **généré, en attente de validation** — non exécuté sur cette machine (pas de Docker/PostgreSQL local).
> Première exécution réelle prévue à l'Étape 9 (docker-compose) ou dès installation de Docker.

## 1. Migrations

| Fichier | Contenu |
|---|---|
| `V1__users_and_security.sql` | extensions `pgcrypto`/`pg_trgm`, enum `user_role`, tables `users`, `refresh_tokens` |
| `V2__restaurants_vendors_categories.sql` | enums plateforme/catégorie, `restaurants`, `online_vendors`, `categories` |
| `V3__complaints.sql` | enums réclamation, `complaints` (polymorphe), `complaint_photos` + trigger ≤ 5 photos |
| `V4__engagement_and_triggers.sql` | `complaint_comments`, `complaint_confirmations`, `official_responses`, `abuse_reports`, `notifications`, `favorites`, triggers `updated_at` |
| `V5__seed_categories.sql` | 7 catégories restaurant + 10 catégories produit (miroir UI des enums) |

Clés primaires **UUID** (`gen_random_uuid()`), montants en `NUMERIC(10,3)` (millimes tunisiens).

## 2. Diagramme (Mermaid)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "1..n jetons"
    users ||--o{ complaints : dépose
    users ||--o{ restaurants : "propriétaire (VENDEUR)"
    users ||--o{ online_vendors : "propriétaire (VENDEUR)"
    users ||--o{ complaint_comments : écrit
    users ||--o{ complaint_confirmations : confirme
    users ||--o{ official_responses : répond
    users ||--o{ abuse_reports : signale
    users ||--o{ notifications : reçoit
    users ||--o{ favorites : suit
    restaurants ||--o{ complaints : "concerne (type=RESTAURANT)"
    online_vendors ||--o{ complaints : "concerne (type=PRODUIT)"
    complaints ||--o{ complaint_photos : "≤ 5 preuves"
    complaints ||--o{ complaint_comments : commentaires
    complaints ||--o{ complaint_confirmations : confirmations
    complaints ||--o{ official_responses : "réponse officielle"
    complaints ||--o{ abuse_reports : signalements
    complaints ||--o{ notifications : "liées (nullable)"
```

## 3. Décisions structurantes

1. **Table `complaints` unique polymorphe** (plutôt que 2 tables) : pagination/recherche/madération
   unifiées ; contrainte `chk_complaint_cible` garantit `restaurant_id XOR vendor_id`
   et la catégorie adaptée au type (faille impossible en BDD).
2. **Colonne `note` 1–5 sur `complaints`** *(ajout vs spec)* : indispensable pour calculer
   `note_moyenne` des restaurants/vendeurs. Recalcul transactionnel à la modération
   (statuts `PUBLIEE`/`RESOLUE` uniquement), compteurs `nombre_reclamations` dénormalisés.
3. **`refresh_tokens` hashés (SHA-256)** : logout effectif, révocation à la rotation et au bannissement.
4. **Enums PostgreSQL natifs** : cohérents front/back (`HYGIENE`, `PRODUIT_NON_RECU`, `COD`/`FLOUCI`/`D17`…)
   ; la table `categories` sert de référentiel d'affichage (icône/couleur/libellé) éditable par l'admin.
5. **Limite 5 photos en BDD** (trigger `fn_check_photo_limit`) en plus de la validation service MinIO.
6. **Recherche MVP** : index trigrammes GIN sur `lower(nom/ville/produit/description/url)` pour `ILIKE` rapide.
   Évolution `tsvector` (plein-texte FR/AR) documentée en dette v2.
7. **`favorites.target_id` sans FK** : polymorphe (`RESTAURANT`/`VENDOR`) ; l'intégrité est vérifiée
   côté service (la cible doit exister dans la bonne table). Même arbitrage pour `notifications.complaint_id` nullable → FK réelle.
8. **`updated_at` par trigger** : aucune table n'oublie sa MAJ, même hors JPA.
9. **Pas de suppression physique des réclamations** côté métier : statuts `REJETEE`/`RESOLUE`
   + `motif_rejet` visible par l'auteur — traçabilité modération (anti-diffamation).

## 4. Index clés

- Publication publique : `(statut, created_at DESC)`, `(type, statut, created_at DESC)`
- Cible : `restaurant_id`, `vendor_id`, `user_id` ; filtres : catégories, `mode_paiement`, `ville`, `plateforme`
- Classements : `note_moyenne DESC` sur restaurants/vendeurs
- Unicité métier : e-mail normalisé (`lower`), confirmation `(complaint_id,user_id)`, favori `(user_id,type,target_id)`, catégorie `(type,nom)`

## 5. Application des migrations

- **Docker (cible)** : le service `backend` exécute Flyway au démarrage (`spring.flyway.enabled=true`).
- **Local sans Docker** : `mvn flyway:migrate` avec les variables du `.env` (Étape 3 : `pom.xml` + `application.yml`).
- Les données démo (restaurants/vendeurs/réclamations fictifs) sont **hors migrations** :
  profil Spring `seed` à l'Étape 3/5, pour ne jamais polluer une base de production.

## 6. Hors périmètre Étape 2 (à décider/étapes suivantes)

- Table `badges` utilisateurs ? → calculée à la volée depuis le compteur d'activités (MVP), pas de table.
- Historique de modération ? → `motif_rejet` suffit en MVP ; table d'audit possible en v2.
- `tsvector` FR/AR, partitionnement : v2.
