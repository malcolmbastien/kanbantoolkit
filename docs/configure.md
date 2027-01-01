# Configure

Almost every setting is an environment variable with a working default. Set nothing and you get a
running board with no way in, which is the static tier. `ERROR_SALT` is the exception: an instance
refuses to start without it.

Two rules hold everywhere:

- **A variable that is unset is absent, not empty.** `AUTH_OIDC_CLIENT_ID=""` and no variable at all
  are the same thing, and neither draws a button that cannot work.
- **Secrets live in the environment.** Not in this file, the database, or the built files in `dist/`,
  which hold no secrets and can be rebuilt from the repository.

## Where the values come from

| Runtime | How it reads them |
| --- | --- |
| **Node** (self-hosted) | `process.env` — a systemd unit, a `.env` your process manager loads, or the shell |
| **Cloudflare** | Worker bindings and `vars` in `wrangler.jsonc`; secrets with `wrangler secret put` |

The application code never reads either directly. `server/config.ts` is the only file that maps a
binding or an environment variable to a setting.

## The core

| Variable | Default | What it does, and what happens when it is unset |
| --- | --- | --- |
| `PORT` | `8787` | The port the Node entry listens on. Unset is the default; a proxy forwards to it. |
| `DB_PATH` | `./kanbantoolkit.db` | The SQLite file. Unset puts it beside the working directory. The file **is** the instance. |
| `STATIC_DIR` | `./dist` | Where the built site and app are. Unset assumes `dist/` under the working directory. |
| `WORKSPACE_NAME` | `Kanban Toolkit` | What the installation calls the team, used when the workspace is created. It changes later only while the name is still the default set then; a name someone chose is never overwritten. |
| `PUBLIC_URL` | the request's own origin in development | The canonical address people use to reach the instance. Sign-in, invite, reset, device and SCIM links are built from it, and an `https` address makes the session cookie `Secure`. A production instance **requires** it and **refuses to start** when it is missing, not an http(s) origin with no path/query/fragment, or a non-loopback `http` address, because request-host fallback would let a caller choose the origin in those links. |
| `TRUST_PROXY` | off | Believe the first address in `X-Forwarded-For`. Set it only when a proxy you control sits in front and sets that header; without it the socket's peer is the address rate limits and audit hashes use. |
| `ALLOW_PRIVATE_WEBHOOKS` | off | `1` lets a webhook deliver to a receiver on this machine or a private network. Off, a webhook must reach the public internet; loopback, private and reserved addresses are refused. See [Webhooks](webhooks.md). |
| `LIVE` | on | Set to `0` to switch the live channel off. The app then polls the same feed, as on any host without a socket server. |
| `WEBHOOKS` | on | Set to `0` to stop the outbound delivery timer. Events are still recorded; nothing is sent. |
| `BACKUP_DIR` | a `backups` folder beside `DB_PATH` | Initial location for Admin's file copies and the `backup` command. An instance administrator may choose another directory in **Workspace settings → Backups**; that choice is stored in the database and overrides this variable for later starts. |
| `BACKUP_KEEP_DAYS` | `30` | How long a file copy is kept before the next copy prunes it. |
| `BACKUP_INTERVAL_HOURS` | `24` | Hours between the built-in scheduled copies on a self-hosted instance. `0` switches the schedule off (for example when an external cron runs `npm run backup`). |
| `BACKUP_S3_ENDPOINT_URL`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY` | unset | S3-compatible off-site copy target for every scheduled or manual backup. Each falls back to the matching `S3_*` attachment variable, so one bucket can hold both card files and backups. Optional `BACKUP_S3_REGION`, `BACKUP_S3_USE_SSL` and `BACKUP_S3_PREFIX` (default `backups/`). |
| `RESTORE_CONFIRM` | unset | Set to `yes` on the next boot to apply a restore staged from Workspace settings. Without it the pending file is left in place and the live database is untouched. |
| `ERROR_SALT` | — **(required)** | Mixed into the hash of an address before it is stored — an error report, a sign-in attempt, a session, the audit trail — so an address cannot be recovered from its hash. **There is no default**: `change-me`, `replace-with-a-secret` and `kanbantoolkit` are values this project publishes. A Node instance running with `NODE_ENV=production` — which the image sets, and which [install.md](install.md) puts in the unit file — **refuses to start** when this is unset or is a published placeholder, and the log line names the variable. A development run still starts with a random salt for the process, so nothing published is used. Changing the value later does not corrupt anything: the hashes already recorded stop matching, a loss of rate-limit continuity and not of a record. |
| `PROJECT_URL` | unset | Where this project's own site is, if the instance should link its terms and privacy pages. Set, the sign-in surface links them; unset, it says whose policies apply with no link. Never this instance's own address. |
| `API_RATE_LIMIT` | `120` | Requests a minute one token may make against `/api/v1`, `/mcp` and `/scim/v2`. The window is per credential id (never the token secret), stored in the database, so a restart keeps an exhausted window; a runaway loop gets `429`. |
| `SECURITY_CONTACT` | the project's GitHub private advisory link | Optional. The `Contact` line an instance serves in `GET /.well-known/security.txt`; a self-hoster can point it at their own private channel. |
| `SECURITY_POLICY_URL` | the project's `/security/` page | Optional. The `Policy` line in an instance's `GET /.well-known/security.txt`. When unset, `PROJECT_URL` + `/security/` is used, otherwise the project site's policy. |

**Making the salt.** `openssl rand -hex 32` prints one. Put it where the process reads its other
secrets — the `.env` a Compose install loads, the unit file a bare machine runs, `wrangler secret put`
on Cloudflare — and not in a file that is committed. Generate it once, on the machine that keeps it. A
Worker has no start to refuse: on Cloudflare an isolate with no salt generates its own, and the
per-hour report limit then only counts within that isolate.

## The doors

The identity provider is **the one you already run**. No vendor is built in and there is no endpoint
list to keep current: any OIDC issuer works — Google Workspace, Entra, Keycloak, authentik, Okta.

Every provider is optional, and an instance with none is valid. A **password** works wherever an
account has one — the first administrator sets one at
first run, an invitation is where a colleague chooses theirs — and a **magic link** appears when a mail
relay is configured. With neither a provider nor a relay, an instance is still reachable by password
and by the reset link an administrator mints.

| Variable | Default | What it does |
| --- | --- | --- |
| `AUTH_OIDC_CLIENT_ID`, `AUTH_OIDC_CLIENT_SECRET` | — | Your issuer's client credentials. Both are required; either one alone leaves the door closed. |
| `AUTH_OIDC_AUTHORIZE_ENDPOINT`, `AUTH_OIDC_TOKEN_ENDPOINT`, `AUTH_OIDC_USERINFO_ENDPOINT` | — | Where that issuer lives. All three are required and used as given. |
| `AUTH_OIDC_LABEL` | the issuer's host | What the button says. |
| `AUTH_OIDC_SCOPE` | `openid email profile` | What Kanban Toolkit asks for: an address and a name. |
| `AUTH_DEV` | off | `AUTH_DEV=1` turns on a development identity: sign in with an address, no provider, no password. **A production instance refuses to start with it set**, and the route answers 404 — it is a local trial's door with no lock. |

## Provisioning

SCIM is not configured by environment: an administrator mints its token in **Workspace settings → Directory
provisioning**, named, with the workspace role a provisioned person gets. The endpoints, the lifecycle
and the boundary (a group carries no authority by itself) are in [Identity](identity.md). One instance
may have several tokens, so one can be revoked without the other.

## Mail

The Node entry can speak SMTP to a relay. A deployment without one still runs, without a magic link;
an administrator hands over a reset link instead.

| Variable | Default | What it does |
| --- | --- | --- |
| `SMTP_URL` | — | The relay: `smtp://user:pass@host:587`, or `smtps://` for implicit TLS on 465. STARTTLS is required for anything that is not a relay on this machine. |
| `MAIL_FROM` | — | The envelope sender, and the `From:` a person sees. Both this and `SMTP_URL` are needed; either alone means no mail. |
| `MAIL_CONSOLE` | off | `MAIL_CONSOLE=1` writes each message to the log instead of sending it — development, and the test suite, which must not open a socket to a mail server. |
| `MAIL_DIGEST` | on | `MAIL_DIGEST=0` turns off the watched-work digest for a relay used only for sign-in links. The digest is only offered when a relay exists. |

