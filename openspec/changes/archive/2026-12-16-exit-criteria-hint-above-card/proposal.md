# Proposal

## Why

The blocked drag preview put **Exit criteria open** inside the would-be drop gap, where the card
being dragged covered it. The red gap and the refusal cue read well, but the words were impossible
to read.

## What Changes

- The blocked gap stays a rose dashed target, with no text inside it.
- The explanation moves onto the drag layer, above the dragged card (or below it when near the top
  of the viewport), so it is always in front of the card and readable.

Out of scope: changing the refusal rule, the post-drop notice, or the target lane's no-drop ring.

## Capabilities

### Modified Capabilities

- `board-model`: the exit-criteria drag refusal keeps its explanation readable in front of the
  dragged card.

## Impact

- `src/components/DragLayer.tsx`, `src/components/DropGap.tsx`, `src/components/BoardCanvas.tsx`
- `e2e/exit-criteria.spec.ts`
- `docs/{using,data-model-v2,warnings}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
