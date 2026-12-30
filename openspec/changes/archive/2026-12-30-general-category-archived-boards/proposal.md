# Proposal

## Why

The virtual **Uncategorized** category was a leftover fallback, not a place a board really belongs.
Archived boards were hidden only behind one global toggle and stayed editable when opened, so an
archived board and its cards could still be changed accidentally. Boards need a real default
category, and archived boards need to live under their category with a strictly read-only state.

## What Changes

- Replace virtual **Uncategorized** with built-in **General** (`general`), always first and always
  present. It cannot be renamed or deleted; every board belongs to a category, missing/stale
  assignments resolve to General, deleting another category moves its boards to General, and old
  workspaces/imports migrate to General.
- Give every category row in the Workspace Home rail an archived-boards control with its archived
  count. It opens a category-scoped archived-board view, where archived boards can be inspected
  read-only or unarchived. Remove the global archived-boards toggle and keep archived boards out of
  live lists and favourites.
- Make archived boards fully read-only: board properties and settings, flows and lanes, cards and
  placements, comments, attachments, relationships, objective editing and mapping are closed.
  Unarchiving is the only write, and an unarchive request cannot bundle other edits. The UI, store
  and server all enforce the lock (server refuses with `409 board_archived`).
- Update migration (`PERSIST_VERSION` 53, schema 75), seed/demo, vocabulary/design validation,
  docs, specs and browser tests.

## Capabilities

### Modified Capabilities

- `board-home`: General category rail semantics, per-category archived view, no Uncategorized.
- `board-model`: protected General vocabulary, archived board lifecycle and read-only rule.
- `sync`: General normalization and archived-board write refusals across design and item writes.

## Out of Scope

- Changing what item-level archiving means (cards filed from a live board remain restorable from
  the board's Archive view).
- Automatic unarchiving, scheduled archiving or a workspace-wide archived board page.
- Changing board kinds, work rollups, WIP or card workflows.
