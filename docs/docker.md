# In a container

Kanban Toolkit runs as a **published Docker image**: one container and one SQLite file on a volume.

## Run the published image

CI builds and tests the image on every push — health, the unprivileged user, the database it creates,
the first sign-in — and on `main` publishes it for `amd64` and `arm64`:

```bash
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker run -d --name kanbantoolkit --restart unless-stopped \
  -p 127.0.0.1:8787:8787 \
  -v kanbantoolkit-data:/data \
  --read-only --tmpfs /tmp \
  --cap-drop=ALL --security-opt no-new-privileges:true \
  --env-file .env \
  ghcr.io/malcolmbastien/kanbantoolkit:latest
```

Then open <http://localhost:8787/app>. The first start creates the database on the volume, the
migrations run on boot, and the first person to sign in administers the instance and its one
workspace.

Three tags:

| Tag | What it is |
| --- | --- |
| `<commit>` | that exact commit, and nothing else — what a deployment should pin |
| `<version>` | the release, from `package.json` |
| `latest` | the last green `main` — not a release, and the tag to use only for a trial |

Prefer Compose? Use the same image in a compose file ([install.md](install.md) has the snippet), or
replace `build: .` in this checkout's `compose.yaml` with
`image: ghcr.io/malcolmbastien/kanbantoolkit:<version>`.

> **The package carries its own visibility, not the repository's.** A package created while the
> repository was private stays private until somebody changes it: **Packages → kanbantoolkit → Package
> settings → Change visibility**. If a `docker pull` asks for credentials, that is the switch.

The container runs an **instance of the application**: `/` redirects to `/app`. `/install/`,
`/privacy/` and the rest answer the instance's own 404; they belong to this project's site.

The container reports which build it is: `curl -s localhost:8787/api/health` answers
`{"ok":true,"database":"ok","version":"0.2.0"}`.

## Build it from this repository

For working on the code, this checkout's `compose.yaml` builds the same image locally:

```bash
git clone https://github.com/malcolmbastien/kanbantoolkit kanbantoolkit
cd kanbantoolkit
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker compose up -d --build
```

`compose.yaml` holds a service, a port bound to loopback, a named volume, and the environment. The
container is named **`kanbantoolkit`**, so `docker exec kanbantoolkit …` and Docker Desktop show the
same name; Compose's generated name would otherwise be `<project>-kanbantoolkit-1`. The project and its
volume keep the name Compose gives them, so updating the file does not move your data. The fixed name means one container and one volume per host.

## The volume is the instance

| | |
| --- | --- |
| `docker compose down` | stops and removes the container; **the work stays** on `kanbantoolkit-data` |
| `docker compose down -v` | removes the volume too — the workspace, its accounts and its history |
| `docker compose pull && docker compose up -d` | replaces the image and starts again, on the same volume |
| `docker compose up -d --build` | rebuilds from a checkout and starts again, on the same volume |

The database is `/data/kanbantoolkit.db` inside the container; the volume makes it outlive the image.
Back it up with the bare-metal command:

```bash
docker exec kanbantoolkit npm run backup -- backup /data/kanbantoolkit.db /data/backups
```

`docker exec kanbantoolkit npm run backup -- restore <file> /data/kanbantoolkit.db --force` restores it;
[backup.md](backup.md) is the drill that proves both. Copying the volume also works, but only with the
container stopped: a running database is being written to.

## Verifying the image and its signature

CI publishes the image for `amd64` and `arm64` only after the checks, browser suite and image smoke
test pass. The publish job attaches an SBOM and build provenance and signs the pushed digest with
keyless cosign (GitHub OIDC — there is no long-lived signing key). Verify what you pulled:

```bash
cosign verify ghcr.io/malcolmbastien/kanbantoolkit:<tag> \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/malcolmbastien/kanbantoolkit/.github/workflows/ci.yml@refs/heads/main
docker buildx imagetools inspect ghcr.io/malcolmbastien/kanbantoolkit:<tag> --format '{{ json .SBOM }}'
docker buildx imagetools inspect ghcr.io/malcolmbastien/kanbantoolkit:<tag> --format '{{ json .Provenance }}'
```

