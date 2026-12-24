-- ============================================================
-- TunisiaClaim — V1 : extensions, enums de base, users, refresh_tokens
-- PostgreSQL 16 / Flyway
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- recherche ILIKE performante (MVP)

-- ---------- Enums partagés ----------
CREATE TYPE user_role AS ENUM ('CLIENT', 'VENDEUR', 'ADMIN');

-- ---------- users ----------
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(180) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,               -- BCrypt, jamais en clair
    nom           VARCHAR(80)  NOT NULL,
    prenom        VARCHAR(80)  NOT NULL,
    ville         VARCHAR(60),                          -- 1 des 24 gouvernorats (validé côté app)
    role          user_role    NOT NULL DEFAULT 'CLIENT',
    avatar_url    VARCHAR(500),
    banni         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_users_email ON users (lower(email));

CREATE INDEX idx_users_role ON users (role);

-- ---------- refresh_tokens (révocation JWT) ----------
-- Access token : 15 min (header). Refresh token : 7 j, cookie httpOnly,
-- stocké hashé ici pour permettre révocation (logout, bannissement, rotation).
CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(100) NOT NULL,                   -- SHA-256 hex du jeton, jamais le jeton brut
    expires_at TIMESTAMPTZ NOT NULL,
    revoked    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_refresh_token_hash ON refresh_tokens (token_hash);
CREATE INDEX idx_refresh_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_expires ON refresh_tokens (expires_at);
