# Proposal

## Why

A card with unticked exit criteria could be lifted and dragged across the board like any other
card, and only after releasing did the blocked notice explain why it had bounced back. The drag
itself gave no hint that the forward move was not going to land.

## What Changes

- While a card — or a selection containing a card — is dragged over a lane outside a cell whose
  exit criteria are unticked, the drag preview shows the refusal: the would-be gap becomes a
  rose blocked hint reading **Exit criteria open** with the cell and remaining count, the target
  lane gets a refusal ring and no-drop cursor, and the workflow carries `data-drop-refusal`.
- Repositioning within the same cell still shows the ordinary gap, and ticking the last criterion
  restores the ordinary preview.
- The preview reads the same gate as `moveCard` through `exitCriteriaMoveBlock`, judged for the
  whole group; releasing over a refused lane still leaves the card in place and raises the
  existing `MoveBlocked` notice.

Out of scope: changing the move rule, the post-drop notice, WIP previews, or initiative drags.

## Capabilities

### Modified Capabilities

- `board-model`: dragging a card whose cell has unticked exit criteria previews the refusal.

## Impact

- `src/domain/exitCriteria.ts`, `src/lib/drag.ts`, `src/components/BoardCanvas.tsx`,
  `src/components/board/LaneBox.tsx`, `src/components/DropColumn.tsx`, `src/components/DropGap.tsx`
- `src/domain/exitCriteria.test.ts`, `src/lib/drag.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{using,data-model-v2,warnings}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
