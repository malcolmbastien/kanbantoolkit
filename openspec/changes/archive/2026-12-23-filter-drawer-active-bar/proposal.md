# Proposal

## Why

The Card filters drawer currently spends its top body block on a card-count summary even when no
filter is active, while the context of an active saved filter and its Clear filters control scroll
out of view. A reader deep in the filter list loses which filter is applied and has to scroll back
to clear it.

## What Changes

- Remove the no-filter summary line reading how many cards sit on the board or across its flows.
- When any filter is active, show an **active-filter bar** pinned in the drawer header, above the
  scrolling body.
- The bar names the matching saved filter when active (otherwise **Filters active**), states the
  matched count against the board's live cards (and the dimmed count in Dim mode), and offers
  **Clear filters**.
- Keep the bar visible while the drawer body scrolls.

Out of scope: the board's floating **Filters active** notice, saved-filter rows, filter choices,
and the filter logic itself.

## Capabilities

### Modified Capabilities

- `board-model`: the Card filters drawer drops its no-filter count header and pins an active-filter
  bar while a filter is active.

## Impact

- `src/components/FilterPanel.tsx`
- `e2e/filters.spec.ts`
- `AGENTS.md`, `docs/using.md`
