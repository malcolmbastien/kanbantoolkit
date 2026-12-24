# Proposal

## Why

In the Search filter dropdowns the selected option's check mark takes space after its count, so
that row's count sits left of every other count. The numbers no longer read as one aligned column.

## What Changes

- Reserve the check-mark slot on every Search filter option, selected or not.
- Keep every matching count aligned to the same right edge, with the selected check mark drawn in
  its reserved slot without moving the number.
- Keep counts announced as item counts and unchanged in value.

Out of scope: changing counts, filter options or other surfaces.

## Capabilities

### Modified Capabilities

- `search`: Search filter counts align in one column whether or not their option is selected.
