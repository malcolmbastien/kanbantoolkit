# Proposal

## Why

A closed filter drawer left only a small badge on the Filters button and a secondary-bar clear
control to say the board was narrowed. Dimmed or hidden cards could look like missing work, and the
reader had to open the drawer to see how many cards the filter was showing.

## What Changes

- When any card filter is active on a team board, a floating notice over the board names **Filters
  active**, shows the active-filter count, how many cards are shown against the board's live card
  total (and how many are dimmed in Dim mode), and offers **Clear filters**.
- The notice remains visible while the filter drawer is closed, counts the same live cards as the
  drawer summary, and disappears when the filter is cleared. Its Clear control meets the touch
  target floor.

## Capabilities

### Modified Capabilities

- `board-model`: an active card filter shows a floating board notice with the shown/total count and
  a Clear filters control.

## Impact

- `src/components/ActiveFilterNotice.tsx` (new), `src/components/BoardView.tsx`, `src/App.tsx`
- `e2e/filters.spec.ts`, `e2e/phone/toolbar.spec.ts`
- `docs/using.md`, `AGENTS.md`
