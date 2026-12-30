# Proposal

## Why

Moving Rename/Edit and Delete into the category and label views put two high-emphasis buttons right
beside the large page title, competing with the title and the view's main actions. Category and
label management is occasional work and belongs behind a quiet actions menu.

## What Changes

- Replace the visible Rename/Delete and Edit/Delete button pairs beside a selected category or
  label title with one subtle vertical-ellipsis options button.
- The button opens a small menu holding **Rename** (or **Edit** for a label) and **Delete**, with
  Delete in the danger treatment.
- General still has no options button; the inline rename/edit forms and confirmation dialogs still
  appear in the main view after choosing a menu item.
- Update browser coverage, guides and the `board-home` capability spec.

## Capabilities

### Modified Capabilities

- `board-home`: category and label management controls live behind a subtle options menu in their
  views.

## Out of Scope

- Changing what Rename/Edit or Delete does, or moving creation out of the rail.
