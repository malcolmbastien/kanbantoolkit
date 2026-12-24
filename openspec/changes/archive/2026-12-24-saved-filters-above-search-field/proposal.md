# Proposal

## Why

The saved-filters control sits below the query field even though saved sets include the query as
their text filter. Placing it above the query makes the saved-set action read first in the filter
card.

## What Changes

- Move the **Saved filters** control row above the query field in the Search filter card.
- Keep the Filters header with **Clear filters** above the saved-filters row on a wide window.
- Keep the saved-filters row and query field visible on a phone while the remaining filter
  controls fold behind **Filters**.

Out of scope: saved-filter storage, matching, counts or the results table.

## Capabilities

### Modified Capabilities

- `search`: the Saved filters row sits above the query field.
