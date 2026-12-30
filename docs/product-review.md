# Product review

The product as it stands, and candidates for what could come next. Nothing here is a commitment.
Where a candidate has since been built, its row says so.

## The product in one paragraph

Kanban Toolkit is a team's board and the management reading of the same work. The board is the
team's own: three delivery stages and a board-owned discovery flow, cards flows it can reshape, WIP limits, a card's history and a
deliberate refusal to invent numbers. The management layer — initiatives, rollups, health,
objectives and key results — is derived from those same cards, so there is no second tracker. It
runs as a static, browser-only workspace or as a self-hosted instance with accounts, roles, audit,
an API and an MCP door.

The strongest idea is the **two altitudes of one dataset**: a card moving in a team's flow changes
the initiative, its section, its percentage and its health with no one entering a status. Features
that deepen that idea fit the product better than generic project-management features.

## What is strong

- **One dataset, two readings.** Rollups, sections, health, progress and the strategy map are all
  derived. A redesigned board still reports its own past.
- **The model is opinionated in useful ways.** Status is the column's stage; an initiative has no
  estimate or status field; a key result is a statement, not a number; mapping is attribution, not
  WIP.
- **The team's work and the management view share one vocabulary.** Team, program and portfolio
  boards, links that aggregate upward, and multi-flow boards make a real organisational shape
  possible without a second system.
- **Self-hosting is first class.** One Node process, one SQLite file, a Docker image, a Worker entry,
  migrations that refuse a database they cannot read, and a backup procedure.
- **The collaboration foundation is complete enough to build on.** Sessions, invitations, roles,
  item leases, revisions, an offline queue, live updates, audit, API tokens and MCP.
- **The static tier is honest.** No account needed, no tracking, no third-party scripts; the browser
  is the workspace.

## Where it is thin

The board itself is mature. The gaps are mostly at its **edges**:

1. **Bringing work in.** A team with existing work can import a Trello export, a Jira CSV or a
   plain CSV as one board through a mapping and preview step ([Importing a board](import.md)). There
   is no two-way sync or automatic re-import after the first copy.
2. **Bringing people back.** The inbox carries watched changes and direct notices for mentions,
   assignments and removals, and an opt-in plain-text email digest can reach a person who is not
   looking at the board. What is still missing is a push to a chat client or a phone; the digest is
   the only message that leaves the instance.
3. **Letting people read without an account.** Read-only share links were cancelled (task 123);
   today a leader or a stakeholder must be invited as a member to see a board.
4. **Reading dependencies across teams.** Dependencies exist per card, health rolls up "waiting", the
   boundary band shows external links and the Connections lens draws the strings on a board. There
   is no portfolio-wide map of what depends on what across every team.
5. **Reviewing the portfolio over time.** Objectives are committed for a period with a window, and
   coverage is visible, but there is no period-over-period review or trend: a period's state is not
   kept when the next one begins.
6. **Using it on a phone and offline.** The phone layout covers one-column flows, touch lift, sheets
   and coarse-pointer controls; the static build is still not installable and has no offline shell.

## Candidate enhancements

### Quick wins — days each

| ID | Idea | Why it is worth doing | Effort |
| --- | --- | --- | --- |
| **Q1** | **Bulk edit priority, tags and target dates.** *Built.* The grouped multi-select bar edits type, priority, tags, due date and target dates beside move, assign, roll-up and file actions. | Triage is repetitive; the bulk bar already did the harder moves. Small, contained, visible. | S |
| **Q2** | **Search descriptions and notes, not only titles.** Show the matching line in the result. *Built.* | Real cards carry their detail in the body; a title-only search looks broken when the word is in a note. | S–M |
| **Q3** | **Undo a delete.** A short undo window, or a soft-delete that the admin can purge. | Delete is the only irreversible act. Archive has restore; delete has a confirmation and nothing else. | S–M |
| **Q4** | **A keyboard shortcut sheet.** One overlay, opened from the palette and `?`. *Built.* | The keyboard is a first-class path but only discoverable by reading the guide. | S |
| **Q5** | **A board-type change guard.** *Built.* A board's type is fixed when it is made and a change is refused in the settings panel, the store and the server. | Changing team → program/portfolio can hide a cards flow and leave work invisible. The model allows it; the UI should not do it silently. | S |
| **Q6** | **Demo data with more delivery history.** *Built.* The demo carries ten finished cards over several weeks so the Flow view and forecast answer on first visit. | The demo has three deliveries, so the forecast refuses on first visit. The Flow view should show its real answer to a new reader. | S |
| **Q7** | **Installable PWA shell.** A manifest and a service worker caching the app shell. Not built: there is no manifest or service worker yet. | The static tier claims to work anywhere; an installable shell is what makes that usable on a phone. | S–M |

### One cycle — one to three weeks

