# Proposal

## Why

Showing **Saved filter: <name>** in the header beside a **Saved filters** button repeats the word
"Saved filter(s)" and clutters the filter header. The control that opens the saved filters is the
natural place to show which saved filter is active.

## What Changes

- When a saved filter matches, the **Saved filters** button shows that filter's name in place of
  its generic label (truncating long names with the full name in the title).
- Remove the separate **Saved filter: <name>** header status; the header only shows **No filters**
  or **Filters active** when no saved filter matches.
- Keep the phone **Filters** toggle naming the active saved filter while the filter block is
  closed, where the Saved filters button is not visible.

Out of scope: saved-filter matching, storage or the drawer.

## Capabilities

### Modified Capabilities

- `search`: the Search saved-filters control itself names the active saved filter.
