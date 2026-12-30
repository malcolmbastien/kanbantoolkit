# Install

Kanban Toolkit runs as the **published Docker image**: one container, one SQLite file on a volume,
and one secret. [configure.md](configure.md) covers what to set once it runs;
[tls.md](tls.md) covers what to put in front of it.

## Run the published image

```bash
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker run -d --name kanbantoolkit --restart unless-stopped \
  -p 127.0.0.1:8787:8787 \
  -v kanbantoolkit-data:/data \
  --env-file .env \
  ghcr.io/malcolmbastien/kanbantoolkit:latest
```

The container creates the database on the named volume, applies the migrations and answers on
<http://localhost:8787/app>. The port is bound to `127.0.0.1`; use a reverse proxy
([tls.md](tls.md)).

`ERROR_SALT` is the only value the image will not guess: it is mixed into the hash of an address
before it is stored, so it must be a secret. Without it the container exits at start and says why.
Keep the value you generate; it is what lets one hour's rate-limit counts match the next.

The image is `ghcr.io/malcolmbastien/kanbantoolkit`, built by CI on every green `main` and tagged by
commit, by version and `latest`. Pin `<version>` or `<commit>` for an instance you keep; `latest` is
the last green `main`, for a trial. [docker.md](docker.md) has the tags, the volume, backups taken
inside the container, and upgrades.

Prefer Compose to a long `docker run`? Use the same image in a Compose file (`compose.yaml`, beside
`.env`):

```yaml
services:
  kanbantoolkit:
    image: ghcr.io/malcolmbastien/kanbantoolkit:<version>
    container_name: kanbantoolkit
    restart: unless-stopped
    ports:
      - "127.0.0.1:8787:8787"
    environment:
      WORKSPACE_NAME: ${WORKSPACE_NAME:-Kanban Toolkit}
      PUBLIC_URL: ${PUBLIC_URL:-http://localhost:8787}
      ERROR_SALT: ${ERROR_SALT:?set ERROR_SALT in .env}
    volumes:
      - kanbantoolkit-data:/data

volumes:
  kanbantoolkit-data:
```

```bash
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker compose up -d
```

**An instance serves the application.** `/` sends you to `/app`; `/assets`, the icon and `/api`
answer; anything else is the instance's own 404, naming the workspace. This project's website —
`/install/`, `/privacy/`, its sitemap — is a separate deployment; an instance links to it for the
terms and privacy pages only when `PROJECT_URL` says where that site is.

Two more values are worth setting before the machine has a public address:

| | |
| --- | --- |
| `WORKSPACE_NAME` | what the team is called. It is what a person types to confirm deleting the workspace later, so set it before the first sign-in. Defaults to `Kanban Toolkit`. |
| `PUBLIC_URL` | the address the outside world uses — `https://kanbantoolkit.example` behind a proxy. It is what a sign-in redirect is built from, and what makes the session cookie `Secure`. |

`docker compose down` stops it and keeps the work; `down -v` removes the volume with it.
[docker.md](docker.md) covers the volume, backups taken inside the container, the unprivileged user,
and what SQLite means when you want a second one.

<details>
<summary>Build the image from this repository</summary>

For working on the code, this checkout's Compose file builds the same image locally:

```bash
git clone https://github.com/malcolmbastien/kanbantoolkit kanbantoolkit
cd kanbantoolkit
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker compose up -d --build
```

</details>

## Files on cards (optional)

A card can carry files when the instance has an S3-compatible bucket, or — on a single self-hosted
Node instance with no object store — a local directory. Without either, everything else
runs and the attachment routes answer `503 attachments are not configured`. The Node entry (the image
and `npm run server`) reads six variables; the Cloudflare Worker has no file storage.

| | |
| --- | --- |
| `S3_ENDPOINT_URL` | the store's address, for example `https://s3.eu-central-1.wasabisys.com`. Required. |
| `S3_BUCKET` | the bucket. Required. Keep it private: the app hands out signed addresses that work for five minutes, and never a public link. |
| `S3_ACCESS_KEY` | the access key. Required, and a secret: put it in `.env`, never in a file you commit. |
| `S3_SECRET_KEY` | the secret key. Required, and a secret. |
| `S3_REGION` | defaults to `eu-central-1`. |
| `S3_USE_SSL` | defaults to `true`; `false` only for a local test store over plain http. |

All four required values must be set, or there is no store. A file is at most 25 MB. Its object key
is `ws/<workspace>/items/<card>/<attachment>` — ids only. The file's name stays in the database and
comes back as the download's name. A database backup holds the list of files; the files themselves
are in the bucket, so back that up too. Deleting a workspace removes its files from the bucket.

Network calls to the bucket have a **5-second connect timeout** and a **10-second overall deadline**;
an upload's staging, publish and cleanup share one deadline. A stalled store is cancelled with its
socket closed, the attachment route answers the generic unavailable error, and no credentials are
logged. Signed download addresses still expire after their five minutes.

```bash
# .env, beside ERROR_SALT — placeholders, not values
S3_ENDPOINT_URL=https://s3.eu-central-1.wasabisys.com
S3_BUCKET=your-bucket
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
```

With `docker run --env-file .env` that is all. With Compose, the file has to name each variable under
`environment:`, as this checkout's `compose.yaml` does.

