CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  google_sub TEXT,
  email TEXT,
  expires_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sessions_sub ON auth_sessions(google_sub);

CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS pay_orders (
  id TEXT PRIMARY KEY,
  google_sub TEXT,
  stripe_session_id TEXT UNIQUE,
  status TEXT,
  created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_orders_sub ON pay_orders(google_sub);

CREATE TABLE IF NOT EXISTS pay_entitlements (
  google_sub TEXT PRIMARY KEY,
  ads_removed INTEGER DEFAULT 1,
  purchased_at INTEGER
);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT,
  message TEXT,
  ip_hash TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER,
  expires_at INTEGER
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  created_at INTEGER
);
