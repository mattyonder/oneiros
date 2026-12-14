CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'pt-BR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_preferred_language CHECK (preferred_language IN ('pt-BR', 'en-US'))
);

CREATE TABLE entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(200) NOT NULL,
    entry_type VARCHAR(20) NOT NULL,
    dream_subtype VARCHAR(20),
    clarity_level SMALLINT,
    language VARCHAR(2) NOT NULL DEFAULT 'PT',
    occurred_at DATE NOT NULL,
    raw_narrative TEXT NOT NULL,
    free_associations TEXT,
    search_vector TSVECTOR,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_entries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_entries_entry_type CHECK (entry_type IN ('DREAM', 'REFLECTION')),
    CONSTRAINT chk_entries_dream_subtype CHECK (
        dream_subtype IS NULL OR dream_subtype IN ('COMMON', 'RECURRENT', 'LUCID', 'NIGHTMARE', 'FRAGMENT')
    ),
    CONSTRAINT chk_entries_clarity_level CHECK (clarity_level IS NULL OR clarity_level BETWEEN 1 AND 5),
    CONSTRAINT chk_entries_dream_attributes CHECK (
        entry_type = 'DREAM' OR (dream_subtype IS NULL AND clarity_level IS NULL)
    ),
    CONSTRAINT chk_entries_language CHECK (language IN ('PT', 'EN'))
);

CREATE INDEX idx_entries_user_occurred_at ON entries (user_id, occurred_at DESC);
CREATE INDEX idx_entries_search_vector ON entries USING GIN (search_vector);

CREATE TABLE symbol_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_symbol_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_symbol_categories_user_name UNIQUE (user_id, name)
);

CREATE TABLE symbols (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    category_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    personal_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_symbols_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_symbols_category FOREIGN KEY (category_id) REFERENCES symbol_categories (id) ON DELETE RESTRICT,
    CONSTRAINT uq_symbols_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_symbols_category_id ON symbols (category_id);

CREATE TABLE emotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    color_hex VARCHAR(7) NOT NULL DEFAULT '#64748B',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_emotions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_emotions_user_name UNIQUE (user_id, name),
    CONSTRAINT chk_emotions_color_hex CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_tags_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_tags_user_name UNIQUE (user_id, name)
);

CREATE TABLE entry_symbols (
    entry_id UUID NOT NULL,
    symbol_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_entry_symbols PRIMARY KEY (entry_id, symbol_id),
    CONSTRAINT fk_entry_symbols_entry FOREIGN KEY (entry_id) REFERENCES entries (id) ON DELETE CASCADE,
    CONSTRAINT fk_entry_symbols_symbol FOREIGN KEY (symbol_id) REFERENCES symbols (id) ON DELETE CASCADE
);

CREATE INDEX idx_entry_symbols_symbol_id ON entry_symbols (symbol_id);

CREATE TABLE entry_emotions (
    entry_id UUID NOT NULL,
    emotion_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_entry_emotions PRIMARY KEY (entry_id, emotion_id),
    CONSTRAINT fk_entry_emotions_entry FOREIGN KEY (entry_id) REFERENCES entries (id) ON DELETE CASCADE,
    CONSTRAINT fk_entry_emotions_emotion FOREIGN KEY (emotion_id) REFERENCES emotions (id) ON DELETE CASCADE
);

CREATE INDEX idx_entry_emotions_emotion_id ON entry_emotions (emotion_id);

CREATE TABLE entry_tags (
    entry_id UUID NOT NULL,
    tag_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_entry_tags PRIMARY KEY (entry_id, tag_id),
    CONSTRAINT fk_entry_tags_entry FOREIGN KEY (entry_id) REFERENCES entries (id) ON DELETE CASCADE,
    CONSTRAINT fk_entry_tags_tag FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
);

CREATE INDEX idx_entry_tags_tag_id ON entry_tags (tag_id);

CREATE OR REPLACE FUNCTION update_entries_search_vector()
RETURNS TRIGGER AS $$
DECLARE
    fts_config REGCONFIG;
BEGIN
    fts_config := CASE
        WHEN NEW.language = 'EN' THEN 'english'::regconfig
        ELSE 'portuguese'::regconfig
    END;

    NEW.search_vector :=
        setweight(to_tsvector(fts_config, COALESCE(NEW.title, '')), 'A') ||
        setweight(to_tsvector(fts_config, COALESCE(NEW.raw_narrative, '')), 'B') ||
        setweight(to_tsvector(fts_config, COALESCE(NEW.free_associations, '')), 'C');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_entries_search_vector
BEFORE INSERT OR UPDATE OF title, raw_narrative, free_associations, language
ON entries
FOR EACH ROW
EXECUTE FUNCTION update_entries_search_vector();
