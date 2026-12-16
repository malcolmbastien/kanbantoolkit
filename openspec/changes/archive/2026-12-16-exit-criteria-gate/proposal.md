# Proposal

## Why

Lane settings now tell a team that a cell's exit criteria are the steps items must complete before
moving forward, but the move rule still let a card leave the cell with criteria unticked. The
promise on the settings popover should be enforced where every move is decided.

## What Changes

- Moving a card out of a cell SHALL be refused while any of that cell's exit criteria is unticked.
  The refusal names the cell and the number remaining, carries code `exit_criteria_open` with
  details `{ laneId, laneName, remaining }`, and is checked before the WIP policy so a WIP reason
  cannot waive it.
- Repositioning a card within its own cell SHALL still be allowed, as SHALL entering a cell that
  lists criteria from a cell that lists none. A tick stays on the card after it leaves.
- The app's move rule (`moveCard`) announces the refusal the same way a blocked WIP move is
  announced: `<title> was not moved: <cell> has N unticked exit criteria.` Bulk moves (including a
  move to another board) refuse the whole selection and say why. `/api/v1` and MCP answer `422` with
  `exit_criteria_open`.
- Docs, AGENTS, the OpenSpec board-model spec and the focused tests are updated.

Out of scope: a warning badge for open criteria, a reason dialog that overrides the gate, promoting a
card to an initiative (not a move along the flow), and mapping Kanbanize's dropped exit criteria.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a cell's exit criteria gate a card leaving it.

## Impact

- `src/domain/{exitCriteria,move}.ts`, `src/store.ts`, `server/mcp/tools.ts`, `server/v1/routes.ts`
- `src/domain/move.test.ts`, `src/domain/exitCriteria.test.ts`, `src/store.test.ts`, `src/store.accessibility.test.ts`, `server/v1.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{data-model-v2,using,warnings,rest-api,mcp}.md`, `skills/kanbantoolkit/SKILL.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
