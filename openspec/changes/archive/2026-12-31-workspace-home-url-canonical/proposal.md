# Proposal

## Why

`/app` redirected to `/app?board=<last-board>&view=boards`: the URL writer always carried the store's
board id and an explicit `view=boards`, so Workspace Home looked like a board route and refreshes
kept relabeling it.

## What Changes

- Workspace-level views (`boards`, `today`, `files`, `admin`) never write a board id into the URL.
- The plain Workspace Home reading is `/app` with no query; home category, label, band and Templates
  choices remain in the query without `view=boards`.
- Existing `/app?view=boards` and board-carrying home links normalise to the canonical `/app`
  address while preserving home filter choices.

## Capabilities

### Modified Capabilities

- `board-home`: Workspace Home and workspace-level view URLs are canonical without a board id.

## Out of Scope

- Board-scoped views (`?board=…`), saved view snapshots and server routing.
