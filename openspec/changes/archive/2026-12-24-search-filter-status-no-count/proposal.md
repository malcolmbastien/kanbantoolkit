# Proposal

## Why

The board Search view's filter header and phone toggle count active filter categories ("1 filter",
"2 filters"). The count adds noise, especially when a saved filter is applied; the saved-filter
active mark and the Clear filters control already say that narrowing is on.

## What Changes

- Replace the numeric filter count in the Search filter header and phone Filters toggle with the
  plain status **No filters** or **Filters active**.
- Stop computing/counting active filter categories in `BoardSearchView`; Stage remains part of the
  active status as before.
- Update tests, docs and the search specification.

Out of scope: the Card filters drawer's matched-card count and active-filter bar, which count
cards rather than filters.

## Capabilities

### Modified Capabilities

- `search`: the Search view says **No filters** or **Filters active** without a numeric count.
