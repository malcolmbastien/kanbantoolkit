# Proposal

## Why

The Relationships **Depends on** section showed a blocked dependency in a separate notice above the
dependency list, repeating the same item as a second row. A dependency should appear once, with its
blocked state stated on that row.

## What Changes

- Remove the separate blocked-dependency notice in **Relationships → Depends on**.
- Mark a blocked linked item in place on its existing row: pale rose row surface, rose **Blocked**
  badge, and the blocked reason in the row's title. Unblocked rows and remove controls stay as they
  are.
- Keep the Overview **Waiting on** warning's vertical open-dependency list and its blocked badge.

## Capabilities

### Modified Capabilities

- `dependencies`: blocked dependency state is shown on the item's own Relationships row, never duplicated.

## Out of Scope

- Changing the Overview waiting list, dependency links, card-face links or Work map colours.
