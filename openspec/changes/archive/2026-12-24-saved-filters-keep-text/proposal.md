# Proposal

## Why

Saving filters from the board Search view kept only the property filters and dropped the text in
the Search box. Applying a saved filter in Search also left the old query in place and ignored any
text stored in the saved set.

## What Changes

- Let `saveFilter` accept the current Search text and store it as the saved filter's `text`.
- Treat the Search query as the Search view's text filter when deciding whether a saved filter can
  be saved or is active: a query alone is savable.
- Applying a saved filter in Search restores its stored text into the Search box (or clears the box
  when the saved set has none) and clears the hidden board text filter.
- Keep drawer saving/applying as it is: its Text field is already the saved filter's text.

Out of scope: changing property-filter matching or saved-filter storage shape.

## Capabilities

### Modified Capabilities

- `board-model`: saved filters keep the current text filter from either the drawer or Search.
