# Proposal

## Why

Edit layout showed the workflow's icon twice: once as its identity on the left and again as a
separate icon control beside the title, next to a separate colour control. Pressing the existing
mark is more direct and keeps the header uncluttered.

## What Changes

- Make the workflow header's existing mark the appearance trigger in Edit layout.
- Open one combined popup holding the colour presets and icon choices; choosing either updates the
  mark immediately and keeps the popup open.
- Remove the separate colour and icon controls beside the workflow title; the boundary workflow
  stays a fixed mark with no trigger.
- Update components, browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: workflow colours, icons, persistence and lane design controls.

## Capabilities

### Modified Capabilities

- `board-model`: workflow appearance is edited from the existing header mark through one combined
  colour and icon popup.
