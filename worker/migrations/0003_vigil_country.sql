-- Store the visitor country on each vigil completion. Existing rows stay NULL.
ALTER TABLE vigil_completions ADD COLUMN country TEXT;
