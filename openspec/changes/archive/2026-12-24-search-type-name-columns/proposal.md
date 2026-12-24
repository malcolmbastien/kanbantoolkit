# Proposal

## Why

The Search results table draws each type badge and title inside one **Item** column, so titles
begin at different horizontal positions depending on how wide the type label is. Splitting the
type badge and the title into their own columns lines every title up and makes the table easier to
scan.

## What Changes

- Split the wide-window Search results table's **Item** column into a **Type** column holding the
  type badge and a **Name** column holding the title, any **Blocked** badge and the match excerpt.
- Keep every title starting at the same left edge regardless of type label width.
- Keep the phone row list unchanged.

Out of scope: changing the Search filters, saved filters, ordering or columns after Name.

## Capabilities

### Modified Capabilities

- `search`: the results table separates Type and Name so titles align in one column.
