-- The site's event record (owner-accounts.md, Events): one row per page_view, task_start, task_complete,
-- export, archive_open, checkout, purchase and answer_report. Counts and the plan's own properties only:
-- never what a visitor typed, never an identifier across sessions.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_time ON shipsite_events(name, occurred_at);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_time ON shipsite_events(occurred_at);
