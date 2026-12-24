-- ============================================================
-- TunisiaClaim — V3 : réclamations (cœur) + photos preuves
-- Table unique polymorphe : RESTAURANT (restaurant_id) XOR PRODUIT (vendor_id)
-- ============================================================

CREATE TYPE complaint_type AS ENUM ('RESTAURANT', 'PRODUIT');

CREATE TYPE restaurant_category AS ENUM (
    'HYGIENE', 'NOURRITURE_AVARIEE', 'SERVICE_LENT',
    'PRIX_ABUSIF', 'PERSONNEL_IMPOLI', 'COMMANDE_ERRONEE', 'AUTRE'
);

CREATE TYPE product_category AS ENUM (
    'PRODUIT_NON_RECU', 'PRODUIT_DIFFERENT', 'PRODUIT_DEFECTUEUX',
    'RETARD_LIVRAISON', 'ARNAQUE', 'FAUSSE_PUBLICITE',
    'SERVICE_CLIENT_INEXISTANT', 'REFUS_REMBOURSEMENT',
    'PRODUIT_CONTREFAIT', 'AUTRE'
);

CREATE TYPE payment_method AS ENUM (
    'COD', 'FLOUCI', 'D17', 'E_DINAR', 'VIREMENT', 'ESPECES'
);

CREATE TYPE complaint_status AS ENUM (
    'EN_ATTENTE', 'PUBLIEE', 'RESOLUE', 'REJETEE'
);

CREATE TABLE complaints (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type                complaint_type NOT NULL,

    -- Cible (exactement un des deux, voir CHECK ci-dessous)
    restaurant_id       UUID REFERENCES restaurants (id) ON DELETE CASCADE,
    vendor_id           UUID REFERENCES online_vendors (id) ON DELETE CASCADE,

    -- Évaluation — AJOUT justifié : sans elle, note_moyenne n'a aucune source.
    note                INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),

    description         TEXT NOT NULL CHECK (char_length(description) >= 20),

    -- Module 1 : restaurant
    categorie_resto     restaurant_category,
    date_visite         DATE,
    montant             NUMERIC(10, 3),          -- dinars tunisiens (millimes)

    -- Module 2 : produit acheté en ligne
    categorie_produit   product_category,
    produit_nom         VARCHAR(200),
    prix_paye           NUMERIC(10, 3),
    date_achat          DATE,
    mode_paiement       payment_method,
    vendeur_contacte    BOOLEAN,                  -- NULL si non pertinent (restaurant)
    reponse_vendeur     TEXT,                     -- réponse obtenue du vendeur, si contacté

    statut              complaint_status NOT NULL DEFAULT 'EN_ATTENTE',
    motif_rejet         VARCHAR(500),             -- visible par l'auteur en cas de REJETEE
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_complaint_cible CHECK (
        (type = 'RESTAURANT'
            AND restaurant_id IS NOT NULL AND vendor_id IS NULL
            AND categorie_resto IS NOT NULL AND categorie_produit IS NULL)
        OR
        (type = 'PRODUIT'
            AND vendor_id IS NOT NULL AND restaurant_id IS NULL
            AND categorie_produit IS NOT NULL AND categorie_resto IS NULL)
    ),
    CONSTRAINT chk_complaint_montants CHECK (
        (montant IS NULL OR montant >= 0)
        AND (prix_paye IS NULL OR prix_paye >= 0)
    ),
    CONSTRAINT chk_complaint_contact CHECK (
        vendeur_contacte IS NULL OR reponse_vendeur IS NULL OR char_length(reponse_vendeur) > 0
    )
);

CREATE INDEX idx_complaints_user ON complaints (user_id);
CREATE INDEX idx_complaints_restaurant ON complaints (restaurant_id);
CREATE INDEX idx_complaints_vendor ON complaints (vendor_id);
CREATE INDEX idx_complaints_statut_date ON complaints (statut, created_at DESC);
CREATE INDEX idx_complaints_type_statut ON complaints (type, statut, created_at DESC);
CREATE INDEX idx_complaints_cat_resto ON complaints (categorie_resto);
CREATE INDEX idx_complaints_cat_produit ON complaints (categorie_produit);
CREATE INDEX idx_complaints_paiement ON complaints (mode_paiement);
CREATE INDEX idx_complaints_produit_trgm ON complaints USING gin (lower(produit_nom) gin_trgm_ops);
CREATE INDEX idx_complaints_desc_trgm ON complaints USING gin (lower(description) gin_trgm_ops);

-- ---------- complaint_photos (preuves, MinIO) ----------
CREATE TABLE complaint_photos (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES complaints (id) ON DELETE CASCADE,
    url          VARCHAR(700) NOT NULL,           -- URL publique MinIO (bucket complaints-photos)
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_photos_complaint ON complaint_photos (complaint_id);

-- Garde-fou BDD : maximum 5 photos par réclamation (en plus de la validation service)
CREATE OR REPLACE FUNCTION fn_check_photo_limit() RETURNS trigger AS $$
BEGIN
    IF (SELECT COUNT(*) FROM complaint_photos WHERE complaint_id = NEW.complaint_id) >= 5 THEN
        RAISE EXCEPTION 'Maximum 5 photos par réclamation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_photo_limit
    BEFORE INSERT ON complaint_photos
    FOR EACH ROW EXECUTE FUNCTION fn_check_photo_limit();
