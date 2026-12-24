# Proposal

## Why

When a saved filter is applied, the Search view only shows a small check inside the closed
**Saved filters** menu while the header says **Filters active**. A person cannot see which saved
filter they are looking at without reopening the menu.

## What Changes

- When the active filters match a saved filter, the Search filter header status and the phone
  **Filters** toggle say **Saved filter: <name>** instead of **Filters active**.
- Keep the name visible even while the Saved filters menu is closed; long names truncate with the
  full name in a title.
- Keep **No filters** when nothing is active and **Filters active** for unsaved filters.

Out of scope: changing saved-filter matching, storage or the drawer's active-filter bar.

## Capabilities

### Modified Capabilities

- `search`: the Search filter header and phone toggle name the active saved filter visibly.
