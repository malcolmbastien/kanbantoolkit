# Proposal

## Why

The app is drawn for a laptop with a mouse. On a phone it loads and nothing runs off the side, but
it cannot be worked: the top bar squeezes the board's name to a letter, the board's toolbar takes
three rows, a flow's columns are crushed or cut in half, a card can only be moved by a swipe that
also stops the board from scrolling, and the card menu, multi-select and the command palette have
no way in without a right click, a Shift key or ⌘K. Every control is smaller than a fingertip and
nearly every text field makes iOS zoom.

A phone is where a board is looked at between two meetings and where a small thing is done to it: a
card moved, a comment written, a checklist item ticked, a card added.

## What Changes

- A **narrow window** (under 640 px wide) gets its own shell: a one-row top bar that keeps the
  board's name readable, the board's views as a labelled bar at the bottom edge, and menus that
  rise from the bottom edge as sheets.
- A **handheld screen** (narrow, or under 480 px tall) shows the card panel, filters, activity and
  My work as layers that cover the screen instead of columns beside the board, and keeps the
  board's toolbar to one row.
- On a handheld screen a flow shows **one column at a time** at Compact, Summary and Full: columns
  snap, the next one peeks in, and a strip names every column with its count and WIP state. Mini
  stays the overview of all columns.
- On a **touch device** a card is lifted by pressing and holding, so a swipe scrolls. Dragging to an
  edge brings the next column. Letting go without moving opens the card's menu. A card can also be
  moved to a named column from that menu and from the card panel, without dragging.
- Touch gets a way into everything: the card menu, multi-select and the command palette.
- On a touch device controls are at least 44 px, text fields do not zoom the page, and nothing is
  reachable by hover alone.
- Timeline, Dashboard, Flow, Archive, Search, Admin and Home fit a narrow window: tables become
  lists, the timeline's label column narrows, the scatter chart is drawn for the width it has.

Out of scope: an installable app (manifest, service worker, offline), the browser's back gesture
closing a panel, a redesign of board editing (splitting cells, lanes) for a phone — it stays
reachable and works as it does now — and the marketing site and the docs pages.

A wide window with a mouse is unchanged, with one addition: the card panel names the card's column
and can move the card to another.

## Capabilities

### New Capabilities

- `phone-layout`: how the app is laid out and operated in a narrow window, on a handheld screen and
  with touch.

### Modified Capabilities

_None._

## Impact

- New: `src/lib/viewport.ts`, `src/components/Sheet.tsx`, `src/components/ViewBar.tsx`,
  `src/components/board/ColumnStrip.tsx`, `src/domain/touchLift.ts`, `e2e/phone/`.
- Changed: `src/index.css` (variants, the `tap` utility, the phone type scale), `app/index.html`,
  `src/App.tsx`, the top bar, the board's toolbar, the four side panels, the board canvas, the
  card lift, the card menu, the bulk bar, and each view's tables.
- `playwright.config.ts` gains a `phone` project.
- No new dependency. No change to stored data, to the API or to the server.
