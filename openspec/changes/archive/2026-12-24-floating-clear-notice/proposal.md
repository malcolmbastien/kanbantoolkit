# Proposal

## Why

The secondary bar already has **Filters** and its Quick filters menu; adding a **Clear filters**
button when a filter becomes active adds another control to the bar and competes with the floating
**Filters active** notice, which already carries the count and a Clear filters control. A bar
button that appears beside Filters shifts controls while the person is using the split control.

## What Changes

- Remove the wide board's secondary-bar **Clear filters** button. The floating **Filters active**
  notice is the one place on the board that offers Clear filters while the filter drawer is closed.
- Centre that floating notice horizontally at the top of the board, so it sits in clear space
  instead of the top-right corner under the Quick filters menu.
- Keep the handheld Board actions sheet's Clear filters entry and the filter drawer's
  active-filter bar as they are.

Out of scope: filter state, saved filters, the Search view header and the notice's wording.

## Capabilities

### Modified Capabilities

- `board-model`: the secondary bar keeps Filters as its only filter control; the floating active
  filter notice is centred at the top of the board.
