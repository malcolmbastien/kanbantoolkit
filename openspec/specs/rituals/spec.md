# rituals Specification

## Purpose

Defines the ready-made Lean ritual readings and MCP prompts — ageing WIP, queue bottlenecks and
weekly OKR roll-ups — and how their follow-up write workflows stay under the ordinary domain and
scope rules.

## Requirements

### Requirement: Ritual readings are shared over REST and MCP

The instance SHALL expose three derived readings under `/api/v1/rituals` and as MCP read tools:
ageing WIP for a standup (`wip-standup` / `wip_standup`), queue bottlenecks across team boards and
stacked programs (`queue-bottlenecks` / `queue_bottlenecks`), and the OKR roll-up
(`okr-summary` / `okr_summary`). They SHALL reuse the domain's stage clock, WIP-limit, queue and
objective rollup rules and SHALL NOT store results.

#### Scenario: Ageing WIP

- **WHEN** a reader calls `GET /api/v1/rituals/wip-standup` or `wip_standup`
- **THEN** each active team board's In Progress cells list cards oldest first with days in stage,
  assignees, blocked reason and waiting work
- **AND** delivery WIP limits report count, limit, at-limit and over-limit, with headline totals

#### Scenario: Queue bottlenecks across stacked boards

- **WHEN** a reader calls `GET /api/v1/rituals/queue-bottlenecks` or `queue_bottlenecks`
- **THEN** each active team board's delivery queue cells report count, oldest and average age,
  blocked/waiting/unowned counts and any governing WIP limit
- **AND** active program boards that link team boards summarise the queue load across those boards

#### Scenario: Weekly OKR roll-up

- **WHEN** a reader calls `GET /api/v1/rituals/okr-summary` or `okr_summary`
- **THEN** each objective reports completeness from its mapped work (or null when unserved), health
  and warning reasons, key results as statements, mapped initiatives with stage and state, and the
  response names unserved objectives and unmapped root initiatives
- **AND** no numeric score, grade or invented target is produced

### Requirement: Ritual endpoints respect scopes and scoping parameters

The readings SHALL require `items:read` for WIP and queues and `boards:read` for OKR summaries,
refuse absent scopes with `403 scope_required`, accept optional `boardId` for team-board narrowing
and `periodId` for OKR narrowing, and answer `404` for an unknown board or period. Queue narrowing
to a non-team or archived board SHALL answer `422`.

#### Scenario: A boards-only token asks for OKR

- **WHEN** a token with only `boards:read` calls `/rituals/okr-summary`
- **THEN** the reading succeeds
- **AND** the same token asking for WIP or queues is refused with `403`

#### Scenario: Unknown period

- **WHEN** `periodId` names no period
- **THEN** the answer is `404 not_found`

### Requirement: MCP exposes ready-made ritual prompts

MCP SHALL advertise a `prompts` capability, list prompts the credential's scopes allow, and answer
`prompts/get` with role `user` text messages. The shipped prompts SHALL be `wip-standup`,
`queue-bottlenecks` and `weekly-okr-rollup`; each SHALL direct the agent to its reading tool and
then to the ordinary write tools for confirmed follow-up actions without bypassing refusals.

#### Scenario: Listing prompts by scope

- **WHEN** a read-only token with `boards:read` and `items:read` calls `prompts/list`
- **THEN** all three ritual prompts are offered
- **AND** a token with only `boards:read` sees only `weekly-okr-rollup`

#### Scenario: Getting a prompt with scope arguments

- **WHEN** a client calls `prompts/get` for `wip-standup` with a `boardId`
- **THEN** the returned user message names `wip_standup` and carries that board id
- **AND** an unknown prompt or a non-string argument is a JSON-RPC `-32602` error

#### Scenario: Follow-up writes keep the rules

- **WHEN** a prompt's suggested action is taken with a write-scoped token
- **THEN** it uses the normal `move_item`, `update_item`, `block_item`, `unblock_item`,
  `add_note`, `map_initiative` or `unmap_initiative` tool
- **AND** WIP, exit-criteria, role and lock refusals still apply and are reported as tool results
