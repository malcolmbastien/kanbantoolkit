# Proposal

## Why

The visible move-blocked notice should not become a permanent banner on the board just because a
person moved on, and its main action belongs on the card's own checklist rather than a button that
opens the whole drawer.

## What Changes

- Remove the **Review exit criteria** button from `MoveBlockedNotice`.
- Dismiss the notice automatically after a short timer (8 seconds per refusal); a repeated refusal
  restarts the timer.
- Keep the manual **Dismiss** and X controls, and the existing clears on tick, card open, successful
  move and board/view change.
- Update tests, docs, `AGENTS.md` and the board-model spec.

Out of scope: changing the refusal rule or the notice's wording/contents beyond dropping the
button.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the exit-criteria move notice dismisses itself and offers no drawer button.

## Impact

- `src/components/MoveBlockedNotice.tsx`, `e2e/exit-criteria.spec.ts`
- `docs/{using,reading-a-board,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