No object store to run? Set `FILE_STORE_DIR` to a directory on the instance's volume instead (for
example the same volume as the database) and card files are kept there, served by the app under the
same five-minute signed addresses — one backup of the volume then captures database and files
together. `BLOB_SIGNING_SECRET` may be set to keep those addresses valid across restarts; unset, it
is generated at boot and live links die on restart. When the S3 variables are set they take
precedence, and the directory is ignored.

## From source, without Docker

This is the development path, or for an operator who cannot run a container. Node 26, a directory
you own, and a reverse proxy for TLS:

```bash
git clone https://github.com/malcolmbastien/kanbantoolkit kanbantoolkit
cd kanbantoolkit && npm ci && npm run build
NODE_ENV=production ERROR_SALT=$(openssl rand -hex 32) \
  PORT=8787 DB_PATH=./kanbantoolkit.db STATIC_DIR=./dist npm run server
```

The build writes the site and the app into `dist/`. The server applies every pending migration on
start and prints the schema version it reached:

```
kanbantoolkit schema vN
```

`NODE_ENV=production` makes this a served instance and makes the salt required. A server you keep
takes the salt from the unit file below, so a restart does not forget the addresses it hashed.

## What the first run does

- **Opens the way in.** A deployment with no accounts answers its first visit with a **first run**
  surface — name, address, password. The account it makes administers the instance and its one
  workspace; there are no default credentials.
- **Starts empty.** Signing in lands on a workspace with no boards. A board is made from *Workspace
  Home → New board*, and people are brought in from *Workspace settings → This workspace*.
- **Names the workspace**, from `WORKSPACE_NAME` (default `Kanban Toolkit`).
- **Creates the database.** In the container it is `/data/kanbantoolkit.db` on the volume; from source it is
  `./kanbantoolkit.db` beside the process.

Everybody after the first person arrives by invitation, as the role the invitation names. There is no
sign-up page: an instance *is* a workspace.

## What it writes, and what that means

- **`kanbantoolkit.db`** — the SQLite database. This file **is** the instance: accounts, boards, cards,
  history and the audit trail. Back it up; see [backup.md](backup.md).
- **`kanbantoolkit.db-journal`** — SQLite's rollback journal. It exists only while a change is being
  written. Stop the server before you copy the database by hand, or use `npm run backup`, which takes a
  consistent copy while the server keeps running.
- **`dist/`** — build output. It can be deleted and rebuilt from the repository at any time.

**One file serves one instance.** Run one server against one database file, on local disk. SQLite's
file locking does not work reliably across a network filesystem. Scaling out means Postgres behind
the same interface (`server/db.ts`), not a second server on the same file.

## Checking it is up

```bash
curl -s localhost:8787/api/health
# {"ok":true,"database":"ok"}
```

A `503` with `"database":"unreachable"` means the process is running but cannot read the file: almost
always `DB_PATH` pointing at a directory it cannot write, or at a file owned by a different user.

## Keeping it running

With Docker, the compose file's own `restart: unless-stopped` does this. By hand, whatever keeps a
process alive on your machine. With systemd:

```ini
[Unit]
Description=Kanban Toolkit
After=network.target

[Service]
Type=simple
User=kanbantoolkit
WorkingDirectory=/srv/kanbantoolkit
Environment=NODE_ENV=production
Environment=PORT=8787
Environment=DB_PATH=/srv/kanbantoolkit/kanbantoolkit.db
Environment=STATIC_DIR=/srv/kanbantoolkit/dist
Environment=WORKSPACE_NAME=Team Atlas
Environment=PUBLIC_URL=https://kanbantoolkit.example
# ERROR_SALT — a secret, generated once with `openssl rand -hex 32`. It has no default.
ExecStart=/usr/bin/npm run server
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
```

`ERROR_SALT` is the one variable with no default: without it the unit does not come up, and
`journalctl -u kanbantoolkit` prints the line that names it. Add it beside the others as
`Environment=ERROR_SALT=…`, with the value from `openssl rand -hex 32`. A run without `NODE_ENV=production` is a development run: it starts with a salt
generated for the process, so the addresses it hashes stop matching across restarts.

```bash
sudo systemctl enable --now kanbantoolkit
```

The server does not drain requests on `SIGTERM`: a write is one transaction, so a stop lands before it
or after it. `Restart=on-failure` restarts the process after a crash, and a migration that fails stops
the process rather than serving a database it does not understand.

## Updating

```bash
git pull --ff-only
docker compose up -d --build      # or: npm ci && npm run build, then restart the service
```

The migrations run on boot. Read [upgrade.md](upgrade.md) before a release that changes the schema, and
take a backup: the way back is a restore, not a rollback.

## Next

- **[In a container](docker.md)** — the volume, the backups, the limits.
- **[Configure](configure.md)** — the identity provider, the salt, the public address, mail.
- **[TLS and the proxy](tls.md)** — https, headers, and the socket.
- **[Backup and restore](backup.md)** — the copy and the drill.

---

**Last verified:** 0.1.0 — `docker compose up -d` on a clean checkout with nothing but a `.env`
holding `ERROR_SALT`, then the same instance by hand: first run, password sign-in, `curl
/api/health`, and a backup taken from inside the container.
