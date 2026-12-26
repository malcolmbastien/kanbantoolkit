# Proposal

## Why

Card types and initiative kinds with no chosen icon fell back to a plain colour dot, which is weak
next to the named types and kinds they represent. A category default glyph keeps every work type
readable by shape as well as colour across the app.

## What Changes

- Card types without a custom icon draw the default **Card** check-square glyph; the reserved
  Initiative type and initiative kinds draw the default **Goal** target glyph.
- The icon picker offers **Default icon** for card types and initiative kinds, returning a cleared
  icon to the category default; tags and flows keep **No icon** and their colour dot.
- Update components, browser and unit coverage, guides, AGENTS.md and the board-model spec.

Out of scope: tag dots, flow marks and the built-in None type, which stay bare.

## Capabilities

### Modified Capabilities

- `board-model`: card types and initiative kinds use default work-type icons instead of colour dots.
