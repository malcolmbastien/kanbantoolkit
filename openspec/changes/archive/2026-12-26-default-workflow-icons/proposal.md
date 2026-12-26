# Proposal

## Why

A new board's workflow headers still fell back to plain coloured dots, unlike the card types and
initiative kinds that now carry category default icons. The headers should use the same Card and
Initiative defaults so no workflow mark is just a dot.

## What Changes

- Cards workflows without a custom icon draw the default Card check-square glyph; initiatives
  workflows draw the default Goal target glyph, both in the workflow's colour.
- The workflow icon picker offers **Default icon**, returning a cleared choice to the kind default.
- Update the workflow mark, picker, callers, browser coverage, guides, AGENTS.md and the board-model
  spec; the boundary workflow keeps its fixed chain-link mark.

Out of scope: workflow colours, naming, template round trips and workflow behavior.

## Capabilities

### Modified Capabilities

- `board-model`: workflow headers use default work-type icons instead of colour dots.
