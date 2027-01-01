# Proposal

## Why

The app already slides between Discovery and Delivery and lifts an initiative's stack on hover, but
several small state changes arrive abruptly: a new card, an opening drawer or menu, a blocker
callout, a completion stamp and a changing progress bar. Short one-shot motion on the changed
element makes each change easier to follow without animating the whole board.

## What Changes

- Settle a newly created card, option or initiative into its lane; existing cards and a board
  opening stay still.
- Slide side drawers and phone sheets in from their edge, and let floating menus/pickers rise
  briefly from their trigger. Exits stay instant.
- Reveal blocker callouts and the blocked card wash on the transition into blocked.
- Settle the Done stamp and draw its check when an item becomes done.
- Glide progress segment widths/colours over 300ms.
- Share one easing curve, keep all motion one-shot, and let the existing reduced-motion rule make
  every animation instant.

## Capabilities

### Modified Capabilities

- `board-model`: small state changes carry short, one-shot motion.

## Impact

- `src/index.css` motion classes, `src/lib/usePulse.ts`, `src/lib/useFreshIds.ts`, card, drawer,
  menu, sheet, progress and store view-state plumbing; unit and browser tests, docs and `AGENTS.md`.
- The standalone playground under `playground/` stays the prototype bench; it is not imported by the
  app.
