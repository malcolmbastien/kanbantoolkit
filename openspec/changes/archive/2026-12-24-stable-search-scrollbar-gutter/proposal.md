# Proposal

## Why

When a query or filter changes the Search results between a short list and a scrolling one, the
vertical scrollbar appears and changes the available width of the Search view’s centered content.
The filter card and results table shift sideways as a result.

## What Changes

- Reserve a stable vertical scrollbar gutter on the board Search scroller so the filter card,
  query field and results table keep the same horizontal position and width whether or not the
  scrollbar is shown.
- Keep the fix local to the Search surface, matching the stable gutter the card drawer already
  uses.

Out of scope: changing the Search layout, scrollbars on other views, or table column widths.

## Capabilities

### Modified Capabilities

- `search`: the Search view reserves its scrollbar gutter so content does not shift when the list
  starts or stops scrolling.
