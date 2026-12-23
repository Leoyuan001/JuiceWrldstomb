-- Shared worldwide vigil-pass order. Stores a salted hash of a visitor id, never a raw IP.
CREATE TABLE IF NOT EXISTS vigil_completions (
  visitor_hash TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vigil_seq (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value INTEGER NOT NULL
);

INSERT OR IGNORE INTO vigil_seq (id, value) VALUES (1, 0);
