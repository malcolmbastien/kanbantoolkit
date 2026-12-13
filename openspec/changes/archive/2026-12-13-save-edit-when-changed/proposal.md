# Proposal

## Why

**Save** in Edit layout is always offered, including the moment a person enters it. Pressing it then does exactly what **Cancel** does — exit, keeping a draft identical to the board — so the bar asks the reader to choose between two buttons that mean the same thing, and says nothing about whether anything has actually changed. A Save that cannot save anything is noise; the honest signal is a disabled Save until the design differs from the board it was drafted from, leaving **Cancel** as the only way out of an untouched edit.

## What Changes

- **Save** is disabled while the open draft matches the board as it was when Edit layout was entered, and enables as soon as the design differs — a lane split, renamed, added, moved or removed, a flow or board design edit, a placement the design carried.
- Undoing every change by hand (renaming a lane back, for instance) disables it again: changed means *different*, not *touched*.
- **Cancel** is unchanged and always available: it restores the draft's snapshot and exits, which with no changes is simply exiting.
- Nothing else about saving changes: Save still keeps the draft as the board and exits edit mode.

Out of scope: the "Leave design?" confirmation when going home from an open edit, which keeps its existing behaviour, and any keyboard shortcut for saving (there is none today).

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: Save in Edit layout is offered only once the draft actually differs from the board.

## Impact

- `src/store.ts` — `draftChanged`, the one comparison of the live design against the snapshot `beginEdit` took.
- `src/App.tsx`, `src/components/TopBar.tsx` — the comparison reaches the bar (memoised on the design slices), and Save renders disabled with its reason in its title while nothing has changed.
- `docs/using.md` — one clause where Edit layout is introduced.
