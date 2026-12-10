# Proposal

## Why

An operator could read the schema, the account counts and the client's error reports, and nothing
about the work the instance does on its own: whether jobs ran, whether webhooks are stuck, how big the
database is or when the last backup was taken. Job failures were a line in a container log and
nothing more, and the scattered `console.error` calls were neither readable by a collector nor
consistent about what they wrote.

## What Changes

- A small structured logger writes one JSON line per event with a request or job id and redacts
  credentials, addresses, cookies and anything long enough to be a body. `LOG_FORMAT=text` keeps the
  human shape.
- Every request carries an `x-request-id`, and a failed request logs the same id.
- `job_runs` records the last start, finish, status and error of each periodic job.
- Admin health adds jobs, webhook queue counts, the newest file backup and the database page size.
  The public `/api/health` stays minimal.
- A runbook names the first response to a schema that is behind, a failing job, a growing webhook
  queue and an old backup.

Out of scope: shipping logs off the instance, metrics aggregation, and alerting.

## Capabilities

### New Capabilities

- `operations`: what the instance records about its own work and what the admin health reading says.

### Modified Capabilities

_None._

## Impact

- `server/log.ts`, `server/app.ts`, `server/jobs.ts`, `server/audit-routes.ts`
- `migrations/0052_job_runs.sql`, `src/components/HealthPanel.tsx`
- `docs/runbook.md`
