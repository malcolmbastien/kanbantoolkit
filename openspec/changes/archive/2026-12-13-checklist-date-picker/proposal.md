# Proposal

## Why

The checklist entry's calendar button opens a whole sub-task editing popover — person select, date field, footer buttons — inside a drawer that is already a panel. A popover inside a drawer is one layer too many: the click promised a calendar and delivered a form. The person choice, which rode along in that popover, deserves its own control in the entry row, where a reader can see whose point it is without opening anything.

## What Changes

- The calendar button on a checklist entry opens the **native date picker directly** — no popover, no panel. Choosing a day sets the entry's due date; the entry row shows it as before.
- Clearing the due day is a small clear control beside the due day's text, shown only while a day is set.
- The person gets its own control in the row: a person-icon button backed by a native select covering it, opening the browser's own dropdown of the board's people. Choosing **Nobody** clears the assignee.
- The popover machinery (open state, fixed positioning, Escape/outside handling) is deleted.

Out of scope: any change to what an entry carries, when it is ticked, or how either is stored.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: entry person and due day are set by direct controls in the row — the calendar opens the native picker, the person control opens the native people dropdown — replacing the popover requirement.

## Impact

- `src/components/ItemPanel.tsx` — the checklist entry row's two direct controls; the popover and its state/effects removed.