| ID | Idea | Why it is worth doing | Effort |
| --- | --- | --- | --- |
| **C1** | **Dependencies, end to end.** A portfolio-wide cross-board dependency map, beyond the board's Connections lens and boundary band. | The product promises "what depends on what". Card links, the health count, Connections and the boundary band are built; a map across every board is still missing. No new model is needed — the links and states already exist. | M |
| **C2** | **Comment threads and @mentions** on an item, with the person mentioned in the activity. *Mentions built; threads not.* Comments are flat, `@` mentions reach My work and the inbox, and description tags reach the same notification layer; replies and threads remain unbuilt. | Notes are flat and easy to miss. This is the collaboration gap between a board and the chat tool a team already uses. | M |
| **C3** | **Portfolio risk and coverage reading.** *Built.* The master–detail inspector's **Objectives** rail and focused objective detail show each objective's key results, coverage, completeness and health, all derived (each objective names its period). | The strategy map shows what serves what; a leadership review also needs to see where the risk is concentrated. All derived. | M |
| **C4** | **A period review for OKRs.** Freeze a period's notes and the state of its work, so the next period can be read against the last. | A period has a window but no review record yet. Do not reintroduce a typed percentage or a grade: completeness comes from the work below. | M |
| **C5** | **CSV import with a mapping step.** *Built.* Trello JSON, Jira CSV and a plain CSV with guessed headings all go through the mapping, preview and warning step. | The first day of a real team is a spreadsheet. JSON import is for a whole workspace, not a team arriving with a backlog. | M |
| **C6** | **Outbound webhooks.** Signed events for item created/moved/blocked, initiative health changed, objective mapped. *Built.* | One event layer enables Slack/Teams/CI integrations without building chat. It also gives self-hosters a supported automation seam. | M |
| **C7** | **Backup and restore from Workspace settings**, for an instance administrator. *Built.* | The CLI works, but a self-hoster should not have to read a backup guide to take a copy. Keep restore guarded and explicit. | M |
| **C8** | **The vocabulary on `/api/v1`.** Types, templates, objectives and key results, with the same revision and per-list permissions as the app's own route. *Built.* | Agents and scripts can read the workspace but cannot configure it. The internal document already exists; exposing it is mostly a contract and scope decision. | M |
| **C9** | **Operator observability.** *Built.* Health reports schema, queue and live-channel state; requests log structured events; Admin lists recent client errors and job runs. | Self-hosters need to tell "the server is down" from "the database is behind" without reading source. | S–M |

### Larger bets — one to two months

| ID | Idea | Why it is worth doing | Effort |
| --- | --- | --- | --- |
| **L1** | **Read-only share links, reconsidered.** A scoped, expiring, revocable link to a board or a portfolio reading, with no account. | This is the original promise — a clear view beyond the team, from the work to the OKRs — without adding every stakeholder as a member. Task 123 was cancelled; this is a narrower design decision, not a reversal by accident. | M–L |
| **L2** | **An email digest and notifications.** A daily or weekly summary of assigned work, mentions, blocks, due dates and health changes, with per-person preferences. *Built* — in-app watching and an inbox, plus immediate/daily/weekly plain-text email. | Work leaves the board and nothing brings the person back. It reads the outbox C6 built, so it cannot disagree with the board. A chat or phone push is a receiver, not a second event layer. | L |
| **L3** | **Import from Trello or Jira.** A guided mapping of boards, lists/statuses and cards. *Built.* | The biggest acquisition friction is a team's existing board. CSV (C5) is the first step; a named importer is the second. | L |
| **L4** | **Attachments.** *Built.* Cards carry files in an S3-compatible bucket or a local filesystem store, with a signed download route and the workspace Files view. | Specification, screenshots and contracts live beside the card. It is also a backup and storage decision, not only a UI one. | L |

## If I were choosing three

1. **C4 — a period review for OKRs.** It is the gap left in the portfolio reading: periods and
   coverage exist, and the next step is keeping what a period looked like when it ended without
   inventing a typed score.
2. **C1 — a cross-board dependency map.** The board's Connections lens and boundary band already
   answer the local question; a portfolio-wide map would make the same links readable across teams.
3. **Q7 — an installable PWA shell.** The phone layout and touch interactions are built; offline
   installation would make the static tier usable on a phone the way it is on a laptop.

For immediate value without a project: **Q3** — undo delete is the remaining small gap around an
irreversible act — and making the existing import, mailbox and notification paths easier to find.

## Deliberately not suggested

- **Estimates, story points or velocity.** The product counts issues; a second size vocabulary would
  make the rollups disagree with themselves.
- **Individual performance metrics or leaderboards.** They reward the wrong behaviour and punish
  people for the system they work in.
- **AI-written summaries or cards.** The product's rule is that it writes what somebody wrote; a
  model's guess is nobody's words.
- **Real-time chat.** Comments, mentions, webhooks and the inbox/digest cover the need without
  building a second inbox.
- **Multi-workspace tenancy.** One workspace per instance is a deliberate shape; multiple teams live
  as boards inside it.

## A technical note

The event layer behind **C6** exists: items, health and objectives emit into one outbox, webhook
delivery retries from it, and the inbox and digest (**L2**) now read the same outbox. Direct notices
use the same event row with an `inbox_targets` address, so a watched change, a bell row and an email
cannot disagree about what happened. The next integration is a receiver — chat or phone — rather
than a second history. The app still lazy-loads the editor and coordination surfaces; keep splitting
new screens when a feature is not on the board path, and measure a first-download pass deliberately
before adding a gate again.
