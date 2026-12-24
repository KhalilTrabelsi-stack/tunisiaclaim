-- ============================================================
-- TunisiaClaim — V4 : commentaires, confirmations, réponses officielles,
-- signalements, notifications, favoris + triggers updated_at
-- ============================================================

-- ---------- complaint_comments ----------
CREATE TABLE complaint_comments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES complaints (id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    texte        TEXT NOT NULL CHECK (char_length(texte) BETWEEN 2 AND 2000),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_complaint_date ON complaint_comments (complaint_id, created_at);

-- ---------- complaint_confirmations (« moi aussi » 👍) ----------
CREATE TABLE complaint_confirmations (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES complaints (id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_confirmation UNIQUE (complaint_id, user_id)
);
CREATE INDEX idx_confirmations_complaint ON complaint_confirmations (complaint_id);

-- ---------- official_responses (compte VENDEUR propriétaire de la fiche) ----------
CREATE TABLE official_responses (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES complaints (id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    message      TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_official_complaint ON official_responses (complaint_id);

-- ---------- abuse_reports (signalements) ----------
CREATE TABLE abuse_reports (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES complaints (id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    raison       VARCHAR(500) NOT NULL,
    traite       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_abuse_complaint ON abuse_reports (complaint_id);
CREATE INDEX idx_abuse_traite ON abuse_reports (traite, created_at DESC);

-- ---------- notifications ----------
CREATE TYPE notification_type AS ENUM (
    'REPONSE_OFFICIELLE',   -- un restaurant/vendeur répond à ma réclamation
    'NOUVEAU_COMMENTAIRE',  -- commentaire sur ma réclamation
    'CONFIRMATION_RECUE',   -- quelqu'un confirme ma réclamation
    'COMPLAINT_MODEREE',    -- ma réclamation publiée / rejetée
    'VENDEUR_SUIVI_ACTIF',  -- nouvelle réclamation sur un restaurant/vendeur suivi
    'BADGE_VERIFIE'         -- badge Vérifié accordé/refusé
);

CREATE TABLE notifications (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type         notification_type NOT NULL,
    message      VARCHAR(500) NOT NULL,
    complaint_id UUID REFERENCES complaints (id) ON DELETE CASCADE,  -- nullable selon type
    lue          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user_nonlue ON notifications (user_id, lue, created_at DESC);

-- ---------- favorites (suivi restaurant / vendeur) ----------
CREATE TYPE favorite_type AS ENUM ('RESTAURANT', 'VENDOR');

CREATE TABLE favorites (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type       favorite_type NOT NULL,
    target_id  UUID NOT NULL,   -- FK polymorphe : restaurants.id ou online_vendors.id selon type
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_favorite UNIQUE (user_id, type, target_id)
);
CREATE INDEX idx_favorites_user ON favorites (user_id);

-- ---------- trigger générique updated_at ----------
CREATE OR REPLACE FUNCTION fn_set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_restaurants_updated BEFORE UPDATE ON restaurants
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_vendors_updated BEFORE UPDATE ON online_vendors
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_complaints_updated BEFORE UPDATE ON complaints
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
