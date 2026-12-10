# Tasks

## 1. Logging

- [x] 1.1 Add the JSON logger with redaction and request/job ids.
- [x] 1.2 Give every request an `x-request-id` and log a failed request with it.
- [x] 1.3 Move app, job, event, digest, watch, backup and v1 failures onto the logger.

## 2. Health

- [x] 2.1 Record each job's last run in `job_runs`.
- [x] 2.2 Add jobs, webhook queue, database size and newest backup to admin health and the panel.
- [x] 2.3 Keep the public health endpoint minimal.

## 3. Documents and checks

- [x] 3.1 Add `docs/runbook.md` and index it.
- [x] 3.2 Archive the change and run typecheck, lint, tests, spec:validate, docs and smoke:node.