A relay on `127.0.0.1`, `::1` or `localhost` may be plain SMTP. Anything else must offer STARTTLS;
a server that does not is refused rather than spoken to in the clear.

When a relay exists, people may turn on **Email me about the work I watch** in their profile, and
choose *as it happens*, *daily* or *weekly*. One plain-text message per person per period is computed
at send time from the outbox and the board: what changed on the work they watch, what was assigned
to them, where they were mentioned, what is due this week, and the watched initiatives that went at
risk. It carries a tokenized unsubscribe link and a preferences link; nothing in it fetches a remote
resource, so opening it tells nobody. `PUBLIC_URL` is what makes those links absolute — without it
the message still sends, with a line telling the reader to open their instance.

The Worker has no mail: it cannot open an SMTP connection, so on Cloudflare the magic-link door is
absent and the identity provider is the way in.

The redirect URI to register with a provider is `PUBLIC_URL` + `/api/auth/callback`. Register the
https address, not the http one: the provider checks it, and a mismatch is the most common reason a
sign-in fails.

## Build-time only

These are read by `npm run build`, not by the server, and end up in the files it writes.

| Variable | Default | What it does |
| --- | --- | --- |
| `SITE_URL` | `https://kanbantoolkit.example` | The canonical origin: every page's `<link rel="canonical">`, the Open Graph URLs and `sitemap.xml`. Set it to the real address or search engines will index the placeholder. |
| `REPO_URL` | `https://github.com/malcolmbastien/kanbantoolkit` | Where the source, the licence and these docs live. The site's Docs, Source and Licence links are built from it. |
| `SUPPORT_URL` | the repository's issue form | Where the footer's “Questions & bugs” points, with the response expectation beside it. A self-hoster points it at their own tracker. Security reports use the private advisory channel instead. |

## Cloudflare

A Worker reads bindings rather than variables it can invent. `wrangler.jsonc` declares:

| Binding | What it is |
| --- | --- |
| `ASSETS` | the built client in `dist/` |
| `DB` | the D1 database — uncomment the `d1_databases` block and put the id `wrangler d1 create` prints |
| `WORKSPACE_CHANNEL` | the Durable Object that holds the live sockets, one per workspace |

Without `DB` the API answers `503` and says the database is not configured, and no sign-in surface is
drawn. That is how the project's own hosted site runs: the Worker serves the site and the demo.
Uncommenting the `DB` block turns the deployment into an instance. Read
[Passwords on Workers](server-runtime.md#passwords-on-workers-cost-more-cpu-than-the-free-plan-gives)
first, because the free plan's CPU budget cannot cover a password check. Without the
`WORKSPACE_CHANNEL` binding, clients poll for changes.

## Checking what an instance actually offers

```bash
curl -s https://kanbantoolkit.example/api/auth/providers
# {"providers":[{"id":"oidc","label":"login.example.com"}],"dev":false}
```

That is what the sign-in surface reads: a provider is absent when both of its credentials are unset.

---

**Last verified:** 0.1.0, against `server/config.ts` and `wrangler.jsonc`: every variable in this
table read back from the code that uses it.
