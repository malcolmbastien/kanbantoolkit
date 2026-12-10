-- The last run of each periodic job.
--
-- Jobs run on a timer or a cron and mostly log only when they fail, which leaves an operator unable
-- to answer "is the webhook dispatcher alive?" from the admin screen. One row per job name records
-- when it last started and finished and how it ended; the row is small, and it is a reading rather
-- than a history.
CREATE TABLE IF NOT EXISTS job_runs (
  name TEXT PRIMARY KEY,
  last_started_at INTEGER NOT NULL,
  last_finished_at INTEGER,
  last_status TEXT NOT NULL,
  last_error TEXT
);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (52, 'job_runs');
