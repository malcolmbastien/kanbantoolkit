# Proposal

## Why

Exit criteria are the steps a card completes before it moves forward, but the rule refused every
move out of a cell, including moving a card back to an earlier stage. A card that was not ready to
advance could not be sent back for rework.

## What Changes

- A card with unticked exit criteria is refused when moving forward out of its cell (to a later
  stage, or to another cell that is not an earlier stage); moving backwards to an earlier stage is
  allowed.
- The same rule applies through the drag preview, the card menu, the panel's Column control, bulk
  moves, board handoff, `/api/v1` and MCP, by comparing effective stages.
- Repositioning within the cell, entering a cell, and a fully ticked card still pass; ticks stay on
  the card whichever way it moves.
- The card-face reading says "before this card can move forward" instead of "can leave its cell".

## Capabilities

### Modified Capabilities

- `board-model`: exit criteria gate forward moves only, not backward moves.

## Impact

- `src/domain/lanes.ts`, `src/domain/exitCriteria.ts`, `src/domain/move.ts`, `src/store.ts`
- `src/components/CardParts.tsx`, `server/mcp/tools.ts`
- Domain, store, server and Playwright tests
- `AGENTS.md`, `docs/{using,reading-a-board,warnings,data-model-v2,rest-api,mcp}.md`,
  `openspec/specs/board-model/spec.md`