The signature and provenance show which workflow built the digest and which source revision it
claims; they do not prove the code is free of bugs. The same commands are in
[Supply chain](security.md#image-signing-and-verification).

## What the image does and does not do

- **Runs as an unprivileged user** (`kanbantoolkit`, uid 10001) with only its own data directory writable.
- **Runs hardened.** `compose.yaml` and the documented `docker run` use `--read-only` with a
  temporary `/tmp`, `--cap-drop=ALL` and `no-new-privileges`. The container cannot write to its own
  image layers or gain a Linux capability; `/data` is the one persistent writable path.
- **Ships no credentials and no debug port.** The only port is 8787, and the only way in is a
  provider you configured or an invitation.
- **Reports whether it can serve.** `GET /api/health` is the container's own healthcheck. The
  `start_period` is long enough for a first-run migration.
- **Builds the application from source** in the first stage. The second stage carries only the bundled
  server, the built client, the migrations and `package.json`. The project's website is not in the image.
- **Keeps a shell for debugging.** The base is Node 26 Alpine because there is no Node 26 distroless
  image; the runtime is non-root and hardened by the flags above rather than by removing the shell.
  If you need to inspect a failed container, the shell is there; nothing in the application needs it.

Configuration is the environment, exactly as on a bare machine. `compose.yaml` lists the values worth
setting and reads them from `.env`; [configure.md](configure.md) is every variable, its default, and
what an unset one does.

```bash
# `<<EOF` is deliberately unquoted: $(openssl …) runs while the file is written.
cat > .env <<EOF
WORKSPACE_NAME=Team Atlas
PUBLIC_URL=https://kanbantoolkit.example
ERROR_SALT=$(openssl rand -hex 32)
EOF
docker compose up -d
```

`.env` is gitignored: it holds the salt and, if you use them, the provider secrets.

`ERROR_SALT` has no default in `compose.yaml` and the image **will not start without it**: a salt
published in a file anyone can read is not a secret. Without it `docker compose logs kanbantoolkit`
prints the line that names the variable, then the container exits. Generate it once and keep it.
Changing it corrupts nothing; the addresses already hashed stop matching.

**Set `PUBLIC_URL` to the https origin** when a proxy is in front — see [tls.md](tls.md). Production
requires it (the Compose default is the loopback trial address); without a configured origin the
process refuses to start rather than build authentication links from the request host or issue a
non-Secure cookie behind a proxy.

## Upgrading

Take the copy first; then move the image, not the code:

```bash
docker exec kanbantoolkit npm run backup -- backup /data/kanbantoolkit.db /data/backups   # 1. a copy
docker pull ghcr.io/malcolmbastien/kanbantoolkit:<version>                       # 2. the new image
docker compose up -d                                                             # 3. recreate on the same volume
docker compose logs --tail 20 kanbantoolkit                                       # 4. the schema it reached, or why not
```

If you started it with `docker run`, stop and remove the container after the pull, then run the same
`docker run` against the same volume. If you build from this repository instead, step 2 is
`git pull --ff-only` and step 3 is `docker compose up -d --build`.

A release that adds a migration applies it on boot, inside the transaction, and stops the container
if it cannot. [upgrade.md](upgrade.md) is the full procedure, including how to go back — a restore,
not a rollback.

## What SQLite means, plainly

The database is a file, with two consequences:

- **One file serves one instance.** Do not run two containers against the same file on a shared
  volume. SQLite's file locking does not work reliably across a network filesystem, so the volume must be on local disk.
- **Scaling out means Postgres**, not a second container. There is no multi-instance mode: this
  application is built for one deployment per team, and [architecture.md](architecture.md) says why.

If you outgrow it, the answer is a different database behind the same interface (`server/db.ts`).

## Checking it

```bash
docker compose ps                       # healthy
curl -s localhost:8787/api/health       # {"ok":true,"database":"ok"}
docker exec kanbantoolkit id                 # uid=10001(kanbantoolkit) — not root
docker inspect --format '{{.HostConfig.ReadonlyRootfs}}' kanbantoolkit  # true
docker compose logs --tail 5 kanbantoolkit   # kanbantoolkit schema vN — the migration it reached
```

An operator can also verify the running instance's disclosure metadata:
`curl -s http://127.0.0.1:8787/.well-known/security.txt`.

---

**Last verified:** 0.2.0 — `docker build`, the hardened `docker compose up -d` (read-only root,
dropped capabilities, no-new-privileges), the health check, a first sign-in that created the
workspace under `WORKSPACE_NAME`, a backup taken and restored, and the container replaced with the
work still there.
