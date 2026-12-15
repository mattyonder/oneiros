DROP TRIGGER IF EXISTS trg_entries_search_vector ON entries;

ALTER TABLE entries DROP CONSTRAINT IF EXISTS chk_entries_language;
ALTER TABLE entries DROP COLUMN IF EXISTS language;

DROP TYPE IF EXISTS entry_language;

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

UPDATE entries
SET search_vector =
    setweight(to_tsvector('simple', COALESCE(title, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(raw_narrative, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(free_associations, '')), 'C');
