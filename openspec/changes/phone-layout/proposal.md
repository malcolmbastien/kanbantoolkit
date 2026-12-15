# Proposal

## Why

The app is drawn for a laptop with a mouse. On a phone it loads and nothing runs off the side, but it cannot be worked: the top bar squeezes the board's name to a letter, the board's toolbar takes rows, a flow's columns are crushed or cut in half, a card can only be moved by a swipe that also stops the board from scrolling, and there is no way in to the card menu, multi-select or the command palette without a right click, a Shift key or ⌘K. Controls are smaller than a fingertip and text fields make iOS zoom.

A phone is for looking at a board and doing one small thing to it: move a card, comment, tick a checklist item, add a card.

## What Changes

Ported slice by slice from PR #11's phone-layout work, adapted to the current board design and without that PR's dark theme:

1. **Foundations** — three conditions (`phone`, `handheld`, `coarse`) as CSS variants and hooks, the `tap` utility for 44 px touch targets, 16 px fields on a coarse pointer, the phone type scale, safe-area variables and `dvh` sizing.
2. **The shell in a narrow window** — a one-row top bar that names the board, the views as a bar at the bottom, More, New, the inbox, the search over all boards and the palette as sheets and layers.
3. **Panels and toolbar on a handheld screen** — the card panel, filters, activity and My work cover the screen with the board behind inert; the board's toolbar is one row.
4. **One column at a time** — on a handheld screen a flow shows one leaf column per page with a strip naming every column, its count and WIP state; Mini is the overview.
5. **Touch** — press-and-hold lifts a card, a swipe scrolls, edge dwell pages columns, a hold released in place opens the card menu, and work can be moved by name from the menu and the card panel.
6. **Every view fits a narrow window** — tables become lists, the timeline gives its chart room, charts draw for their width.

Out of scope: an installable app (manifest, service worker, offline), the browser's back gesture closing a panel, redesigning board editing for a phone, the marketing site and docs pages, and the PR's dark theme.

## Capabilities

### New Capabilities

- `phone-layout`: how the app is laid out and operated in a narrow window, on a handheld screen and with touch.

### Modified Capabilities

_None._
