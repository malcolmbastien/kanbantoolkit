# Proposal

## Why

Opening the card drawer narrows the board on a wide window. The secondary bar then wraps its
board actions onto a second row — create buttons alone on one row, reading and design controls on
the next — making the bar jump and costing the board height an opened drawer should not take.

## What Changes

- Keep the board's secondary bar on one row at every width: never wrap it.
- When the board narrows, the **Detail** segmented dial steps down to the compact **Detail**
  button naming the current level, and the reading/design controls drop their visible words to
  icons while keeping tooltips and accessible names.
- The create buttons keep their visible words; every action stays in the bar and reachable.
- Program, portfolio and short-wide secondary bars follow the same no-wrap rule.

## Capabilities

### Modified Capabilities

- `board-model`: the board secondary bar stays one row and compacts its controls when narrowed.

## Impact

- `src/components/BoardView.tsx`, `src/components/ManagementBoard.tsx`,
  `src/components/BoardActions.tsx`, `src/components/DetailDial.tsx`,
  `src/components/ConnectionsToggle.tsx`
- `e2e/topbar.spec.ts`, docs and guidance
