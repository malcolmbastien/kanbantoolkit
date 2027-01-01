# Proposal

## Why

A Workspace Home board card's kebab menu stays open when a person clicks elsewhere on the page, so
it can cover the board list until the trigger or Escape is used.

## What Changes

- Dismiss the board card menu on a pointer press outside the menu or its trigger.
- Keep presses inside the menu and on its trigger governed by the menu's own controls.
- Cover the dismissal in the home browser test and update docs.

## Capabilities

### Modified Capabilities

- `board-home`: a board card menu dismisses on an outside press.

## Out of Scope

- Template card menus, board-surface menus or right-click menus.
