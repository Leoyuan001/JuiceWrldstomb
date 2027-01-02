-- Daily cap on new vigil-pass numbers per network. Stores a daily salted hash, never a raw IP.
CREATE TABLE IF NOT EXISTS vigil_daily (
  ip_hash TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  count INTEGER NOT NULL
);
