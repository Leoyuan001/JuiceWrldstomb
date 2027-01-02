CREATE TABLE IF NOT EXISTS country_lights (
  country_code TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_lights (
  ip_hash TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  country_code TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vigil_completions (
  visitor_hash TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  country TEXT
);

CREATE TABLE IF NOT EXISTS vigil_seq (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value INTEGER NOT NULL
);

INSERT OR IGNORE INTO vigil_seq (id, value) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS vigil_daily (
  ip_hash TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  count INTEGER NOT NULL
);
