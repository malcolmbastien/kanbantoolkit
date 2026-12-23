# Security policy

Kanban Toolkit is self-hosted software, run by one person. I follow the usual practices and I can offer no
guarantees; help from somebody who knows more about this than I do is very welcome.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately through GitHub:
**[Report a vulnerability](https://github.com/malcolmbastien/kanbantoolkit/security/advisories/new)**
(the repository's **Security** tab, private vulnerability reporting). Give a description, the
affected version or commit, and enough reproduction detail to assess it.

Please do not test against somebody else's instance: run your own. A problem with how a particular
instance is run — its domain, proxy, accounts or data — belongs to that instance's operator, not to
this project.

Every instance also answers `GET /.well-known/security.txt` (RFC 9116) with these channels and
this policy; the public site publishes the same file at `/security.txt`.

## What to expect

- Acknowledgement within 3 business days of a report.
- An assessment within 10 business days: whether it reproduces, the affected versions and a
  severity, shared in the private advisory.
- Fix targets: 7 days for Critical, 30 days for High, 90 days for Medium, and the next minor
  release for Low. If a fix needs longer I will say why and agree a new date.
- Coordinated disclosure within 90 days of the report, or later only when we agree. A fix is
  published with a GitHub security advisory; request a CVE id where one is appropriate.
- Credit under the name you choose, unless you prefer to remain anonymous. There is no paid bounty.

## Safe harbour

Good-faith security research on an instance you run yourself is welcome. Keep to this policy and
report what you find privately; I will not pursue or support legal action against you for that
research. Do not test an instance you do not own or run — including the public demo — beyond
normal use: no load testing, automated scanning, or access to other people's data. If in doubt,
ask first through the private channel above.

## Scope

- The server binary and container image (`server/`, `worker/`, `migrations/`, `Dockerfile`)
- The web application and its service worker (`src/`)
- The REST API, the MCP endpoint (`/mcp`) and authentication/session handling
- The provisioning endpoint (`/scim/v2`), backups and outbound webhooks
- The `kanbantoolkit` CLI bridge and this project's public site

## Supported versions

Before 1.0, only the latest release receives security fixes. Once 1.0 is released, the latest 1.x
minor receives all fixes; the previous 1.x minor receives Critical and High fixes for three months
after the next minor ships. Anything older receives no fixes: update to a supported version.

## Security model

The application is self-hosted on Node or Cloudflare Workers. Passwords are hashed with
PBKDF2-HMAC-SHA256 at 600,000 iterations; session and API-token secrets are stored as SHA-256 hashes;
API tokens carry scopes and are revocable. Role and membership rules are evaluated on every request.
The browser receives a strict Content-Security-Policy, `nosniff`, frame denial and a same-origin
Referrer-Policy. The container runs as an unprivileged user with no shipped credentials. The
project ships no telemetry, analytics or third-party runtime requests.

What is deliberately not protected is stated in [Security](docs/security.md#what-is-not-protected);
the checks behind these claims are in [Security](docs/security.md#how-we-verify-it). In short: there is no end-to-end encryption, an operator who
can read the database or its backups can read the workspace, the audit log is tamper-evident
rather than tamper-proof, and the public build has not had an independent security review.

## Licence

Kanban Toolkit is free software under the GNU Affero General Public License, version 3 or later.
See [LICENSE](LICENSE).
