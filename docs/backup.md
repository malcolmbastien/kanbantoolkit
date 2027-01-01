# Backup and restore

> **Owner:** the repository maintainer. Update this line when that changes.
> **Last drill:** 2026-10-23 — automated, by `server/backup.test.ts`, and it runs on every push.

## What has to be copied

One database. Everything a server holds is in it: accounts, sessions, boards, lanes, items, the
history a card carries, the change feed and the leases. The one exception is the files on cards: when
an instance has a file store, the database holds only the list of files and the files themselves are
in the bucket, which a database backup does not copy, so back the bucket up as well
([Files on cards](install.md#files-on-cards-optional)).

The browser's own `localStorage` is a cache, not a backup. `docs/server-runtime.md` says why.

## Self-hosted: the copy

```bash
npm run backup -- backup ./kanbantoolkit.db ./backups
# backed up ./kanbantoolkit.db → ./backups/kanbantoolkit-2026-10-23T02-00-00-000.db (412 KB, keeping 30 days)
```

The copy is taken with `VACUUM INTO`, a single read transaction: consistent while the server keeps
running, and compact. A plain file copy can catch a write half-written.

### Built-in schedule

The self-hosted server takes a copy automatically every 24 hours (`BACKUP_INTERVAL_HOURS`; set `0`
to switch it off and run the command from cron instead). Each scheduled copy uses the same
transactional backup, the same directory and the same retention, and its last run and status appear
in **Workspace settings → Backups** and the admin health screen.

```cron
# Only needed when BACKUP_INTERVAL_HOURS=0 or when you want an external timetable:
0 2 * * *  cd /srv/kanbantoolkit && npm run backup -- backup ./kanbantoolkit.db ./backups >> ./backups/backup.log 2>&1
```

### Off-site copy to S3-compatible storage

Set `BACKUP_S3_ENDPOINT_URL`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY` and `BACKUP_S3_SECRET_KEY`
(or rely on the existing `S3_*` attachment settings) and every scheduled copy — and every manual
**Take a copy** — is uploaded under `BACKUP_S3_PREFIX` (default `backups/`) while the local file
stays in place for restore. `BACKUP_S3_PREFIX`, `BACKUP_S3_REGION` and `BACKUP_S3_USE_SSL` are
optional. **Workspace settings → Backups** shows the destination without credentials; a failed
off-site upload during a manual copy leaves the local copy in the list and reports the failure,
while a scheduled upload failure marks the backup job failed.

The off-site copy needs the same S3-compatible provider settings as card files, and the bucket should
stay private. Verify the bucket's versioning or lifecycle keeps copies as long as you need; the
local `BACKUP_KEEP_DAYS` prune does not delete objects already in the bucket.

**Retention** is 30 days by default (`--keep-days=30`), pruned by the file's own timestamp.

### From Admin

**Workspace settings → Backups** takes the same copy and lists the files with their size and time.
The panel states the directory on the server where copies are saved — `BACKUP_DIR` beside the
database by default — and lets an instance administrator choose another path. The chosen path is
resolved on the server, created if needed and remembered in the database for later restarts; it
applies to new copies, while files already written stay where they were. It also shows whether
automatic copies are on and their interval, the last scheduled run, and the off-site destination (or
that copies stay only on this server). **Take a copy** takes one immediately; if an off-site target
is configured it is uploaded too.

**Check backups** is the one-click health check. It verifies the newest local copy — integrity,
schema compatibility with this build, and board/item counts — without copying or restoring anything,
and reports the result in the panel and the audit log (`backup.verify`). A damaged or unreadable copy
is reported in words and leaves the live database untouched. A check is not a restore: it tests the
copy you are about to trust.

**Download** saves one; **Restore from a file** verifies an uploaded database and stages it. It does
**not** replace the live file while connections are open.
The copy, download and verification run in a worker thread, so `/api/health` and the change feed keep
answering while a large database is being copied or checked. The screen says what was verified and
what to do next.

<img src="img/guide/backups-admin.webp" alt="Workspace settings → Backups: restore from a file, a list of database copies with size and time, and the confirmation that a copy was taken" width="1000">

A Worker has no filesystem. Its Backups tab says the database provider owns backup and restore, and
points at the provider's console.

**A second copy, on a different machine or with a different provider, is not optional.** A backup on
Any of these, nightly, after the copy:

```bash
rclone sync ./backups remote:kanbantoolkit-backups
# or: restic backup ./backups
# or: scp -r ./backups host:/elsewhere/kanbantoolkit
```

## Self-hosted: putting it back

1. **Check the copy first.** Click **Check backups** in **Workspace settings → Backups** (or run
   `npm run backup -- restore` below) and read the integrity, schema and row counts. If the newest
   copy fails, pick an older one from the list and check it by name through
   `POST /api/admin/backups/verify` with `{"name":"kanbantoolkit-….db"}`.
2. **Restore into the server's database path.** Stop the server or use a scratch copy when rehearsing.

```bash
npm run backup -- restore ./backups/kanbantoolkit-2026-10-23T02-00-00-000.db ./kanbantoolkit.db --force
# restored … (3 boards, 128 items)
```

It refuses to overwrite without `--force`. After copying it checks `PRAGMA integrity_check`, schema
compatibility and the row counts, so the command says *what* it restored.

3. **Restart the server.** The migrations run on boot (`server/migrate.ts`). Sign in and check
   **Workspace settings → Workspace data** and the boards.

A restore staged from **Workspace settings → Backups** is applied by the Node entry on the next boot when
`RESTORE_CONFIRM=yes` is set. The live database is first copied to `pre-restore-<stamp>.db` beside it.
Without the variable the pending file stays where it is and the startup log says so. To recover from
an off-site copy, download the object from the bucket to a local file and upload it through **Restore
from a file** (or pass the downloaded path to the `restore` command); the running server never reads
the bucket directly.

## Hosted: Cloudflare D1

D1 keeps its own history, and it is the provider's to keep:

- **Time Travel** — automatic, 30 days, restore to any minute:
  `npx wrangler d1 time-travel restore kanbantoolkit --timestamp=2026-10-22T02:00:00Z`
- **An export**, for a copy outside Cloudflare:
  `npx wrangler d1 export kanbantoolkit --remote --output=kanbantoolkit-2026-10-23.sql`

The export is the second copy: keep it somewhere that is not the same account. It is a `.sql` file,
and restoring it is `wrangler d1 execute kanbantoolkit --remote --file=…`.

Cloudflare runs the schedule. Check once a quarter that Time Travel is still available, and that the
export job still runs.

## The drill

Do this at least once a quarter, and after any change to the schema or the deployment:

1. **Take an export from the app.** Sign in as the workspace's administrator and choose **Workspace settings → Workspace
   data → Export**. This is the known-good answer, in the app's own vocabulary.
2. **Restore yesterday's backup into a scratch environment** — a second database file, or a second
   branch of D1. Never over the live one.
3. **Compare.** The restored workspace's export should equal the one from step 1, apart from what
   changed in between. Counts are the quick check: boards, items, placements, edges, and the log
   entries are in the restored copy.
4. **Record the date.** Update the "Last drill" line at the top of this file.

The automated part — seed a workspace, back it up, restore it into a scratch file, compare the whole
workspace object — runs in `server/backup.test.ts` on every push. It cannot reach the provider's
backups, so the manual steps above are still needed.

## What this does not cover

- **The browser's snapshots.** They are a ring in `IndexedDB`, for a bad edit in a tab: not a backup,
  and never a substitute for one.
- **Configuration.** The provider's client secrets and the database path live in the environment;
  they are documented in [configure.md](configure.md) and should be kept wherever the operator keeps
  secrets.

## Encryption, retention and off-site copies

A backup file is a plain SQLite database. Anyone who can read the file has the workspace, including
every note and every card. "It is only on the host" is a security decision, not a property of the
backup:

- **Encrypt the volume or the copies.** LUKS/FileVault/BitLocker on the host, or encrypt the files
  after copying (`age`, `gpg`, an object store with encryption at rest). Keep the key somewhere other
  than the directory that holds the backups.
- **Keep a copy off the host.** A backup on the same disk survives a bad deploy, not a dead disk, a
  lost machine or a deleted volume. Copy nightly to another machine or an encrypted bucket. Verify
  the copy is readable before trusting it.
- **Retain beyond the next mistake.** `BACKUP_KEEP_DAYS` defaults to 30; a corruption noticed on day
  40 has nothing left if the only copy rotates every 30 days. Keep a monthly copy somewhere the
  job's retention cannot reach.
- **Rehearse the restore.** Run the drill above on a scratch database, not the live one. A backup
  that has never been restored is a file, not a backup. Record who ran it and when.

The restore refuses a file from a newer schema at staging time, and keeps the previous database as
`pre-restore-<timestamp>.db` beside the live one. Neither is a substitute for a copy taken before an
upgrade.
