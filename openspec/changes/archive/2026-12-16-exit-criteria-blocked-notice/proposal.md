# Proposal

## Why

A move blocked by incomplete exit criteria returned the card to its cell with only a screen-reader
announcement, so a sighted person saw a spring-back with no sentence saying why. The refusal should
name the card, the cell and exactly which criteria are still unticked, and offer the card's drawer.

## What Changes

- The store keeps a view-only `MoveBlocked` notice when a card move is refused with
  `exit_criteria_open` (single drag/menu/palette/panel move, a bulk lane move and a board handoff).
  It carries the headline, the domain's message, the unticked criteria texts for a single card and
  that card's id.
- A visible `MoveBlockedNotice` above the board's foot (above the bulk bar while selecting) shows the
  amber warning sentence, lists up to two unticked criteria (with the full list in its title), and
  offers **Review exit criteria** to open the card plus Dismiss / X controls. The existing Announcer
  still speaks the same refusal for screen readers.
- Ticking a criterion clears the card's notice; opening a card, changing board or view, a successful
  move or dismissing clears it as well. The notice is never persisted.

Out of scope: changing the refusal rule, API error bodies, or adding a reason override.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a refused exit-criteria move shows a visible notice with the unticked criteria.

## Impact

- `src/store.ts`, `src/store/view.ts`, `src/components/App.tsx`, new `src/components/MoveBlockedNotice.tsx`
- `src/store.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{using,reading-a-board,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
