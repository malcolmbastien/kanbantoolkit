# Behaviour specifications

The normative description of what Kanban Toolkit does lives in
[`openspec/specs/`](../openspec/specs/). Each capability is a small spec with
requirements and testable scenarios. The guides in this directory explain the
product to a person; the specs are the contract the implementation and tests answer
to.

## What is here

| Capability | What it owns |
| --- | --- |
| [`board-model`](../openspec/specs/board-model/spec.md) | The three-stage flow families, flows, placements and delivery rollups. |
| [`discovery-flow`](../openspec/specs/discovery-flow/spec.md) | Each Team/Program board's discovery flow, option types, Discovery and Delivery views, nested commit action, commitment gate, Archive restore and delivery-only exclusion. |
| [`initiative-hierarchy`](../openspec/specs/initiative-hierarchy/spec.md) | A mapped initiative as a root, a nested initiative inheriting its parent's objective, and the explicit act of clearing one. |
| [`initiative-wip`](../openspec/specs/initiative-wip/spec.md) | An initiatives section's derived load and its warning-only WIP state. |
| [`wip-policy`](../openspec/specs/wip-policy/spec.md) | Cards-flow WIP counting, at/over states and the board's visualize/justify/block policy. |
| [`dependencies`](../openspec/specs/dependencies/spec.md) | Dependency links, derived state, external boundary work and the Connections reading. |
| [`board-home`](../openspec/specs/board-home/spec.md) | The flat board list, per-board readings, descriptions, search and the home tab; Favourites stay here and recent boards live on Today. |
| [`workspace-today`](../openspec/specs/workspace-today/spec.md) | The Today view: Needs-attention-style My work tiles and review table, planned starts, watched-cards table, watched activity updates and recent boards. |
| [`inbox`](../openspec/specs/inbox/spec.md) | Watched work, direct mention and assignment/removal notices, the read cursor, row wording and omission of the reader's own changes. |
| [`appearance`](../openspec/specs/appearance/spec.md) | The light and dark themes: who chooses, where the choice is kept, and what dark keeps readable. |
| [`brand`](../openspec/specs/brand/spec.md) | The one brand mark shared by the browser tab, the app's bars and door, and the public site. |
| [`dashboard-health`](../openspec/specs/dashboard-health/spec.md) | Dashboard status, attention signals and the separation of health level from warning reasons. |
| [`card-alerts`](../openspec/specs/card-alerts/spec.md) | Where a card shows blocked and warning state at each detail level. |
| [`timeline`](../openspec/specs/timeline/spec.md) | A Program board's timeline: swimlanes, dated descendants, the axis, editing, dependencies, scheduling lenses and export. |
| [`phone-layout`](../openspec/specs/phone-layout/spec.md) | The phone shell, one column at a time, moving a card by touch, and the touch and type floors. |
| [`auth-access`](../openspec/specs/auth-access/spec.md) | What an instance refuses at boot, which address a request is counted from, and when an issuer's address is trusted. |
| [`api-limits`](../openspec/specs/api-limits/spec.md) | Request-body ceilings per route and the `413` answer. |
| [`integrations`](../openspec/specs/integrations/spec.md) | Where a webhook may be delivered and which profile pictures are accepted. |
| [`http-hardening`](../openspec/specs/http-hardening/spec.md) | Browser security headers and cache rules on both runtimes. |
| [`operations`](../openspec/specs/operations/spec.md) | Structured logs, recorded job runs and the admin health reading. |
| [`backup`](../openspec/specs/backup/spec.md) | Scheduled copies, off-site S3 export, one-click verification, restore staging and what applying one keeps. |
| [`attachments`](../openspec/specs/attachments/spec.md) | Files on cards and the read-only workspace Files view: records, private storage, signed downloads and Copy link. |
| [`demo-workspace`](../openspec/specs/demo-workspace/spec.md) | The browser demo and reset dataset: one coherent full-instance story with categorized, labelled boards, balanced delivery history and every showcased signal protected by a contract test. |
| [`rituals`](../openspec/specs/rituals/spec.md) | Derived Lean ritual readings and MCP prompts for standup WIP, queue bottlenecks and weekly OKR roll-ups, with scoped read/write follow-ups. |

| [`sync`](../openspec/specs/sync/spec.md) | The browser cache, leases, queued writes and the live nudge. |
| [`import-export`](../openspec/specs/import-export/spec.md) | Importing another tool's board, and exporting a workspace faithfully. |
| [`metrics`](../openspec/specs/metrics/spec.md) | Flow readings from recorded moves, and what the view will not invent. |
| [`initiative-planning`](../openspec/specs/initiative-planning/spec.md) | The Planning view: initiative delivery history and Monte Carlo forecasts from the work below. |
| [`work-map`](../openspec/specs/work-map/spec.md) | The read-only Work map on team boards (initiatives, people, one Discovery group and cross-team dependency blockers) and on program boards (teams connected to the program's own initiatives, without people), with map/list readings, search, selection and inspector. |
| [`search`](../openspec/specs/search/spec.md) | What a query finds on a card and how the match is explained. |
| [`manual`](../openspec/specs/manual/spec.md) | The built-in manual: a lazy-loaded modal wiki with an index, linked pages and screenshots. |
| [`admin-access`](../openspec/specs/admin-access/spec.md) | Instance and workspace authority, tokens, SCIM and the audit trail. |

More capabilities are added as behaviour changes land. A capability is named for a
durable system behaviour, not for the change that introduced it.

## Working with an agent

You do not need to call the OpenSpec commands yourself. Ask for the change in ordinary language; the
agent should identify the capability, read the existing spec, create the change folder, show you the
scenarios that define done, implement it, and archive it. The CLI and the installed OpenCode skills are
the agent's tools, not a prerequisite for the person asking.

For a bugfix that restores behaviour an existing spec already describes, the agent should fix the code
and add the regression test rather than manufacture a new requirement. A pure refactor or docs/tests
change uses `skip_specs: true` and says why.

## The workflow

A behaviour change starts as a change folder, not as a direct edit to a main spec:

```text
openspec/changes/<change-name>/
├── proposal.md       why the change is needed, and its capabilities
├── specs/            the behaviour delta, one folder per capability
├── design.md         technical decisions, when they need one
└── tasks.md          the implementation checklist
```

In OpenCode the installed skills are `/openspec-propose`,
`/openspec-apply-change`, `/openspec-update-change`,
`/openspec-archive-change`, `/openspec-sync-specs` and
`/openspec-explore`. In plain language, ask the agent to propose, apply or archive
a named change.

After implementation, archive the change. Archiving merges its delta into the
capability spec and moves the change under `openspec/changes/archive/`. A pure
refactor with no observable behaviour change sets `skip_specs: true` rather than
inventing a requirement.

## Rules

- **The spec is the behaviour.** If code, a guide or a test disagrees with a spec,
  fix the one that is wrong; do not leave both readings in place.
- **The spec is not a guide.** `docs/` keeps the explanations, screenshots and
  operator instructions. A spec states observable behaviour and moves on.
- **The spec is not a backlog.** Taskmaster remains the queue of candidate work;
  OpenSpec is the contract for an active change and the current capability truth.
- **Every change names its capabilities.** A change with no capability and no
  `skip_specs` marker is a plan that has not decided what it changes.
- **Validate before finishing.**

```bash
npm run spec:validate
```

The same command runs in CI. CI checks that specs and changes are structurally valid; it does not try
to infer whether a code diff changed behaviour. That judgement belongs in review and in the agent's
definition of done, where it can distinguish a bugfix from a refactor. The PR template records the
decision.
