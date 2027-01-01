# Proposal

## Why

Agents and scripts can already read boards, attention and objectives, but a Lean ritual asks a
shaped question — which WIP is ageing, where queues are stacking up across linked boards, and how
the week's OKRs are actually doing. Making each agent reassemble that from raw lists invites it to
recompute stage clocks, WIP counts and rollups, and two answers can then disagree with the board.

## What Changes

- Add three derived ritual readings, exposed as REST routes under `/api/v1/rituals` and as MCP
  read tools: ageing WIP for a standup, queue bottlenecks across team boards and stacked programs,
  and the weekly OKR roll-up with completeness, health and coverage gaps.
- Add MCP `prompts/list` and `prompts/get` with three ready-made prompts
  (`wip-standup`, `queue-bottlenecks`, `weekly-okr-rollup`) that tell an agent which reading to
  take, how to report it, and which ordinary write tools to use only after a person confirms.
- Document the recipes, write workflows and REST responses in `docs/mcp.md`, `docs/rest-api.md`
  and the agent skill.

## Capabilities

### Added Capabilities

- `rituals`: derived Lean ritual readings and ready-made MCP prompts, sharing the domain's WIP,
  queue, stage-age and OKR arithmetic, with normal scoped write tools for follow-up actions.

## Out of Scope

- Automated scheduled actions or autonomous writes from prompts; prompts only instruct an agent,
  and every write still passes the existing tool/route rules and audit trail.
- New stored fields, scores, estimates or generated summaries of work.
- A browser UI for the ritual readings; they are API/MCP readings first.
