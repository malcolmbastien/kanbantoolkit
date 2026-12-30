# Proposal

## Why

Hover-only pencil and trash icons inside every Workspace Home rail row added visual clutter and
made category and label editing hard to discover. The selected category and label views are the
natural places to manage the thing being viewed.

## What Changes

- Remove the inline rename/edit and delete controls (and their inline sidebar forms) from every
  category and label row in the Workspace Home rail.
- Keep category and label creation (`New category`, `New label`) in the rail and the aligned live
  counts.
- Add **Rename** and **Delete** controls to a selected non-General category view, with an inline
  rename form; General still has no rename or delete controls.
- Add **Edit** and **Delete** controls to a selected label view, with an inline name and colour
  edit form.
- Update browser coverage, guides and the `board-home` capability spec.

## Capabilities

### Modified Capabilities

- `board-home`: category and label edit/delete controls live in their selected views, not in the
  rail.

## Out of Scope

- Changing how categories and labels are created, stored or assigned to boards.
- Reordering categories or labels.
