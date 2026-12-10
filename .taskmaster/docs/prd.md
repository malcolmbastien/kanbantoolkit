# Kanban Toolkit — product requirements

> This is the scoped PRD Taskmaster plans against. The long-form product thinking lives in
> `docs/` (`board-types.md`, `reading-a-board.md`, `roadmap.md`); the behaviour contract lives in
> `openspec/specs/`. When this document and a spec disagree, the spec wins.

## What it is

An open-source Kanban board for a team **and** the leaders above it, run by the team on its own
machine. One graph, read at two resolutions:

- **The team board** — the team's own cards flows: their columns, splits, WIP policy and names.
- **The wider view** — initiatives and objectives derived from the same work, so the portfolio is
  correct without a second data-entry pass.

It ships as a Docker image (SQLite on a volume) and as a static build with no server. The same client
runs against a self-hosted Node entry or a Cloudflare Worker.

## Who it is for

| Reader | What they need |
| --- | --- |
| A team | A fast board whose columns are theirs; cards, owners, blockers, dependencies, history. |
| A program manager | Several teams' initiatives in one place, with health and linked work visible. |
| A leader | Objectives and periods, coverage gaps, and progress computed from the work that serves them. |
| An operator | One image, one database, real sign-in, backups, audit, and a health reading. |

## Principles

1. **Derive what the graph already knows.** Status, level, rollup, health, dependency state and
   coverage are computed; they are never fields somebody keeps up to date. If a surface and a rule
   disagree, the rule is the truth.
2. **One item, one identity.** Edges, placements, history and URLs point at an id; no surface prints
   it. A card's words are what a person searches by.
3. **Two audiences, one truth.** A portfolio and a team board are lenses on the same work, not two
   datasets. Nothing is entered twice.
4. **The operator owns the instance.** No vendor identity provider is built in; the operator brings
   the one they run. No Firebase, no Google tracking or cloud AI, no Google Fonts.
5. **A reading says what it knows.** A sample too small, an unknown arrival stamp or an objective
   nothing serves says so instead of inventing a number.

## Capabilities the product must keep

- **Boards and flows** — four typed stages per flow, recursive lane trees, several cards flows, one
  initiatives flow, WIP limits with visualize/justify/block.
- **Work** — cards and initiatives, hierarchy, dependencies across the hierarchy, due dates and
  target windows, blockers, checklists, comments and history.
- **Coordination** — program boards aggregating linked boards, portfolio strategy maps, objectives,
  key-result statements and periods, coverage gaps and objective completeness.
- **Readings** — dashboard attention, initiative health, Program timeline swimlanes, Flow metrics.
- **Collaboration** — leases, revisions, offline queue, change feed, live nudge or polling.
- **Instance** — OIDC/password/magic-link sign-in, roles, tokens, SCIM, webhooks, audit, backups and
  admin health.
- **Portability** — the browser works with no server at all; an instance is the server's workspace.

## Non-goals

- A second project-management product inside this one: no sprints, story points, velocity or
  burndown as a planning model.
- A hosted multi-tenant SaaS. One instance is one team.
- Editing an exported file to make a spreadsheet safe; the export is a faithful copy.
- Windowing a board speculatively; it waits for a profile that needs it.

## Where the work is

- **OpenSpec** (`openspec/specs/`) is the behaviour contract. A change that alters observable
  behaviour starts under `openspec/changes/` and is archived into the capability specs.
- **Taskmaster** is the candidate backlog. The scan epics 262–276 are the current hardening and
  performance queue; older local-prototype tasks are history unless a spec still needs them.
- **docs/** explains the product to people and names the release each operator page was verified
  against.

## Definition of done for a change

The code, the spec, the guides and the tests agree; the checks CI runs pass (`typecheck`, `lint`,
`test`, `spec:validate`, `scan`, `portable`, and the build/docs/Node smoke where the change touches
them); and a behaviour change has its OpenSpec change archived in the same pull request.
