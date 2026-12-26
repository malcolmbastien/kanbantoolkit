# Proposal

## Why

The combined colour-and-icon popup proved clearer on workflow headers than two separate controls.
Board settings and template forms still showed a colour swatch picker and an icon picker as two
adjacent buttons for the same vocabulary entry.

## What Changes

- Use the shared combined colour-and-icon appearance popup for card types, initiative kinds and
  tags in Board settings (rows and creation forms) and for kinds and new types in template forms.
- Show each entry's current mark as the trigger, with a chevron; the popup offers the eighteen
  colour presets plus Default icon or No icon and every curated glyph, stays open across choices,
  and closes on Escape/outside press/scroll/resize.
- Remove the old separate ColorSwatches and TypeIconSelect components.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: workflow header appearance, stored values and comments/attachments pickers.

## Capabilities

### Modified Capabilities

- `board-model`: vocabulary entries edit colour and icon in one combined appearance popup across
  Board settings and templates.
