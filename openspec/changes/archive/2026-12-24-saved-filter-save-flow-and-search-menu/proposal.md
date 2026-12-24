# Proposal

## Why

The saved-filters section always drew a "Name these filters" input and Save button, even when a
person only wanted to apply a filter. In the board Search view the full list was also stacked above
the filter fields, taking the full content width and pushing the fields down.

## What Changes

- Collapse the naming form behind a **Save current filters** action; pressing it reveals the name
  field with **Save** and **Cancel**, and cancelling hides it again.
- Move the Search view's saved filters into a compact **Saved filters** control in the filter
  block header that opens the shared list and save flow in a popover, instead of rendering a
  full-width section above the fields.
- Keep the same saved filters, active marker, apply, delete confirmation and save behaviour in
  both the Card filters drawer and Search.

Out of scope: changing saved-filter storage or matching rules.

## Capabilities

### Modified Capabilities

- `board-model`: the filter-name field appears only after Save current filters is chosen.
- `search`: Search exposes saved filters through a compact header control instead of a full-width
  block above the filter fields.
