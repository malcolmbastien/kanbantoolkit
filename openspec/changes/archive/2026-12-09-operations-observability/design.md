# Design

## Context

The Node entry and the Worker share `runJob`, `auditRoutes` and the Hono app. A migration is the only
place both runtimes get a table. The health page is an admin screen that reads on open; it does not
poll, so the readings may be as old as the page.

## Goals / Non-Goals

**Goals:**

- Make the instance's own work visible from Admin → Health.
- Keep one log shape an operator can grep and a collector can parse.
- Never let a log line become a copy of the workspace.

**Non-Goals:**

- Shipping logs to a provider, or a metrics pipeline.
- Alert thresholds. The runbook names what to check; it does not page anybody.
- A history of job runs; one row per job is the reading.

## Decisions

- **JSON by default, text on request.** A container log is read by a collector in production and by a
  person locally; the switch is `LOG_FORMAT=text`.
- **Redaction at the boundary.** `redact` is applied to every field, so a caller passing a whole
  object cannot leak a key the policy names. Bodies are not logged at all; callers pass ids, paths and
  outcomes.
- **`job_runs` is best-effort.** A failed diary write must not stop the job; the log still records
  the failure.
- **Health readings are bounded queries.** Counts and the newest row, not scans or histories. A table
  from a newer schema is read only when the schema has it, so a behind instance still gets the rest
  of the page.
- **The public health endpoint stays minimal.** It answers whether the database is reachable and the
  version; operational detail is for an administrator.

## Risks / Trade-offs

- **A job that has never run has no row**, so the page shows `—` rather than inventing a time. The
  first successful run creates it.
- **SQLite page count is not a WAL reading.** The file beside the database is SQLite's business; the
  runbook says so rather than reporting a number the portable code cannot see on every runtime.
