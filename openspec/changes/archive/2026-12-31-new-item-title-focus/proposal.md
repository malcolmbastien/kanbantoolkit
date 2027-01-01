# Proposal

## Why

Creating a new card, initiative or option should let a person start typing its name immediately.
When another card drawer was already open, the old panel's return-focus cleanup refocused its
opener after the new panel asked the Title field to take focus, leaving the caret on the old card.

## What Changes

- Keep the newly created item's Title field focused and its placeholder selected whenever a panel
  replaces an open one.
- Cover new card, initiative and option creation from embedded footers, the secondary bar and the
  Discovery bar.

## Capabilities

### Added Capabilities

- `board-model`: every new item opens with its name field focused and ready to replace.

## Out of Scope

- Focus behaviour when opening existing cards normally or returning focus when a drawer closes.
