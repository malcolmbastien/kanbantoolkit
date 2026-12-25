# Proposal

## Why

Applying a quick filter adds the secondary bar's **Clear filters** control to the right of
**Filters**, pushing the Filters split control — and the anchored Quick filters menu the user is
using — sideways. Pressing that Clear filters control while the menu is open closes the menu on
mousedown, briefly revealing the floating **Filters active** notice before the click clears the
filters.

## What Changes

- Move the secondary-bar **Clear filters** control before **Filters**, so showing or hiding it
  never moves the Filters control or its anchored Quick filters menu.
- Keep the Quick filters menu open through mousedown on **Clear filters** and close it on the
  click that clears the filters, so the floating notice does not flash in between.

Out of scope: the menu's contents and behavior, the notice's placement and counts, and the
handheld Board actions sheet.

## Capabilities

### Modified Capabilities

- `board-model`: Clear filters sits before Filters, keeps the quick menu anchored, and clears
  without a notice flash.
