# Proposal

## Why

The Search table's **Due** column mixes two unrelated facts: a card's due date and how many days it
has sat in its lane. That makes a lane age look like a deadline and can make an overdue chip wrap
to a second line. A card's **Blocked** badge also sits beside its title in the **Name** column,
where it is easy to miss and easy to mistake for part of the name.

## What Changes

- Remove days-in-lane text from Search results; the **Due** column shows only a due date, with **—**
  when there is none.
- Keep due chips on one line so an overdue label never wraps.
- Move the **Blocked** badge out of **Name** into the **Status** column so a blocked row reads as
  blocked at a glance.
- Keep phone Search metadata free of lane-age text as well.

Out of scope: changing due-date semantics, card face lane age, or Search filters/matching.

## Capabilities

### Modified Capabilities

- `search`: the results table shows Blocked in Status, shows only due dates in Due, never shows
  lane age, and keeps due chips on one line.
