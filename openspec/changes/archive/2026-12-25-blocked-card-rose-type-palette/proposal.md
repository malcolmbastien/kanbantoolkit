# Proposal

## Why

Blocked Full and Summary cards kept their type-coloured cap, icon and label ink on the rose blocked
surface. Because card types use arbitrary workspace swatches, those hues can clash with or lose
contrast on the rose tint, and they compete with the blocked state that should own the card's
palette.

## What Changes

- On blocked Full and Summary cards (and blocked wide initiative cards), replace the type/kind
  colours with the blocked rose palette: solid-rose-700 4px cap, rose-100 header strip, rose-800
  icon and label ink.
- Keep the type/kind icon glyph and name so identity is still read without its hue.
- Leave unblocked cards, Compact and Mini unchanged.
- Update unit/browser tests, guides and the board-model spec.

Out of scope: changing the rose surface, border, callout or blocked semantics.

## Capabilities

### Modified Capabilities

- `board-model`: a blocked card's type cap, icon and label ink use the blocked rose palette.
