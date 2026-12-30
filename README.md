<div align="center">

# Kanban Toolkit

**One board for the team. One view for the program. One line of sight to the OKRs.**

Teams run their day-to-day work on one board; program and project managers read the same cards rolled
up as initiatives across teams; directors and leaders see how the department rolls up to its OKRs.
Nobody keeps a second set of tickets, and nobody waits for a status meeting.

The board shows the wait: how long a card has sat in its lane, what is blocking it, what it is
waiting for on another team's board, and which work in progress has nobody's name on it. All read
from cards that are already there, none typed twice.

It comes from ten years of direct experience in enterprise agile transformations. Kanban was core
to helping teams self-organize and improve delivery and customer impact, and it was equally core to
managing numerous multi-million-dollar programs and transformations across multiple lines of
business. The lessons from creating real agility in that work — what makes it hold in practice, and
what gets in the way — have gone into how this tool is built and designed.

[**Run it with Docker**](#run-it) — one container, one SQLite file ·
[Open the demo](https://kanbantoolkit.com/app) · [Documentation](docs/README.md)

[![CI](https://github.com/malcolmbastien/kanbantoolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/malcolmbastien/kanbantoolkit/actions/workflows/ci.yml) &nbsp; [![Licence](https://img.shields.io/badge/licence-AGPL--3.0-brightgreen)](LICENSE)

<img src="docs/img/demo.gif" alt="An option committed into delivery, then opened in the side drawer beside the board" width="880">

</div>

The demo is the application itself: a first visit seeds a complete board and keeps the work in
your browser. No account, nothing collected.

## How it works

1. **The team works on its board.** A board owns a **Discovery** flow — **Ideas → Explore → Ready
   to commit** — and delivery flows with three fixed stages: **Committed → In Progress → Done**.
   An option crosses only at the commitment gate, into one of the board's own delivery flows.
2. **The board is shaped around the work.** Split a stage into named steps in columns or rows, with
   a limit on work in flight where that helps. The stage stays underneath, so reporting does not
   change when the board does. A board can carry more than one cards flow — delivery and support,
   say — each with its own columns and limits, stacked as separate bands.
3. **Cards roll up into initiatives.** Drag a card onto an initiative to make it a child. Its progress
   and delivery risk are computed from the work below it, so the wider view cannot drift from the
   board.
4. **Other groups read the same work.** A program board, a portfolio or another team reads the
   initiatives flow — what is planned, what is moving and what depends on what — from the same
   cards. Delivery readings ignore discovery options.

<img src="site/img/initiatives.webp" alt="The initiatives flow: four initiatives under their stage headings, each showing progress and the work beneath it" width="960">

## Features

- **Boards**
  - One or more delivery cards flows per board, stacked as bands, each with its own columns,
    limits, description, name and order, plus one board-owned **Discovery** flow. Each flow may
    carry an optional colour and icon, and a team board can rename its initiatives flow while its
    three typed sections stay fixed.
  - Three fixed delivery stages — **Committed**, **In Progress** and **Done** — and three fixed
    discovery stages — **Ideas**, **Explore** and **Ready to commit** — that can be split into named
    cells in columns or rows. Cells carry WIP limits and policies; cards-flow lanes can be marked
    **Queue** or **Active** so flow efficiency counts working time rather than waiting.
  - **Discovery** and **Delivery** views on every Team and Program board. Discovery options reuse
    the workspace card types (or None); committing from Ready to commit enters a delivery flow on
    the same board and is the only crossing. Delivery readings stay delivery-only; discarded
    options are restored from Archive.
  - **Exit criteria** on a cell: the steps a card must tick before it moves forward. Criteria inherit
    from parent lanes, show on the card face at every detail level, gate moves with a clear refusal
    and drag preview, and record their ticks and unticking in the card history.
  - A **Detail** dial per board: **Mini** (single status dot and hover reading), **Compact** (one
    line per card), **Summary** (key facts) or **Full** (the whole card), remembered in this browser
    and not a permission.
  - A **Connections** lens: every hierarchy and dependency edge between the items a board renders,
    including boundary dependencies to the bottom band, drawn as strings over the board. Off by
    default and remembered per browser.
  - **Board settings** is a fixed-size tabbed dialog: **General**, **Cards**, **Initiatives**,
    **Tags**, plus **Boards** for coordination boards and **Export** on team boards. Card types and
    initiative categories live on their own tabs, tags on Tags, and every vocabulary colour comes
    from the shared set of eighteen named swatches; types, categories, tags and flows may also carry
    a curated icon.
  - **Light, dark or system appearance**, remembered in this browser and never part of the
    workspace.
  - A **Board activity** stream of card created/updated/deleted events and design changes, with
    agent-token attribution where a change came through the API.
  - Workspace Home lists every board by band, with a filter and a search; **Today** shows recent
    boards, the assigned-work pulse with **All issues** and four signal filters, the review table
    ordered by planned start, watched cards, and watched activity; **Files** lists every uploaded
    attachment read-only with search, card/board links and Copy link.
- **Cards**
  - Title, rich Markdown description, type, priority, assignees, tags, target dates, due date, an
    external link and a creation record that cannot be edited later.
  - Inline `@` teammate tags and `#` card references in descriptions. Chips follow renames, card chips
    show the target’s live derived status, and **Card mentions** / **Mentioned by** derive both
    directions from the descriptions without stored links.
  - Sub-task checklists with an optional person and due day; flat comments with `@` mentions;
    dependencies that clear when the waiting item reaches Done; and a blocked callout that states the
    reason once.
  - A **Files** section for attachments, stored in an S3-compatible bucket or a local filesystem
    depending on the deployment, with signed download links and a workspace-wide read-only index.
  - Bulk selection with actions grouped into **Move**, **Triage**, **Organize** and **File**: move
    to a lane or board, set type, priority, tags, due date and target dates, roll up to an
    initiative, assign, clear assignees, archive/discard or delete.
  - A card can be converted to an initiative while keeping its identity, links, history and
    placement stage; promotions, moves and field edits all record history with who acted.
- **Initiatives**
  - Status and percentage computed from the cards below, with no estimate or status of their own.
  - The section is derived from the rollup; the cell inside it is arranged by hand.
  - Parent/child decomposition across boards, including a team initiative linked under a management
    initiative.
  - Health flags for blocked, waiting, stale, unowned, unplanned work below, and past target date.
- **Views**
  - Dashboard and timeline of a board's initiatives, including program swimlanes, child windows,
    due-date diamonds and expandable child work.
  - Flow metrics on team boards: lead and cycle time, throughput, distributions, weekly ranges,
    aging and WIP by age, net flow, flow efficiency, a two-way service level and a forecast.
  - Strategy map on portfolio boards: objectives, key results, the initiatives that serve them,
    coverage gaps and a master–detail objective inspector whose **Objectives** rail and focused
    detail show each objective's derived health, progress and mapped work. An objective's
    completeness comes from the work below it.
  - Archive of completed and discarded work, with restore; finished cards are filed a week after
    they are done.
  - **My work** for the signed-in person, including **Mentions** from comments and description tags;
    search across every board; a command palette; and saved views kept per device.
  - An **inbox** for the cards and initiatives you watch: the earlier record stays on the card, and
    the inbox shows what happens next — moved, blocked, edited, commented, filed, a due-date change
    or an initiative's health. Mentions in comments or descriptions, assignments and removals also
    reach the named person's inbox without a watch. **Mark all read** moves the cursor; a deleted
    item drops out rather than leaving a dead link.
  - The palette also navigates Workspace Home, Today, Files, categories, labels and, while a board
    is open, every available view and the Discovery and Delivery flows. It acts on the open card:
    assign to me, move to Done, block with a reason, watch, set the due date or open the panel,
    through the same rules the board enforces.
  - Filters for text, type, assignee or unassigned, priority, tags, blocked, overdue, due soon, late
    start, unowned, age and initiative; with Dim or Hide modes, quick filters, saved views,
    per-board sort, grouping, detail and density, and shareable view links.
  - The address bar names the board, the view and the open card, so a link can be shared.
- **Accounts and collaboration** (instance)
  - Viewer, editor and administrator roles, checked on every request.
  - Sign-in with any OIDC issuer, a password, or a magic link when mail is configured.
  - Invitations with a link, a role, an expiry and a revoke; people and membership management;
    sessions with sign-out everywhere; an audit log with a CSV export; SCIM provisioning.
  - Live updates over a socket or by polling, an editing lease per card, and revision checks that
    refuse a stale write.
  - Opt-in email: immediate, daily or weekly plain-text digests of watched changes, assignments,
    mentions, due work and watched initiatives at risk, with a tokenized unsubscribe link and a
    preferences link. One message per period, computed at send time, and only when the operator
    configured a relay — no third-party mail service and no tracking pixel.
  - Agent attribution across card history, board activity and profile: a change made through a token
    names the token and provider beside the person whose account acted.
- **Data**
  - Import a board from a Trello JSON export, Jira CSV or plain CSV through a mapping and preview
    step, without uploading the file to the server; export the whole workspace as JSON and import it
    back; export a board's cards as CSV.
  - Back up and restore the SQLite file from the command line or from Admin, including a guarded
    upload path for a restore on the next boot.
  - Templates of a board's flows, columns, limits and Queue/Active marks.
  - Browser snapshots, a warning when storage is full, and quarantine of saved data a build cannot
    read.
- **Running it and machine access**
  - A published Docker image for a self-hosted instance: one container and one SQLite file.
  - Personal API tokens with scopes, expiry and rate limits; REST at `/api/v1`; an MCP server over
    HTTP or stdio, with a tool per read and write. `add_note` lets an agent report back without
    changing the plan, and the activity names the token it came through.
  - The same application as a static build (the demo), from the Node entry directly, or on a
    Cloudflare Worker (this project's site, and an optional hosted instance). The container uses none
    of those.
  - A skill in [`skills/kanbantoolkit/SKILL.md`](skills/kanbantoolkit/SKILL.md) teaches a model the
    board's shape, the rules that will refuse it, and the order to read in.
  - Keyboard access, screen-reader labels and focus handling.
  - No ads, analytics or third-party scripts. Error reports carry the error, path, view, build and
    browser, and no workspace data.

## Run it

Kanban Toolkit runs as a **published Docker image** — nothing to clone, nothing to compile:

```bash
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker run -d --name kanbantoolkit --restart unless-stopped \
  -p 127.0.0.1:8787:8787 \
  -v kanbantoolkit-data:/data \
  --env-file .env \
  ghcr.io/malcolmbastien/kanbantoolkit:latest
# open http://localhost:8787/app
```

The container creates the database on the volume, and the first visit sets up the account that runs
the instance. `ERROR_SALT` is the one value the image will not guess: it is mixed into the hash of a
reporter's address, so it must be a secret, and the image **refuses to start without it**. Put
`WORKSPACE_NAME` and `PUBLIC_URL` in the same env file when the machine has a public address;
[configure.md](docs/configure.md) says what each one does. The port is bound to loopback, so a
reverse proxy is the way in ([tls.md](docs/tls.md)).

The tags are `<commit>`, `<version>` and `latest`; pin a version for a real instance, and use
`latest` only for a trial. [docker.md](docs/docker.md) is the full container path — the volume,
backups taken inside it, upgrades, and what SQLite means.

<details>
<summary>Build the image from this repository</summary>

The checkout's Compose file builds the same image locally:

```bash
git clone https://github.com/malcolmbastien/kanbantoolkit kanbantoolkit
cd kanbantoolkit
printf 'ERROR_SALT=%s\n' "$(openssl rand -hex 32)" > .env
docker compose up -d --build
```

</details>

<details>
<summary>Run from source without Docker</summary>

Node 26 and a directory you own — the development path, not what users are expected to run:

```bash
git clone https://github.com/malcolmbastien/kanbantoolkit kanbantoolkit
cd kanbantoolkit
npm ci && npm run build
NODE_ENV=production ERROR_SALT=$(openssl rand -hex 32) \
  PORT=8787 DB_PATH=./kanbantoolkit.db STATIC_DIR=./dist npm run server
```

The server applies every pending migration on start and prints the schema version it reached. A run
without `ERROR_SALT` is a development run: it starts with a salt generated for the process, so a real
instance should keep the value in its unit file ([docs/install.md](docs/install.md)).

</details>

For TLS, configuration and the full install path, see [`docs/install.md`](docs/install.md) and
[`docs/docker.md`](docs/docker.md).

## Documentation

- [The guide, browsable](https://github.com/malcolmbastien/kanbantoolkit/wiki) — installing, running
  and using the application; generated from `docs/`.
- [`docs/README.md`](docs/README.md) — the index: architecture, data model, installation and the API.
- [`docs/specs.md`](docs/specs.md) — the OpenSpec behaviour specifications and the change workflow.
- [`docs/install.md`](docs/install.md) — running it, configuring it and keeping it going.
- [`docs/backup.md`](docs/backup.md) — exporting and restoring your workspace.
- [`docs/rest-api.md`](docs/rest-api.md) and [`docs/mcp.md`](docs/mcp.md) — the machine doors: a token,
  a REST API and an MCP server for an agent.
- [The site](https://kanbantoolkit.com/) — how the board works in the site's own
  words, how to install it, and what it does with your data.

## Project

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [LICENSE](LICENSE) — AGPL-3.0-or-later

## Licence

Kanban Toolkit is free software under the GNU Affero General Public License, version 3 or later. Run it,
change it, and share your changes. If you run a modified version for other people over a network,
you must offer them its source.

Copyright © 2026 Malcolm Bastien.
