CREATE TYPE theme_preference AS ENUM ('NOCTURNE', 'LIMINAR', 'PERGAMINHO', 'AUTO');

CREATE TYPE entry_status AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TYPE emotion_quadrant AS ENUM (
    'HIGH_ENERGY_POSITIVE',
    'HIGH_ENERGY_NEGATIVE',
    'LOW_ENERGY_NEGATIVE',
    'LOW_ENERGY_POSITIVE'
);

ALTER TABLE users
    ADD COLUMN preferred_theme theme_preference NOT NULL DEFAULT 'NOCTURNE';

ALTER TABLE entries
    ALTER COLUMN title DROP NOT NULL,
    ADD COLUMN entry_status entry_status NOT NULL DEFAULT 'PUBLISHED',
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

CREATE INDEX idx_entries_user_entry_status ON entries (user_id, entry_status);

DROP TRIGGER IF EXISTS trg_entries_search_vector ON entries;

CREATE OR REPLACE FUNCTION update_entries_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
        setweight(to_tsvector('simple', COALESCE(NEW.raw_narrative, '')), 'B') ||
        setweight(to_tsvector('simple', COALESCE(NEW.free_associations, '')), 'C');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_entries_search_vector
BEFORE INSERT OR UPDATE OF title, raw_narrative, free_associations
ON entries
FOR EACH ROW
EXECUTE FUNCTION update_entries_search_vector();

ALTER TABLE emotions
    ADD COLUMN quadrant emotion_quadrant,
    ADD COLUMN glyph VARCHAR(40);

CREATE TABLE recall_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    logged_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_recall_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_recall_logs_user_logged_date UNIQUE (user_id, logged_date)
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    device_info VARCHAR(200),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_refresh_tokens_token_hash UNIQUE (token_hash)
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens (expires_at);
