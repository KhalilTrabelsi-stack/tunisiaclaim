-- ============================================================
-- TunisiaClaim — V2 : restaurants, vendeurs en ligne, catégories
-- ============================================================

CREATE TYPE vendor_plateforme AS ENUM (
    'SITE_WEB', 'FACEBOOK', 'INSTAGRAM', 'TIKTOK', 'WHATSAPP', 'BOUTIQUE_PHYSIQUE'
);

CREATE TYPE category_type AS ENUM ('RESTAURANT', 'PRODUIT');

-- ---------- restaurants ----------
CREATE TABLE restaurants (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom                   VARCHAR(150) NOT NULL,
    ville                 VARCHAR(60)  NOT NULL,        -- 24 gouvernorats
    adresse               VARCHAR(250),
    latitude              NUMERIC(9, 6),
    longitude             NUMERIC(9, 6),
    telephone             VARCHAR(30),
    cuisine_type          VARCHAR(80),                   -- tunisienne, grillades, pizza, café, fast-food…
    description           TEXT,
    horaires_json         JSONB,                         -- {"lun":"09:00-23:00", …}
    photo_url             VARCHAR(500),
    note_moyenne          NUMERIC(3, 2) NOT NULL DEFAULT 0,   -- dénormalisé, recalculé à la modération
    nombre_reclamations   INTEGER NOT NULL DEFAULT 0,         -- dénormalisé (réclamations PUBLIEE/RESOLUE)
    owner_id              UUID REFERENCES users (id) ON DELETE SET NULL,  -- compte VENDEUR propriétaire, nullable = fiche admin
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_restaurants_gps CHECK (
        (latitude IS NULL AND longitude IS NULL)
        OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
    )
);
CREATE INDEX idx_restaurants_ville ON restaurants (ville);
CREATE INDEX idx_restaurants_cuisine ON restaurants (cuisine_type);
CREATE INDEX idx_restaurants_owner ON restaurants (owner_id);
CREATE INDEX idx_restaurants_note ON restaurants (note_moyenne DESC);
CREATE INDEX idx_restaurants_nom_trgm ON restaurants USING gin (lower(nom) gin_trgm_ops);
CREATE INDEX idx_restaurants_ville_trgm ON restaurants USING gin (lower(ville) gin_trgm_ops);

-- ---------- online_vendors ----------
CREATE TABLE online_vendors (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom                   VARCHAR(150) NOT NULL,          -- nom page/site/boutique
    plateforme            vendor_plateforme NOT NULL,
    url                   VARCHAR(500),                   -- URL publique (facebook.com/…, site web…)
    description           TEXT,
    ville                 VARCHAR(60),
    photo_url             VARCHAR(500),
    note_moyenne          NUMERIC(3, 2) NOT NULL DEFAULT 0,
    nombre_reclamations   INTEGER NOT NULL DEFAULT 0,
    verifie               BOOLEAN NOT NULL DEFAULT FALSE,        -- badge « Vérifié » validé par admin
    verification_demandee BOOLEAN NOT NULL DEFAULT FALSE,        -- demande du vendeur en attente d'admin
    owner_id              UUID REFERENCES users (id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vendors_plateforme ON online_vendors (plateforme);
CREATE INDEX idx_vendors_ville ON online_vendors (ville);
CREATE INDEX idx_vendors_owner ON online_vendors (owner_id);
CREATE INDEX idx_vendors_note ON online_vendors (note_moyenne DESC);
CREATE INDEX idx_vendors_nom_trgm ON online_vendors USING gin (lower(nom) gin_trgm_ops);
CREATE INDEX idx_vendors_url_trgm ON online_vendors USING gin (lower(url) gin_trgm_ops);

-- ---------- categories (référentiel UI / admin, synchronisé avec les enums complaints) ----------
CREATE TABLE categories (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type      category_type NOT NULL,
    nom       VARCHAR(80) NOT NULL,        -- code enum : 'HYGIENE', 'PRODUIT_NON_RECU'…
    libelle   VARCHAR(120),
    icone     VARCHAR(60),                  -- nom d'icône lucide côté front
    couleur   VARCHAR(9),                   -- #RRGGBB
    ordre     INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_categories_type_nom UNIQUE (type, nom)
);
