# Proposal

## Why

The timeline now calls out a due date that falls before the target end, but the side drawer — where a person goes to act on a card or initiative — says nothing about it. "The plan would finish after the promise" is a fact about the item itself, like overdue or a late start, and the drawer is where those facts are already named. An item whose promise undercuts its plan should carry that warning in its drawer, whatever surface led the reader there.

## What Changes

- Give every card and initiative a **Due before target** warning when its due date falls before its target end — or before its only target date when there is no end.
- Show it in the drawer's warnings, beside Overdue, Due soon and Late start, in the same watch tone and with the dates it is about.
- Keep the rule a reading only: it changes no date, status, rollup, section or move.

Out of scope: changing when a promise counts as early (the timeline's reading stands), inventing a target for a due-only item, adding a badge to the card face or a tile to the dashboard band, which keep their existing vocabularies.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `card-alerts`: the drawer's warning list gains the due-before-target reading for cards and initiatives alike.

## Impact

- `src/domain/due.ts` — the one rule, read from the due date and target window.
- `src/components/item-panel/useItemWarnings.ts` — the drawer composes the warning for a card's own list and an initiative's own list.
- `docs/warnings.md` — the catalogue names the warning in the panel.
