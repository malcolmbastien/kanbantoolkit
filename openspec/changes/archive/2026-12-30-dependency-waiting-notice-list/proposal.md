# Proposal

## Why

Open dependencies were readable in the Relationships tab as plain link rows with no shared waiting
reading, while the Overview warning buried multiple dependency names in a prose sentence. A blocked
linked item stood out on the card face but not in the drawer's **Depends on** section.

## What Changes

- In the drawer's **Overview**, render a card's **Waiting on** warning dependencies as a vertical
  selectable list with title, stage and a rose **Blocked** badge, rather than inline quoted titles.
- In **Relationships → Dependencies → Depends on**, add a rose blocked-dependency notice above the
  rows whenever a linked dependency item is marked blocked. The notice lists each blocked dependency
  as a selectable row with title, stage, rose **Blocked** badge and the reason in its title.
- Keep dependency rows opening the linked item through the same path.

## Capabilities

### Modified Capabilities

- `dependencies`: drawer waiting warning list and blocked-dependency notice in Relationships.

## Out of Scope

- Changing dependency state derivation, link editing, card-face links or Work map dependency colours.
