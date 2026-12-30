# Operator runbook

The first stop for "something is wrong" is **Workspace settings → Health**. It reads the instance database and
shows the schema, the directory counts, the last run of each periodic job, the webhook queue, the
database size and the newest file backup. Nothing on the page leaves the instance.

## Schema is behind

The health page says `Database behind` and names the schema it has against the one this build needs.

1. Take a backup first: **Workspace settings → Backups → Take a copy**, or `npm run backup`.
2. Restart the instance. The Node entry applies migrations before it binds a port, and refuses to
   serve a schema it does not understand.
3. If it still says behind, the image and the volume disagree — check that the container is the
   version you meant to deploy (`/api/health` reports it).

## A job is failing

**Jobs** shows the failing job's name and its last error. The same line is written to the log as
`job.failed`. A failing webhook dispatcher usually means outbound network or a receiver refusing
deliveries; the delivery log in **Webhooks** has the status and error per attempt. A failing digest
usually means the SMTP relay. Jobs retry on their own; a job is not a queue that can be "lost".

## Webhook queue is growing or failing

`queued` is pending deliveries, `failed` is deliveries that used all five attempts. Open **Webhooks**
and read the delivery: its status, answer and error. A `410` disables the endpoint on purpose. If the
destination is refused as private, the endpoint points somewhere this instance will not send; the
same rule is in [Webhooks](webhooks.md).

## The newest backup is old or missing

The reading is the newest file in `BACKUP_DIR` (a volume, not the container). If it is missing, the
directory is not mounted or nothing has taken a copy yet. Set a host schedule:

```bash
docker exec kanbantoolkit npm run backup
```

and keep the copies off the host as well — see [Backup and restore](backup.md). A backup nobody has
restored is a hope; run the drill there.

## The database keeps growing

SQLite pages are the reading. Growth is normally the audit trail, the error table, the change feed
and discarded history — each has a retention job; **Jobs** says whether those ran. A sudden jump
after a large import is expected. A jump with healthy jobs and no import is worth a copy of the file
before investigating. WAL files beside the database are normal while connections are open; they are
checkpointed by SQLite and are not a second database.

## Reading the logs

Lines are JSON by default:

```json
{"at":"2026-12-09T19:00:00.000Z","level":"error","event":"request.failed","requestId":"…","method":"GET","path":"/api/workspace/items"}
```

`LOG_FORMAT=text` gives the human-readable shape for a local run. A failure response carries
`x-request-id`; the same id is on the log line. Bodies, cookies, tokens, passwords and addresses are
redacted at the boundary — a log is never a copy of the workspace. The CLI `npm run backup` keeps
plain sentences because a person runs it at a terminal.
